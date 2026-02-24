import 'package:flutter/material.dart';
import '../../../core/theme/app_theme.dart';
import 'widgets/instagram_send_tab.dart';
import 'widgets/instagram_history_tab.dart';
import 'widgets/instagram_templates_tab.dart';
import 'widgets/instagram_credentials_tab.dart';

// ── Standalone Screens ──────────────────────────────────────────────────────

class InstagramSendScreen extends StatelessWidget {
  const InstagramSendScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: AppTheme.darkBg,
        appBar: AppBar(
            title: const Text('Send Instagram DM'),
            backgroundColor: AppTheme.darkCard),
        body: const InstagramSendTab(),
      );
}

class InstagramHistoryScreen extends StatelessWidget {
  const InstagramHistoryScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: AppTheme.darkBg,
        appBar: AppBar(
            title: const Text('Instagram History'),
            backgroundColor: AppTheme.darkCard),
        body: const InstagramHistoryTab(),
      );
}

class InstagramTemplatesScreen extends StatelessWidget {
  const InstagramTemplatesScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: AppTheme.darkBg,
        appBar: AppBar(
            title: const Text('Instagram Templates'),
            backgroundColor: AppTheme.darkCard),
        body: const InstagramTemplatesTab(),
      );
}

class InstagramCredentialsScreen extends StatelessWidget {
  const InstagramCredentialsScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: AppTheme.darkBg,
        appBar: AppBar(
            title: const Text('Instagram Credentials'),
            backgroundColor: AppTheme.darkCard),
        body: const InstagramCredentialsTab(),
      );
}
