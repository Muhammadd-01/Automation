import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import 'package:intl/intl.dart';
import '../../../core/theme/app_theme.dart';
import '../../../shared/providers/firebase_providers.dart';
import '../../../shared/providers/app_models.dart';

// ── Colors ────────────────────────────────────────────────────────────────
const _igColor = Color(0xFFE1306C);

// ── Firestore streams ──────────────────────────────────────────────────────

final igLogsStreamProvider = StreamProvider<QuerySnapshot>((ref) {
  return FirebaseFirestore.instance
      .collection('instagram_logs')
      .orderBy('sentAt', descending: true)
      .limit(100)
      .snapshots();
});

final igTemplatesStreamProvider =
    StreamProvider<List<Map<String, dynamic>>>((ref) {
  return FirebaseFirestore.instance
      .collection('instagram_templates')
      .orderBy('createdAt', descending: true)
      .snapshots()
      .map((s) => s.docs.map((d) => {'id': d.id, ...d.data()}).toList());
});

// ── Main Screen ────────────────────────────────────────────────────────────

class InstagramScreen extends ConsumerStatefulWidget {
  const InstagramScreen({super.key});

  @override
  ConsumerState<InstagramScreen> createState() => _InstagramScreenState();
}

class _InstagramScreenState extends ConsumerState<InstagramScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabCtrl;

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 4, vsync: this);
  }

  @override
  void dispose() {
    _tabCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.darkBg,
      body: Column(
        children: [
          // ── Header ────────────────────────────────────────────────────
          Padding(
            padding: const EdgeInsets.fromLTRB(24, 24, 24, 0),
            child: Row(children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: _igColor.withOpacity(0.12),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.camera_alt_rounded,
                    color: _igColor, size: 24),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Instagram Hub',
                          style: GoogleFonts.inter(
                              fontSize: 22,
                              fontWeight: FontWeight.bold,
                              color: AppTheme.darkText)),
                      Text('Bulk DMs via Instagram Graph API',
                          style: GoogleFonts.inter(
                              fontSize: 13, color: AppTheme.darkTextSecondary)),
                    ]),
              ),
              _IgBulkSendButton(),
            ]),
          ),

          // ── Tab Bar ───────────────────────────────────────────────────
          const SizedBox(height: 16),
          Container(
            margin: const EdgeInsets.symmetric(horizontal: 24),
            decoration: BoxDecoration(
              color: AppTheme.darkCard,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: AppTheme.darkBorder),
            ),
            child: TabBar(
              controller: _tabCtrl,
              indicator: BoxDecoration(
                color: _igColor.withOpacity(0.15),
                borderRadius: BorderRadius.circular(10),
              ),
              labelColor: _igColor,
              unselectedLabelColor: AppTheme.darkTextSecondary,
              labelStyle:
                  GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600),
              tabs: const [
                Tab(text: 'Credentials'),
                Tab(text: 'Contacts'),
                Tab(text: 'Templates'),
                Tab(text: 'Logs'),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // ── Tab Views ─────────────────────────────────────────────────
          Expanded(
            child: TabBarView(
              controller: _tabCtrl,
              children: const [
                _IgCredentialsTab(),
                _IgContactsTab(),
                _IgTemplatesTab(),
                _IgLogsTab(),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// ── Bulk Send Button ──────────────────────────────────────────────────────

class _IgBulkSendButton extends ConsumerStatefulWidget {
  @override
  ConsumerState<_IgBulkSendButton> createState() => _IgBulkSendButtonState();
}

class _IgBulkSendButtonState extends ConsumerState<_IgBulkSendButton> {
  bool _sending = false;
  final _msgCtrl = TextEditingController();
  String _category = 'all';

  Future<String?> _getToken() async {
    return await FirebaseAuth.instance.currentUser?.getIdToken();
  }

  Future<String> _getBackendUrl() async {
    final doc = await FirebaseFirestore.instance
        .collection('settings')
        .doc('system')
        .get();
    return (doc.data()?['backendUrl'] ?? 'https://your-backend.onrender.com')
        .toString()
        .replaceAll(RegExp(r'/$'), '');
  }

  Future<void> _send() async {
    setState(() => _sending = true);
    try {
      final token = await _getToken();
      final baseUrl = await _getBackendUrl();

      final response = await http.post(
        Uri.parse('$baseUrl/api/instagram/send-bulk'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'message': _msgCtrl.text.trim(),
          'category': _category,
        }),
      );

      final data = jsonDecode(response.body) as Map<String, dynamic>;
      if (!mounted) return;

      if (response.statusCode == 200) {
        final sent = data['sent'] ?? 0;
        final failed = data['failed'] ?? 0;
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text('✅ Sent $sent DMs ($failed failed)'),
          backgroundColor: _igColor,
        ));
        Navigator.pop(context);
      } else {
        throw Exception(data['error'] ?? 'Failed to send bulk DMs');
      }
    } catch (e) {
      if (mounted)
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text('❌ ${e.toString()}'),
          backgroundColor: AppTheme.danger,
        ));
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  void _showDialog() {
    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlgState) => AlertDialog(
          backgroundColor: AppTheme.darkCard,
          shape:
              RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: Text('Send Bulk Instagram DMs',
              style: GoogleFonts.inter(
                  color: AppTheme.darkText, fontWeight: FontWeight.bold)),
          content: SizedBox(
            width: 400,
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              ref.watch(igTemplatesStreamProvider).when(
                    data: (templates) => Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Select Service Template',
                            style: TextStyle(
                                color: AppTheme.darkTextSecondary,
                                fontSize: 12)),
                        const SizedBox(height: 8),
                        SizedBox(
                          height: 40,
                          child: ListView(
                            scrollDirection: Axis.horizontal,
                            children: templates
                                .map((t) => Padding(
                                      padding: const EdgeInsets.only(right: 8),
                                      child: ActionChip(
                                        label: Text(t['title'] ?? 'N/A',
                                            style: TextStyle(fontSize: 11)),
                                        backgroundColor: AppTheme.darkBg,
                                        onPressed: () => setDlgState(
                                            () => _msgCtrl.text = t['content']),
                                      ),
                                    ))
                                .toList(),
                          ),
                        ),
                        const SizedBox(height: 16),
                      ],
                    ),
                    loading: () => const LinearProgressIndicator(),
                    error: (_, __) => const SizedBox(),
                  ),
              TextField(
                controller: _msgCtrl,
                maxLines: 4,
                style: const TextStyle(color: AppTheme.darkText),
                decoration: InputDecoration(
                  labelText: 'Message Body *',
                  hintText: 'Hi {name}, ...',
                  hintStyle: TextStyle(
                      color: AppTheme.darkTextSecondary.withOpacity(0.5)),
                ),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                value: _category,
                dropdownColor: AppTheme.darkCard,
                style: const TextStyle(color: AppTheme.darkText),
                decoration: const InputDecoration(labelText: 'Category Filter'),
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
                onChanged: (v) => setDlgState(() => _category = v!),
              ),
            ]),
          ),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: const Text('Cancel')),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: _igColor),
              onPressed: _sending
                  ? null
                  : () {
                      Navigator.pop(ctx);
                      _send();
                    },
              child: const Text('Send Now'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => ElevatedButton.icon(
        style: ElevatedButton.styleFrom(backgroundColor: _igColor),
        icon: _sending
            ? const SizedBox(
                width: 14,
                height: 14,
                child: CircularProgressIndicator(
                    strokeWidth: 2, color: Colors.white))
            : const Icon(Icons.send_rounded, size: 16),
        label: Text(_sending ? 'Sending...' : 'Send Bulk DM'),
        onPressed: _sending ? null : _showDialog,
      );
}

