import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import '../../providers/instagram_providers.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../shared/widgets/hub_widgets.dart';

const _igColor = Color(0xFFE1306C);

class InstagramTemplatesTab extends ConsumerStatefulWidget {
  const InstagramTemplatesTab({super.key});

  @override
  ConsumerState<InstagramTemplatesTab> createState() =>
      _InstagramTemplatesTabState();
}

class _InstagramTemplatesTabState extends ConsumerState<InstagramTemplatesTab> {
  final _db = FirebaseFirestore.instance;
  bool _showForm = false;
  String? _editId;

  // Form controllers
  final _titleCtrl = TextEditingController();
  final _contentCtrl = TextEditingController();
  String _category = 'software_development';

  @override
  void initState() {
    super.initState();
    _checkAndSeed();
  }

  Future<void> _checkAndSeed() async {
    final snap = await _db.collection('instagram_templates').limit(1).get();
    if (snap.docs.isEmpty) {
      final batch = _db.batch();
      final defaults = [
        {
          'title': 'IG DM: Graphic Design',
          'content':
              'Hi {name}, I loved your recent post! Your brand {businessName} has such a unique vibe. If you ever need help with custom graphics or branding, I\'d love to chat!',
          'category': 'graphic_design'
        },
        {
          'title': 'Web Audit DM',
          'content':
              'Hey {name}, quick question: Have you considered updating the UI for {businessName}\'s landing page? I have some ideas that could really boost your conversions!',
          'category': 'web_development'
        },
        {
          'title': 'Shopify Specialist',
          'content':
              'Hi {name}, I help Shopify stores like {businessName} scale with custom theme optimizations. Are you open to a collaboration?',
          'category': 'shopify'
        }
      ];

      for (var t in defaults) {
        final doc = _db.collection('instagram_templates').doc();
        batch.set(doc, {
          ...t,
          'channel': 'instagram',
          'active': true,
          'createdAt': Timestamp.now(),
          'updatedAt': Timestamp.now(),
        });
      }
      await batch.commit();
    }
  }

  void _resetForm() {
    _editId = null;
    _titleCtrl.clear();
    _contentCtrl.clear();
    _category = 'software_development';
  }

  void _startEdit(Map<String, dynamic> t) {
    setState(() {
      _editId = t['id'];
      _titleCtrl.text = t['title'] ?? '';
      _contentCtrl.text = t['content'] ?? '';
      _category = t['category'] ?? 'software_development';
      _showForm = true;
    });
  }

  Future<void> _save() async {
    if (_titleCtrl.text.isEmpty || _contentCtrl.text.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Title and Message are required')));
      return;
    }
    final data = {
      'title': _titleCtrl.text.trim(),
      'content': _contentCtrl.text.trim(),
      'category': _category,
      'channel': 'instagram',
      'active': true,
      'updatedAt': Timestamp.now(),
      'createdAt': Timestamp.now(),
    };
    if (_editId != null) {
      await _db.collection('instagram_templates').doc(_editId).update(data);
    } else {
      await _db.collection('instagram_templates').add(data);
    }
    setState(() => _showForm = false);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('✅ Template saved'),
          backgroundColor: AppTheme.secondary));
    }
  }

  @override
  Widget build(BuildContext context) {
    final tplsAsync = ref.watch(instagramTemplatesStreamProvider);
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(24),
          child: HubSectionHeader(
            icon: Icons.camera_alt_rounded,
            color: _igColor,
            title: 'IG Templates',
            subtitle: 'Supports {name}, {businessName}, {category}',
            action: ElevatedButton.icon(
              icon: const Icon(Icons.add_rounded, size: 15),
              label: const Text('New Template'),
              style: ElevatedButton.styleFrom(
                  backgroundColor: _igColor,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8))),
              onPressed: () {
                _resetForm();
                setState(() => _showForm = true);
              },
            ),
          ),
        ),
        if (_showForm)
          Container(
            margin: const EdgeInsets.symmetric(horizontal: 24, vertical: 8),
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: AppTheme.darkCard,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: _igColor.withAlpha(77)),
            ),
            child: Column(
              children: [
                HubField(
                    label: 'Template Title',
                    ctrl: _titleCtrl,
                    hint: 'e.g. DM Outreach 1'),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  initialValue: _category,
                  dropdownColor: AppTheme.darkCard,
                  style:
                      const TextStyle(color: AppTheme.darkText, fontSize: 13),
                  decoration: const InputDecoration(labelText: 'Category'),
                  items: [
                    'software_development',
                    'web_development',
                    'mobile_app_development',
                    'graphic_design',
                    'ui_ux_design',
                    'seo',
                    'digital_marketing',
                    'shopify'
                  ]
                      .map((c) => DropdownMenuItem(
                          value: c,
                          child: Text(c.replaceAll('_', ' ').toUpperCase())))
                      .toList(),
                  onChanged: (v) => setState(() => _category = v!),
                ),
                const SizedBox(height: 12),
                HubField(
                  label: 'Message',
                  ctrl: _contentCtrl,
                  hint: 'Hi {name}, ...',
                  maxLines: 6,
                ),
                const SizedBox(height: 20),
                Row(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    TextButton(
                        onPressed: () => setState(() => _showForm = false),
                        child: const Text('Cancel')),
                    const SizedBox(width: 12),
                    ElevatedButton(
                      onPressed: _save,
                      style: ElevatedButton.styleFrom(
                          backgroundColor: _igColor,
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(8))),
                      child: Text(_editId == null ? 'Create' : 'Save Changes'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        Expanded(
          child: tplsAsync.when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (e, _) => Center(
                child:
                    Text('$e', style: const TextStyle(color: AppTheme.danger))),
            data: (tpls) {
              if (tpls.isEmpty) {
                return const Center(
                    child: Text('No templates yet',
                        style: TextStyle(color: AppTheme.darkTextSecondary)));
              }
              return ListView.builder(
                padding: const EdgeInsets.symmetric(horizontal: 24),
                itemCount: tpls.length,
                itemBuilder: (ctx, i) {
                  final t = tpls[i];
                  return Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppTheme.darkCard,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: AppTheme.darkBorder),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(Icons.camera_alt_rounded,
                                color: _igColor, size: 18),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(t['title'] ?? 'Untitled',
                                      style: GoogleFonts.inter(
                                          fontWeight: FontWeight.bold,
                                          color: AppTheme.darkText,
                                          fontSize: 14)),
                                  Text(
                                      t['category']?.toString().toUpperCase() ??
                                          '',
                                      style: const TextStyle(
                                          fontSize: 10,
                                          color: _igColor,
                                          fontWeight: FontWeight.w600)),
                                ],
                              ),
                            ),
                            IconButton(
                              icon: const Icon(Icons.edit_rounded,
                                  size: 16, color: AppTheme.darkTextSecondary),
                              onPressed: () => _startEdit(t),
                            ),
                            IconButton(
                              icon: const Icon(Icons.delete_rounded,
                                  size: 16, color: AppTheme.danger),
                              onPressed: () => _db
                                  .collection('instagram_templates')
                                  .doc(t['id'])
                                  .delete(),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                              color: AppTheme.darkBg,
                              borderRadius: BorderRadius.circular(8)),
                          child: Text(t['content'] ?? '',
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                  fontSize: 12,
                                  color: AppTheme.darkTextSecondary)),
                        ),
                      ],
                    ),
                  );
                },
              );
            },
          ),
        ),
      ],
    );
  }
}
