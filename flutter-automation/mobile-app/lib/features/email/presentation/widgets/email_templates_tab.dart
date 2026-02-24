import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import '../../providers/email_providers.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../shared/widgets/hub_widgets.dart';

const _emailColor = Color(0xFF6366F1);

class EmailTemplatesTab extends ConsumerStatefulWidget {
  const EmailTemplatesTab({super.key});

  @override
  ConsumerState<EmailTemplatesTab> createState() => _EmailTemplatesTabState();
}

class _EmailTemplatesTabState extends ConsumerState<EmailTemplatesTab> {
  final _db = FirebaseFirestore.instance;
  bool _showForm = false;
  String? _editId;

  @override
  void initState() {
    super.initState();
    _checkAndSeed();
  }

  Future<void> _checkAndSeed() async {
    final templatesSnap =
        await _db.collection('email_templates').limit(1).get();
    if (templatesSnap.docs.isEmpty) {
      try {
        final batch = _db.batch();
        final defaultTemplates = [
          {
            'title': 'Project Strategy Call',
            'subject': 'Next Steps for your Digital Growth',
            'content':
                '<p>Hi {name},</p><p>Great connecting with you today...</p>',
            'category': 'digital_marketing'
          },
          {
            'title': 'SEO Audit Results',
            'subject': 'Your SEO Audit Report',
            'content':
                '<p>Hello {name},</p><p>I have completed the SEO audit...</p>',
            'category': 'seo'
          }
        ];

        for (var t in defaultTemplates) {
          final doc = _db.collection('email_templates').doc();
          batch.set(doc, {
            ...t,
            'channel': 'email',
            'createdAt': Timestamp.now(),
            'updatedAt': Timestamp.now(),
          });
        }
        await batch.commit();
      } finally {}
    }
  }

  // Form controllers
  final _titleCtrl = TextEditingController();
  final _subjectCtrl = TextEditingController();
  final _contentCtrl = TextEditingController();
  String _category = 'software_development';

  void _resetForm() {
    _editId = null;
    _titleCtrl.clear();
    _subjectCtrl.clear();
    _contentCtrl.clear();
    _category = 'software_development';
  }

  void _startEdit(Map<String, dynamic> t) {
    setState(() {
      _editId = t['id'];
      _titleCtrl.text = t['title'] ?? '';
      _subjectCtrl.text = t['subject'] ?? '';
      _contentCtrl.text = t['content'] ?? '';
      _category = t['category'] ?? 'software_development';
      _showForm = true;
    });
  }

  Future<void> _save() async {
    if (_titleCtrl.text.isEmpty || _subjectCtrl.text.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Title and Subject are required')));
      return;
    }
    final data = {
      'title': _titleCtrl.text,
      'subject': _subjectCtrl.text,
      'content': _contentCtrl.text,
      'category': _category,
      'channel': 'email',
      'updatedAt': Timestamp.now(),
      'createdAt': Timestamp.now(),
    };
    if (_editId != null) {
      await _db.collection('email_templates').doc(_editId).update(data);
    } else {
      await _db.collection('email_templates').add(data);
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
    final templatesAsync = ref.watch(emailTemplatesStreamProvider);
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(24),
          child: HubSectionHeader(
            icon: Icons.description_rounded,
            color: _emailColor,
            title: 'Email Templates',
            subtitle: 'Supports {name}, {email}, {businessName}',
            action: ElevatedButton.icon(
              icon: const Icon(Icons.add_rounded, size: 15),
              label: const Text('New Template'),
              style: ElevatedButton.styleFrom(
                  backgroundColor: _emailColor,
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
              border: Border.all(color: _emailColor.withAlpha(77)),
            ),
            child: Column(
              children: [
                HubField(
                    label: 'Template Title',
                    ctrl: _titleCtrl,
                    hint: 'e.g. Welcome Email'),
                const SizedBox(height: 12),
                HubField(
                    label: 'Email Subject',
                    ctrl: _subjectCtrl,
                    hint: 'e.g. Welcome to {businessName}!'),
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
                  label: 'HTML Content',
                  ctrl: _contentCtrl,
                  hint: '<p>Hi {name}, ...</p>',
                  maxLines: 8,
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
                          backgroundColor: _emailColor,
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
          child: templatesAsync.when(
            data: (list) {
              if (list.isEmpty) {
                return const Center(
                  child: Text('No templates yet.',
                      style: TextStyle(color: AppTheme.darkTextSecondary)),
                );
              }
              return ListView.builder(
                padding: const EdgeInsets.symmetric(horizontal: 24),
                itemCount: list.length,
                itemBuilder: (ctx, i) {
                  final t = list[i];
                  return Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppTheme.darkCard,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: AppTheme.darkBorder),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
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
                                  t['category']?.toString().toUpperCase() ?? '',
                                  style: const TextStyle(
                                      fontSize: 10,
                                      color: _emailColor,
                                      fontWeight: FontWeight.w600)),
                            ],
                          ),
                        ),
                        Row(
                          children: [
                            IconButton(
                              icon: const Icon(Icons.edit_rounded,
                                  size: 18, color: AppTheme.darkTextSecondary),
                              onPressed: () => _startEdit(t),
                            ),
                            IconButton(
                              icon: const Icon(Icons.delete_rounded,
                                  size: 18, color: AppTheme.danger),
                              onPressed: () => _db
                                  .collection('email_templates')
                                  .doc(t['id'])
                                  .delete(),
                            ),
                          ],
                        ),
                      ],
                    ),
                  );
                },
              );
            },
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (e, _) => Center(child: Text('Error: $e')),
          ),
        ),
      ],
    );
  }
}
