import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_map_cancellable_tile_provider/flutter_map_cancellable_tile_provider.dart';
import 'package:latlong2/latlong.dart' as ll;
import 'package:http/http.dart' as http;
import 'package:url_launcher/url_launcher.dart';
import 'dart:convert';
import 'dart:async';
import '../../../shared/providers/firebase_providers.dart';
import '../../../shared/providers/app_models.dart';
import '../../../core/theme/app_theme.dart';

class WebScraperScreen extends ConsumerStatefulWidget {
  const WebScraperScreen({super.key});

  @override
  ConsumerState<WebScraperScreen> createState() => _WebScraperScreenState();
}

class _WebScraperScreenState extends ConsumerState<WebScraperScreen> {
  final _keywordCtrl = TextEditingController();
  final _locationCtrl = TextEditingController();
  final _maxLeadsCtrl = TextEditingController(text: '10');
  bool _isSearching = false;
  bool _hasSearched = false;
  int _maxLeads = 10;
  List<Map<String, dynamic>> _leads = [];

  final List<String> _commonCategories = [
    'Cafe',
    'Restaurant',
    'Gym',
    'Real Estate',
    'Law Firm',
    'Dental Clinic',
    'Spa & Salon',
    'Software House',
    'Marketing Agency',
    'Hotel',
    'Coworking Space',
    'Supermarket',
  ];

  final Map<String, String> _categoryTags = {
    'Cafe': 'amenity=cafe',
    'Restaurant': 'amenity=restaurant',
    'Gym': 'leisure=fitness_centre',
    'Real Estate': 'office=estate_agent',
    'Law Firm': 'office=lawyer',
    'Dental Clinic': 'amenity=dentist',
    'Spa & Salon': 'amenity=spa',
    'Software House': 'office=it',
    'Marketing Agency': 'office=advertising',
    'Hotel': 'tourism=hotel',
    'Coworking Space': 'amenity=coworking_space',
    'Supermarket': 'shop=supermarket',
  };

  final List<String> _overpassMirrors = [
    'https://overpass-api.de/api/interpreter',
    'https://lz4.overpass-api.de/api/interpreter',
    'https://z.overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
  ];

  final _mapController = MapController();
  final List<Marker> _markers = [];

  @override
  void initState() {
    super.initState();
    _maxLeadsCtrl.addListener(() {
      final val = int.tryParse(_maxLeadsCtrl.text);
      if (val != null) {
        _maxLeads = val;
      }
    });
  }

  static const ll.LatLng _initialCenter = ll.LatLng(25.2048, 55.2708);

  @override
  void dispose() {
    _keywordCtrl.dispose();
    _locationCtrl.dispose();
    _maxLeadsCtrl.dispose();
    _mapController.dispose();
    super.dispose();
  }

