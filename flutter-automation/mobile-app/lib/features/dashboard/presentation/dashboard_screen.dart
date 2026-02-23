import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:fl_chart/fl_chart.dart';
import 'package:intl/intl.dart';
import '../../../shared/providers/firebase_providers.dart';
import '../../../core/theme/app_theme.dart';

class DashboardScreen extends ConsumerWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final analytics = ref.watch(analyticsProvider);

    return Scaffold(
      backgroundColor: AppTheme.darkBg,
      body: analytics.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('Error: $e')),
        data: (data) => _DashboardContent(data: data),
      ),
    );
  }
}

class _DashboardContent extends StatelessWidget {
  final Map<String, dynamic> data;
  const _DashboardContent({required this.data});

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header
          _buildHeader(),
          const SizedBox(height: 24),

          // Stats Row
          _buildStatsGrid(),
          const SizedBox(height: 24),

          // Charts Row
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(flex: 3, child: _buildRecentActivity()),
              const SizedBox(width: 20),
              Expanded(flex: 2, child: _buildPlatformBreakdown()),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildHeader() {
    return Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Dashboard',
                style: GoogleFonts.inter(
                  fontSize: 26,
                  fontWeight: FontWeight.bold,
                  color: AppTheme.darkText,
                ),
              ),
              Text(
                'Outreach analytics and system overview',
                style: GoogleFonts.inter(
                  fontSize: 14,
                  color: AppTheme.darkTextSecondary,
                ),
              ),
            ],
          ),
        ),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          decoration: BoxDecoration(
            color: AppTheme.secondary.withOpacity(0.1),
            borderRadius: BorderRadius.circular(8),
            border: Border.all(color: AppTheme.secondary.withOpacity(0.3)),
          ),
          child: Row(
            children: [
              Container(
                width: 8,
                height: 8,
                decoration: const BoxDecoration(
                  color: AppTheme.secondary,
                  shape: BoxShape.circle,
                ),
              ),
              const SizedBox(width: 6),
              Text(
                'System Active',
                style: GoogleFonts.inter(
                  color: AppTheme.secondary,
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
      ],
    ).animate().fadeIn(duration: 500.ms);
  }

  Widget _buildStatsGrid() {
    final stats = [
      _StatCard(
        label: 'Email Contacts',
        value: '${data['totalContacts'] ?? 0}',
        icon: Icons.email_rounded,
        color: AppTheme.primary,
        subtitle: 'Main outreach',
      ),
      _StatCard(
        label: 'WhatsApp Contacts',
        value: '${data['whatsappContacts'] ?? 0}',
        icon: Icons.message_rounded,
        color: AppTheme.secondary,
        subtitle: 'Direct chat',
      ),
      _StatCard(
        label: 'Instagram Contacts',
        value: '${data['igContacts'] ?? 0}',
        icon: Icons.photo_camera_rounded,
        color: const Color(0xFFE1306C),
        subtitle: 'Social outreach',
      ),
      _StatCard(
        label: 'Emails Sent',
        value: '${data['totalEmailsSent'] ?? 0}',
        icon: Icons.send_rounded,
        color: AppTheme.primary,
        subtitle: 'Total delivered',
      ),
      _StatCard(
        label: 'WhatsApp Sent',
        value: '${data['totalWaSent'] ?? 0}',
        icon: Icons.bolt_rounded,
        color: AppTheme.secondary,
        subtitle: 'Auto-messages',
      ),
      _StatCard(
        label: 'Instagram Sent',
        value: '${data['totalIgSent'] ?? 0}',
        icon: Icons.star_rounded,
        color: const Color(0xFFE1306C),
        subtitle: 'DM requests',
      ),
      _StatCard(
        label: 'System Success',
        value: '${data['successRate'] ?? 0}%',
        icon: Icons.trending_up_rounded,
        color: AppTheme.accent,
        subtitle: 'All channels',
      ),
      _StatCard(
        label: 'Active Campaigns',
        value: '${data['activeCampaigns'] ?? 0}',
        icon: Icons.campaign_rounded,
        color: AppTheme.info,
        subtitle: 'Running now',
      ),
    ];

    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
        maxCrossAxisExtent: 280,
        mainAxisExtent: 120,
        crossAxisSpacing: 16,
        mainAxisSpacing: 16,
      ),
      itemCount: stats.length,
      itemBuilder: (ctx, i) =>
          stats[i].animate().fadeIn(delay: (i * 80).ms).slideY(begin: 0.2),
    );
  }

  Widget _buildRecentActivity() {
    final logs = data['recentLogs'] as List? ?? [];
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.darkCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.darkBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Recent Activity',
            style: GoogleFonts.inter(
              fontSize: 16,
              fontWeight: FontWeight.bold,
              color: AppTheme.darkText,
            ),
          ),
          const SizedBox(height: 16),
          if (logs.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 20),
              child: Center(
                child: Text(
                  'No recent activity',
                  style: TextStyle(color: AppTheme.darkTextSecondary),
                ),
              ),
            )
          else
            ...logs.take(8).map((log) => _buildActivityRow(log)),
        ],
      ),
    ).animate().fadeIn(delay: 300.ms);
  }

  Widget _buildActivityRow(dynamic log) {
    final status = log.status as String;
    final color = status == 'sent'
        ? AppTheme.secondary
        : status == 'failed'
            ? AppTheme.danger
            : AppTheme.accent;

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children: [
          Container(
            width: 8,
            height: 8,
            decoration: BoxDecoration(color: color, shape: BoxShape.circle),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              log.contactEmail as String,
              style: GoogleFonts.inter(fontSize: 13, color: AppTheme.darkText),
              overflow: TextOverflow.ellipsis,
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: BoxDecoration(
              color: color.withOpacity(0.1),
              borderRadius: BorderRadius.circular(6),
            ),
            child: Text(
              status,
              style: GoogleFonts.inter(
                fontSize: 11,
                color: color,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          const SizedBox(width: 8),
          Text(
            DateFormat('MM/dd HH:mm').format(log.sentAt as DateTime),
            style: const TextStyle(
              fontSize: 11,
              color: AppTheme.darkTextSecondary,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPlatformBreakdown() {
    final emailContacts = data['totalContacts'] != null
        ? (data['totalContacts'] as int) -
            ((data['whatsappContacts'] ?? 0) as int) -
            ((data['igContacts'] ?? 0) as int)
        : 0;
    final waContacts = (data['whatsappContacts'] ?? 0) as int;
    final igContacts = (data['igContacts'] ?? 0) as int;
    final total = emailContacts + waContacts + igContacts;

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.darkCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.darkBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Platform Breakdown',
            style: GoogleFonts.inter(
              fontSize: 16,
              fontWeight: FontWeight.bold,
              color: AppTheme.darkText,
            ),
          ),
          const SizedBox(height: 20),
          if (total > 0)
            SizedBox(
              height: 160,
              child: PieChart(
                PieChartData(
                  sections: [
                    PieChartSectionData(
                      value: emailContacts.toDouble(),
                      color: AppTheme.primary,
                      title: 'Email',
                      titleStyle: const TextStyle(
                        fontSize: 11,
                        color: Colors.white,
                      ),
                      radius: 60,
                    ),
                    PieChartSectionData(
                      value: waContacts.toDouble(),
                      color: AppTheme.secondary,
                      title: 'WA',
                      titleStyle: const TextStyle(
                        fontSize: 11,
                        color: Colors.white,
                      ),
                      radius: 60,
                    ),
                    PieChartSectionData(
                      value: igContacts.toDouble(),
                      color: const Color(0xFFE1306C),
                      title: 'IG',
                      titleStyle: const TextStyle(
                        fontSize: 11,
                        color: Colors.white,
                      ),
                      radius: 60,
                    ),
                  ],
                  borderData: FlBorderData(show: false),
                  sectionsSpace: 3,
                  centerSpaceRadius: 30,
                ),
              ),
            )
          else
            const Padding(
              padding: EdgeInsets.all(20),
              child: Center(
                child: Text(
                  'No contacts yet',
                  style: TextStyle(color: AppTheme.darkTextSecondary),
                ),
              ),
            ),
          const SizedBox(height: 16),
          _buildLegend('Email', AppTheme.primary, emailContacts),
          _buildLegend('WhatsApp', AppTheme.secondary, waContacts),
          _buildLegend('Instagram', const Color(0xFFE1306C), igContacts),
        ],
      ),
    ).animate().fadeIn(delay: 400.ms);
  }

  Widget _buildLegend(String label, Color color, int count) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Container(
            width: 12,
            height: 12,
            decoration: BoxDecoration(color: color, shape: BoxShape.circle),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              label,
              style: const TextStyle(
                color: AppTheme.darkTextSecondary,
                fontSize: 13,
              ),
            ),
          ),
          Text(
            '$count',
            style: const TextStyle(
              color: AppTheme.darkText,
              fontSize: 13,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final Color color;
  final String subtitle;

  const _StatCard({
    required this.label,
    required this.value,
    required this.icon,
    required this.color,
    required this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.darkCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: color.withOpacity(0.2)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  label,
                  style: GoogleFonts.inter(
                    fontSize: 11,
                    color: AppTheme.darkTextSecondary,
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              const SizedBox(width: 8),
              Icon(icon, color: color, size: 16),
            ],
          ),
          const Spacer(),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Text(
              value,
              style: GoogleFonts.inter(
                fontSize: 24,
                fontWeight: FontWeight.bold,
                color: AppTheme.darkText,
              ),
            ),
          ),
          Text(
            subtitle,
            style: GoogleFonts.inter(
              fontSize: 10,
              color: AppTheme.darkTextSecondary,
            ),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ],
      ),
    );
  }
}
