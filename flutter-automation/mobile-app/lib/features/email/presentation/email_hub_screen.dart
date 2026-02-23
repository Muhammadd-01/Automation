import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import '../../../core/theme/app_theme.dart';
import '../../../shared/providers/firebase_providers.dart';

// ── Constants ─────────────────────────────────────────────────────────────
const _emailColor = Color(0xFF6366F1);

// ── Firestore Streams ─────────────────────────────────────────────────────
final _emailContactsStream =
    StreamProvider.autoDispose<List<Map<String, dynamic>>>((ref) {
  return FirebaseFirestore.instance
      .collection('contacts')
      .orderBy('createdAt', descending: true)
      .snapshots()
      .map((s) => s.docs.map((d) => {'id': d.id, ...d.data()}).toList());
});

final _emailTemplatesStream =
    StreamProvider.autoDispose<List<Map<String, dynamic>>>((ref) {
  return FirebaseFirestore.instance
      .collection('email_templates')
      .orderBy('createdAt', descending: true)
      .snapshots()
      .map((s) => s.docs.map((d) => {'id': d.id, ...d.data()}).toList());
});

final _emailLogsStream =
    StreamProvider.autoDispose<List<Map<String, dynamic>>>((ref) {
  return FirebaseFirestore.instance
      .collection('email_logs')
      .orderBy('sentAt', descending: true)
      .limit(100)
      .snapshots()
      .map((s) => s.docs.map((d) => {'id': d.id, ...d.data()}).toList());
});

// ── Main Screen ────────────────────────────────────────────────────────────
class EmailHubScreen extends ConsumerStatefulWidget {
  const EmailHubScreen({super.key});

  @override
  ConsumerState<EmailHubScreen> createState() => _EmailHubScreenState();
}

class _EmailHubScreenState extends ConsumerState<EmailHubScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tab;
  bool _sending = false;

  @override
  void initState() {
    super.initState();
    _tab = TabController(length: 4, vsync: this);
  }

  @override
  void dispose() {
    _tab.dispose();
    super.dispose();
  }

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

  void _showBulkSendDialog() {
    showDialog(
      context: context,
      builder: (ctx) => _BulkSendDialog(
        onSend: _sendBulk,
        templateStream: _emailTemplatesStream,
      ),
    );
  }

  Future<void> _sendBulk({
    String? templateId,
    String? subject,
    String? htmlBody,
    String category = 'all',
    bool testMode = false,
  }) async {
    if (!mounted) return;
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
          if (templateId != null) 'templateId': templateId,
          if (subject != null) 'subject': subject,
          if (htmlBody != null) 'htmlBody': htmlBody,
          'category': category,
          'testMode': testMode,
        }),
      );
      final data = jsonDecode(res.body) as Map<String, dynamic>;
      if (!mounted) return;
      final sent = data['sent'] ?? 0;
      final failed = data['failed'] ?? 0;
      final mode = testMode ? ' [TEST MODE]' : '';
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('✅$mode Sent: $sent | Failed: $failed'),
          backgroundColor: AppTheme.secondary,
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
            content: Text('❌ Error: $e'), backgroundColor: AppTheme.danger),
      );
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.darkBg,
      body: Column(
        children: [
          _buildHeader(),
          _buildTabBar(),
          Expanded(
            child: TabBarView(
              controller: _tab,
              children: [
                _CredentialsTab(
                    getToken: _getToken, getBackendUrl: _getBackendUrl),
                _ContactsTab(),
                _TemplatesTab(templateStream: _emailTemplatesStream),
                _LogsTab(logsStream: _emailLogsStream),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHeader() {
    return Container(
      padding: const EdgeInsets.fromLTRB(24, 24, 24, 0),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF6366F1), Color(0xFF8B5CF6)],
              ),
              borderRadius: BorderRadius.circular(14),
            ),
            child:
                const Icon(Icons.email_rounded, color: Colors.white, size: 24),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Email Hub',
                    style: GoogleFonts.inter(
                      fontSize: 22,
                      fontWeight: FontWeight.bold,
                      color: AppTheme.darkText,
                    )),
                Text('Bulk email sending with SMTP/Gmail',
                    style: GoogleFonts.inter(
                      fontSize: 13,
                      color: AppTheme.darkTextSecondary,
                    )),
              ],
            ),
          ),
          if (_sending)
            const SizedBox(
              width: 20,
              height: 20,
              child: CircularProgressIndicator(strokeWidth: 2),
            )
          else
            ElevatedButton.icon(
              icon: const Icon(Icons.send_rounded, size: 16),
              label: const Text('Send Bulk Email'),
              style: ElevatedButton.styleFrom(
                backgroundColor: _emailColor,
                foregroundColor: Colors.white,
                padding:
                    const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(10)),
              ),
              onPressed: _showBulkSendDialog,
            ),
        ],
      ),
    );
  }

  Widget _buildTabBar() {
    return Container(
      margin: const EdgeInsets.fromLTRB(24, 16, 24, 0),
      decoration: BoxDecoration(
        color: AppTheme.darkCard,
        borderRadius: BorderRadius.circular(12),
      ),
      child: TabBar(
        controller: _tab,
        indicator: BoxDecoration(
          color: _emailColor,
          borderRadius: BorderRadius.circular(10),
        ),
        labelColor: Colors.white,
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
    );
  }
}

