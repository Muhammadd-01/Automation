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

// ── Firestore streams ──────────────────────────────────────────────────────

final waLogsStreamProvider = StreamProvider<QuerySnapshot>((ref) {
  return FirebaseFirestore.instance
      .collection('whatsapp_logs')
      .orderBy('sentAt', descending: true)
      .limit(100)
      .snapshots();
});

final waTemplatesStreamProvider =
    StreamProvider<List<Map<String, dynamic>>>((ref) {
  return FirebaseFirestore.instance
      .collection('whatsapp_templates')
      .orderBy('createdAt', descending: true)
      .snapshots()
      .map((s) => s.docs.map((d) => {'id': d.id, ...d.data()}).toList());
});

final waCredentialsProvider = StreamProvider<DocumentSnapshot>((ref) {
  return FirebaseFirestore.instance
      .collection('channel_credentials')
      .doc('whatsapp')
      .snapshots();
});

// ── Main Screen ────────────────────────────────────────────────────────────

class WhatsAppScreen extends ConsumerStatefulWidget {
  const WhatsAppScreen({super.key});

  @override
  ConsumerState<WhatsAppScreen> createState() => _WhatsAppScreenState();
}

class _WhatsAppScreenState extends ConsumerState<WhatsAppScreen>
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
                  color: const Color(0xFF25D366).withOpacity(0.12),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.chat_rounded,
                    color: Color(0xFF25D366), size: 24),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('WhatsApp Hub',
                          style: GoogleFonts.inter(
                              fontSize: 22,
                              fontWeight: FontWeight.bold,
                              color: AppTheme.darkText)),
                      Text('Bulk messaging via WhatsApp Business API',
                          style: GoogleFonts.inter(
                              fontSize: 13, color: AppTheme.darkTextSecondary)),
                    ]),
              ),
              _BulkSendButton(),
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
                color: const Color(0xFF25D366).withOpacity(0.15),
                borderRadius: BorderRadius.circular(10),
              ),
              labelColor: const Color(0xFF25D366),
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
                _CredentialsTab(),
                _ContactsTab(),
                _TemplatesTab(),
                _LogsTab(),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// ── Bulk Send Button ──────────────────────────────────────────────────────

class _BulkSendButton extends ConsumerStatefulWidget {
  @override
  ConsumerState<_BulkSendButton> createState() => _BulkSendButtonState();
}

