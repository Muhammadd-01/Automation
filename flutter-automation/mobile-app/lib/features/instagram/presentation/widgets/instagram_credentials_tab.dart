import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import 'dart:async';
import '../../../../core/theme/app_theme.dart';
import '../../../../shared/widgets/hub_widgets.dart';

const _igColor = Color(0xFFE1306C);

class InstagramCredentialsTab extends ConsumerStatefulWidget {
  const InstagramCredentialsTab({super.key});

  @override
  ConsumerState<InstagramCredentialsTab> createState() =>
      _InstagramCredentialsTabState();
}

class _InstagramCredentialsTabState
    extends ConsumerState<InstagramCredentialsTab> {
  final _userIdCtrl = TextEditingController();
  final _tokenCtrl = TextEditingController();
  bool _saving = false, _obscure = true;
  bool _connecting = false;
  Map<String, dynamic>? _status;
  Timer? _timer;
  String _credType = 'graph'; // 'graph' | 'session'
  final _db = FirebaseFirestore.instance;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    final doc =
        await _db.collection('channel_credentials').doc('instagram').get();
    if (doc.exists && mounted) {
      final d = doc.data()!;
      setState(() => _credType = d['credType'] ?? 'graph');
      _userIdCtrl.text = d['igUserId'] ?? '';
      _tokenCtrl.text = d['accessToken'] ?? '';
    }
  }

  Future<void> _save() async {
    setState(() => _saving = true);
    await _db.collection('channel_credentials').doc('instagram').set({
      'igUserId': _userIdCtrl.text.trim(),
      'accessToken': _tokenCtrl.text.trim(),
      'credType': _credType,
      'updatedAt': FieldValue.serverTimestamp(),
    }, SetOptions(merge: true));
    if (mounted) {
      setState(() => _saving = false);
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('✅ Instagram credentials saved'),
          backgroundColor: AppTheme.secondary));
    }
  }

  Future<String> _backendUrl() async {
    final doc = await _db.collection('settings').doc('system').get();
    return (doc.data()?['backendUrl'] ?? '')
        .toString()
        .replaceAll(RegExp(r'/$'), '');
  }

  Future<void> _fetchStatus() async {
    try {
      final token = await FirebaseAuth.instance.currentUser?.getIdToken();
      final base = await _backendUrl();
      if (base.isEmpty) return;
      final res = await http.get(
          Uri.parse('$base/api/automation/instagram/status'),
          headers: {'Authorization': 'Bearer $token'});
      if (res.statusCode == 200 && mounted) {
        setState(() => _status = jsonDecode(res.body));
      }
    } catch (_) {}
  }

  Future<void> _triggerLogin() async {
    setState(() => _connecting = true);
    try {
      final token = await FirebaseAuth.instance.currentUser?.getIdToken();
      final base = await _backendUrl();
      final res = await http.post(
          Uri.parse('$base/api/automation/instagram/login'),
          headers: {'Authorization': 'Bearer $token'});
      if (res.statusCode == 200 && mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
            content: Text('🚀 Browser login triggered on server')));
        _timer =
            Timer.periodic(const Duration(seconds: 8), (_) => _fetchStatus());
        await _fetchStatus();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('❌ $e'), backgroundColor: AppTheme.danger));
      }
    } finally {
      if (mounted) setState(() => _connecting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(24),
      children: [
        HubSectionHeader(
            icon: Icons.vpn_key_rounded,
            color: _igColor,
            title: 'IG Credentials',
            subtitle: 'Choose your connection method'),
        const SizedBox(height: 16),
        Row(children: [
          HubTypeChip('Graph API', _credType == 'graph',
              () => setState(() => _credType = 'graph'),
              themeColor: _igColor),
          const SizedBox(width: 8),
          HubTypeChip('Browser Session', _credType == 'session',
              () => setState(() => _credType = 'session'),
              themeColor: _igColor),
        ]),
        const SizedBox(height: 20),
        HubInfoCard(
            color: _igColor,
            icon: Icons.info_rounded,
            title: _credType == 'graph'
                ? 'Meta Graph API Setup'
                : 'Browser Session Login',
            steps: _credType == 'graph'
                ? const [
                    '1. Create Meta Developer App at developers.facebook.com',
                    '2. Add Instagram Graph API product',
                    '3. Connect your Instagram Business Account',
                    '4. Get IG User ID from Graph Explorer',
                    '5. Generate a Long-Lived Access Token (60 days)'
                  ]
                : const [
                    '1. Your backend must have Playwright/Puppeteer installed',
                    '2. Click "Open Browser Login" to log in once on the server',
                    '3. Cookies are saved — session persists automatically',
                    '4. Click "Refresh Status" after logging in'
                  ]),
        const SizedBox(height: 20),
        if (_credType == 'graph') ...[
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
                color: AppTheme.darkCard,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppTheme.darkBorder)),
            child: Column(children: [
              HubField(
                  label: 'Instagram Business User ID *',
                  ctrl: _userIdCtrl,
                  hint: '17841400000000000'),
              const SizedBox(height: 12),
              Stack(alignment: Alignment.centerRight, children: [
                HubField(
                    label: 'Long-Lived Access Token *',
                    ctrl: _tokenCtrl,
                    hint: 'EAABsbC...',
                    obscure: _obscure),
                Padding(
                    padding: const EdgeInsets.only(right: 12, top: 8),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      IconButton(
                          icon: Icon(
                              _obscure
                                  ? Icons.visibility_rounded
                                  : Icons.visibility_off_rounded,
                              color: AppTheme.darkTextSecondary,
                              size: 18),
                          onPressed: () =>
                              setState(() => _obscure = !_obscure)),
                      IconButton(
                          icon: const Icon(Icons.copy_rounded,
                              size: 16, color: AppTheme.darkTextSecondary),
                          onPressed: () => Clipboard.setData(
                              ClipboardData(text: _tokenCtrl.text))),
                    ])),
              ]),
            ]),
          ),
          const SizedBox(height: 20),
          SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                    backgroundColor: _igColor,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10))),
                icon: _saving
                    ? const SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(
                            strokeWidth: 2, color: Colors.white))
                    : const Icon(Icons.save_rounded),
                label: const Text('Save Credentials'),
                onPressed: _saving ? null : _save,
              )),
        ],
        if (_credType == 'session') ...[
          if (_status != null)
            Container(
              margin: const EdgeInsets.only(bottom: 16),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                  color: AppTheme.darkCard,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                      color: (_status!['isLoggedIn'] == true)
                          ? _igColor
                          : AppTheme.warning)),
              child: Row(children: [
                Icon(
                    (_status!['isLoggedIn'] == true)
                        ? Icons.verified_user_rounded
                        : Icons.lock_open_rounded,
                    color: (_status!['isLoggedIn'] == true)
                        ? _igColor
                        : AppTheme.warning,
                    size: 28),
                const SizedBox(width: 16),
                Text(
                    (_status!['isLoggedIn'] == true)
                        ? '✅ Instagram Session Active'
                        : '⚠️ No active session on server',
                    style: GoogleFonts.inter(
                        color: AppTheme.darkText, fontSize: 14)),
              ]),
            ),
          SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                    backgroundColor: _igColor,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10))),
                icon: _connecting
                    ? const SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(
                            strokeWidth: 2, color: Colors.white))
                    : const Icon(Icons.open_in_new_rounded),
                label: Text(_connecting
                    ? 'Triggering...'
                    : 'Open Browser Login on Server'),
                onPressed: _connecting ? null : _triggerLogin,
              )),
          const SizedBox(height: 12),
          OutlinedButton.icon(
            style: OutlinedButton.styleFrom(
                foregroundColor: _igColor,
                side: const BorderSide(color: _igColor),
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(10))),
            icon: const Icon(Icons.refresh_rounded),
            label: const Text('Refresh Status'),
            onPressed: _fetchStatus,
          ),
        ],
      ],
    );
  }
}