// ── Tab: Credentials ─────────────────────────────────────────────────────

class _IgCredentialsTab extends ConsumerStatefulWidget {
  const _IgCredentialsTab();
  @override
  ConsumerState<_IgCredentialsTab> createState() => _IgCredentialsTabState();
}

class _IgCredentialsTabState extends ConsumerState<_IgCredentialsTab> {
  final _userIdCtrl = TextEditingController();
  final _tokenCtrl = TextEditingController();
  bool _saving = false;
  bool _obscure = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final doc = await FirebaseFirestore.instance
        .collection('channel_credentials')
        .doc('instagram')
        .get();
    if (doc.exists && mounted) {
      final d = doc.data()!;
      _userIdCtrl.text = d['igUserId'] ?? '';
      _tokenCtrl.text = d['accessToken'] ?? '';
      setState(() {});
    }
  }

  Future<void> _save() async {
    setState(() => _saving = true);
    try {
      await FirebaseFirestore.instance
          .collection('channel_credentials')
          .doc('instagram')
          .set({
        'igUserId': _userIdCtrl.text.trim(),
        'accessToken': _tokenCtrl.text.trim(),
        'updatedAt': FieldValue.serverTimestamp(),
      }, SetOptions(merge: true));
      if (mounted)
        ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('✅ Instagram credentials saved')));
    } catch (e) {
      if (mounted)
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('❌ $e')));
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.symmetric(horizontal: 24),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        // Guide card
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: _igColor.withOpacity(0.06),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: _igColor.withOpacity(0.2)),
          ),
          child:
              Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              const Icon(Icons.info_outline_rounded, color: _igColor, size: 16),
              const SizedBox(width: 8),
              Text('How to get credentials',
                  style: GoogleFonts.inter(
                      fontWeight: FontWeight.w600,
                      color: AppTheme.darkText,
                      fontSize: 13)),
            ]),
            const SizedBox(height: 8),
            _IgGuideStep(
                '1', 'Create a Meta Developer App at developers.facebook.com'),
            _IgGuideStep('2', 'Add Instagram Graph API product'),
            _IgGuideStep('3', 'Connect your Instagram Business Account'),
            _IgGuideStep(
                '4', 'Get your IG User ID from the API or Graph Explorer'),
            _IgGuideStep('5',
                'Generate a Long-Lived Access Token (60 days) in System Users'),
            _IgGuideStep('6',
                'Store contact instagramId (numeric user ID) for each contact'),
          ]),
        ),
        const SizedBox(height: 24),

        Text('Instagram Graph API Credentials',
            style: GoogleFonts.inter(
                fontSize: 15,
                fontWeight: FontWeight.w600,
                color: AppTheme.darkText)),
        const SizedBox(height: 16),

        TextField(
          controller: _userIdCtrl,
          style: const TextStyle(color: AppTheme.darkText),
          decoration: const InputDecoration(
            labelText: 'Instagram Business User ID *',
            hintText: '17841400000000000',
            prefixIcon: Icon(Icons.badge_rounded),
          ),
        ),
        const SizedBox(height: 14),

        TextField(
          controller: _tokenCtrl,
          obscureText: _obscure,
          style: const TextStyle(color: AppTheme.darkText),
          decoration: InputDecoration(
            labelText: 'Long-Lived Access Token *',
            hintText: 'EAABsbC...',
            prefixIcon: const Icon(Icons.vpn_key_rounded),
            suffixIcon: Row(mainAxisSize: MainAxisSize.min, children: [
              IconButton(
                icon: Icon(
                    _obscure
                        ? Icons.visibility_outlined
                        : Icons.visibility_off_outlined,
                    size: 18),
                onPressed: () => setState(() => _obscure = !_obscure),
              ),
              IconButton(
                icon: const Icon(Icons.copy_rounded, size: 16),
                tooltip: 'Copy',
                onPressed: () =>
                    Clipboard.setData(ClipboardData(text: _tokenCtrl.text)),
              ),
            ]),
          ),
        ),
        const SizedBox(height: 24),

        SizedBox(
          width: 200,
          height: 46,
          child: ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: _igColor),
            onPressed: _saving ? null : _save,
            child: _saving
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(
                        strokeWidth: 2, color: Colors.white))
                : const Text('Save Credentials'),
          ),
        ),
        const SizedBox(height: 40),
      ]),
    );
  }
}

