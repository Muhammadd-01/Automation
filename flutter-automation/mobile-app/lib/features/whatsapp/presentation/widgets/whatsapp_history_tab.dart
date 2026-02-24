import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import '../../providers/whatsapp_providers.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../shared/widgets/hub_widgets.dart';

class WhatsAppHistoryTab extends ConsumerWidget {
  const WhatsAppHistoryTab({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final logsAsync = ref.watch(whatsappLogsStreamProvider);
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Padding(
          padding: const EdgeInsets.all(24),
          child:
              Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('WhatsApp History',
                style: GoogleFonts.inter(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                    color: AppTheme.darkText)),
            const Text('All sent messages are automatically stored here',
                style:
                    TextStyle(fontSize: 12, color: AppTheme.darkTextSecondary)),
          ])),
      Expanded(
          child: logsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(
            child: Text('Error: $e',
                style: const TextStyle(color: AppTheme.danger))),
        data: (logs) {
          if (logs.isEmpty)
            return const Center(
                child: Text('No messages sent yet',
                    style: TextStyle(color: AppTheme.darkTextSecondary)));
          return ListView.builder(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            itemCount: logs.length,
            itemBuilder: (ctx, i) {
              final log = logs[i];
              final status = log['status']?.toString().toLowerCase();
              final isOk = status == 'sent' || status == 'success';
              return Container(
                margin: const EdgeInsets.only(bottom: 8),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                    color: AppTheme.darkCard,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: AppTheme.darkBorder)),
                child: Row(children: [
                  Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                          color: (isOk ? AppTheme.secondary : AppTheme.danger)
                              .withOpacity(0.1),
                          borderRadius: BorderRadius.circular(8)),
                      child: Icon(
                          isOk
                              ? Icons.done_all_rounded
                              : Icons.error_outline_rounded,
                          color: isOk ? AppTheme.secondary : AppTheme.danger,
                          size: 18)),
                  const SizedBox(width: 12),
                  Expanded(
                      child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                        Text(log['contactPhone'] ?? 'Unknown',
                            style: GoogleFonts.inter(
                                fontSize: 13,
                                fontWeight: FontWeight.w600,
                                color: AppTheme.darkText)),
                        if (log['campaignTitle'] != null)
                          Text('Campaign: ${log['campaignTitle']}',
                              style: const TextStyle(
                                  fontSize: 11,
                                  color: AppTheme.darkTextSecondary)),
                        if (log['error'] != null)
                          Text('Error: ${log['error']}',
                              style: const TextStyle(
                                  fontSize: 11, color: AppTheme.danger)),
                      ])),
                  Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                    HubStatusBadge(log['status'] ?? 'UNKNOWN',
                        isOk ? AppTheme.secondary : AppTheme.danger),
                    Text(
                        log['sentAt'] != null
                            ? (log['sentAt'] as Timestamp)
                                .toDate()
                                .toString()
                                .split('.')[0]
                                .substring(5, 16)
                            : 'Just now',
                        style: const TextStyle(
                            fontSize: 10, color: AppTheme.darkTextSecondary)),
                  ]),
                ]),
              );
            },
          );
        },
      )),
    ]);
  }
}
