import 'package:flutter/material.dart';
import '../../../core/theme/app_theme.dart';
import 'widgets/whatsapp_send_tab.dart';
import 'widgets/whatsapp_history_tab.dart';
import 'widgets/whatsapp_templates_tab.dart';
import 'widgets/whatsapp_credentials_tab.dart';

// ── Standalone Screens ──────────────────────────────────────────────────────

class WhatsAppSendScreen extends StatelessWidget {
  const WhatsAppSendScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: AppTheme.darkBg,
        appBar: AppBar(
            title: const Text('Send WhatsApp'),
            backgroundColor: AppTheme.darkCard),
        body: const WhatsAppSendTab(),
      );
}

class WhatsAppHistoryScreen extends StatelessWidget {
  const WhatsAppHistoryScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: AppTheme.darkBg,
        appBar: AppBar(
            title: const Text('WhatsApp History'),
            backgroundColor: AppTheme.darkCard),
        body: const WhatsAppHistoryTab(),
      );
}

class WhatsAppTemplatesScreen extends StatelessWidget {
  const WhatsAppTemplatesScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: AppTheme.darkBg,
        appBar: AppBar(
            title: const Text('WhatsApp Templates'),
            backgroundColor: AppTheme.darkCard),
        body: const WhatsAppTemplatesTab(),
      );
}

class WhatsAppCredentialsScreen extends StatelessWidget {
  const WhatsAppCredentialsScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: AppTheme.darkBg,
        appBar: AppBar(
            title: const Text('WhatsApp Credentials'),
            backgroundColor: AppTheme.darkCard),
        body: const WhatsAppCredentialsTab(),
      );
}