class _IgGuideStep extends StatelessWidget {
  final String step, text;
  const _IgGuideStep(this.step, this.text);

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 3),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Container(
            width: 20,
            height: 20,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: _igColor.withOpacity(0.2),
              shape: BoxShape.circle,
            ),
            child: Text(step,
                style: const TextStyle(
                    color: _igColor,
                    fontSize: 10,
                    fontWeight: FontWeight.bold)),
          ),
          const SizedBox(width: 8),
          Expanded(
              child: Text(text,
                  style: const TextStyle(
                      color: AppTheme.darkTextSecondary, fontSize: 12))),
        ]),
      );
}

// ── Tab: Contacts ─────────────────────────────────────────────────────────

class _IgContactsTab extends ConsumerStatefulWidget {
  const _IgContactsTab();
  @override
  ConsumerState<_IgContactsTab> createState() => _IgContactsTabState();
}

class _IgContactsTabState extends ConsumerState<_IgContactsTab> {
  bool _showForm = false;
  final _usernameCtrl = TextEditingController();
  final _nameCtrl = TextEditingController();
  final _igIdCtrl = TextEditingController();
  final _catCtrl = TextEditingController(text: 'general');

  Future<void> _add() async {
    if (_usernameCtrl.text.isEmpty) return;
    await FirebaseFirestore.instance.collection('instagram_contacts').add({
      'username': _usernameCtrl.text.trim(),
      'name': _nameCtrl.text.trim(),
      'instagramId': _igIdCtrl.text.trim(),
      'category': _catCtrl.text.trim(),
      'status': 'active',
      'followUpCount': 0,
      'inRetryLoop': false,
      'createdAt': FieldValue.serverTimestamp(),
    });
    _usernameCtrl.clear();
    _nameCtrl.clear();
    _igIdCtrl.clear();
    setState(() => _showForm = false);
    if (mounted)
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('✅ IG Contact added')));
  }

  @override
  Widget build(BuildContext context) {
    final snap = ref.watch(instagramContactsStreamProvider);
    return Column(children: [
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24),
        child: Row(mainAxisAlignment: MainAxisAlignment.end, children: [
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(backgroundColor: _igColor),
            icon: const Icon(Icons.add_rounded, size: 16),
            label: const Text('Add Contact'),
            onPressed: () => setState(() => _showForm = !_showForm),
          ),
        ]),
      ),
      if (_showForm) _buildForm(),
      Expanded(
        child: snap.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (e, _) => Center(
              child:
                  Text('$e', style: const TextStyle(color: AppTheme.danger))),
          data: (contacts) {
            if (contacts.isEmpty)
              return const Center(
                  child: Text('No IG contacts yet',
                      style: TextStyle(color: AppTheme.darkTextSecondary)));
            return ListView.builder(
              padding: const EdgeInsets.fromLTRB(24, 12, 24, 24),
              itemCount: contacts.length,
              itemBuilder: (ctx, i) => _IgContactTile(contacts[i]),
            );
          },
        ),
      ),
    ]);
  }

  Widget _buildForm() => Container(
        margin: const EdgeInsets.fromLTRB(24, 12, 24, 0),
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: AppTheme.darkCard,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: _igColor.withOpacity(0.3)),
        ),
        child: Column(children: [
          Row(children: [
            Expanded(
                child: TextField(
              controller: _usernameCtrl,
              style: const TextStyle(color: AppTheme.darkText),
              decoration: const InputDecoration(
                  labelText: '@Username *', hintText: '@johndoe'),
            )),
            const SizedBox(width: 10),
            Expanded(
                child: TextField(
              controller: _nameCtrl,
              style: const TextStyle(color: AppTheme.darkText),
              decoration: const InputDecoration(labelText: 'Full Name'),
            )),
            const SizedBox(width: 10),
            Expanded(
                child: TextField(
              controller: _igIdCtrl,
              style: const TextStyle(color: AppTheme.darkText),
              decoration: const InputDecoration(
                  labelText: 'IG User ID (numeric)', hintText: '17841400...'),
            )),
            const SizedBox(width: 10),
            Expanded(
                child: TextField(
              controller: _catCtrl,
              style: const TextStyle(color: AppTheme.darkText),
              decoration: const InputDecoration(labelText: 'Category'),
            )),
          ]),
          const SizedBox(height: 12),
          Row(mainAxisAlignment: MainAxisAlignment.end, children: [
            TextButton(
                onPressed: () => setState(() => _showForm = false),
                child: const Text('Cancel')),
            const SizedBox(width: 8),
            ElevatedButton(onPressed: _add, child: const Text('Add')),
          ]),
        ]),
      );
}