class _BulkSendButtonState extends ConsumerState<_BulkSendButton> {
  bool _sending = false;
  final _msgCtrl = TextEditingController();
  final _templateCtrl = TextEditingController();
  String _category = 'all';
  String _sendType = 'text'; // 'text' or 'template'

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
        Uri.parse('$baseUrl/api/whatsapp/send-bulk'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          if (_sendType == 'template')
            'templateName': _templateCtrl.text.trim(),
          if (_sendType == 'text') 'message': _msgCtrl.text.trim(),
          'category': _category,
        }),
      );

      final data = jsonDecode(response.body) as Map<String, dynamic>;
      if (!mounted) return;

      if (response.statusCode == 200) {
        final sent = data['sent'] ?? 0;
        final failed = data['failed'] ?? 0;
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text('✅ Sent $sent messages ($failed failed)'),
          backgroundColor: const Color(0xFF25D366),
        ));
        Navigator.pop(context);
      } else {
        throw Exception(data['error'] ?? 'Failed to send bulk messages');
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text('❌ ${e.toString()}'),
          backgroundColor: AppTheme.danger,
        ));
      }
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
          title: Text('Send Bulk WhatsApp',
              style: GoogleFonts.inter(
                  color: AppTheme.darkText, fontWeight: FontWeight.bold)),
          content: SizedBox(
            width: 400,
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              // Send type toggle
              Row(children: [
                _TypeBtn('Text Message', _sendType == 'text',
                    () => setDlgState(() => _sendType = 'text')),
                const SizedBox(width: 8),
                _TypeBtn('Template', _sendType == 'template',
                    () => setDlgState(() => _sendType = 'template')),
              ]),
              const SizedBox(height: 16),
              if (_sendType == 'text') ...[
                ref.watch(waTemplatesStreamProvider).when(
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
                                        padding:
                                            const EdgeInsets.only(right: 8),
                                        child: ActionChip(
                                          label: Text(t['title'] ?? 'N/A',
                                              style: TextStyle(fontSize: 11)),
                                          backgroundColor: AppTheme.darkBg,
                                          onPressed: () => setDlgState(() =>
                                              _msgCtrl.text = t['content']),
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
                    labelText: 'Message Body',
                    hintText: 'Hi {name}, ...',
                    hintStyle: TextStyle(
                        color: AppTheme.darkTextSecondary.withOpacity(0.5)),
                  ),
                ),
              ] else
                TextField(
                  controller: _templateCtrl,
                  style: const TextStyle(color: AppTheme.darkText),
                  decoration: const InputDecoration(
                    labelText: 'Cloud Template Name (registered in Meta)',
                    hintText: 'hello_world',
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
              style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF25D366)),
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
        style:
            ElevatedButton.styleFrom(backgroundColor: const Color(0xFF25D366)),
        icon: _sending
            ? const SizedBox(
                width: 14,
                height: 14,
                child: CircularProgressIndicator(
                    strokeWidth: 2, color: Colors.white))
            : const Icon(Icons.send_rounded, size: 16),
        label: Text(_sending ? 'Sending...' : 'Send Bulk'),
        onPressed: _sending ? null : _showDialog,
      );
}

class _TypeBtn extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;
  const _TypeBtn(this.label, this.selected, this.onTap);

  @override
  Widget build(BuildContext context) => GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          decoration: BoxDecoration(
            color: selected
                ? const Color(0xFF25D366).withOpacity(0.15)
                : AppTheme.darkBg,
            borderRadius: BorderRadius.circular(8),
            border: Border.all(
                color:
                    selected ? const Color(0xFF25D366) : AppTheme.darkBorder),
          ),
          child: Text(label,
              style: TextStyle(
                  color: selected
                      ? const Color(0xFF25D366)
                      : AppTheme.darkTextSecondary,
                  fontSize: 12,
                  fontWeight: FontWeight.w600)),
        ),
      );
}

// ── Tab: Credentials ─────────────────────────────────────────────────────

class _CredentialsTab extends ConsumerStatefulWidget {
  const _CredentialsTab();
  @override
  ConsumerState<_CredentialsTab> createState() => _CredentialsTabState();
}