// ── Seeding Logic ────────────────────────────────────────────────────────
class TemplateSeeder {
  static const String _footer = '''
<hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
<p style="font-size: 14px; color: #6b7280;">
<strong>Nexovate Digital</strong> — Your Digital Growth Partner<br>
🌐 <a href="https://nexovate-digital.vercel.app/" style="color: #3b82f6;">nexovate-digital.vercel.app</a><br>
📺 YouTube: <a href="https://youtube.com/@NexovateDigital" style="color: #ff0000;">Nexovate Digital</a><br>
📱 WhatsApp: <a href="https://wa.me/923128538773" style="color: #22c55e;">+92 312 8538773</a><br>
📸 Instagram: <a href="https://instagram.com/affann_.12" style="color: #ec4899;">@affann_.12</a><br>
💼 LinkedIn: <a href="https://linkedin.com/company/nexovate-digital" style="color: #0077b5;">Nexovate Digital</a><br>
📘 Facebook: <a href="https://facebook.com/nexovatedigital" style="color: #1877f2;">Nexovate Digital</a>
</p>''';

  static const List<Map<String, dynamic>> templates = [
    {
      'title': 'Software Development',
      'subject': 'Scalable Software Solutions for {businessName}',
      'category': 'software_development',
      'content':
          '<p>Hi {name},</p><p>Looking for <strong>scalable and high-performance software solutions</strong>?</p><p>At <strong>Nexovate Digital</strong>, we build custom software systems using <em>Laravel, .NET, Node.js, and Python</em> — tailored for startups and enterprises at a fraction of global market rates.</p><p>From dashboards to automation tools, we code reliable solutions that grow with your business.</p><p><strong>Let\'s discuss your project!</strong></p>$_footer',
    },
    {
      'title': 'Web Development',
      'subject': 'Transform Your Online Presence — {businessName}',
      'category': 'web_development',
      'content':
          '<p>Hi {name},</p><p>Need a <strong>modern, responsive, and SEO-friendly website</strong>?</p><p>Nexovate Digital specializes in cutting-edge web development using <em>React, Next.js, Angular, and TailwindCSS</em>.</p><p>Whether it\'s a landing page or a full enterprise system — we deliver <strong>fast, secure, and futuristic digital platforms</strong>.</p><p>Ready to elevate your online presence?</p>$_footer',
    },
    {
      'title': 'Mobile App Development',
      'subject': 'Your Business in Every Pocket — {businessName}',
      'category': 'mobile_app_development',
      'content':
          '<p>Hi {name},</p><p>Want to reach your customers on <strong>iOS & Android</strong>?</p><p>We design and develop mobile apps using <em>Flutter and React Native</em> — with seamless UI, smooth performance, and cloud-powered backends.</p><p>Let\'s turn your app idea into reality!</p>$_footer',
    },
    {
      'title': 'Graphic Design',
      'subject': 'Professional Branding for {businessName}',
      'category': 'graphic_design',
      'content':
          '<p>Hi {name},</p><p>Looking to <strong>define your brand identity</strong>?</p><p>From branding kits to vector illustrations, our designers craft visuals that make your business stand out.</p><ul><li>🎨 Logo Design & Branding</li><li>📦 Packaging Design</li><li>✨ Vector Illustrations</li><li>📱 Social Media Graphics</li></ul>$_footer',
    },
    {
      'title': 'UI/UX Design',
      'subject': 'Optimize Your Conversions — {businessName}',
      'category': 'ui_ux_design',
      'content':
          '<p>Hi {name},</p><p>Is your website or app <strong>converting visitors into customers</strong>?</p><p>We design sleek, user-friendly interfaces backed by <em>user research and modern design principles</em>.</p>$_footer',
    },
    {
      'title': 'SEO Services',
      'subject': 'Rank on Page 1 of Google — {businessName}',
      'category': 'seo',
      'content':
          '<p>Hi {name},</p><p>Want to <strong>rank higher on Google</strong>?</p><p>Our SEO services deliver real results: Keyword Research, Quality Backlinks, On-Page Optimization, and Analytics.</p>$_footer',
    },
    {
      'title': 'Digital Marketing',
      'subject': 'Grow Your Brand Online — {businessName}',
      'category': 'digital_marketing',
      'content':
          '<p>Hi {name},</p><p>Ready to <strong>grow your brand online</strong>?</p><p>We handle: Social media growth, Ad campaigns (Meta, Google), Content Marketing, and Brand Management.</p>$_footer',
    },
    {
      'title': 'Shopify Store Development',
      'subject': 'Premium Shopify Store for {businessName}',
      'category': 'shopify',
      'content':
          '<p>Hi {name},</p><p>Want a <strong>premium, high-converting Shopify store</strong>?</p><p>We build complete Shopify solutions: Custom Themes, Product Setup, Payment Integrations, and Apps.</p>$_footer',
    },
  ];

  static Future<void> checkAndSeed() async {
    final db = FirebaseFirestore.instance;

    // Check templates
    final templatesSnap = await db.collection('email_templates').limit(1).get();
    if (templatesSnap.docs.isEmpty) {
      final batch = db.batch();
      for (final t in templates) {
        final ref = db.collection('email_templates').doc();
        batch.set(ref, {
          ...t,
          'active': true,
          'channel': 'email',
          'createdAt': FieldValue.serverTimestamp(),
        });
      }
      await batch.commit();
    }

    // Check credentials
    final credDoc =
        await db.collection('channel_credentials').doc('email').get();
    if (!credDoc.exists) {
      await db.collection('channel_credentials').doc('email').set({
        'senderEmail': 'nexovatedigital.co@gmail.com',
        'appPassword': 'Password123',
        'businessName': 'Nexovate Digital',
        'smtpHost': 'smtp.gmail.com',
        'smtpPort': '587',
        'updatedAt': FieldValue.serverTimestamp(),
      });
    }
  }
}