class _IgContactTile extends ConsumerWidget {
  final InstagramContact c;
  const _IgContactTile(this.c);

  @override
  Widget build(BuildContext context, WidgetRef ref) => Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: AppTheme.darkCard,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: AppTheme.darkBorder),
        ),
        child: Row(children: [
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(
              color: _igColor.withOpacity(0.1),
              borderRadius: BorderRadius.circular(10),
            ),
            child:
                const Icon(Icons.camera_alt_rounded, color: _igColor, size: 18),
          ),
          const SizedBox(width: 12),
          Expanded(
              child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                Text(c.username,
                    style: const TextStyle(
                        color: AppTheme.darkText,
                        fontWeight: FontWeight.w600,
                        fontSize: 13)),
                if (c.name != null && c.name!.isNotEmpty)
                  Text(c.name!,
                      style: const TextStyle(
                          color: AppTheme.darkTextSecondary, fontSize: 12)),
              ])),
          _IgChip(c.category, AppTheme.primary),
          const SizedBox(width: 6),
          _IgChip('${c.followUpCount} DMs', AppTheme.darkTextSecondary),
          const SizedBox(width: 6),
          _IgChip(c.status,
              c.status == 'active' ? AppTheme.secondary : AppTheme.danger),
          IconButton(
            icon: const Icon(Icons.send_rounded, color: _igColor, size: 16),
            onPressed: () => _showIgSingleSendDialog(context, ref, c),
            tooltip: 'Send DM',
          ),
          IconButton(
            icon: const Icon(Icons.delete_rounded,
                color: AppTheme.danger, size: 16),
            onPressed: () => FirebaseFirestore.instance
                .collection('instagram_contacts')
                .doc(c.id)
                .delete(),
          ),
        ]),
      );
}