class _CredentialsTabState extends ConsumerState<_CredentialsTab> {
  final _phoneIdCtrl = TextEditingController();
  final _tokenCtrl = TextEditingController();
  final _verifyCtrl = TextEditingController();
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
        .doc('whatsapp')
        .get();
    if (doc.exists && mounted) {
      final d = doc.data()!;
      _phoneIdCtrl.text = d['phoneNumberId'] ?? '';
      _tokenCtrl.text = d['accessToken'] ?? '';
      _verifyCtrl.text = d['verifyToken'] ?? '';
      setState(() {});
    }
  }

  Future<void> _save() async {
    setState(() => _saving = true);
    try {
      await FirebaseFirestore.instance
          .collection('channel_credentials')
          .doc('whatsapp')
          .set({
        'phoneNumberId': _phoneIdCtrl.text.trim(),
        'accessToken': _tokenCtrl.text.trim(),
        'verifyToken': _verifyCtrl.text.trim(),
        'updatedAt': FieldValue.serverTimestamp(),
      }, SetOptions(merge: true));
      if (mounted)
        ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('✅ WhatsApp credentials saved')));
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
        // Setup guide card
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: const Color(0xFF25D366).withOpacity(0.06),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: const Color(0xFF25D366).withOpacity(0.2)),
          ),
          child:
              Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              const Icon(Icons.info_outline_rounded,
                  color: Color(0xFF25D366), size: 16),
              const SizedBox(width: 8),
              Text('How to get credentials',
                  style: GoogleFonts.inter(
                      fontWeight: FontWeight.w600,
                      color: AppTheme.darkText,
                      fontSize: 13)),
            ]),
            const SizedBox(height: 8),
            _GuideStep('1', 'Go to Meta Developer Console → Create an App'),
            _GuideStep('2', 'Add WhatsApp product to your app'),
            _GuideStep(
                '3', 'Copy Phone Number ID from WhatsApp → Getting Started'),
            _GuideStep(
                '4', 'Generate a Permanent Access Token in System Users'),
            _GuideStep(
                '5', 'Set a Verify Token for webhook validation (any string)'),
          ]),
        ),
        const SizedBox(height: 24),

        Text('WhatsApp Business API Credentials',
            style: GoogleFonts.inter(
                fontSize: 15,
                fontWeight: FontWeight.w600,
                color: AppTheme.darkText)),
        const SizedBox(height: 16),

        // Phone Number ID
        TextField(
          controller: _phoneIdCtrl,
          style: const TextStyle(color: AppTheme.darkText),
          decoration: const InputDecoration(
            labelText: 'Phone Number ID *',
            hintText: '123456789012345',
            prefixIcon: Icon(Icons.phone_rounded),
          ),
        ),
        const SizedBox(height: 14),

        // Access Token
        TextField(
          controller: _tokenCtrl,
          obscureText: _obscure,
          style: const TextStyle(color: AppTheme.darkText),
          decoration: InputDecoration(
            labelText: 'Permanent Access Token *',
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
        const SizedBox(height: 14),

        // Verify Token
        TextField(
          controller: _verifyCtrl,
          style: const TextStyle(color: AppTheme.darkText),
          decoration: const InputDecoration(
            labelText: 'Webhook Verify Token',
            hintText: 'my-secret-verify-token',
            prefixIcon: Icon(Icons.security_rounded),
          ),
        ),
        const SizedBox(height: 24),

        SizedBox(
          width: 200,
          height: 46,
          child: ElevatedButton(
            style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF25D366)),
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

class _GuideStep extends StatelessWidget {
  final String step, text;
  const _GuideStep(this.step, this.text);

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 3),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Container(
            width: 20,
            height: 20,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: const Color(0xFF25D366).withOpacity(0.2),
              shape: BoxShape.circle,
            ),
            child: Text(step,
                style: const TextStyle(
                    color: Color(0xFF25D366),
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

class _ContactsTab extends ConsumerStatefulWidget {
  const _ContactsTab();
  @override
  ConsumerState<_ContactsTab> createState() => _ContactsTabState();
}

class _ContactsTabState extends ConsumerState<_ContactsTab> {
  bool _showForm = false;
  final _nameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _catCtrl = TextEditingController(text: 'general');

  Future<void> _add() async {
    if (_phoneCtrl.text.isEmpty) return;
    await FirebaseFirestore.instance.collection('whatsapp_contacts').add({
      'name': _nameCtrl.text.trim().isEmpty ? 'There' : _nameCtrl.text.trim(),
      'phone': _phoneCtrl.text.trim(),
      'category': _catCtrl.text.trim(),
      'status': 'active',
      'followUpCount': 0,
      'inRetryLoop': false,
      'createdAt': FieldValue.serverTimestamp(),
    });
    _nameCtrl.clear();
    _phoneCtrl.clear();
    setState(() => _showForm = false);
    if (mounted)
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('✅ Contact added')));
  }

  @override
  Widget build(BuildContext context) {
    final snap = ref.watch(whatsappContactsStreamProvider);
    return Column(children: [
      // Toolbar
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24),
        child: Row(mainAxisAlignment: MainAxisAlignment.end, children: [
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF25D366)),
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
                  child: Text('No contacts yet',
                      style: TextStyle(color: AppTheme.darkTextSecondary)));
            return ListView.builder(
              padding: const EdgeInsets.fromLTRB(24, 12, 24, 24),
              itemCount: contacts.length,
              itemBuilder: (ctx, i) => _ContactTile(contacts[i]),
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
          border: Border.all(color: const Color(0xFF25D366).withOpacity(0.3)),
        ),
        child: Column(children: [
          Row(children: [
            Expanded(
                child: TextField(
              controller: _nameCtrl,
              style: const TextStyle(color: AppTheme.darkText),
              decoration: const InputDecoration(labelText: 'Name'),
            )),
            const SizedBox(width: 12),
            Expanded(
                child: TextField(
              controller: _phoneCtrl,
              style: const TextStyle(color: AppTheme.darkText),
              decoration: const InputDecoration(
                  labelText: 'Phone * (+92...)', hintText: '+923001234567'),
            )),
            const SizedBox(width: 12),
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

class _ContactTile extends ConsumerWidget {
  final WhatsAppContact c;
  const _ContactTile(this.c);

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
              color: const Color(0xFF25D366).withOpacity(0.1),
              borderRadius: BorderRadius.circular(10),
            ),
            child: const Icon(Icons.chat_rounded,
                color: Color(0xFF25D366), size: 18),
          ),
          const SizedBox(width: 12),
          Expanded(
              child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                Text(c.name,
                    style: const TextStyle(
                        color: AppTheme.darkText,
                        fontWeight: FontWeight.w600,
                        fontSize: 13)),
                Text(c.phone,
                    style: const TextStyle(
                        color: AppTheme.darkTextSecondary, fontSize: 12)),
              ])),
          _WaChip(c.category, AppTheme.primary),
          const SizedBox(width: 6),
          _WaChip('${c.followUpCount} msgs', AppTheme.darkTextSecondary),
          const SizedBox(width: 6),
          _WaChip(c.status,
              c.status == 'active' ? AppTheme.secondary : AppTheme.danger),
          IconButton(
            icon: const Icon(Icons.send_rounded,
                color: Color(0xFF25D366), size: 16),
            onPressed: () => _showSingleSendDialog(context, ref, c),
            tooltip: 'Send Message',
          ),
          IconButton(
            icon: const Icon(Icons.delete_rounded,
                color: AppTheme.danger, size: 16),
            onPressed: () => FirebaseFirestore.instance
                .collection('whatsapp_contacts')
                .doc(c.id)
                .delete(),
          ),
        ]),
      );
}

void _showSingleSendDialog(
    BuildContext context, WidgetRef ref, WhatsAppContact contact) {
  showDialog(
    context: context,
    builder: (ctx) => _SingleSendDialog(contact: contact),
  );
}

class _SingleSendDialog extends ConsumerStatefulWidget {
  final WhatsAppContact contact;
  const _SingleSendDialog({required this.contact});

  @override
  ConsumerState<_SingleSendDialog> createState() => _SingleSendDialogState();
}

class _SingleSendDialogState extends ConsumerState<_SingleSendDialog> {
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
        Uri.parse('$baseUrl/api/whatsapp/send'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'to': widget.contact.phone,
          if (_sendType == 'template')
            'templateName': _templateCtrl.text.trim(),
          if (_sendType == 'text') 'message': _msgCtrl.text.trim(),
        }),
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        if (mounted) Navigator.pop(context);
        if (mounted)
          ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('✅ Message sent successfully')));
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
    final templates = ref.watch(waTemplatesStreamProvider).value ?? [];

    return AlertDialog(
      backgroundColor: AppTheme.darkCard,
      title: Text('Send to ${widget.contact.name}',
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
                decoration:
                    const InputDecoration(hintText: 'Type your message...'),
              ),
            if (_sendType == 'template')
              DropdownButtonFormField<String>(
                dropdownColor: AppTheme.darkCard,
                value: _templateCtrl.text.isEmpty ? null : _templateCtrl.text,
                style: const TextStyle(color: AppTheme.darkText, fontSize: 13),
                items: templates
                    .map((t) => DropdownMenuItem(
                          value: t['name'] as String,
                          child: Text(t['name'] as String),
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
          style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF25D366)),
          onPressed: _sending ? null : _send,
          child: _sending
              ? const SizedBox(
                  width: 18, height: 18, child: CircularProgressIndicator())
              : const Text('Send Message'),
        ),
      ],
    );
  }
}