  Future<void> _huntLeads() async {
    final keyword = _keywordCtrl.text.trim();
    final locationName = _locationCtrl.text.trim();
    if (keyword.isEmpty) {
      return;
    }

    setState(() {
      _isSearching = true;
      _hasSearched = true;
      _leads = [];
      _markers.clear();
    });

    try {
      // 1. Geocoding via Photon (CORS-friendly Nominatim mirror)
      double searchLat = 25.2048;
      double searchLng = 55.2708;

      if (locationName.isNotEmpty) {
        // Photon is more reliable and CORS-open for web apps
        final geoUrl = Uri.parse(
            'https://photon.komoot.io/api/?q=${Uri.encodeComponent(locationName)}&limit=1');

        final geoRes =
            await http.get(geoUrl).timeout(const Duration(seconds: 15));

        if (geoRes.statusCode == 200) {
          final data = json.decode(geoRes.body);
          final List features = data['features'] ?? [];
          if (features.isNotEmpty) {
            final coords = features[0]['geometry']['coordinates'];
            // Photon returns [lng, lat]
            searchLng = coords[0].toDouble();
            searchLat = coords[1].toDouble();
          }
        }
      }

      // 2. Build Optimized Overpass Query
      final smartTag = _categoryTags[keyword];
      final filter =
          smartTag != null ? '["$smartTag"]' : '["name"~"$keyword",i]';

      // Radius: 15000m (15km) for extreme "hunter" net
      final overpassQuery = '''
[out:json][timeout:90];
(
  nwr$filter(around:15000,$searchLat,$searchLng);
);
out center;
''';

      // 3. Failover Loop across mirrors
      bool success = false;
      String? lastError;

      for (final mirror in _overpassMirrors) {
        try {
          final response = await http.post(
            Uri.parse(mirror),
            body: {'data': overpassQuery},
          ).timeout(const Duration(seconds: 45));

          if (response.statusCode == 200) {
            final data = json.decode(response.body);
            final List elements = data['elements'] ?? [];
            _processElements(elements, searchLat, searchLng);
            success = true;
            break;
          } else {
            lastError = 'Server $mirror returned ${response.statusCode}';
            continue;
          }
        } catch (e) {
          lastError = 'Mirror $mirror failed: $e';
          continue;
        }
      }

      if (!success) {
        throw Exception(lastError ??
            'All lead mirrors are currently busy. Please try again in a moment. (Overpass API Error)');
      }
    } catch (e) {
      debugPrint('Search Error: $e'); // Added for debugging
      if (mounted) {
        String message = e.toString();
        if (message.contains('Timeout')) {
          message =
              'Search is taking too long. This area might be too dense, or the Overpass servers are currently overloaded.';
        } else if (message.contains('Mirror')) {
          message =
              'Network Error: Unable to reach any data mirrors. Please check your internet.';
        } else {
          message = 'Search failed: $message';
        }
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(message),
            backgroundColor: AppTheme.danger,
            duration: const Duration(seconds: 5),
            action: SnackBarAction(
                label: 'Retry', onPressed: _huntLeads, textColor: Colors.white),
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isSearching = false);
      }
    }
  }

  void _processElements(List elements, double centerLat, double centerLng) {
    final List<Map<String, dynamic>> realLeads = [];
    for (var element in elements) {
      if (realLeads.length >= _maxLeads) {
        break;
      }

      final tags = element['tags'] ?? {};
      final lat = (element['lat'] ?? element['center']?['lat'])?.toDouble();
      final lng = (element['lon'] ?? element['center']?['lon'])?.toDouble();

      if (lat != null && lng != null) {
        final name = tags['name'] ??
            tags['brand'] ??
            tags['operator'] ??
            'Unknown Business';
        final business = tags['amenity'] ??
            tags['shop'] ??
            tags['office'] ??
            tags['leisure'] ??
            tags['tourism'] ??
            tags['craft'] ??
            'Business';

        realLeads.add({
          'name': name,
          'email': tags['email'] ?? tags['contact:email'] ?? 'n/a',
          'phone': tags['phone'] ??
              tags['contact:phone'] ??
              tags['phone:office'] ??
              'n/a',
          'website': tags['website'] ??
              tags['contact:website'] ??
              tags['url'] ??
              'n/a',
          'instagram': tags['contact:instagram'] ?? tags['instagram'] ?? 'n/a',
          'facebook': tags['contact:facebook'] ?? tags['facebook'] ?? 'n/a',
          'business': business.toString().replaceAll('_', ' ').toUpperCase(),
          'lat': lat,
          'lng': lng,
          'address': tags['addr:full'] ??
              '${tags['addr:street'] ?? ""}, ${tags['addr:city'] ?? ""}'.trim(),
        });
      }
    }

    setState(() {
      _leads = realLeads;

      // Update Markers
      _markers.clear();
      for (var lead in _leads) {
        _markers.add(
          Marker(
            point: ll.LatLng(lead['lat'], lead['lng']),
            width: 40,
            height: 40,
            child: const Icon(
              Icons.location_on,
              color: Colors.red,
              size: 30,
            ),
          ),
        );
      }
    });

    // Focus map on the new location or first lead
    if (_leads.isNotEmpty) {
      _mapController.move(ll.LatLng(_leads[0]['lat'], _leads[0]['lng']), 14);
    } else {
      _mapController.move(ll.LatLng(centerLat, centerLng), 13);
    }
  }

  Future<void> _launchSearch(String name, String location) async {
    final city = location.split(',').first.trim();
    final query =
        Uri.encodeComponent('$name $city contact details email phone number');
    final url = Uri.parse('https://www.google.com/search?q=$query');
    if (await canLaunchUrl(url)) {
      await launchUrl(url);
    }
  }

  Future<void> _addToContacts(
      Map<String, dynamic> lead, String platform) async {
    try {
      if (platform == 'email') {
        await ref.read(emailContactsNotifierProvider.notifier).addContact(
              name: lead['name'],
              email: lead['email'],
              category: 'lead',
              businessName: lead['business'],
            );
      } else if (platform == 'whatsapp') {
        await ref
            .read(whatsappContactsNotifierProvider.notifier)
            .addContact(WhatsAppContact(
              id: '',
              name: lead['name'],
              phone: lead['phone'],
              category: 'lead',
              createdAt: DateTime.now(),
            ));
      } else if (platform == 'instagram') {
        final username = lead['instagram'] != 'n/a'
            ? lead['instagram']
            : lead['name'].toString().toLowerCase().replaceAll(' ', '.');
        await ref
            .read(instagramContactsNotifierProvider.notifier)
            .addContact(InstagramContact(
              id: '',
              username: username,
              name: lead['name'],
              category: 'lead',
              createdAt: DateTime.now(),
            ));
      }

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
              content:
                  Text('Added ${lead['name']} to ${platform.toUpperCase()}')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to add contact: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.darkBg,
      body: Column(
        children: [
          _buildHeader(),
          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(vertical: 24),
              child: Column(
                children: [
                  _buildSearchForm(),
                  const SizedBox(height: 24),
                  Container(
                    margin: const EdgeInsets.symmetric(horizontal: 24),
                    height: 350,
                    width: double.infinity,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: AppTheme.darkBorder),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withAlpha(51),
                          blurRadius: 10,
                          offset: const Offset(0, 5),
                        ),
                      ],
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: FlutterMap(
                      mapController: _mapController,
                      options: const MapOptions(
                        initialCenter: _initialCenter,
                        initialZoom: 12,
                      ),
                      children: [
                        TileLayer(
                          urlTemplate:
                              'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                          userAgentPackageName: 'com.muhammadd-01.automation',
                          tileProvider: CancellableNetworkTileProvider(),
                        ),
                        MarkerLayer(markers: _markers),
                      ],
                    ),
                  ),
                  const SizedBox(height: 24),
                  _buildResults(),
                  const SizedBox(height: 24),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHeader() {
    return Container(
      padding: const EdgeInsets.fromLTRB(24, 24, 24, 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Lead Hunter',
            style: GoogleFonts.inter(
              fontSize: 26,
              fontWeight: FontWeight.bold,
              color: AppTheme.darkText,
            ),
          ),
          Text(
            'Discover new business opportunities with smart internet extraction',
            style: GoogleFonts.inter(
              fontSize: 14,
              color: AppTheme.darkTextSecondary,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSearchForm() {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 24),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.darkCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.darkBorder),
      ),
      child: LayoutBuilder(builder: (context, constraints) {
        final bool isSmall = constraints.maxWidth < 600;

        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (isSmall) ...[
              _buildKeywordField(),
              const SizedBox(height: 12),
              _buildLocationField(),
            ] else
              Row(
                children: [
                  Expanded(child: _buildKeywordField()),
                  const SizedBox(width: 16),
                  Expanded(child: _buildLocationField()),
                ],
              ),
            const SizedBox(height: 16),
            Wrap(
              spacing: 16,
              runSpacing: 16,
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'Max Leads:',
                      style: TextStyle(
                          color: AppTheme.darkTextSecondary, fontSize: 13),
                    ),
                    const SizedBox(width: 12),
                    SizedBox(
                      width: 80,
                      child: TextField(
                        controller: _maxLeadsCtrl,
                        keyboardType: TextInputType.number,
                        style: const TextStyle(
                            color: AppTheme.darkText, fontSize: 13),
                        decoration: const InputDecoration(
                          hintText: 'e.g. 10',
                          isDense: true,
                          contentPadding:
                              EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                        ),
                      ),
                    ),
                  ],
                ),
                ElevatedButton.icon(
                  onPressed: _isSearching ? null : _huntLeads,
                  icon: _isSearching
                      ? const SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(strokeWidth: 2))
                      : const Icon(Icons.bolt_rounded, size: 18),
                  label: Text(_isSearching ? 'Hunting...' : 'Hunt Leads'),
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 24, vertical: 12),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10),
                    ),
                  ),
                ),
              ],
            ),
          ],
        );
      }),
    );
  }

  Widget _buildKeywordField() {
    return Autocomplete<String>(
      optionsBuilder: (TextEditingValue textEditingValue) {
        if (textEditingValue.text.isEmpty) {
          return const Iterable<String>.empty();
        }
        return _commonCategories.where((String option) =>
            option.toLowerCase().contains(textEditingValue.text.toLowerCase()));
      },
      onSelected: (String selection) => _keywordCtrl.text = selection,
      fieldViewBuilder: (context, controller, focusNode, onFieldSubmitted) {
        if (controller.text != _keywordCtrl.text) {
          controller.text = _keywordCtrl.text;
        }
        controller.addListener(() => _keywordCtrl.text = controller.text);
        return TextField(
          controller: controller,
          focusNode: focusNode,
          style: const TextStyle(color: AppTheme.darkText, fontSize: 14),
          decoration: const InputDecoration(
            labelText: 'Business Category',
            hintText: 'e.g. Restaurants',
            prefixIcon: Icon(Icons.search_rounded, size: 20),
            isDense: true,
          ),
        );
      },
    );
  }

  Widget _buildLocationField() {
    return Autocomplete<String>(
      optionsBuilder: (TextEditingValue textEditingValue) {
        if (textEditingValue.text.isEmpty) {
          return const Iterable<String>.empty();
        }
        final cities = [
          'Dubai, UAE',
          'New York, USA',
          'London, UK',
          'Lahore, Pakistan',
          'Karachi, Pakistan',
          'Islamabad, Pakistan'
        ];
        return cities.where((String option) =>
            option.toLowerCase().contains(textEditingValue.text.toLowerCase()));
      },
      onSelected: (String selection) => _locationCtrl.text = selection,
      fieldViewBuilder: (context, controller, focusNode, onFieldSubmitted) {
        if (controller.text != _locationCtrl.text) {
          controller.text = _locationCtrl.text;
        }
        controller.addListener(() => _locationCtrl.text = controller.text);
        return TextField(
          controller: controller,
          focusNode: focusNode,
          style: const TextStyle(color: AppTheme.darkText, fontSize: 14),
          decoration: const InputDecoration(
            labelText: 'Location',
            hintText: 'e.g. Dubai, London',
            prefixIcon: Icon(Icons.location_on_rounded, size: 20),
            isDense: true,
          ),
        );
      },
    );
  }

  Widget _buildResults() {
    if (_leads.isEmpty && !_isSearching) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.radar_rounded,
                size: 64, color: AppTheme.darkTextSecondary.withAlpha(51)),
            const SizedBox(height: 16),
            Text(
              _hasSearched
                  ? 'No leads found in this area'
                  : 'Enter keywords to find leads',
              style: TextStyle(color: AppTheme.darkTextSecondary),
            ),
          ],
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (_leads.isNotEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 8),
            child: Text(
              '${_leads.length} Leads Found',
              style: GoogleFonts.inter(
                fontSize: 16,
                fontWeight: FontWeight.bold,
                color: AppTheme.primary,
              ),
            ),
          ),
        ListView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          padding: const EdgeInsets.symmetric(horizontal: 24),
          itemCount: _leads.length,
          itemBuilder: (ctx, i) {
            final lead = _leads[i];
            return _buildLeadCard(lead);
          },
        ),
      ],
    );
  }

  Widget _buildLeadCard(Map<String, dynamic> lead) {
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.darkCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.darkBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      lead['name'],
                      style: GoogleFonts.inter(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                        color: AppTheme.darkText,
                      ),
                    ),
                    Text(
                      lead['business'],
                      style: TextStyle(
                          fontSize: 12,
                          color: AppTheme.primary,
                          fontWeight: FontWeight.w500),
                    ),
                  ],
                ),
              ),
              IconButton(
                icon: const Icon(Icons.location_searching_rounded,
                    size: 20, color: AppTheme.primary),
                onPressed: () {
                  _mapController.move(
                    ll.LatLng(lead['lat'], lead['lng']),
                    16,
                  );
                },
              ),
            ],
          ),
          const SizedBox(height: 16),
          _buildInfoGrid(lead),
          const Divider(height: 32, color: AppTheme.darkBorder),
          Row(
            children: [
              Expanded(
                child: _PlatformAddButton(
                  icon: Icons.email_outlined,
                  color: AppTheme.primary,
                  onTap: () => _addToContacts(lead, 'email'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _PlatformAddButton(
                  icon: Icons.message_outlined,
                  color: AppTheme.secondary,
                  onTap: () => _addToContacts(lead, 'whatsapp'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _PlatformAddButton(
                  icon: Icons.photo_camera_outlined,
                  color: const Color(0xFFE1306C),
                  onTap: () => _addToContacts(lead, 'instagram'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _PlatformAddButton(
                  icon: Icons.manage_search_rounded,
                  color: Colors.blueGrey,
                  onTap: () => _launchSearch(lead['name'], _locationCtrl.text),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildInfoGrid(Map<String, dynamic> lead) {
    return GridView.count(
      crossAxisCount: 2,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      childAspectRatio: 3.5,
      mainAxisSpacing: 8,
      crossAxisSpacing: 8,
      children: [
        _buildInfoItem(Icons.phone_rounded, lead['phone']),
        _buildInfoItem(Icons.language_rounded, lead['website']),
        _buildInfoItem(Icons.email_rounded, lead['email']),
        _buildInfoItem(
            Icons.share_rounded,
            lead['instagram'] != 'n/a'
                ? 'Instagram'
                : lead['facebook'] != 'n/a'
                    ? 'Facebook'
                    : 'n/a'),
      ],
    );
  }

  Widget _buildInfoItem(IconData icon, String value) {
    final bool isMissing = value == 'n/a' || value.isEmpty;
    return Row(
      children: [
        Icon(icon,
            size: 14,
            color: isMissing
                ? AppTheme.darkTextSecondary.withAlpha(100)
                : AppTheme.primary),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            value,
            style: GoogleFonts.inter(
              fontSize: 12,
              color: isMissing
                  ? AppTheme.darkTextSecondary.withAlpha(100)
                  : AppTheme.darkText,
              fontStyle: isMissing ? FontStyle.italic : FontStyle.normal,
            ),
            overflow: TextOverflow.ellipsis,
          ),
        ),
      ],
    );
  }
}

class _PlatformAddButton extends StatelessWidget {
  final IconData icon;
  final Color color;
  final VoidCallback onTap;

  const _PlatformAddButton({
    required this.icon,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(10),
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 10),
        decoration: BoxDecoration(
          color: color.withAlpha(26),
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: color.withAlpha(77)),
        ),
        child: Icon(icon, color: color, size: 18),
      ),
    );
  }
}
