import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import '../../../../core/theme/app_theme.dart';
import '../../../../shared/widgets/hub_widgets.dart';

const _emailColor = Color(0xFF6366F1);

class EmailCredentialsTab extends ConsumerStatefulWidget {
  const EmailCredentialsTab({super.key});

  @override
  ConsumerState<EmailCredentialsTab> createState() =>
      _EmailCredentialsTabState();
}

class _EmailCredentialsTabState extends ConsumerState<EmailCredentialsTab> {
  final _senderCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  final _bizCtrl = TextEditingController();
  final _hostCtrl = TextEditingController();
  final _portCtrl = TextEditingController();
  bool _saving = false;
  bool _testing = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final doc = await FirebaseFirestore.instance
        .collection('channel_credentials')
        .doc('email')
        .get();
    if (doc.exists) {
      final d = doc.data()!;
      _senderCtrl.text = d['senderEmail'] ?? '';
      _passCtrl.text = d['appPassword'] ?? '';
      _bizCtrl.text = d['businessName'] ?? '';
      _hostCtrl.text = d['smtpHost'] ?? 'smtp.gmail.com';
      _portCtrl.text = d['smtpPort'] ?? '587';
    }
  }

  Future<void> _save() async {
    setState(() => _saving = true);
    await FirebaseFirestore.instance
        .collection('channel_credentials')
        .doc('email')
        .set({
      'senderEmail': _senderCtrl.text.trim(),
      'appPassword': _passCtrl.text.trim(),
      'businessName': _bizCtrl.text.trim(),
      'smtpHost': _hostCtrl.text.trim(),
      'smtpPort': _portCtrl.text.trim(),
      'updatedAt': FieldValue.serverTimestamp(),
    });
    if (mounted) {
      setState(() => _saving = false);
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('✅ Credentials saved'),
          backgroundColor: AppTheme.secondary));
    }
  }

  Future<void> _testEmail() async {
    setState(() => _testing = true);
    try {
      final user = FirebaseAuth.instance.currentUser;
      final token = await user?.getIdToken();
      final settings = await FirebaseFirestore.instance
          .collection('settings')
          .doc('system')
          .get();
      final baseUrl = (settings.data()?['backendUrl'] ?? '')
          .toString()
          .replaceAll(RegExp(r'/$'), '');

      final res = await http.post(
        Uri.parse('$baseUrl/api/email/test-smtp'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );
      if (mounted) {
        if (res.statusCode == 200) {
          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
              content: Text('✅ Test email sent! Check your inbox.'),
              backgroundColor: AppTheme.secondary));
        } else {
          throw Exception(jsonDecode(res.body)['error'] ?? res.body);
        }
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('❌ $e'), backgroundColor: AppTheme.danger));
      }
    } finally {
      if (mounted) setState(() => _testing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(24),
      children: [
        HubSectionHeader(
          icon: Icons.vpn_key_rounded,
          color: _emailColor,
          title: 'SMTP Credentials',
          subtitle: 'Required for sending emails via your server',
        ),
        const SizedBox(height: 20),
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: AppTheme.darkCard,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppTheme.darkBorder),
          ),
          child: Column(
            children: [
              HubField(
                  label: 'Sender Email',
                  ctrl: _senderCtrl,
                  hint: 'e.g. hello@nexovate.com'),
              const SizedBox(height: 12),
              HubField(
                  label: 'App Password',
                  ctrl: _passCtrl,
                  hint: '••••••••••••',
                  obscure: true),
              const SizedBox(height: 12),
              HubField(
                  label: 'Business Name',
                  ctrl: _bizCtrl,
                  hint: 'Nexovate Digital'),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(
                    child: HubField(
                        label: 'SMTP Host',
                        ctrl: _hostCtrl,
                        hint: 'smtp.gmail.com')),
                const SizedBox(width: 12),
                Expanded(
                    child:
                        HubField(label: 'Port', ctrl: _portCtrl, hint: '587')),
              ]),
              const SizedBox(height: 24),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: _testing ? null : _testEmail,
                      icon: _testing
                          ? const SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(strokeWidth: 2))
                          : const Icon(Icons.flash_on_rounded, size: 16),
                      label: const Text('Test SMTP'),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: AppTheme.secondary,
                        side: const BorderSide(color: AppTheme.secondary),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: ElevatedButton.icon(
                      onPressed: _saving ? null : _save,
                      icon: _saving
                          ? const SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(
                                  strokeWidth: 2, color: Colors.white))
                          : const Icon(Icons.save_rounded, size: 16),
                      label: const Text('Save Changes'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: _emailColor,
                        foregroundColor: Colors.white,
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),
        const HubInfoCard(
          color: _emailColor,
          icon: Icons.help_outline,
          title: 'How to get App Password (Gmail)?',
          steps: [
            '1. Enable 2-Step Verification in Google Account.',
            '2. Go to Security > App passwords.',
            '3. Generate a password for "Mail" and "Other".',
            '4. Paste the 16-character code into the field above.',
          ],
        ),
      ],
    );
  }
}