class _WaChip extends StatelessWidget {
  final String label;
  final Color color;
  const _WaChip(this.label, this.color);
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

class _TemplatesTab extends ConsumerStatefulWidget {
  const _TemplatesTab();
  @override
  ConsumerState<_TemplatesTab> createState() => _TemplatesTabState();
}

class _TemplatesTabState extends ConsumerState<_TemplatesTab> {
  bool _showForm = false;
  final _nameCtrl = TextEditingController();
  final _bodyCtrl = TextEditingController();

  Future<void> _save() async {
    if (_nameCtrl.text.isEmpty) return;
    await FirebaseFirestore.instance.collection('whatsapp_templates').add({
      'name': _nameCtrl.text.trim(),
      'body': _bodyCtrl.text.trim(),
      'channel': 'whatsapp',
      'createdAt': FieldValue.serverTimestamp(),
    });
    _nameCtrl.clear();
    _bodyCtrl.clear();
    setState(() => _showForm = false);
  }

  @override
  Widget build(BuildContext context) {
    final snap = FirebaseFirestore.instance.collection('whatsapp_templates');
    return Column(children: [
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24),
        child: Row(mainAxisAlignment: MainAxisAlignment.end, children: [
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF25D366)),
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
            border: Border.all(color: const Color(0xFF25D366).withOpacity(0.3)),
          ),
          child: Column(children: [
            TextField(
              controller: _nameCtrl,
              style: const TextStyle(color: AppTheme.darkText),
              decoration: const InputDecoration(
                  labelText: 'Template Name (must match Meta approval)'),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: _bodyCtrl,
              maxLines: 4,
              style: const TextStyle(color: AppTheme.darkText),
              decoration: const InputDecoration(
                  labelText: 'Body Preview', hintText: 'Hi {name}, ...'),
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
          stream: snap.orderBy('createdAt', descending: true).snapshots(),
          builder: (ctx, snapshot) {
            final docs = snapshot.data?.docs ?? [];
            if (docs.isEmpty)
              return const Center(
                  child: Text('No templates yet',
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
                        color: Color(0xFF25D366), size: 20),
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
                          if ((d['body'] ?? '').isNotEmpty)
                            Text(d['body'],
                                maxLines: 1,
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

// ── Tab: Logs ───────────────────────────────────────────────────────────

class _LogsTab extends ConsumerWidget {
  const _LogsTab();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final snap = ref.watch(waLogsStreamProvider);
    return snap.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (e, _) => Center(
          child: Text('$e', style: const TextStyle(color: AppTheme.danger))),
      data: (qs) {
        final docs = qs.docs;
        if (docs.isEmpty)
          return const Center(
              child: Text('No logs yet — send a bulk message!',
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
                  color: isSent ? const Color(0xFF25D366) : AppTheme.danger,
                  size: 20,
                ),
                const SizedBox(width: 12),
                Expanded(
                    child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                      Text(d['contactName'] ?? d['phone'] ?? 'Unknown',
                          style: const TextStyle(
                              color: AppTheme.darkText,
                              fontWeight: FontWeight.w600,
                              fontSize: 13)),
                      Text(
                        d['message'] ?? d['templateName'] ?? '',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                            color: AppTheme.darkTextSecondary, fontSize: 12),
                      ),
                    ])),
                Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                  _WaChip(d['status'] ?? '',
                      isSent ? const Color(0xFF25D366) : AppTheme.danger),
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