void _showIgSingleSendDialog(
    BuildContext context, WidgetRef ref, InstagramContact contact) {
  showDialog(
    context: context,
    builder: (ctx) => _IgSingleSendDialog(contact: contact),
  );
}

class _IgSingleSendDialog extends ConsumerStatefulWidget {
  final InstagramContact contact;
  const _IgSingleSendDialog({required this.contact});

  @override
  ConsumerState<_IgSingleSendDialog> createState() =>
      _IgSingleSendDialogState();
}

class _IgSingleSendDialogState extends ConsumerState<_IgSingleSendDialog> {
  final _msgCtrl = TextEditingController();
  final _templateCtrl = TextEditingController();
  String _sendType = 'text'; // 'text' or 'template'
  bool _sending = false;

  Future<void> _send() async {
    setState(() => _sending = true);
    try {
      final baseUrl = ref.read(backendUrlProvider);
      final token = await FirebaseAuth.instance.currentUser?.getIdToken();

      final response = await http.post(
        Uri.parse(
            '$baseUrl/api/instagram/send-bulk'), // Backend reused bulk for single if desired or use /send-dm
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'username': widget.contact.username,
          'message': _sendType == 'template'
              ? _templateCtrl.text
              : _msgCtrl.text.trim(),
        }),
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        if (mounted) Navigator.pop(context);
        if (mounted)
          ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('✅ DM sent successfully')));
      } else {
        throw Exception(response.body);
      }
    } catch (e) {
      if (mounted)
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('❌ Error: $e')));
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final templates = ref.watch(igTemplatesStreamProvider).value ?? [];

    return AlertDialog(
      backgroundColor: AppTheme.darkCard,
      title: Text('DM to @${widget.contact.username}',
          style: const TextStyle(color: AppTheme.darkText, fontSize: 18)),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(children: [
              Radio<String>(
                  value: 'text',
                  groupValue: _sendType,
                  onChanged: (v) => setState(() => _sendType = v!)),
              const Text('Direct Text',
                  style: TextStyle(color: AppTheme.darkText, fontSize: 13)),
              const SizedBox(width: 12),
              Radio<String>(
                  value: 'template',
                  groupValue: _sendType,
                  onChanged: (v) => setState(() => _sendType = v!)),
              const Text('Template',
                  style: TextStyle(color: AppTheme.darkText, fontSize: 13)),
            ]),
            if (_sendType == 'text')
              TextField(
                controller: _msgCtrl,
                maxLines: 4,
                style: const TextStyle(color: AppTheme.darkText, fontSize: 13),
                decoration: const InputDecoration(hintText: 'Type your DM...'),
              ),
            if (_sendType == 'template')
              DropdownButtonFormField<String>(
                dropdownColor: AppTheme.darkCard,
                value: _templateCtrl.text.isEmpty ? null : _templateCtrl.text,
                style: const TextStyle(color: AppTheme.darkText, fontSize: 13),
                items: templates
                    .map((t) => DropdownMenuItem(
                          value: t['body'] as String,
                          child: Text(t['name'] ?? 'Template',
                              overflow: TextOverflow.ellipsis),
                        ))
                    .toList(),
                onChanged: (v) => setState(() => _templateCtrl.text = v!),
                decoration: const InputDecoration(labelText: 'Select Template'),
              ),
          ],
        ),
      ),
      actions: [
        TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel')),
        ElevatedButton(
          style: ElevatedButton.styleFrom(backgroundColor: _igColor),
          onPressed: _sending ? null : _send,
          child: _sending
              ? const SizedBox(
                  width: 18, height: 18, child: CircularProgressIndicator())
              : const Text('Send DM'),
        ),
      ],
    );
  }
}