// ── Credentials Tab ────────────────────────────────────────────────────────
class _CredentialsTab extends ConsumerStatefulWidget {
  final Future<String?> Function() getToken;
  final Future<String> Function() getBackendUrl;
  const _CredentialsTab({required this.getToken, required this.getBackendUrl});

  @override
  ConsumerState<_CredentialsTab> createState() => _CredentialsTabState();
}

class _CredentialsTabState extends ConsumerState<_CredentialsTab> {
  final _senderEmailCtrl = TextEditingController();
  final _appPasswordCtrl = TextEditingController();
  final _businessNameCtrl = TextEditingController();
  final _smtpHostCtrl = TextEditingController(text: 'smtp.gmail.com');
  final _smtpPortCtrl = TextEditingController(text: '587');
  final _testEmailCtrl = TextEditingController();
  bool _saving = false, _testing = false, _obscure = true;
  final _db = FirebaseFirestore.instance;

  @override
  void initState() {
    super.initState();
    _init();
  }

  Future<void> _init() async {
    await TemplateSeeder.checkAndSeed();
    _load();
  }

  Future<void> _load() async {
    final doc = await _db.collection('channel_credentials').doc('email').get();
    if (doc.exists) {
      final d = doc.data()!;
      _senderEmailCtrl.text = d['senderEmail'] ?? '';
      _appPasswordCtrl.text = d['appPassword'] ?? '';
      _businessNameCtrl.text = d['businessName'] ?? '';
      _smtpHostCtrl.text = d['smtpHost'] ?? 'smtp.gmail.com';
      _smtpPortCtrl.text = d['smtpPort'] ?? '587';
      if (mounted) setState(() {});
    }
  }

  Future<void> _save() async {
    setState(() => _saving = true);
    await _db.collection('channel_credentials').doc('email').set({
      'senderEmail': _senderEmailCtrl.text.trim(),
      'appPassword': _appPasswordCtrl.text.trim(),
      'businessName': _businessNameCtrl.text.trim(),
      'smtpHost': _smtpHostCtrl.text.trim(),
      'smtpPort': _smtpPortCtrl.text.trim(),
      'updatedAt': Timestamp.now(),
    }, SetOptions(merge: true));
    setState(() => _saving = false);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
            content: Text('✅ Credentials saved'),
            backgroundColor: AppTheme.secondary),
      );
    }
  }

  Future<void> _test() async {
    setState(() => _testing = true);
    try {
      final token = await widget.getToken();
      final baseUrl = await widget.getBackendUrl();
      final res = await http.post(
        Uri.parse('$baseUrl/api/email/test'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token'
        },
        body: jsonEncode({
          'testEmail': _testEmailCtrl.text.trim().isEmpty
              ? null
              : _testEmailCtrl.text.trim()
        }),
      );
      final data = jsonDecode(res.body);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(res.statusCode == 200
              ? '✅ ${data['message']}'
              : '❌ ${data['error']}'),
          backgroundColor:
              res.statusCode == 200 ? AppTheme.secondary : AppTheme.danger,
        ));
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('❌ $e'), backgroundColor: AppTheme.danger),
        );
      }
    } finally {
      if (mounted) setState(() => _testing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Setup guide
          _InfoCard(
            color: _emailColor,
            icon: Icons.info_rounded,
            title: 'Gmail Setup Guide',
            steps: const [
              '1. Use Gmail App Password — NOT your regular Gmail password',
              '2. Go to Google Account → Security → 2-Step Verification → App passwords',
              '3. Create an app password and paste it below',
              '4. SMTP Host: smtp.gmail.com  |  Port: 587',
              '5. Gmail free account: max ~500 emails/day',
            ],
          ),
          const SizedBox(height: 20),
          // Fields
          _Field(
              label: 'Sender Email (Gmail) *',
              ctrl: _senderEmailCtrl,
              hint: 'nexovatedigital.co@gmail.com'),
          const SizedBox(height: 12),
          Stack(
            alignment: Alignment.centerRight,
            children: [
              _Field(
                label: 'Gmail App Password *',
                ctrl: _appPasswordCtrl,
                hint: '16-character app password',
                obscure: _obscure,
              ),
              Padding(
                padding: const EdgeInsets.only(right: 12, top: 8),
                child: IconButton(
                  icon: Icon(
                      _obscure
                          ? Icons.visibility_rounded
                          : Icons.visibility_off_rounded,
                      color: AppTheme.darkTextSecondary,
                      size: 18),
                  onPressed: () => setState(() => _obscure = !_obscure),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          _Field(
              label: 'Business Name *',
              ctrl: _businessNameCtrl,
              hint: 'Nexovate Digital'),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                  child: _Field(
                      label: 'SMTP Host',
                      ctrl: _smtpHostCtrl,
                      hint: 'smtp.gmail.com')),
              const SizedBox(width: 12),
              SizedBox(
                  width: 120,
                  child:
                      _Field(label: 'Port', ctrl: _smtpPortCtrl, hint: '587')),
            ],
          ),
          const SizedBox(height: 20),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              icon: _saving
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(
                          strokeWidth: 2, color: Colors.white))
                  : const Icon(Icons.save_rounded, size: 18),
              label: const Text('Save Credentials'),
              style: ElevatedButton.styleFrom(
                backgroundColor: _emailColor,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(10)),
              ),
              onPressed: _saving ? null : _save,
            ),
          ),
          const SizedBox(height: 24),
          const Divider(color: AppTheme.darkBorder),
          const SizedBox(height: 16),
          Text('Send Test Email',
              style: GoogleFonts.inter(
                  fontSize: 14,
                  fontWeight: FontWeight.bold,
                  color: AppTheme.darkText)),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: _Field(
                  label: 'Test recipient (leave blank = sender email)',
                  ctrl: _testEmailCtrl,
                  hint: 'test@example.com',
                ),
              ),
              const SizedBox(width: 12),
              ElevatedButton.icon(
                icon: _testing
                    ? const SizedBox(
                        width: 14,
                        height: 14,
                        child: CircularProgressIndicator(
                            strokeWidth: 2, color: Colors.white))
                    : const Icon(Icons.send_rounded, size: 16),
                label: const Text('Send Test'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.white24,
                  foregroundColor: Colors.white,
                  padding:
                      const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10)),
                ),
                onPressed: _testing ? null : _test,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

