import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import '../../../core/theme/app_theme.dart';
import '../../../shared/providers/app_models.dart';

class EmailTemplatesScreen extends StatelessWidget {
  const EmailTemplatesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return _TemplateScreen(
      collection: 'email_templates',
      title: 'Email Templates',
      subtitle: 'HTML email templates with dynamic placeholders',
      accentColor: AppTheme.primary,
      icon: Icons.email_rounded,
      hasSubject: true,
    );
  }
}

class WhatsAppTemplatesScreen extends StatelessWidget {
  const WhatsAppTemplatesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return _TemplateScreen(
      collection: 'whatsapp_templates',
      title: 'WhatsApp Templates',
      subtitle: 'Message templates for WhatsApp outreach',
      accentColor: AppTheme.secondary,
      icon: Icons.message_rounded,
      hasSubject: false,
    );
  }
}

class InstagramTemplatesScreen extends StatelessWidget {
  const InstagramTemplatesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return _TemplateScreen(
      collection: 'instagram_templates',
      title: 'Instagram Templates',
      subtitle: 'DM templates for Instagram automation',
      accentColor: const Color(0xFFE1306C),
      icon: Icons.photo_camera_rounded,
      hasSubject: false,
    );
  }
}

class _TemplateScreen extends ConsumerStatefulWidget {
  final String collection;
  final String title;
  final String subtitle;
  final Color accentColor;
  final IconData icon;
  final bool hasSubject;

  const _TemplateScreen({
    required this.collection,
    required this.title,
    required this.subtitle,
    required this.accentColor,
    required this.icon,
    required this.hasSubject,
  });

  @override
  ConsumerState<_TemplateScreen> createState() => _TemplateScreenState();
}

class _TemplateScreenState extends ConsumerState<_TemplateScreen> {
  bool _showForm = false;
  String? _editId;
  final _titleCtrl = TextEditingController();
  final _subjectCtrl = TextEditingController();
  final _contentCtrl = TextEditingController();
  final _categoryCtrl = TextEditingController(text: 'general');
  final _db = FirebaseFirestore.instance;

  Stream<List<TemplateModel>> get _stream => _db
      .collection(widget.collection)
      .orderBy('createdAt', descending: true)
      .snapshots()
      .map((s) => s.docs.map(TemplateModel.fromFirestore).toList());

  void _openForm([TemplateModel? t]) {
    _editId = t?.id;
    _titleCtrl.text = t?.title ?? '';
    _subjectCtrl.text = t?.subject ?? '';
    _contentCtrl.text = t?.content ?? '';
    _categoryCtrl.text = t?.category ?? 'general';
    setState(() => _showForm = true);
  }

