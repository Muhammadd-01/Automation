import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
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
  bool _isSearching = false;
  List<Map<String, dynamic>> _leads = [];

  Future<void> _huntLeads() async {
    if (_keywordCtrl.text.isEmpty) return;
    setState(() => _isSearching = true);

    // Simulate lead hunting (Google Maps / Social Media Scraping)
    await Future.delayed(const Duration(seconds: 2));

    setState(() {
      _leads = [
        {
          'name': 'Nexovate Digital Client',
          'email': 'contact@client.com',
          'phone': '+923128538773',
          'instagram': '@nexovate.digital',
          'business': 'Real Estate Agency',
        },
        {
          'name': 'Tech Solutions',
          'email': 'info@techsol.com',
          'phone': '+1234567890',
          'instagram': '@techsol_io',
          'business': 'Software House',
        },
        {
          'name': 'Modern Cafe',
          'email': 'hello@moderncafe.com',
          'phone': '+923000000000',
          'instagram': '@modern.cafe',
          'business': 'Restaurant',
        },
      ];
      _isSearching = false;
    });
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
              status: 'active',
              followUpCount: 0,
              inRetryLoop: false,
              createdAt: DateTime.now(),
            ));
      } else if (platform == 'instagram') {
        await ref
            .read(instagramContactsNotifierProvider.notifier)
            .addContact(InstagramContact(
              id: '',
              username: lead['instagram'],
              name: lead['name'],
              category: 'lead',
              status: 'active',
              followUpCount: 0,
              inRetryLoop: false,
              createdAt: DateTime.now(),
            ));
      }

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
              content: Text('✅ Added ${lead['name']} to $platform contacts')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('❌ Error: $e')));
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
          _buildSearchForm(),
          Expanded(child: _buildResults()),
        ],
      ),
    );
  }

  Widget _buildHeader() {
    return Container(
      padding: const EdgeInsets.all(24),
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
            'Discover new business opportunities automatically',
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
      child: Row(
        children: [
          Expanded(
            child: TextField(
              controller: _keywordCtrl,
              style: const TextStyle(color: AppTheme.darkText),
              decoration: const InputDecoration(
                labelText: 'Keyword',
                hintText: 'e.g. Restaurants, Software Houses',
                prefixIcon: Icon(Icons.search_rounded),
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: TextField(
              controller: _locationCtrl,
              style: const TextStyle(color: AppTheme.darkText),
              decoration: const InputDecoration(
                labelText: 'Location (Optional)',
                hintText: 'e.g. Dubai, New York',
                prefixIcon: Icon(Icons.location_on_rounded),
              ),
            ),
          ),
          const SizedBox(width: 16),
          ElevatedButton.icon(
            onPressed: _isSearching ? null : _huntLeads,
            icon: _isSearching
                ? const SizedBox(
                    width: 16,
                    height: 16,
                    child: CircularProgressIndicator(strokeWidth: 2))
                : const Icon(Icons.bolt_rounded),
            label: Text(_isSearching ? 'Hunting...' : 'Hunt Leads'),
            style: ElevatedButton.styleFrom(
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 18),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildResults() {
    if (_leads.isEmpty && !_isSearching) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.radar_rounded,
                size: 64, color: AppTheme.darkTextSecondary.withOpacity(0.2)),
            const SizedBox(height: 16),
            Text(
              'Enter keywords to find leads',
              style: TextStyle(color: AppTheme.darkTextSecondary),
            ),
          ],
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.all(24),
      itemCount: _leads.length,
      itemBuilder: (ctx, i) {
        final lead = _leads[i];
        return Container(
          margin: const EdgeInsets.only(bottom: 12),
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: AppTheme.darkCard,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: AppTheme.darkBorder),
          ),
          child: Row(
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
                    const SizedBox(height: 4),
                    Text(
                      '${lead['business']} · ${lead['email']}',
                      style: TextStyle(
                          fontSize: 12, color: AppTheme.darkTextSecondary),
                    ),
                    Text(
                      '${lead['phone']} · ${lead['instagram']}',
                      style: TextStyle(
                          fontSize: 12, color: AppTheme.darkTextSecondary),
                    ),
                  ],
                ),
              ),
              Column(
                children: [
                  Text(
                    'Add to:',
                    style: TextStyle(
                        fontSize: 10, color: AppTheme.darkTextSecondary),
                  ),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      _PlatformAddButton(
                        icon: Icons.email_outlined,
                        color: AppTheme.primary,
                        onTap: () => _addToContacts(lead, 'email'),
                      ),
                      const SizedBox(width: 8),
                      _PlatformAddButton(
                        icon: Icons.message_outlined,
                        color: AppTheme.secondary,
                        onTap: () => _addToContacts(lead, 'whatsapp'),
                      ),
                      const SizedBox(width: 8),
                      _PlatformAddButton(
                        icon: Icons.photo_camera_outlined,
                        color: const Color(0xFFE1306C),
                        onTap: () => _addToContacts(lead, 'instagram'),
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
        );
      },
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
      borderRadius: BorderRadius.circular(8),
      child: Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: color.withOpacity(0.1),
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: color.withOpacity(0.3)),
        ),
        child: Icon(icon, color: color, size: 18),
      ),
    );
  }
}
