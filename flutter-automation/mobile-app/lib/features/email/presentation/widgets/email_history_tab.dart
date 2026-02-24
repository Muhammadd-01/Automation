import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import '../../providers/email_providers.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../shared/widgets/hub_widgets.dart';

class EmailHistoryTab extends ConsumerWidget {
  const EmailHistoryTab({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final logsAsync = ref.watch(emailLogsStreamProvider);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Email History',
                  style: GoogleFonts.inter(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                      color: AppTheme.darkText)),
              const Text('Real-time logs of all sent emails',
                  style: TextStyle(
                      fontSize: 11, color: AppTheme.darkTextSecondary)),
            ],
          ),
        ),
        Expanded(
          child: logsAsync.when(
            data: (logs) {
              if (logs.isEmpty) {
                return const Center(
                  child: Text('No email logs yet.',
                      style: TextStyle(color: AppTheme.darkTextSecondary)),
                );
              }
              return ListView.builder(
                padding: const EdgeInsets.symmetric(horizontal: 24),
                itemCount: logs.length,
                itemBuilder: (ctx, i) {
                  final log = logs[i];
                  final status = log['status']?.toString().toLowerCase();
                  final isSuccess = status == 'sent' || status == 'success';

                  return Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppTheme.darkCard,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: AppTheme.darkBorder),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Text(log['to'] ?? 'Unknown Recipient',
                                  style: GoogleFonts.inter(
                                      fontWeight: FontWeight.w600,
                                      color: AppTheme.darkText,
                                      fontSize: 14)),
                            ),
                            HubStatusBadge(
                                isSuccess ? 'SENT' : 'FAILED',
                                isSuccess
                                    ? AppTheme.secondary
                                    : AppTheme.danger),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(log['subject'] ?? '(No Subject)',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                                fontSize: 13,
                                color: AppTheme.darkTextSecondary)),
                        const SizedBox(height: 12),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              log['sentAt'] != null
                                  ? (log['sentAt'] as Timestamp)
                                      .toDate()
                                      .toString()
                                      .split('.')[0]
                                  : 'Just now',
                              style: const TextStyle(
                                  fontSize: 11,
                                  color: AppTheme.darkTextSecondary),
                            ),
                            if (!isSuccess && log['error'] != null)
                              const Icon(Icons.error_outline_rounded,
                                  color: AppTheme.danger, size: 14),
                          ],
                        ),
                        if (!isSuccess && log['error'] != null) ...[
                          const SizedBox(height: 8),
                          Text(log['error'],
                              style: const TextStyle(
                                  color: AppTheme.danger, fontSize: 10)),
                        ],
                      ],
                    ),
                  );
                },
              );
            },
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (e, _) => Center(child: Text('Error: $e')),
          ),
        ),
      ],
    );
  }
}