  Future<void> _save() async {
    final data = {
      'title': _titleCtrl.text.trim(),
      'content': _contentCtrl.text.trim(),
      'subject': widget.hasSubject ? _subjectCtrl.text.trim() : null,
      'category': _categoryCtrl.text.trim(),
      'active': true,
      'createdAt': Timestamp.now(),
    };
    if (_editId != null) {
      await _db.collection(widget.collection).doc(_editId).update(data);
    } else {
      await _db.collection(widget.collection).add(data);
    }
    setState(() => _showForm = false);
    if (mounted)
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('✅ Template saved')));
  }

  Future<void> _delete(String id) async {
    await _db.collection(widget.collection).doc(id).delete();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.darkBg,
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(24),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        widget.title,
                        style: GoogleFonts.inter(
                          fontSize: 22,
                          fontWeight: FontWeight.bold,
                          color: AppTheme.darkText,
                        ),
                      ),
                      Text(
                        widget.subtitle,
                        style: GoogleFonts.inter(
                          fontSize: 13,
                          color: AppTheme.darkTextSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 16),
                ElevatedButton.icon(
                  icon: const Icon(Icons.add_rounded, size: 16),
                  label: const Text('New Template'),
                  onPressed: () => _openForm(),
                ),
              ],
            ),
          ),
          if (_showForm)
            Container(
              margin: const EdgeInsets.fromLTRB(24, 0, 24, 16),
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: AppTheme.darkCard,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: widget.accentColor.withOpacity(0.3)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    _editId == null ? 'New Template' : 'Edit Template',
                    style: GoogleFonts.inter(
                      fontSize: 14,
                      fontWeight: FontWeight.bold,
                      color: AppTheme.darkText,
                    ),
                  ),
                  const SizedBox(height: 16),
                  ConstrainedBox(
                    constraints: BoxConstraints(
                      maxHeight: MediaQuery.of(context).size.height * 0.6,
                    ),
                    child: SingleChildScrollView(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Expanded(
                                flex: 2,
                                child: TextField(
                                  controller: _titleCtrl,
                                  style:
                                      const TextStyle(color: AppTheme.darkText),
                                  decoration: const InputDecoration(
                                    labelText: 'Template Title *',
                                  ),
                                ),
                              ),
                              if (MediaQuery.of(context).size.width > 600) ...[
                                const SizedBox(width: 12),
                                if (widget.hasSubject)
                                  Expanded(
                                    flex: 2,
                                    child: TextField(
                                      controller: _subjectCtrl,
                                      style: const TextStyle(
                                        color: AppTheme.darkText,
                                      ),
                                      decoration: const InputDecoration(
                                        labelText: 'Email Subject',
                                      ),
                                    ),
                                  ),
                                const SizedBox(width: 12),
                                Expanded(
                                  flex: 1,
                                  child: TextField(
                                    controller: _categoryCtrl,
                                    style: const TextStyle(
                                      color: AppTheme.darkText,
                                    ),
                                    decoration: const InputDecoration(
                                      labelText: 'Category',
                                    ),
                                  ),
                                ),
                              ],
                            ],
                          ),
                          if (MediaQuery.of(context).size.width <= 600) ...[
                            const SizedBox(height: 12),
                            if (widget.hasSubject) ...[
                              TextField(
                                controller: _subjectCtrl,
                                style:
                                    const TextStyle(color: AppTheme.darkText),
                                decoration: const InputDecoration(
                                  labelText: 'Email Subject',
                                ),
                              ),
                              const SizedBox(height: 12),
                            ],
                            TextField(
                              controller: _categoryCtrl,
                              style: const TextStyle(color: AppTheme.darkText),
                              decoration: const InputDecoration(
                                labelText: 'Category',
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  // Placeholder hint
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppTheme.info.withOpacity(0.08),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: const Text(
                      '💡 Available placeholders: {name}, {email}, {businessName}, {category}',
                      style: TextStyle(fontSize: 12, color: AppTheme.info),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: _contentCtrl,
                    style: const TextStyle(color: AppTheme.darkText),
                    maxLines: 8,
                    decoration: InputDecoration(
                      labelText: widget.hasSubject
                          ? 'HTML Content'
                          : 'Message Content',
                      hintText: widget.hasSubject
                          ? '<p>Hello {name},</p>'
                          : 'Hi {name}, I wanted to reach out...',
                      alignLabelWithHint: true,
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: [
                      TextButton(
                        onPressed: () => setState(() => _showForm = false),
                        child: const Text('Cancel'),
                      ),
                      const SizedBox(width: 12),
                      ElevatedButton(
                        onPressed: _save,
                        child: const Text('Save Template'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          Expanded(
            child: StreamBuilder<List<TemplateModel>>(
              stream: _stream,
              builder: (ctx, snap) {
                if (snap.connectionState == ConnectionState.waiting) {
                  return const Center(child: CircularProgressIndicator());
                }
                final list = snap.data ?? [];
                if (list.isEmpty) {
                  return const Center(
                    child: Text(
                      'No templates yet',
                      style: TextStyle(color: AppTheme.darkTextSecondary),
                    ),
                  );
                }
                return ListView.builder(
                  padding: const EdgeInsets.symmetric(horizontal: 24),
                  itemCount: list.length,
                  itemBuilder: (ctx, i) => _buildCard(list[i]),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCard(TemplateModel t) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.darkCard,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppTheme.darkBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(widget.icon, color: widget.accentColor, size: 20),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      t.title,
                      style: GoogleFonts.inter(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: AppTheme.darkText,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    if (MediaQuery.of(context).size.width < 500)
                      Padding(
                        padding: const EdgeInsets.only(top: 4),
                        child: Row(
                          children: [
                            _Tag(t.category, widget.accentColor),
                            const SizedBox(width: 4),
                            _Tag(
                              t.active ? 'Active' : 'Inactive',
                              t.active ? AppTheme.secondary : AppTheme.danger,
                            ),
                          ],
                        ),
                      ),
                  ],
                ),
              ),
              if (MediaQuery.of(context).size.width >= 500) ...[
                _Tag(t.category, widget.accentColor),
                const SizedBox(width: 8),
                _Tag(
                  t.active ? 'Active' : 'Inactive',
                  t.active ? AppTheme.secondary : AppTheme.danger,
                ),
              ],
              const SizedBox(width: 4),
              IconButton(
                visualDensity: VisualDensity.compact,
                icon: const Icon(
                  Icons.edit_rounded,
                  size: 16,
                  color: AppTheme.darkTextSecondary,
                ),
                onPressed: () => _openForm(t),
              ),
              IconButton(
                visualDensity: VisualDensity.compact,
                icon: const Icon(
                  Icons.delete_rounded,
                  size: 16,
                  color: AppTheme.danger,
                ),
                onPressed: () => _delete(t.id),
              ),
            ],
          ),
          if (t.subject != null && t.subject!.isNotEmpty) ...[
            const SizedBox(height: 6),
            Text(
              'Subject: ${t.subject}',
              style: const TextStyle(
                fontSize: 12,
                color: AppTheme.darkTextSecondary,
              ),
            ),
          ],
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: AppTheme.darkBg,
              borderRadius: BorderRadius.circular(8),
            ),
            child: Text(
              t.content.length > 200
                  ? '${t.content.substring(0, 200)}...'
                  : t.content,
              style: const TextStyle(
                fontSize: 11,
                color: AppTheme.darkTextSecondary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Tag extends StatelessWidget {
  final String label;
  final Color color;
  const _Tag(this.label, this.color);

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(5),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          color: color,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}
