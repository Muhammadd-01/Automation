import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../../../shared/providers/firebase_providers.dart';
import '../../../shared/providers/app_models.dart';
import '../../../core/theme/app_theme.dart';

class InstagramLogsScreen extends ConsumerWidget {
  const InstagramLogsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final logsAsync = ref.watch(instagramLogsStreamProvider);

    return Scaffold(
      backgroundColor: AppTheme.darkBg,
      body: Column(
        children: [
          _buildHeader(),
          Expanded(
            child: logsAsync.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (e, _) => Center(child: Text('Error: $e')),
              data: (logs) => _buildList(logs),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHeader() {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'IG Logs',
            style: GoogleFonts.inter(
              fontSize: 22,
              fontWeight: FontWeight.bold,
              color: AppTheme.darkText,
            ),
          ),
          Text(
            'History of all Instagram DMs sent via API',
            style: GoogleFonts.inter(
              fontSize: 13,
              color: AppTheme.darkTextSecondary,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildList(List<InstagramLogModel> logs) {
    if (logs.isEmpty) {
      return const Center(
        child: Text(
          'No Instagram logs found',
          style: TextStyle(color: AppTheme.darkTextSecondary),
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.symmetric(horizontal: 24),
      itemCount: logs.length,
      itemBuilder: (ctx, i) {
        final log = logs[i];
        return Container(
          margin: const EdgeInsets.only(bottom: 10),
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: AppTheme.darkCard,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: AppTheme.darkBorder),
          ),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: log.statusColor.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(
                  log.status == 'sent'
                      ? Icons.send_rounded
                      : Icons.error_outline_rounded,
                  color: log.statusColor,
                  size: 20,
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          log.contactUsername,
                          style: GoogleFonts.inter(
                            fontSize: 14,
                            fontWeight: FontWeight.w600,
                            color: AppTheme.darkText,
                          ),
                        ),
                        Text(
                          DateFormat('MMM d, HH:mm').format(log.sentAt),
                          style: const TextStyle(
                            fontSize: 11,
                            color: AppTheme.darkTextSecondary,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    if (log.campaignTitle != null)
                      Text(
                        'Campaign: ${log.campaignTitle}',
                        style: const TextStyle(
                          fontSize: 12,
                          color: AppTheme.darkTextSecondary,
                        ),
                      ),
                    if (log.error != null)
                      Text(
                        'Error: ${log.error}',
                        style: const TextStyle(
                          fontSize: 11,
                          color: AppTheme.danger,
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}
