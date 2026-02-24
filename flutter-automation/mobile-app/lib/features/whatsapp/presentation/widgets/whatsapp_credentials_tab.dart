import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import '../../../../core/theme/app_theme.dart';
import '../../../../shared/widgets/hub_widgets.dart';

const _waColor = Color(0xFF25D366);

class WhatsAppCredentialsTab extends ConsumerStatefulWidget {
  const WhatsAppCredentialsTab({super.key});

  @override
  ConsumerState<WhatsAppCredentialsTab> createState() =>
      _WhatsAppCredentialsTabState();
}

class _WhatsAppCredentialsTabState
    extends ConsumerState<WhatsAppCredentialsTab> {
  final _apiKeyCtrl = TextEditingController();
  final _phoneIdCtrl = TextEditingController();
  final _bizIdCtrl = TextEditingController();
  final _waNumberCtrl = TextEditingController();

  final _unoffSessionCtrl = TextEditingController();
  final _unoffNumberCtrl = TextEditingController();

  bool _saving = false;
  bool _testing = false;
  String _method = 'graph_api';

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
    if (doc.exists) {
      final d = doc.data()!;
      setState(() => _method = d['method'] ?? 'graph_api');
      _apiKeyCtrl.text = d['apiKey'] ?? '';
      _phoneIdCtrl.text = d['phoneNumberId'] ?? '';
      _bizIdCtrl.text = d['businessAccountId'] ?? '';
      _waNumberCtrl.text = d['whatsappNumber'] ?? '';
      _unoffSessionCtrl.text = d['unofficialSession'] ?? '';
      _unoffNumberCtrl.text = d['unofficialNumber'] ?? '';
    }
  }

  Future<void> _save() async {
    setState(() => _saving = true);
    await FirebaseFirestore.instance
        .collection('channel_credentials')
        .doc('whatsapp')
        .set({
      'method': _method,
      'apiKey': _apiKeyCtrl.text.trim(),
      'phoneNumberId': _phoneIdCtrl.text.trim(),
      'businessAccountId': _bizIdCtrl.text.trim(),
      'whatsappNumber': _waNumberCtrl.text.trim(),
      'unofficialSession': _unoffSessionCtrl.text.trim(),
      'unofficialNumber': _unoffNumberCtrl.text.trim(),
      'updatedAt': FieldValue.serverTimestamp(),
    });
    if (mounted) {
      setState(() => _saving = false);
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('✅ Credentials saved'),
          backgroundColor: AppTheme.secondary));
    }
  }

  Future<void> _testConnection() async {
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
        Uri.parse('$baseUrl/api/whatsapp/test-connection'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );
      if (mounted) {
        if (res.statusCode == 200) {
          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
              content: Text('✅ WhatsApp connection is active!'),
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
          icon: Icons.security_rounded,
          color: _waColor,
          title: 'WhatsApp Config',
          subtitle: 'Choose your connection method',
        ),
        const SizedBox(height: 16),
        Row(children: [
          HubTypeChip('Graph API (Official)', _method == 'graph_api',
              () => setState(() => _method = 'graph_api'),
              themeColor: _waColor),
          const SizedBox(width: 12),
          HubTypeChip('QR Code (Unofficial)', _method == 'unofficial',
              () => setState(() => _method = 'unofficial'),
              themeColor: _waColor),
        ]),
        const SizedBox(height: 20),
        if (_method == 'graph_api')
          _buildGraphFields()
        else
          _buildUnofficialFields(),
        const SizedBox(height: 24),
        Row(
          children: [
            Expanded(
              child: OutlinedButton.icon(
                onPressed: _testing ? null : _testConnection,
                icon: _testing
                    ? const SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(strokeWidth: 2))
                    : const Icon(Icons.refresh_rounded, size: 16),
                label: const Text('Test Connection'),
                style: OutlinedButton.styleFrom(
                  foregroundColor: _waColor,
                  side: const BorderSide(color: _waColor),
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
                    : const Icon(Icons.done_all_rounded, size: 16),
                label: const Text('Save Changes'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: _waColor,
                  foregroundColor: Colors.white,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 24),
        HubInfoCard(
          color: _waColor,
          icon: Icons.info_outline_rounded,
          title: _method == 'graph_api'
              ? 'Using Graph API'
              : 'Using Unofficial QR',
          steps: _method == 'graph_api'
              ? [
                  '1. Create a Meta Developer App.',
                  '2. Add WhatsApp product to your app.',
                  '3. Get Phone Number ID and System User Token.',
                  '4. Use Permanent Access Token for production.',
                ]
              : [
                  '1. Scan QR code from the WhatsApp web interface.',
                  '2. Copy the session/instance ID from the dashboard.',
                  '3. This method is easier but less stable than Graph API.',
                ],
        ),
      ],
    );
  }

  Widget _buildGraphFields() {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
          color: AppTheme.darkCard,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppTheme.darkBorder)),
      child: Column(children: [
        HubField(
            label: 'System User Access Token',
            ctrl: _apiKeyCtrl,
            hint: 'EAAG...',
            obscure: true),
        const SizedBox(height: 12),
        HubField(
            label: 'Phone Number ID',
            ctrl: _phoneIdCtrl,
            hint: '1029384756...'),
        const SizedBox(height: 12),
        HubField(
            label: 'Business Account ID',
            ctrl: _bizIdCtrl,
            hint: '5647382910...'),
        const SizedBox(height: 12),
        HubField(
            label: 'Your WhatsApp Number',
            ctrl: _waNumberCtrl,
            hint: '+92300...'),
      ]),
    );
  }

  Widget _buildUnofficialFields() {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
          color: AppTheme.darkCard,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppTheme.darkBorder)),
      child: Column(children: [
        HubField(
            label: 'Session / Instance ID',
            ctrl: _unoffSessionCtrl,
            hint: 'sess_abc123...'),
        const SizedBox(height: 12),
        HubField(
            label: 'Linked Phone Number',
            ctrl: _unoffNumberCtrl,
            hint: '+92300...'),
      ]),
    );
  }
}