class _IgChip extends StatelessWidget {
  final String label;
  final Color color;
  const _IgChip(this.label, this.color);
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
        decoration: BoxDecoration(
          color: color.withOpacity(0.1),
          borderRadius: BorderRadius.circular(6),
        ),
        child: Text(label,
            style: TextStyle(
                color: color, fontSize: 10, fontWeight: FontWeight.w600)),
      );
}

// ── Tab: Templates ────────────────────────────────────────────────────────

class _IgTemplatesTab extends ConsumerStatefulWidget {
  const _IgTemplatesTab();
  @override
  ConsumerState<_IgTemplatesTab> createState() => _IgTemplatesTabState();
}

class _IgTemplatesTabState extends ConsumerState<_IgTemplatesTab> {
  bool _showForm = false;
  final _nameCtrl = TextEditingController();
  final _bodyCtrl = TextEditingController();

  Future<void> _save() async {
    if (_nameCtrl.text.isEmpty || _bodyCtrl.text.isEmpty) return;
    await FirebaseFirestore.instance.collection('instagram_templates').add({
      'name': _nameCtrl.text.trim(),
      'body': _bodyCtrl.text.trim(),
      'channel': 'instagram',
      'createdAt': FieldValue.serverTimestamp(),
    });
    _nameCtrl.clear();
    _bodyCtrl.clear();
    setState(() => _showForm = false);
  }