// ── Contacts Tab ───────────────────────────────────────────────────────────
class _ContactsTab extends ConsumerStatefulWidget {
  @override
  ConsumerState<_ContactsTab> createState() => _ContactsTabState();
}

class _ContactsTabState extends ConsumerState<_ContactsTab> {
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _bizCtrl = TextEditingController();
  final _catCtrl = TextEditingController(text: 'general');
  final _db = FirebaseFirestore.instance;
  bool _showForm = false;

  Future<void> _add() async {
    if (_emailCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Email is required')),
      );
      return;
    }
    await _db.collection('contacts').add({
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
    setState(() => _showForm = false);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
            content: Text('✅ Contact added'),
            backgroundColor: AppTheme.secondary),
      );
    }
  }

  Future<void> _delete(String id) async {
    await _db.collection('contacts').doc(id).delete();
  }

  @override
  Widget build(BuildContext context) {
    final contactsAsync = ref.watch(_emailContactsStream);
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(24),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Email Contacts',
                  style: GoogleFonts.inter(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                      color: AppTheme.darkText)),
              ElevatedButton.icon(
                icon: Icon(_showForm ? Icons.close_rounded : Icons.add_rounded,
                    size: 16),
                label: Text(_showForm ? 'Cancel' : 'Add Contact'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: _emailColor,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8)),
                ),
                onPressed: () => setState(() => _showForm = !_showForm),
              ),
            ],
          ),
        ),
        if (_showForm)
          Container(
            margin: const EdgeInsets.fromLTRB(24, 0, 24, 16),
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
                      child: _Field(
                          label: 'Name', ctrl: _nameCtrl, hint: 'John Doe')),
                  const SizedBox(width: 12),
                  Expanded(
                      child: _Field(
                          label: 'Email *',
                          ctrl: _emailCtrl,
                          hint: 'john@example.com')),
                ]),
                const SizedBox(height: 12),
                Row(children: [
                  Expanded(
                      child: _Field(
                          label: 'Business Name',
                          ctrl: _bizCtrl,
                          hint: 'Acme Corp')),
                  const SizedBox(width: 12),
                  Expanded(
                      child: _Field(
                          label: 'Category', ctrl: _catCtrl, hint: 'general')),
                ]),
                const SizedBox(height: 12),
                Align(
                  alignment: Alignment.centerRight,
                  child: ElevatedButton(
                    onPressed: _add,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: _emailColor,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8)),
                    ),
                    child: const Text('Add Contact'),
                  ),
                ),
              ],
            ),
          ),
        Expanded(
          child: contactsAsync.when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (e, _) => Center(
                child: Text('Error: $e',
                    style: const TextStyle(color: AppTheme.danger))),
            data: (contacts) {
              if (contacts.isEmpty) {
                return Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.people_outline_rounded,
                          size: 48, color: AppTheme.darkTextSecondary),
                      const SizedBox(height: 12),
                      Text('No contacts yet',
                          style: GoogleFonts.inter(
                              color: AppTheme.darkTextSecondary)),
                    ],
                  ),
                );
              }
              return ListView.builder(
                padding: const EdgeInsets.symmetric(horizontal: 24),
                itemCount: contacts.length,
                itemBuilder: (ctx, i) {
                  final c = contacts[i];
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
                                color: _emailColor,
                                fontWeight: FontWeight.bold),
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
                              if ((c['businessName'] as String? ?? '')
                                  .isNotEmpty)
                                Text(c['businessName'],
                                    style: const TextStyle(
                                        fontSize: 11,
                                        color: AppTheme.darkTextSecondary)),
                            ],
                          ),
                        ),
                        _StatusBadge(c['category'] ?? 'general', _emailColor),
                        const SizedBox(width: 8),
                        _StatusBadge(
                            c['status'] == 'active' ? 'Active' : 'Paused',
                            c['status'] == 'active'
                                ? AppTheme.secondary
                                : AppTheme.danger),
                        const SizedBox(width: 8),
                        Text('✉️ ${c['followUpCount'] ?? 0}',
                            style: const TextStyle(
                                fontSize: 11,
                                color: AppTheme.darkTextSecondary)),
                        IconButton(
                          icon: const Icon(Icons.send_rounded,
                              size: 16, color: _emailColor),
                          onPressed: () =>
                              _showSingleEmailDialog(context, ref, c),
                          tooltip: 'Send Email',
                        ),
                        IconButton(
                          icon: const Icon(Icons.delete_rounded,
                              size: 16, color: AppTheme.danger),
                          onPressed: () => _delete(c['id']),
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

void _showSingleEmailDialog(
    BuildContext context, WidgetRef ref, Map<String, dynamic> contact) {
  showDialog(
    context: context,
    builder: (ctx) => _SingleEmailDialog(contact: contact),
  );
}

class _SingleEmailDialog extends ConsumerStatefulWidget {
  final Map<String, dynamic> contact;
  const _SingleEmailDialog({required this.contact});

  @override
  ConsumerState<_SingleEmailDialog> createState() => _SingleEmailDialogState();
}

class _SingleEmailDialogState extends ConsumerState<_SingleEmailDialog> {
  final _subjectCtrl = TextEditingController();
  final _contentCtrl = TextEditingController();
  final _templateCtrl = TextEditingController();
  String _sendType = 'direct'; // 'direct' or 'template'
  bool _sending = false;

  Future<void> _send() async {
    setState(() => _sending = true);
    try {
      final baseUrl = ref.read(backendUrlProvider);
      final token = await FirebaseAuth.instance.currentUser?.getIdToken();

      final response = await http.post(
        Uri.parse('$baseUrl/api/email/send-single'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'to': widget.contact['email'],
          if (_sendType == 'template') 'templateId': _templateCtrl.text,
          if (_sendType == 'direct') ...{
            'subject': _subjectCtrl.text.trim(),
            'content': _contentCtrl.text.trim(),
          }
        }),
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        if (mounted) Navigator.pop(context);
        if (mounted)
          ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('✅ Email sent successfully')));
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
    final templates = ref.watch(_emailTemplatesStream).value ?? [];

    return AlertDialog(
      backgroundColor: AppTheme.darkCard,
      title: Text('Email to ${widget.contact['name']}',
          style: const TextStyle(color: AppTheme.darkText, fontSize: 18)),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(children: [
              Radio<String>(
                  value: 'direct',
                  groupValue: _sendType,
                  onChanged: (v) => setState(() => _sendType = v!)),
              const Text('Direct',
                  style: TextStyle(color: AppTheme.darkText, fontSize: 13)),
              const SizedBox(width: 12),
              Radio<String>(
                  value: 'template',
                  groupValue: _sendType,
                  onChanged: (v) => setState(() => _sendType = v!)),
              const Text('Template',
                  style: TextStyle(color: AppTheme.darkText, fontSize: 13)),
            ]),
            if (_sendType == 'direct') ...[
              TextField(
                controller: _subjectCtrl,
                style: const TextStyle(color: AppTheme.darkText, fontSize: 13),
                decoration: const InputDecoration(labelText: 'Subject'),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _contentCtrl,
                maxLines: 5,
                style: const TextStyle(color: AppTheme.darkText, fontSize: 13),
                decoration: const InputDecoration(hintText: 'HTML content...'),
              ),
            ],
            if (_sendType == 'template')
              DropdownButtonFormField<String>(
                dropdownColor: AppTheme.darkCard,
                value: _templateCtrl.text.isEmpty ? null : _templateCtrl.text,
                style: const TextStyle(color: AppTheme.darkText, fontSize: 13),
                items: templates
                    .map((t) => DropdownMenuItem(
                          value: t['id'] as String,
                          child: Text(t['title'] as String,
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
          style: ElevatedButton.styleFrom(backgroundColor: _emailColor),
          onPressed: _sending ? null : _send,
          child: _sending
              ? const SizedBox(
                  width: 18, height: 18, child: CircularProgressIndicator())
              : const Text('Send Email'),
        ),
      ],
    );
  }
}

// ── Templates Tab ──────────────────────────────────────────────────────────
class _TemplatesTab extends ConsumerStatefulWidget {
  final AutoDisposeStreamProvider<List<Map<String, dynamic>>> templateStream;
  const _TemplatesTab({required this.templateStream});

  @override
  ConsumerState<_TemplatesTab> createState() => _TemplatesTabState();
}

class _TemplatesTabState extends ConsumerState<_TemplatesTab> {
  final _titleCtrl = TextEditingController();
  final _subjectCtrl = TextEditingController();
  final _contentCtrl = TextEditingController();
  final _categoryCtrl = TextEditingController(text: 'general');
  final _db = FirebaseFirestore.instance;
  bool _showForm = false;
  String? _editId;

  void _openForm([Map<String, dynamic>? t]) {
    _editId = t?['id'];
    _titleCtrl.text = t?['title'] ?? '';
    _subjectCtrl.text = t?['subject'] ?? '';
    _contentCtrl.text = t?['content'] ?? '';
    _categoryCtrl.text = t?['category'] ?? 'general';
    setState(() => _showForm = true);
  }

  Future<void> _save() async {
    final data = {
      'title': _titleCtrl.text.trim(),
      'subject': _subjectCtrl.text.trim(),
      'content': _contentCtrl.text.trim(),
      'category': _categoryCtrl.text.trim(),
      'active': true,
      'channel': 'email',
      'createdAt': Timestamp.now(),
    };
    if (_editId != null) {
      await _db.collection('email_templates').doc(_editId).update(data);
    } else {
      await _db.collection('email_templates').add(data);
    }
    setState(() => _showForm = false);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
            content: Text('✅ Template saved'),
            backgroundColor: AppTheme.secondary),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final templatesAsync = ref.watch(widget.templateStream);
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(24),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('Email Templates',
                    style: GoogleFonts.inter(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                        color: AppTheme.darkText)),
                Text('Supports {name}, {email}, {businessName}, {category}',
                    style: const TextStyle(
                        fontSize: 11, color: AppTheme.darkTextSecondary)),
              ]),
              ElevatedButton.icon(
                icon: const Icon(Icons.add_rounded, size: 16),
                label: const Text('New Template'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: _emailColor,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8)),
                ),
                onPressed: () => _openForm(),
              ),
            ],
          ),
        ),
        if (_showForm)
          Container(
            margin: const EdgeInsets.fromLTRB(24, 0, 24, 16),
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
                      child: _Field(
                          label: 'Template Title *',
                          ctrl: _titleCtrl,
                          hint: 'Web Dev Outreach')),
                  const SizedBox(width: 12),
                  SizedBox(
                      width: 180,
                      child: _Field(
                          label: 'Category',
                          ctrl: _categoryCtrl,
                          hint: 'general')),
                ]),
                const SizedBox(height: 12),
                _Field(
                    label: 'Email Subject *',
                    ctrl: _subjectCtrl,
                    hint: 'Hi {name}, let\'s grow {businessName}'),
                const SizedBox(height: 12),
                _Field(
                    label: 'HTML Body',
                    ctrl: _contentCtrl,
                    hint: '<p>Hello {name},</p>',
                    maxLines: 8),
                const SizedBox(height: 12),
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
                      child: const Text('Save'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        Expanded(
          child: templatesAsync.when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (e, _) => Center(
                child:
                    Text('$e', style: const TextStyle(color: AppTheme.danger))),
            data: (templates) {
              if (templates.isEmpty) {
                return Center(
                  child: Column(mainAxisSize: MainAxisSize.min, children: [
                    const Icon(Icons.email_outlined,
                        size: 48, color: AppTheme.darkTextSecondary),
                    const SizedBox(height: 12),
                    Text('No templates yet',
                        style: GoogleFonts.inter(
                            color: AppTheme.darkTextSecondary)),
                    const SizedBox(height: 8),
                    Text(
                        'Run seed_email_templates.js to load pre-built templates',
                        style: const TextStyle(
                            fontSize: 11, color: AppTheme.darkTextSecondary)),
                  ]),
                );
              }
              return ListView.builder(
                padding: const EdgeInsets.symmetric(horizontal: 24),
                itemCount: templates.length,
                itemBuilder: (ctx, i) {
                  final t = templates[i];
                  return Container(
                    margin: const EdgeInsets.only(bottom: 8),
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: AppTheme.darkCard,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: AppTheme.darkBorder),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(children: [
                          const Icon(Icons.email_rounded,
                              color: _emailColor, size: 18),
                          const SizedBox(width: 10),
                          Expanded(
                              child: Text(t['title'] ?? '',
                                  style: GoogleFonts.inter(
                                      fontSize: 13,
                                      fontWeight: FontWeight.w600,
                                      color: AppTheme.darkText))),
                          _StatusBadge(t['category'] ?? 'general', _emailColor),
                          IconButton(
                            icon: const Icon(Icons.edit_rounded,
                                size: 14, color: AppTheme.darkTextSecondary),
                            onPressed: () => _openForm(t),
                          ),
                          IconButton(
                            icon: const Icon(Icons.delete_rounded,
                                size: 14, color: AppTheme.danger),
                            onPressed: () => _db
                                .collection('email_templates')
                                .doc(t['id'])
                                .delete(),
                          ),
                        ]),
                        if ((t['subject'] as String? ?? '').isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: Text('Subject: ${t['subject']}',
                                style: const TextStyle(
                                    fontSize: 11,
                                    color: AppTheme.darkTextSecondary)),
                          ),
                        const SizedBox(height: 6),
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                              color: AppTheme.darkBg,
                              borderRadius: BorderRadius.circular(6)),
                          child: Text(
                            (t['content'] as String? ?? '').length > 120
                                ? '${(t['content'] as String).substring(0, 120)}...'
                                : t['content'] ?? '',
                            style: const TextStyle(
                                fontSize: 11,
                                color: AppTheme.darkTextSecondary),
                          ),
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

// ── Logs Tab ───────────────────────────────────────────────────────────────
class _LogsTab extends ConsumerWidget {
  final AutoDisposeStreamProvider<List<Map<String, dynamic>>> logsStream;
  const _LogsTab({required this.logsStream});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final logsAsync = ref.watch(logsStream);
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(24),
          child: Row(
            children: [
              Text('Email Logs',
                  style: GoogleFonts.inter(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                      color: AppTheme.darkText)),
              const Spacer(),
              Text('Last 100 entries',
                  style: const TextStyle(
                      fontSize: 12, color: AppTheme.darkTextSecondary)),
            ],
          ),
        ),
        Expanded(
          child: logsAsync.when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (e, _) => Center(
                child:
                    Text('$e', style: const TextStyle(color: AppTheme.danger))),
            data: (logs) {
              if (logs.isEmpty) {
                return Center(
                  child: Column(mainAxisSize: MainAxisSize.min, children: [
                    const Icon(Icons.inbox_rounded,
                        size: 48, color: AppTheme.darkTextSecondary),
                    const SizedBox(height: 12),
                    Text('No email logs yet',
                        style: GoogleFonts.inter(
                            color: AppTheme.darkTextSecondary)),
                  ]),
                );
              }
              return ListView.builder(
                padding: const EdgeInsets.symmetric(horizontal: 24),
                itemCount: logs.length,
                itemBuilder: (ctx, i) {
                  final l = logs[i];
                  final status = l['status'] ?? 'unknown';
                  final statusColor = status == 'sent'
                      ? AppTheme.secondary
                      : status == 'test'
                          ? _emailColor
                          : status == 'failed'
                              ? AppTheme.danger
                              : AppTheme.darkTextSecondary;
                  final ts = (l['sentAt'] as Timestamp?)?.toDate();
                  return Container(
                    margin: const EdgeInsets.only(bottom: 8),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: AppTheme.darkCard,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: statusColor.withOpacity(0.2)),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 8,
                          height: 8,
                          decoration: BoxDecoration(
                              color: statusColor, shape: BoxShape.circle),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                    l['contactEmail'] ??
                                        l['contactName'] ??
                                        'Unknown',
                                    style: GoogleFonts.inter(
                                        fontSize: 13,
                                        fontWeight: FontWeight.w600,
                                        color: AppTheme.darkText)),
                                if ((l['subject'] as String? ?? '').isNotEmpty)
                                  Text('Sub: ${l['subject']}',
                                      style: const TextStyle(
                                          fontSize: 11,
                                          color: AppTheme.darkTextSecondary)),
                                if ((l['error'] as String? ?? '').isNotEmpty)
                                  Text('⚠️ ${l['error']}',
                                      style: const TextStyle(
                                          fontSize: 11,
                                          color: AppTheme.danger)),
                              ]),
                        ),
                        _StatusBadge(status.toUpperCase(), statusColor),
                        const SizedBox(width: 8),
                        Text(
                          ts != null ? _fmt(ts) : '',
                          style: const TextStyle(
                              fontSize: 10, color: AppTheme.darkTextSecondary),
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

  String _fmt(DateTime dt) {
    final now = DateTime.now();
    final diff = now.difference(dt);
    if (diff.inMinutes < 1) return 'just now';
    if (diff.inHours < 1) return '${diff.inMinutes}m ago';
    if (diff.inDays < 1) return '${diff.inHours}h ago';
    return '${dt.day}/${dt.month}';
  }
}

// ── Bulk Send Dialog ───────────────────────────────────────────────────────
class _BulkSendDialog extends ConsumerStatefulWidget {
  final Future<void> Function({
    String? templateId,
    String? subject,
    String? htmlBody,
    String category,
    bool testMode,
  }) onSend;
  final AutoDisposeStreamProvider<List<Map<String, dynamic>>> templateStream;

  const _BulkSendDialog({required this.onSend, required this.templateStream});

  @override
  ConsumerState<_BulkSendDialog> createState() => _BulkSendDialogState();
}

class _BulkSendDialogState extends ConsumerState<_BulkSendDialog> {
  final _subjectCtrl = TextEditingController();
  final _bodyCtrl = TextEditingController();
  String _category = 'all';
  String? _selectedTemplateId;
  bool _useTemplate = true;
  bool _testMode = false;
  bool _sending = false;

  @override
  Widget build(BuildContext context) {
    final templatesAsync = ref.watch(widget.templateStream);
    final templates = templatesAsync.valueOrNull ?? [];

    return Dialog(
      backgroundColor: AppTheme.darkCard,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: SizedBox(
        width: 540,
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(children: [
                const Icon(Icons.send_rounded, color: _emailColor, size: 20),
                const SizedBox(width: 10),
                Text('Send Bulk Email',
                    style: GoogleFonts.inter(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                        color: AppTheme.darkText)),
                const Spacer(),
                IconButton(
                    icon: const Icon(Icons.close_rounded,
                        color: AppTheme.darkTextSecondary),
                    onPressed: () => Navigator.pop(context)),
              ]),
              const SizedBox(height: 16),
              // Template vs custom toggle
              Row(children: [
                _ToggleChip('Use Template', _useTemplate,
                    () => setState(() => _useTemplate = true)),
                const SizedBox(width: 8),
                _ToggleChip('Custom Message', !_useTemplate,
                    () => setState(() => _useTemplate = false)),
              ]),
              const SizedBox(height: 16),
              if (_useTemplate) ...[
                Text('Select Template',
                    style: const TextStyle(
                        fontSize: 12, color: AppTheme.darkTextSecondary)),
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  decoration: BoxDecoration(
                    color: AppTheme.darkBg,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: AppTheme.darkBorder),
                  ),
                  child: DropdownButton<String?>(
                    isExpanded: true,
                    value: _selectedTemplateId,
                    dropdownColor: AppTheme.darkCard,
                    underline: const SizedBox(),
                    hint: const Text('Choose a template',
                        style: TextStyle(color: AppTheme.darkTextSecondary)),
                    items: templates
                        .map((t) => DropdownMenuItem(
                              value: t['id'] as String,
                              child: Text(t['title'] ?? '',
                                  style: const TextStyle(
                                      color: AppTheme.darkText, fontSize: 13)),
                            ))
                        .toList(),
                    onChanged: (v) => setState(() => _selectedTemplateId = v),
                  ),
                ),
              ] else ...[
                _Field(
                    label: 'Subject *',
                    ctrl: _subjectCtrl,
                    hint: 'Hi {name}, let\'s talk growth'),
                const SizedBox(height: 12),
                _Field(
                    label: 'HTML Body',
                    ctrl: _bodyCtrl,
                    hint: '<p>Hello {name},</p>',
                    maxLines: 6),
              ],
              const SizedBox(height: 16),
              Row(children: [
                Expanded(
                    child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                      const Text('Category Filter',
                          style: TextStyle(
                              fontSize: 12, color: AppTheme.darkTextSecondary)),
                      const SizedBox(height: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        decoration: BoxDecoration(
                          color: AppTheme.darkBg,
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: AppTheme.darkBorder),
                        ),
                        child: DropdownButton<String>(
                          isExpanded: true,
                          value: _category,
                          dropdownColor: AppTheme.darkCard,
                          underline: const SizedBox(),
                          items: [
                            'all',
                            'general',
                            'web-dev',
                            'seo',
                            'marketing',
                            'ecommerce',
                            'social-media',
                            'branding',
                            'mobile-app',
                            'follow-up'
                          ]
                              .map((c) => DropdownMenuItem(
                                  value: c,
                                  child: Text(c,
                                      style: const TextStyle(
                                          color: AppTheme.darkText,
                                          fontSize: 13))))
                              .toList(),
                          onChanged: (v) => setState(() => _category = v!),
                        ),
                      ),
                    ])),
              ]),
              const SizedBox(height: 12),
              // Test mode toggle
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: AppTheme.info.withOpacity(0.08),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: AppTheme.info.withOpacity(0.3)),
                ),
                child: Row(children: [
                  Switch(
                    value: _testMode,
                    onChanged: (v) => setState(() => _testMode = v),
                    activeColor: AppTheme.info,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(_testMode ? '🔬 Test Mode ON' : 'Test Mode OFF',
                              style: TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w600,
                                  color: _testMode
                                      ? AppTheme.info
                                      : AppTheme.darkTextSecondary)),
                          Text(
                              _testMode
                                  ? 'Emails will be logged but NOT actually sent'
                                  : 'Emails will be sent for real',
                              style: const TextStyle(
                                  fontSize: 11,
                                  color: AppTheme.darkTextSecondary)),
                        ]),
                  ),
                ]),
              ),
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  icon: _sending
                      ? const SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(
                              strokeWidth: 2, color: Colors.white))
                      : Icon(
                          _testMode
                              ? Icons.science_rounded
                              : Icons.send_rounded,
                          size: 16),
                  label: Text(_testMode ? 'Run Test Send' : 'Send Now'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: _testMode ? AppTheme.info : _emailColor,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10)),
                  ),
                  onPressed: _sending
                      ? null
                      : () async {
                          setState(() => _sending = true);
                          Navigator.pop(context);
                          await widget.onSend(
                            templateId:
                                _useTemplate ? _selectedTemplateId : null,
                            subject:
                                _useTemplate ? null : _subjectCtrl.text.trim(),
                            htmlBody:
                                _useTemplate ? null : _bodyCtrl.text.trim(),
                            category: _category,
                            testMode: _testMode,
                          );
                          setState(() => _sending = false);
                        },
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ToggleChip extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;
  const _ToggleChip(this.label, this.selected, this.onTap);

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        decoration: BoxDecoration(
          color: selected ? _emailColor : AppTheme.darkBg,
          borderRadius: BorderRadius.circular(20),
          border:
              Border.all(color: selected ? _emailColor : AppTheme.darkBorder),
        ),
        child: Text(label,
            style: TextStyle(
                fontSize: 12,
                color: selected ? Colors.white : AppTheme.darkTextSecondary,
                fontWeight: FontWeight.w600)),
      ),
    );
  }
}

