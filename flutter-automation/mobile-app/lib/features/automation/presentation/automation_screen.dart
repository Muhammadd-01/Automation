import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import '../../../shared/providers/firebase_providers.dart';
import '../../../shared/providers/app_models.dart';
import '../../../core/theme/app_theme.dart';

class AutomationScreen extends ConsumerWidget {
  const AutomationScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final queue = ref.watch(emailQueueStreamProvider);
    return Scaffold(
      backgroundColor: AppTheme.darkBg,
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(24),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Automation Queue',
                        style: GoogleFonts.inter(
                          fontSize: 24,
                          fontWeight: FontWeight.bold,
                          color: AppTheme.darkText,
                        ),
                      ),
                      Text(
                        'Pending, sent, and failed email queue',
                        style: GoogleFonts.inter(
                          fontSize: 13,
                          color: AppTheme.darkTextSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          // Queue Status Summary
          queue.when(
            loading: () => const SizedBox(),
            error: (e, _) => const SizedBox(),
            data: (items) {
              final pending = items.where((i) => i.status == 'pending').length;
              final sent = items.where((i) => i.status == 'sent').length;
              final failed = items.where((i) => i.status == 'failed').length;
              return Padding(
                padding: const EdgeInsets.fromLTRB(24, 0, 24, 16),
                child: Row(
                  children: [
                    _QueueStat('Pending', pending, AppTheme.warning),
                    const SizedBox(width: 12),
                    _QueueStat('Sent', sent, AppTheme.secondary),
                    const SizedBox(width: 12),
                    _QueueStat('Failed', failed, AppTheme.danger),
                    const SizedBox(width: 12),
                    _QueueStat('Total', items.length, AppTheme.primary),
                  ],
                ),
              );
            },
          ),
          Expanded(
            child: queue.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (e, _) => Center(child: Text('$e')),
              data: (items) {
                if (items.isEmpty) {
                  return const Center(
                    child: Text(
                      'Queue is empty',
                      style: TextStyle(color: AppTheme.darkTextSecondary),
                    ),
                  );
                }
                return ListView.builder(
                  padding: const EdgeInsets.symmetric(horizontal: 24),
                  itemCount: items.length,
                  itemBuilder: (ctx, i) {
                    final item = items[i];
                    final statusColor = item.status == 'pending'
                        ? AppTheme.warning
                        : item.status == 'sent'
                        ? AppTheme.secondary
                        : AppTheme.danger;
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
                          Container(
                            width: 8,
                            height: 8,
                            decoration: BoxDecoration(
                              color: statusColor,
                              shape: BoxShape.circle,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Text(
                              item.contactEmail,
                              style: const TextStyle(
                                color: AppTheme.darkText,
                                fontSize: 13,
                              ),
                            ),
                          ),
                          Text(
                            'Campaign: ${item.campaignId.substring(0, 8)}...',
                            style: const TextStyle(
                              color: AppTheme.darkTextSecondary,
                              fontSize: 12,
                            ),
                          ),
                          const SizedBox(width: 16),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color: statusColor.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: Text(
                              item.status,
                              style: TextStyle(
                                color: statusColor,
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                          if (item.retryAttempt > 0) ...[
                            const SizedBox(width: 8),
                            Text(
                              'Retry ${item.retryAttempt}/3',
                              style: const TextStyle(
                                fontSize: 11,
                                color: AppTheme.warning,
                              ),
                            ),
                          ],
                        ],
                      ),
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _QueueStat extends StatelessWidget {
  final String label;
  final int count;
  final Color color;
  const _QueueStat(this.label, this.count, this.color);

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: AppTheme.darkCard,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: color.withOpacity(0.2)),
        ),
        child: Column(
          children: [
            Text(
              '$count',
              style: GoogleFonts.inter(
                fontSize: 24,
                fontWeight: FontWeight.bold,
                color: color,
              ),
            ),
            Text(
              label,
              style: const TextStyle(
                fontSize: 12,
                color: AppTheme.darkTextSecondary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