  @override
  Widget build(BuildContext context) {
    return Column(children: [
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24),
        child: Row(mainAxisAlignment: MainAxisAlignment.end, children: [
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(backgroundColor: _igColor),
            icon: const Icon(Icons.add_rounded, size: 16),
            label: const Text('New Template'),
            onPressed: () => setState(() => _showForm = !_showForm),
          ),
        ]),
      ),
      if (_showForm)
        Container(
          margin: const EdgeInsets.fromLTRB(24, 12, 24, 0),
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: AppTheme.darkCard,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: _igColor.withOpacity(0.3)),
          ),
          child: Column(children: [
            TextField(
              controller: _nameCtrl,
              style: const TextStyle(color: AppTheme.darkText),
              decoration: const InputDecoration(labelText: 'Template Name *'),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: _bodyCtrl,
              maxLines: 5,
              style: const TextStyle(color: AppTheme.darkText),
              decoration: const InputDecoration(
                  labelText: 'Message Body *',
                  hintText:
                      'Hi {name}! Check out our latest offer...\n\nUse {name} for personalization.'),
            ),
            const SizedBox(height: 10),
            Row(mainAxisAlignment: MainAxisAlignment.end, children: [
              TextButton(
                  onPressed: () => setState(() => _showForm = false),
                  child: const Text('Cancel')),
              const SizedBox(width: 8),
              ElevatedButton(onPressed: _save, child: const Text('Save')),
            ]),
          ]),
        ),
      Expanded(
        child: StreamBuilder<QuerySnapshot>(
          stream: FirebaseFirestore.instance
              .collection('instagram_templates')
              .orderBy('createdAt', descending: true)
              .snapshots(),
          builder: (ctx, snapshot) {
            final docs = snapshot.data?.docs ?? [];
            if (docs.isEmpty)
              return const Center(
                  child: Text('No IG templates yet',
                      style: TextStyle(color: AppTheme.darkTextSecondary)));
            return ListView.builder(
              padding: const EdgeInsets.fromLTRB(24, 12, 24, 24),
              itemCount: docs.length,
              itemBuilder: (ctx, i) {
                final d = docs[i].data() as Map<String, dynamic>;
                return Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: AppTheme.darkCard,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: AppTheme.darkBorder),
                  ),
                  child: Row(children: [
                    const Icon(Icons.description_rounded,
                        color: _igColor, size: 20),
                    const SizedBox(width: 12),
                    Expanded(
                        child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                          Text(d['name'] ?? '',
                              style: const TextStyle(
                                  color: AppTheme.darkText,
                                  fontWeight: FontWeight.w600,
                                  fontSize: 13)),
                          Text(d['body'] ?? '',
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                  color: AppTheme.darkTextSecondary,
                                  fontSize: 12)),
                        ])),
                    IconButton(
                      icon: const Icon(Icons.delete_rounded,
                          color: AppTheme.danger, size: 16),
                      onPressed: () => docs[i].reference.delete(),
                    ),
                  ]),
                );
              },
            );
          },
        ),
      ),
    ]);
  }
}

// ── Tab: Logs ─────────────────────────────────────────────────────────────

class _IgLogsTab extends ConsumerWidget {
  const _IgLogsTab();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final snap = ref.watch(igLogsStreamProvider);
    return snap.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (e, _) => Center(
          child: Text('$e', style: const TextStyle(color: AppTheme.danger))),
      data: (qs) {
        final docs = qs.docs;
        if (docs.isEmpty)
          return const Center(
              child: Text('No logs yet — send a bulk DM!',
                  style: TextStyle(color: AppTheme.darkTextSecondary)));
        return ListView.builder(
          padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
          itemCount: docs.length,
          itemBuilder: (ctx, i) {
            final d = docs[i].data() as Map<String, dynamic>;
            final sentAt = (d['sentAt'] as Timestamp?)?.toDate();
            final isSent = d['status'] == 'sent' || d['status'] == 'queued';
            return Container(
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppTheme.darkCard,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppTheme.darkBorder),
              ),
              child: Row(children: [
                Icon(
                  isSent ? Icons.check_circle_rounded : Icons.error_rounded,
                  color: isSent ? _igColor : AppTheme.danger,
                  size: 20,
                ),
                const SizedBox(width: 12),
                Expanded(
                    child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                      Text(d['username'] ?? d['contactName'] ?? 'Unknown',
                          style: const TextStyle(
                              color: AppTheme.darkText,
                              fontWeight: FontWeight.w600,
                              fontSize: 13)),
                      Text(d['message'] ?? '',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                              color: AppTheme.darkTextSecondary, fontSize: 12)),
                    ])),
                Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                  _IgChip(
                      d['status'] ?? '', isSent ? _igColor : AppTheme.danger),
                  if (sentAt != null)
                    Text(DateFormat('dd MMM, HH:mm').format(sentAt),
                        style: const TextStyle(
                            color: AppTheme.darkTextSecondary, fontSize: 10)),
                ]),
              ]),
            );
          },
        );
      },
    );
  }
}
