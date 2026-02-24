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
import '../../providers/whatsapp_providers.dart';

const _waColor = Color(0xFF25D366);

class WhatsAppSendTab extends ConsumerStatefulWidget {
  const WhatsAppSendTab({super.key});

  @override
  ConsumerState<WhatsAppSendTab> createState() => _WhatsAppSendTabState();
}

class _WhatsAppSendTabState extends ConsumerState<WhatsAppSendTab> {
  final _phoneCtrl = TextEditingController();
  final _msgCtrl = TextEditingController();
  String? _selectedTplId;
  bool _sending = false;
  bool _showForm = false;
  final _cNameCtrl = TextEditingController();
  final _cPhoneCtrl = TextEditingController();
  final _cBizCtrl = TextEditingController();
  final _cCatCtrl = TextEditingController(text: 'general');

  Future<String?> _token() async =>
      FirebaseAuth.instance.currentUser?.getIdToken();

  Future<String> _backendUrl() async {
    final doc = await FirebaseFirestore.instance
        .collection('settings')
        .doc('system')
        .get();
    return (doc.data()?['backendUrl'] ?? 'https://your-backend.onrender.com')
        .toString()
        .replaceAll(RegExp(r'/$'), '');
  }

  Future<void> _addContact() async {
    if (_cPhoneCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Phone number is required')));
      return;
    }
    await FirebaseFirestore.instance.collection('whatsapp_contacts').add({
      'name': _cNameCtrl.text.trim().isEmpty ? 'There' : _cNameCtrl.text.trim(),
      'phone': _cPhoneCtrl.text.trim(),
      'businessName': _cBizCtrl.text.trim(),
      'category': _cCatCtrl.text.trim(),
      'status': 'active',
      'createdAt': Timestamp.now(),
    });
    _cNameCtrl.clear();
    _cPhoneCtrl.clear();
    _cBizCtrl.clear();
    _cCatCtrl.text = 'general';
    setState(() => _showForm = false);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('✅ Contact added'),
          backgroundColor: AppTheme.secondary));
    }
  }

  Future<void> _sendSingle() async {
    if (_phoneCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('Phone number required')));
      return;
    }
    setState(() => _sending = true);
    try {
      final token = await _token();
      final baseUrl = await _backendUrl();
      // Find template name if template selected
      String? tName;
      if (_selectedTplId != null) {
        final tpls = ref.read(whatsappTemplatesStreamProvider).value;
        tName = tpls?.firstWhere((t) => t['id'] == _selectedTplId)['title'];
      }

      final res = await http.post(
        Uri.parse('$baseUrl/api/whatsapp/send-single'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'to': _phoneCtrl.text.trim(),
          if (tName != null) 'templateName': tName,
          if (_selectedTplId == null) 'message': _msgCtrl.text.trim(),
        }),
      );
      if (!mounted) return;
      if (res.statusCode == 200 || res.statusCode == 201) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
            content: Text('✅ Message sent!'), backgroundColor: _waColor));
        _phoneCtrl.clear();
        _msgCtrl.clear();
        setState(() => _selectedTplId = null);
      } else {
        throw Exception(jsonDecode(res.body)['error'] ?? res.body);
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
    String category = 'all';
    String? bulkTplId;
    String mode = 'category'; // 'category', 'manual', 'file'
    final manualCtrl = TextEditingController();
    List<Map<String, String>> fileRecipients = [];
    bool isParsing = false;

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlg) => AlertDialog(
          backgroundColor: AppTheme.darkCard,
          shape:
              RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: Text('Send Bulk WhatsApp',
              style: GoogleFonts.inter(
                  color: AppTheme.darkText, fontWeight: FontWeight.bold)),
          content: SizedBox(
            width: 450,
            child: SingleChildScrollView(
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                // Mode Selection
                Row(children: [
                  Expanded(
                    child: HubTypeChip('Category', mode == 'category',
                        () => setDlg(() => mode = 'category'),
                        themeColor: _waColor),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: HubTypeChip('Manual', mode == 'manual',
                        () => setDlg(() => mode = 'manual'),
                        themeColor: _waColor),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: HubTypeChip('File', mode == 'file',
                        () => setDlg(() => mode = 'file'),
                        themeColor: _waColor),
                  ),
                ]),
                const SizedBox(height: 20),

                // Template Selection (Common)
                ref.watch(whatsappTemplatesStreamProvider).when(
                      data: (tpls) => DropdownButtonFormField<String>(
                        dropdownColor: AppTheme.darkCard,
                        value: bulkTplId,
                        style: const TextStyle(
                            color: AppTheme.darkText, fontSize: 13),
                        items: [
                          const DropdownMenuItem(
                              value: null, child: Text('— Custom message —')),
                          ...tpls.map((t) => DropdownMenuItem(
                                value: t['id'] as String,
                                child: Text(t['title'] as String,
                                    overflow: TextOverflow.ellipsis),
                              )),
                        ],
                        onChanged: (v) => setDlg(() => bulkTplId = v),
                        decoration:
                            const InputDecoration(labelText: 'Template'),
                      ),
                      loading: () => const LinearProgressIndicator(),
                      error: (_, __) => const SizedBox(),
                    ),
                const SizedBox(height: 12),
                if (bulkTplId == null)
                  TextField(
                    controller: _msgCtrl,
                    maxLines: 4,
                    style: const TextStyle(color: AppTheme.darkText),
                    decoration: const InputDecoration(
                        labelText: 'Custom Message',
                        hintText: 'Hi {name}, ...',
                        alignLabelWithHint: true),
                  ),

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
                      'seo'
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
                        labelText: 'Manual Entry (Name, Phone)',
                        hintText:
                            'John Doe, +923001234567\nJane, +923007654321',
                        alignLabelWithHint: true),
                  ),

                if (mode == 'file') ...[
                  if (isParsing)
                    const CircularProgressIndicator()
                  else if (fileRecipients.isNotEmpty)
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: _waColor.withOpacity(0.1),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Row(children: [
                        const Icon(Icons.check_circle_rounded,
                            color: _waColor, size: 18),
                        const SizedBox(width: 8),
                        Text('${fileRecipients.length} recipients loaded',
                            style: const TextStyle(
                                color: _waColor,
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
                              await RecipientParser.parseRecipients('phone');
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
              ]),
            ),
          ),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: const Text('Cancel')),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: _waColor),
              onPressed: () async {
                List<Map<String, String>>? recipients;
                if (mode == 'manual') {
                  recipients = RecipientParser.parseManualRecipients(
                      manualCtrl.text, 'phone');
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
                  final token = await _token();
                  final baseUrl = await _backendUrl();

                  // Find template name if template selected
                  String? tTitle;
                  if (bulkTplId != null) {
                    final tpls =
                        ref.read(whatsappTemplatesStreamProvider).value;
                    tTitle =
                        tpls?.firstWhere((t) => t['id'] == bulkTplId)['title'];
                  }

                  final res = await http.post(
                    Uri.parse('$baseUrl/api/whatsapp/send-bulk'),
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': 'Bearer $token',
                    },
                    body: jsonEncode({
                      if (tTitle != null) 'templateName': tTitle,
                      if (bulkTplId == null && _msgCtrl.text.isNotEmpty)
                        'message': _msgCtrl.text.trim(),
                      if (mode == 'category') 'category': category,
                      if (mode != 'category') 'recipients': recipients,
                    }),
                  );
                  final data = jsonDecode(res.body) as Map<String, dynamic>;
                  if (!mounted) return;
                  ScaffoldMessenger.of(context).showSnackBar(SnackBar(
                    content: Text(
                        '✅ Sent: ${data['sent']} | Failed: ${data['failed']}'),
                    backgroundColor: _waColor,
                  ));
                } catch (e) {
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
                        content: Text('❌ $e'),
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
    final contacts = ref.watch(whatsappContactsStreamProvider);
    final templates = ref.watch(whatsappTemplatesStreamProvider);
    return ListView(
      padding: const EdgeInsets.all(24),
      children: [
        HubSectionHeader(
          icon: Icons.send_rounded,
          color: _waColor,
          title: 'Single Message',
          subtitle: 'Send a message to one number',
          action: _sending
              ? const SizedBox(
                  width: 20,
                  height: 20,
                  child: CircularProgressIndicator(
                      strokeWidth: 2, color: _waColor))
              : ElevatedButton.icon(
                  onPressed: _sendSingle,
                  icon: const Icon(Icons.send_rounded, size: 16),
                  label: const Text('Send'),
                  style: ElevatedButton.styleFrom(
                      backgroundColor: _waColor,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8))),
                ),
        ),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
              color: AppTheme.darkCard,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: AppTheme.darkBorder)),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              HubField(
                  label: 'Phone (+country code)',
                  ctrl: _phoneCtrl,
                  hint: '+923001234567'),
              const SizedBox(height: 12),
              templates.when(
                data: (list) => list.isEmpty
                    ? const SizedBox()
                    : DropdownButtonFormField<String>(
                        dropdownColor: AppTheme.darkCard,
                        value: _selectedTplId,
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
                        onChanged: (v) => setState(() => _selectedTplId = v),
                        decoration:
                            const InputDecoration(labelText: 'Template'),
                      ),
                loading: () => const SizedBox(),
                error: (_, __) => const SizedBox(),
              ),
              if (_selectedTplId == null) ...[
                const SizedBox(height: 12),
                HubField(
                    label: 'Message',
                    ctrl: _msgCtrl,
                    hint: 'Hi {name},...',
                    maxLines: 4),
              ],
            ],
          ),
        ),
        const SizedBox(height: 24),
        HubSectionHeader(
          icon: Icons.send_to_mobile_rounded,
          color: _waColor,
          title: 'Bulk Message',
          subtitle: 'Send to all or filtered contacts',
          action: ElevatedButton.icon(
            onPressed: _showBulkDialog,
            icon: const Icon(Icons.group_rounded, size: 16),
            label: const Text('Send Bulk'),
            style: ElevatedButton.styleFrom(
                backgroundColor: _waColor,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8))),
          ),
        ),
        const SizedBox(height: 24),
        HubSectionHeader(
          icon: Icons.people_rounded,
          color: _waColor,
          title: 'Contacts',
          subtitle: 'WhatsApp contact list',
          action: ElevatedButton.icon(
            icon: Icon(_showForm ? Icons.close_rounded : Icons.add_rounded,
                size: 14),
            label: Text(_showForm ? 'Cancel' : 'Add'),
            style: ElevatedButton.styleFrom(
                backgroundColor: _showForm ? AppTheme.darkBorder : _waColor,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8))),
            onPressed: () => setState(() => _showForm = !_showForm),
          ),
        ),
        const SizedBox(height: 12),
        if (_showForm)
          Container(
            margin: const EdgeInsets.only(bottom: 16),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
                color: AppTheme.darkCard,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: _waColor.withOpacity(0.3))),
            child: Column(children: [
              Row(children: [
                Expanded(
                    child: HubField(
                        label: 'Name', ctrl: _cNameCtrl, hint: 'John Doe')),
                const SizedBox(width: 12),
                Expanded(
                    child: HubField(
                        label: 'Phone *', ctrl: _cPhoneCtrl, hint: '+923...')),
              ]),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(
                    child: HubField(
                        label: 'Business', ctrl: _cBizCtrl, hint: 'Acme')),
                const SizedBox(width: 12),
                Expanded(
                    child: HubField(
                        label: 'Category', ctrl: _cCatCtrl, hint: 'general')),
              ]),
              const SizedBox(height: 12),
              Align(
                alignment: Alignment.centerRight,
                child: ElevatedButton(
                  onPressed: _addContact,
                  style: ElevatedButton.styleFrom(
                      backgroundColor: _waColor,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8))),
                  child: const Text('Add Contact'),
                ),
              ),
            ]),
          ),
        contacts.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (e, _) =>
              Text('Error: $e', style: const TextStyle(color: AppTheme.danger)),
          data: (list) {
            if (list.isEmpty) {
              return Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                    color: AppTheme.darkCard,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: AppTheme.darkBorder)),
                child: const Center(
                    child: Text('No contacts yet',
                        style: TextStyle(color: AppTheme.darkTextSecondary))),
              );
            }
            return Column(
                children: list
                    .map((c) => Container(
                          margin: const EdgeInsets.only(bottom: 8),
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                              color: AppTheme.darkCard,
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: AppTheme.darkBorder)),
                          child: Row(children: [
                            CircleAvatar(
                                radius: 18,
                                backgroundColor: _waColor.withOpacity(0.15),
                                child: Text(
                                    (c['name'] ?? '?')
                                        .substring(0, 1)
                                        .toUpperCase(),
                                    style: const TextStyle(
                                        color: _waColor,
                                        fontWeight: FontWeight.bold))),
                            const SizedBox(width: 12),
                            Expanded(
                                child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                  Text(c['name'] ?? '',
                                      style: GoogleFonts.inter(
                                          fontSize: 13,
                                          fontWeight: FontWeight.w600,
                                          color: AppTheme.darkText)),
                                  Text(c['phone'] ?? '',
                                      style: const TextStyle(
                                          fontSize: 12,
                                          color: AppTheme.darkTextSecondary)),
                                ])),
                            HubStatusBadge(
                                c['category'] ?? 'general', _waColor),
                            IconButton(
                              icon: const Icon(Icons.delete_rounded,
                                  size: 16, color: AppTheme.danger),
                              onPressed: () => FirebaseFirestore.instance
                                  .collection('whatsapp_contacts')
                                  .doc(c['id'])
                                  .delete(),
                            ),
                          ]),
                        ))
                    .toList());
          },
        ),
      ],
    );
  }
}
