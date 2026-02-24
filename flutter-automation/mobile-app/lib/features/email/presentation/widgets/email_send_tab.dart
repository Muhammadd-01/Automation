import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/file_utils.dart';
import '../../../../shared/widgets/hub_widgets.dart';
import '../../providers/email_providers.dart';

const _emailColor = Color(0xFF6366F1);

class EmailSendTab extends ConsumerStatefulWidget {
  const EmailSendTab({super.key});

  @override
  ConsumerState<EmailSendTab> createState() => _EmailSendTabState();
}

class _EmailSendTabState extends ConsumerState<EmailSendTab> {
  // single send form
  final _toCtrl = TextEditingController();
  final _subjectCtrl = TextEditingController();
  final _contentCtrl = TextEditingController();
  String? _selectedTemplateId;

  bool _sending = false;

  // add contact form
  bool _showContactForm = false;
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _bizCtrl = TextEditingController();
  final _catCtrl = TextEditingController(text: 'general');

  Future<String?> _getToken() async =>
      FirebaseAuth.instance.currentUser?.getIdToken();

  Future<String> _getBackendUrl() async {
    final doc = await FirebaseFirestore.instance
        .collection('settings')
        .doc('system')
        .get();
    return (doc.data()?['backendUrl'] ?? 'https://your-backend.onrender.com')
        .toString()
        .replaceAll(RegExp(r'/$'), '');
  }