// ── Shared Widgets ─────────────────────────────────────────────────────────
class _Field extends StatelessWidget {
  final String label;
  final TextEditingController ctrl;
  final String hint;
  final bool obscure;
  final int? maxLines;
  const _Field(
      {required this.label,
      required this.ctrl,
      required this.hint,
      this.obscure = false,
      this.maxLines = 1});

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: ctrl,
      obscureText: obscure,
      maxLines: obscure ? 1 : maxLines,
      style: const TextStyle(color: AppTheme.darkText, fontSize: 13),
      decoration: InputDecoration(
        labelText: label,
        hintText: hint,
        hintStyle:
            const TextStyle(color: AppTheme.darkTextSecondary, fontSize: 12),
        filled: true,
        fillColor: AppTheme.darkBg,
        border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(10),
            borderSide: const BorderSide(color: AppTheme.darkBorder)),
        enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(10),
            borderSide: const BorderSide(color: AppTheme.darkBorder)),
        focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(10),
            borderSide: const BorderSide(color: _emailColor)),
        labelStyle:
            const TextStyle(color: AppTheme.darkTextSecondary, fontSize: 12),
        contentPadding:
            const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      ),
    );
  }
}

class _StatusBadge extends StatelessWidget {
  final String label;
  final Color color;
  const _StatusBadge(this.label, this.color);

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
      decoration: BoxDecoration(
          color: color.withOpacity(0.1),
          borderRadius: BorderRadius.circular(5)),
      child: Text(label,
          style: TextStyle(
              fontSize: 10, color: color, fontWeight: FontWeight.w600)),
    );
  }
}

class _InfoCard extends StatelessWidget {
  final Color color;
  final IconData icon;
  final String title;
  final List<String> steps;
  const _InfoCard(
      {required this.color,
      required this.icon,
      required this.title,
      required this.steps});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: color.withOpacity(0.08),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.withOpacity(0.3)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(children: [
            Icon(icon, color: color, size: 16),
            const SizedBox(width: 8),
            Text(title,
                style: TextStyle(
                    fontSize: 13, fontWeight: FontWeight.bold, color: color)),
          ]),
          const SizedBox(height: 10),
          ...steps.map((s) => Padding(
                padding: const EdgeInsets.only(bottom: 4),
                child: Text(s,
                    style: const TextStyle(
                        fontSize: 12, color: AppTheme.darkTextSecondary)),
              )),
        ],
      ),
    );
  }
}
