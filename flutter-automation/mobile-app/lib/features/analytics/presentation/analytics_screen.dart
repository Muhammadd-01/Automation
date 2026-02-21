import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:fl_chart/fl_chart.dart';
import '../../../shared/providers/firebase_providers.dart';
import '../../../core/theme/app_theme.dart';

class AnalyticsScreen extends ConsumerWidget {
  const AnalyticsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final analytics = ref.watch(analyticsProvider);
    return Scaffold(
      backgroundColor: AppTheme.darkBg,
      body: analytics.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('$e')),
        data: (data) => _AnalyticsContent(data: data),
      ),
    );
  }
}

class _AnalyticsContent extends StatelessWidget {
  final Map<String, dynamic> data;
  const _AnalyticsContent({required this.data});

  @override
  Widget build(BuildContext context) {
    final sent = (data['totalEmailsSent'] ?? 0) as int;
    final failed = (data['totalEmailsFailed'] ?? 0) as int;
    final total = sent + failed;
    final rate = total > 0 ? (sent / total * 100) : 0.0;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Analytics',
                      style: GoogleFonts.inter(
                        fontSize: 26,
                        fontWeight: FontWeight.bold,
                        color: AppTheme.darkText,
                      ),
                    ),
                    Text(
                      'Email performance & delivery statistics',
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
          const SizedBox(height: 24),

          // Top Stats
          GridView.count(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            crossAxisCount: 3,
            mainAxisSpacing: 16,
            crossAxisSpacing: 16,
            childAspectRatio: 2.5,
            children: [
              _MetricCard(
                'Emails Sent',
                '$sent',
                Icons.send_rounded,
                AppTheme.secondary,
              ),
              _MetricCard(
                'Emails Failed',
                '$failed',
                Icons.error_outline_rounded,
                AppTheme.danger,
              ),
              _MetricCard(
                'Success Rate',
                '${rate.toStringAsFixed(1)}%',
                Icons.trending_up_rounded,
                AppTheme.accent,
              ),
              _MetricCard(
                'Contacts',
                '${data['totalContacts'] ?? 0}',
                Icons.people_rounded,
                AppTheme.primary,
              ),
              _MetricCard(
                'Sent Today',
                '${data['sentToday'] ?? 0}',
                Icons.today_rounded,
                AppTheme.info,
              ),
              _MetricCard(
                'This Week',
                '${data['sentWeek'] ?? 0}',
                Icons.date_range_rounded,
                AppTheme.warning,
              ),
            ],
          ),
          const SizedBox(height: 24),

          // Bar Chart - Platform Comparison
          Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: AppTheme.darkCard,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppTheme.darkBorder),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Platform Performance',
                  style: GoogleFonts.inter(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                    color: AppTheme.darkText,
                  ),
                ),
                const SizedBox(height: 20),
                SizedBox(
                  height: 200,
                  child: BarChart(
                    BarChartData(
                      alignment: BarChartAlignment.spaceAround,
                      maxY: (total.toDouble() + 5),
                      barGroups: [
                        BarChartGroupData(
                          x: 0,
                          barRods: [
                            BarChartRodData(
                              toY: sent.toDouble(),
                              color: AppTheme.secondary,
                              width: 40,
                              borderRadius: BorderRadius.circular(6),
                            ),
                          ],
                        ),
                        BarChartGroupData(
                          x: 1,
                          barRods: [
                            BarChartRodData(
                              toY: failed.toDouble(),
                              color: AppTheme.danger,
                              width: 40,
                              borderRadius: BorderRadius.circular(6),
                            ),
                          ],
                        ),
                        BarChartGroupData(
                          x: 2,
                          barRods: [
                            BarChartRodData(
                              toY: (data['sentToday'] ?? 0).toDouble(),
                              color: AppTheme.primary,
                              width: 40,
                              borderRadius: BorderRadius.circular(6),
                            ),
                          ],
                        ),
                      ],
                      titlesData: FlTitlesData(
                        bottomTitles: AxisTitles(
                          sideTitles: SideTitles(
                            showTitles: true,
                            getTitlesWidget: (v, _) {
                              final labels = ['Sent', 'Failed', 'Today'];
                              if (v.toInt() < labels.length) {
                                return Text(
                                  labels[v.toInt()],
                                  style: const TextStyle(
                                    color: AppTheme.darkTextSecondary,
                                    fontSize: 12,
                                  ),
                                );
                              }
                              return const SizedBox();
                            },
                          ),
                        ),
                        leftTitles: AxisTitles(
                          sideTitles: SideTitles(
                            showTitles: true,
                            getTitlesWidget: (v, _) => Text(
                              '${v.toInt()}',
                              style: const TextStyle(
                                color: AppTheme.darkTextSecondary,
                                fontSize: 10,
                              ),
                            ),
                          ),
                        ),
                        rightTitles: const AxisTitles(
                          sideTitles: SideTitles(showTitles: false),
                        ),
                        topTitles: const AxisTitles(
                          sideTitles: SideTitles(showTitles: false),
                        ),
                      ),
                      gridData: FlGridData(
                        getDrawingHorizontalLine: (_) => const FlLine(
                          color: AppTheme.darkBorder,
                          strokeWidth: 0.5,
                        ),
                      ),
                      borderData: FlBorderData(show: false),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),

          // Success Rate Gauge
          Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: AppTheme.darkCard,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppTheme.darkBorder),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Overall Email Delivery',
                        style: GoogleFonts.inter(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          color: AppTheme.darkText,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Based on all sent attempts',
                        style: const TextStyle(
                          fontSize: 13,
                          color: AppTheme.darkTextSecondary,
                        ),
                      ),
                      const SizedBox(height: 20),
                      _StatRow('Total Attempts', '$total', Colors.white),
                      _StatRow('Delivered', '$sent', AppTheme.secondary),
                      _StatRow('Failed', '$failed', AppTheme.danger),
                      _StatRow(
                        'Success Rate',
                        '${rate.toStringAsFixed(1)}%',
                        AppTheme.accent,
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 40),
                SizedBox(
                  width: 160,
                  height: 160,
                  child: PieChart(
                    PieChartData(
                      sections: [
                        PieChartSectionData(
                          value: sent.toDouble(),
                          color: AppTheme.secondary,
                          title: 'Sent',
                          titleStyle: const TextStyle(
                            fontSize: 11,
                            color: Colors.white,
                          ),
                          radius: 65,
                        ),
                        PieChartSectionData(
                          value: failed.toDouble() > 0
                              ? failed.toDouble()
                              : 0.001,
                          color: AppTheme.danger,
                          title: 'Failed',
                          titleStyle: const TextStyle(
                            fontSize: 11,
                            color: Colors.white,
                          ),
                          radius: 65,
                        ),
                      ],
                      borderData: FlBorderData(show: false),
                      sectionsSpace: 2,
                      centerSpaceRadius: 30,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _StatRow(String label, String value, Color color) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        children: [
          Text(
            label,
            style: const TextStyle(
              color: AppTheme.darkTextSecondary,
              fontSize: 13,
            ),
          ),
          const Spacer(),
          Text(
            value,
            style: TextStyle(
              color: color,
              fontSize: 14,
              fontWeight: FontWeight.bold,
            ),
          ),
        ],
      ),
    );
  }
}

class _MetricCard extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final Color color;

  const _MetricCard(this.label, this.value, this.icon, this.color);

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.darkCard,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: color.withOpacity(0.2)),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: color.withOpacity(0.1),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(icon, color: color, size: 20),
          ),
          const SizedBox(width: 12),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                label,
                style: const TextStyle(
                  fontSize: 11,
                  color: AppTheme.darkTextSecondary,
                ),
              ),
              Text(
                value,
                style: GoogleFonts.inter(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                  color: AppTheme.darkText,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