  Future<void> _addContact() async {
    if (_emailCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('Email is required')));
      return;
    }
    await FirebaseFirestore.instance.collection('contacts').add({
      'name': _nameCtrl.text.trim().isEmpty ? 'There' : _nameCtrl.text.trim(),
      'email': _emailCtrl.text.trim(),
      'businessName': _bizCtrl.text.trim(),
      'category': _catCtrl.text.trim(),
      'status': 'active',
      'followUpCount': 0,
      'inRetryLoop': false,
      'replyReceived': false,
      'history': [],
      'createdAt': Timestamp.now(),
    });
    _nameCtrl.clear();
    _emailCtrl.clear();
    _bizCtrl.clear();
    _catCtrl.text = 'general';
    setState(() => _showContactForm = false);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('✅ Contact added'),
          backgroundColor: AppTheme.secondary));
    }
  }

  Future<void> _sendSingle() async {
    if (_toCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('Recipient is required')));
      return;
    }
    setState(() => _sending = true);
    try {
      final token = await _getToken();
      final baseUrl = await _getBackendUrl();
      final res = await http.post(
        Uri.parse('$baseUrl/api/email/send-single'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'to': _toCtrl.text.trim(),
          if (_selectedTemplateId != null) 'templateId': _selectedTemplateId,
          if (_selectedTemplateId == null) ...{
            'subject': _subjectCtrl.text.trim(),
            'content': _contentCtrl.text.trim(),
          },
        }),
      );
      if (!mounted) return;
      if (res.statusCode == 200 || res.statusCode == 201) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
            content: Text('✅ Email sent!'),
            backgroundColor: AppTheme.secondary));
        _toCtrl.clear();
        _subjectCtrl.clear();
        _contentCtrl.clear();
        setState(() => _selectedTemplateId = null);
      } else {
        String errorMsg = 'Unknown error';
        try {
          final data = jsonDecode(res.body);
          errorMsg = data['error'] ?? res.body;
        } catch (_) {
          // If body is HTML or not JSON
          if (res.body.contains('<!DOCTYPE html>')) {
            errorMsg =
                'Server Error (HTML returned). Check your backend URL or Render status.';
          } else {
            errorMsg =
                'Server returned status ${res.statusCode}: ${res.body.length > 100 ? res.body.substring(0, 100) + '...' : res.body}';
          }
        }
        throw Exception(errorMsg);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('❌ $e'), backgroundColor: AppTheme.danger));
      }
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  void _showBulkDialog() {
    final msgCtrl = TextEditingController();
    final subjectCtrl = TextEditingController();
    final manualCtrl = TextEditingController();
    String category = 'all';
    bool testMode = false;
    String mode = 'category'; // 'category', 'manual', 'file'
    String bulkType = 'template';
    String? bulkTemplateId;
    List<Map<String, String>> fileRecipients = [];
    bool isParsing = false;

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlg) => AlertDialog(
          backgroundColor: AppTheme.darkCard,
          shape:
              RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: Text('Send Bulk Email',
              style: GoogleFonts.inter(
                  color: AppTheme.darkText, fontWeight: FontWeight.bold)),
          content: SizedBox(
            width: 420,
            child: SingleChildScrollView(
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                // Mode Selection
                Row(children: [
                  Expanded(
                    child: HubTypeChip('Category', mode == 'category',
                        () => setDlg(() => mode = 'category'),
                        themeColor: _emailColor),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: HubTypeChip('Manual', mode == 'manual',
                        () => setDlg(() => mode = 'manual'),
                        themeColor: _emailColor),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: HubTypeChip('File', mode == 'file',
                        () => setDlg(() => mode = 'file'),
                        themeColor: _emailColor),
                  ),
                ]),
                const SizedBox(height: 20),

                Row(children: [
                  HubTypeChip('Template', bulkType == 'template',
                      () => setDlg(() => bulkType = 'template'),
                      themeColor: _emailColor),
                  const SizedBox(width: 8),
                  HubTypeChip('Custom HTML', bulkType == 'custom',
                      () => setDlg(() => bulkType = 'custom'),
                      themeColor: _emailColor),
                ]),
                const SizedBox(height: 16),
                if (bulkType == 'template')
                  ref.watch(emailTemplatesStreamProvider).when(
                        data: (templates) => DropdownButtonFormField<String>(
                          dropdownColor: AppTheme.darkCard,
                          value: bulkTemplateId,
                          style: const TextStyle(
                              color: AppTheme.darkText, fontSize: 13),
                          items: templates
                              .map((t) => DropdownMenuItem(
                                    value: t['id'] as String,
                                    child: Text(t['title'] as String,
                                        overflow: TextOverflow.ellipsis),
                                  ))
                              .toList(),
                          onChanged: (v) => setDlg(() => bulkTemplateId = v),
                          decoration: const InputDecoration(
                              labelText: 'Select Template'),
                        ),
                        loading: () => const LinearProgressIndicator(),
                        error: (_, __) => const SizedBox(),
                      ),
                if (bulkType == 'custom') ...[
                  TextField(
                    controller: subjectCtrl,
                    style: const TextStyle(color: AppTheme.darkText),
                    decoration: const InputDecoration(
                        labelText: 'Email Subject',
                        hintText: 'Enter subject...'),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: msgCtrl,
                    maxLines: 6,
                    style: const TextStyle(color: AppTheme.darkText),
                    decoration: const InputDecoration(
                        labelText: 'HTML Content',
                        hintText: '<p>Hi {name}, ...</p>',
                        alignLabelWithHint: true),
                  ),
                ],

                const SizedBox(height: 16),
                const Divider(color: AppTheme.darkBorder),
                const SizedBox(height: 16),

                if (mode == 'category')
                  DropdownButtonFormField<String>(
                    value: category,
                    dropdownColor: AppTheme.darkCard,
                    style: const TextStyle(color: AppTheme.darkText),
                    decoration: const InputDecoration(labelText: 'Category'),
                    items: [
                      'all',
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
                    onChanged: (v) => setDlg(() => category = v!),
                  ),

                if (mode == 'manual')
                  TextField(
                    controller: manualCtrl,
                    maxLines: 5,
                    style:
                        const TextStyle(color: AppTheme.darkText, fontSize: 13),
                    decoration: const InputDecoration(
                        labelText: 'Manual Entry (Name, Email)',
                        hintText:
                            'John Doe, john@example.com\nJane, jane@test.com',
                        alignLabelWithHint: true),
                  ),

                if (mode == 'file') ...[
                  if (isParsing)
                    const CircularProgressIndicator()
                  else if (fileRecipients.isNotEmpty)
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: _emailColor.withOpacity(0.1),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Row(children: [
                        const Icon(Icons.check_circle_rounded,
                            color: _emailColor, size: 18),
                        const SizedBox(width: 8),
                        Text('${fileRecipients.length} recipients loaded',
                            style: const TextStyle(
                                color: _emailColor,
                                fontWeight: FontWeight.bold,
                                fontSize: 13)),
                        const Spacer(),
                        IconButton(
                          icon: const Icon(Icons.close_rounded, size: 16),
                          onPressed: () => setDlg(() => fileRecipients = []),
                        )
                      ]),
                    )
                  else
                    ElevatedButton.icon(
                      onPressed: () async {
                        setDlg(() => isParsing = true);
                        try {
                          final list =
                              await RecipientParser.parseRecipients('email');
                          setDlg(() => fileRecipients = list);
                        } finally {
                          setDlg(() => isParsing = false);
                        }
                      },
                      icon: const Icon(Icons.upload_file_rounded),
                      label: const Text('Upload CSV/Excel'),
                      style: ElevatedButton.styleFrom(
                          backgroundColor: AppTheme.darkBorder),
                    ),
                ],

                const SizedBox(height: 8),
                CheckboxListTile(
                  value: testMode,
                  onChanged: (v) => setDlg(() => testMode = v!),
                  title: const Text('Test Mode (only logs, no real send)',
                      style: TextStyle(
                          color: AppTheme.darkTextSecondary, fontSize: 12)),
                  activeColor: _emailColor,
                  contentPadding: EdgeInsets.zero,
                ),
              ]),
            ),
          ),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: const Text('Cancel')),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: _emailColor),
              onPressed: () async {
                List<Map<String, String>>? recipients;
                if (mode == 'manual') {
                  recipients = RecipientParser.parseManualRecipients(
                      manualCtrl.text, 'email');
                } else if (mode == 'file') {
                  recipients = fileRecipients;
                }

                if (mode != 'category' &&
                    (recipients == null || recipients.isEmpty)) {
                  ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
                      content: Text('Please add recipients first')));
                  return;
                }

                Navigator.pop(ctx);
                setState(() => _sending = true);
                try {
                  final token = await _getToken();
                  final baseUrl = await _getBackendUrl();
                  final res = await http.post(
                    Uri.parse('$baseUrl/api/email/send-bulk'),
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': 'Bearer $token',
                    },
                    body: jsonEncode({
                      if (bulkType == 'template') 'templateId': bulkTemplateId,
                      if (bulkType == 'custom') ...{
                        'subject': subjectCtrl.text.trim(),
                        'htmlBody': msgCtrl.text.trim(),
                      },
                      if (mode == 'category') 'category': category,
                      if (mode != 'category') 'recipients': recipients,
                      'testMode': testMode,
                    }),
                  );
                  final data = jsonDecode(res.body) as Map<String, dynamic>;
                  if (!mounted) return;
                  final sent = data['sent'] ?? 0;
                  final failed = data['failed'] ?? 0;
                  final modeLabel = testMode ? ' [TEST]' : '';
                  ScaffoldMessenger.of(context).showSnackBar(SnackBar(
                    content: Text('✅$modeLabel Sent: $sent | Failed: $failed'),
                    backgroundColor: AppTheme.secondary,
                  ));
                } catch (e) {
                  String errorMsg = e.toString();
                  if (errorMsg.contains('FormatException')) {
                    errorMsg =
                        'Server returned HTML instead of JSON. Check your API URL.';
                  }
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
                        content: Text('❌ $errorMsg'),
                        backgroundColor: AppTheme.danger));
                  }
                } finally {
                  if (mounted) setState(() => _sending = false);
                }
              },
              child: const Text('Send Now'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final contacts = ref.watch(emailContactsStreamProvider);
    final templates = ref.watch(emailTemplatesStreamProvider);

    return ListView(
      padding: const EdgeInsets.all(24),
      children: [
        HubSectionHeader(
          icon: Icons.send_rounded,
          color: _emailColor,
          title: 'Single Email',
          subtitle: 'Send one email to a specific recipient',
          action: _sending
              ? const SizedBox(
                  width: 20,
                  height: 20,
                  child: CircularProgressIndicator(strokeWidth: 2))
              : ElevatedButton.icon(
                  icon: const Icon(Icons.send_rounded, size: 15),
                  label: const Text('Send'),
                  style: ElevatedButton.styleFrom(
                      backgroundColor: _emailColor,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8))),
                  onPressed: _sendSingle,
                ),
        ),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: AppTheme.darkCard,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: AppTheme.darkBorder),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              HubField(
                  label: 'To (Email Address)',
                  ctrl: _toCtrl,
                  hint: 'recipient@example.com',
                  prefixIcon: const Icon(Icons.alternate_email_rounded)),
              const SizedBox(height: 12),
              templates.when(
                data: (list) => list.isEmpty
                    ? const SizedBox()
                    : DropdownButtonFormField<String>(
                        dropdownColor: AppTheme.darkCard,
                        value: _selectedTemplateId,
                        style: const TextStyle(
                            color: AppTheme.darkText, fontSize: 13),
                        items: [
                          const DropdownMenuItem(
                              value: null, child: Text('— No template —')),
                          ...list.map((t) => DropdownMenuItem(
                                value: t['id'] as String,
                                child: Text(t['title'] as String,
                                    overflow: TextOverflow.ellipsis),
                              )),
                        ],
                        onChanged: (v) =>
                            setState(() => _selectedTemplateId = v),
                        decoration:
                            const InputDecoration(labelText: 'Use Template'),
                      ),
                loading: () => const SizedBox(),
                error: (_, __) => const SizedBox(),
              ),
              if (_selectedTemplateId == null) ...[
                const SizedBox(height: 12),
                HubField(label: 'Subject', ctrl: _subjectCtrl, hint: ''),
                const SizedBox(height: 12),
                HubField(
                  label: 'HTML Content',
                  ctrl: _contentCtrl,
                  hint: '<p>Hi {name},</p>',
                  maxLines: 6,
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: 28),
        HubSectionHeader(
          icon: Icons.send_to_mobile_rounded,
          color: _emailColor,
          title: 'Bulk Email',
          subtitle: 'Send to all or filtered contacts at once',
          action: ElevatedButton.icon(
            icon: const Icon(Icons.group_rounded, size: 15),
            label: const Text('Send Bulk'),
            style: ElevatedButton.styleFrom(
                backgroundColor: _emailColor,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8))),
            onPressed: _showBulkDialog,
          ),
        ),
        const SizedBox(height: 28),
        HubSectionHeader(
          icon: Icons.people_rounded,
          color: _emailColor,
          title: 'Contacts',
          subtitle: 'Your email contact list',
          action: ElevatedButton.icon(
            icon: Icon(
                _showContactForm ? Icons.close_rounded : Icons.add_rounded,
                size: 15),
            label: Text(_showContactForm ? 'Cancel' : 'Add Contact'),
            style: ElevatedButton.styleFrom(
                backgroundColor:
                    _showContactForm ? AppTheme.darkBorder : _emailColor,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8))),
            onPressed: () =>
                setState(() => _showContactForm = !_showContactForm),
          ),
        ),
        const SizedBox(height: 12),
        if (_showContactForm)
          Container(
            margin: const EdgeInsets.only(bottom: 16),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: AppTheme.darkCard,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: _emailColor.withOpacity(0.3)),
            ),
            child: Column(
              children: [
                Row(children: [
                  Expanded(
                      child: HubField(
                          label: 'Name', ctrl: _nameCtrl, hint: 'John Doe')),
                  const SizedBox(width: 12),
                  Expanded(
                      child: HubField(
                          label: 'Email *',
                          ctrl: _emailCtrl,
                          hint: 'john@example.com')),
                ]),
                const SizedBox(height: 12),
                Row(children: [
                  Expanded(
                      child: HubField(
                          label: 'Business Name',
                          ctrl: _bizCtrl,
                          hint: 'Acme Corp')),
                  const SizedBox(width: 12),
                  Expanded(
                      child: HubField(
                          label: 'Category', ctrl: _catCtrl, hint: 'general')),
                ]),
                const SizedBox(height: 12),
                Align(
                  alignment: Alignment.centerRight,
                  child: ElevatedButton(
                    onPressed: _addContact,
                    style: ElevatedButton.styleFrom(
                        backgroundColor: _emailColor,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(8))),
                    child: const Text('Add Contact'),
                  ),
                ),
              ],
            ),
          ),
        contacts.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (e, _) =>
              Text('Error: $e', style: const TextStyle(color: AppTheme.danger)),
          data: (list) {
            if (list.isEmpty) {
              return Container(
                padding: const EdgeInsets.all(32),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: AppTheme.darkCard,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppTheme.darkBorder),
                ),
                child: const Text('No contacts yet. Add one above.',
                    style: TextStyle(color: AppTheme.darkTextSecondary)),
              );
            }
            return Column(
              children: list.map((c) {
                return Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: AppTheme.darkCard,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: AppTheme.darkBorder),
                  ),
                  child: Row(
                    children: [
                      CircleAvatar(
                        radius: 18,
                        backgroundColor: _emailColor.withOpacity(0.15),
                        child: Text(
                          (c['name'] ?? '?').substring(0, 1).toUpperCase(),
                          style: const TextStyle(
                              color: _emailColor, fontWeight: FontWeight.bold),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(c['name'] ?? '',
                                style: GoogleFonts.inter(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w600,
                                    color: AppTheme.darkText)),
                            Text(c['email'] ?? '',
                                style: const TextStyle(
                                    fontSize: 12,
                                    color: AppTheme.darkTextSecondary)),
                            if ((c['businessName'] as String? ?? '').isNotEmpty)
                              Text(c['businessName'],
                                  style: const TextStyle(
                                      fontSize: 11,
                                      color: AppTheme.darkTextSecondary)),
                          ],
                        ),
                      ),
                      HubStatusBadge(c['category'] ?? 'general', _emailColor),
                      IconButton(
                        icon: const Icon(Icons.send_rounded,
                            size: 16, color: _emailColor),
                        tooltip: 'Quick Send',
                        onPressed: () {
                          _toCtrl.text = c['email'] ?? '';
                          // We might need to communicate back to Hub to change tab if needed
                        },
                      ),
                      IconButton(
                        icon: const Icon(Icons.delete_rounded,
                            size: 16, color: AppTheme.danger),
                        onPressed: () => FirebaseFirestore.instance
                            .collection('contacts')
                            .doc(c['id'])
                            .delete(),
                      ),
                    ],
                  ),
                );
              }).toList(),
            );
          },
        ),
      ],
    );
  }
}
