import 'package:flutter/material.dart';
import '../../../core/theme/app_theme.dart';
import 'widgets/email_send_tab.dart';
import 'widgets/email_history_tab.dart';
import 'widgets/email_templates_tab.dart';
import 'widgets/email_credentials_tab.dart';

// ── Standalone Screens ──────────────────────────────────────────────────────

class EmailSendScreen extends StatelessWidget {
  const EmailSendScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: AppTheme.darkBg,
        appBar: AppBar(
            title: const Text('Send Email'),
            backgroundColor: AppTheme.darkCard),
        body: const EmailSendTab(),
      );
}

class EmailHistoryScreen extends StatelessWidget {
  const EmailHistoryScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: AppTheme.darkBg,
        appBar: AppBar(
            title: const Text('Email History'),
            backgroundColor: AppTheme.darkCard),
        body: const EmailHistoryTab(),
      );
}

class EmailTemplatesScreen extends StatelessWidget {
  const EmailTemplatesScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: AppTheme.darkBg,
        appBar: AppBar(
            title: const Text('Email Templates'),
            backgroundColor: AppTheme.darkCard),
        body: const EmailTemplatesTab(),
      );
}

class EmailCredentialsScreen extends StatelessWidget {
  const EmailCredentialsScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: AppTheme.darkBg,
        appBar: AppBar(
            title: const Text('Email Credentials'),
            backgroundColor: AppTheme.darkCard),
        body: const EmailCredentialsTab(),
      );
}
