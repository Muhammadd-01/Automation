import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../../../shared/providers/firebase_providers.dart';
import '../../../core/theme/app_theme.dart';

class LogsScreen extends ConsumerStatefulWidget {
  const LogsScreen({super.key});
  @override
  ConsumerState<LogsScreen> createState() => _LogsScreenState();
}

class _LogsScreenState extends ConsumerState<LogsScreen> {
  String _statusFilter = 'all';
  final _search = TextEditingController();

  @override
  Widget build(BuildContext context) {
    final logs = ref.watch(emailLogsStreamProvider);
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
                        'Email Logs',
                        style: GoogleFonts.inter(
                          fontSize: 24,
                          fontWeight: FontWeight.bold,
                          color: AppTheme.darkText,
                        ),
                      ),
                      Text(
                        'All email send attempts & status',
                        style: GoogleFonts.inter(
                          fontSize: 13,
                          color: AppTheme.darkTextSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                DropdownButton<String>(
                  value: _statusFilter,
                  dropdownColor: AppTheme.darkCard,
                  style: const TextStyle(
                    color: AppTheme.darkText,
                    fontSize: 13,
                  ),
                  items: const [
                    DropdownMenuItem(value: 'all', child: Text('All')),
                    DropdownMenuItem(value: 'sent', child: Text('Sent')),
                    DropdownMenuItem(value: 'failed', child: Text('Failed')),
                    DropdownMenuItem(value: 'pending', child: Text('Pending')),
                  ],
                  onChanged: (v) => setState(() => _statusFilter = v!),
                ),
              ],
            ),
          ),
          Expanded(
            child: logs.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (e, _) => Center(child: Text('$e')),
              data: (list) {
                final filtered = _statusFilter == 'all'
                    ? list
                    : list.where((l) => l.status == _statusFilter).toList();
                if (filtered.isEmpty) {
                  return const Center(
                    child: Text(
                      'No logs found',
                      style: TextStyle(color: AppTheme.darkTextSecondary),
                    ),
                  );
                }
                return ListView.builder(
                  padding: const EdgeInsets.symmetric(horizontal: 24),
                  itemCount: filtered.length,
                  itemBuilder: (ctx, i) {
                    final log = filtered[i];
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
                            width: 10,
                            height: 10,
                            decoration: BoxDecoration(
                              color: log.statusColor,
                              shape: BoxShape.circle,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            flex: 2,
                            child: Text(
                              log.contactEmail,
                              style: GoogleFonts.inter(
                                fontSize: 13,
                                color: AppTheme.darkText,
                              ),
                            ),
                          ),
                          Expanded(
                            child: Text(
                              log.campaignTitle ?? '—',
                              style: const TextStyle(
                                fontSize: 12,
                                color: AppTheme.darkTextSecondary,
                              ),
                            ),
                          ),
                          Expanded(
                            child: _StatusBadge(log.status, log.statusColor),
                          ),
                          if (log.retryAttempt > 0)
                            Padding(
                              padding: const EdgeInsets.only(right: 12),
                              child: Text(
                                'Retry ${log.retryAttempt}/3',
                                style: const TextStyle(
                                  fontSize: 11,
                                  color: AppTheme.warning,
                                ),
                              ),
                            ),
                          Text(
                            DateFormat('MMM dd, HH:mm').format(log.sentAt),
                            style: const TextStyle(
                              fontSize: 11,
                              color: AppTheme.darkTextSecondary,
                            ),
                          ),
                          if (log.error != null) ...[
                            const SizedBox(width: 8),
                            Tooltip(
                              message: log.error!,
                              child: const Icon(
                                Icons.info_outline,
                                color: AppTheme.danger,
                                size: 16,
                              ),
                            ),
                          ],
                          const SizedBox(width: 8),
                          if (log.openedAt != null)
                            const Icon(
                              Icons.visibility_rounded,
                              color: AppTheme.secondary,
                              size: 16,
                            ),
                          if (log.clickedAt != null)
                            const Icon(
                              Icons.mouse_rounded,
                              color: AppTheme.primary,
                              size: 16,
                            ),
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

class _StatusBadge extends StatelessWidget {
  final String status;
  final Color color;
  const _StatusBadge(this.status, this.color);

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        status,
        style: TextStyle(
          fontSize: 11,
          color: color,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}
