import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../../../core/theme/app_theme.dart';

// ── Providers ──────────────────────────────────────────────────────────────

final _analyticsProvider = FutureProvider<Map<String, dynamic>>((ref) async {
  final db = FirebaseFirestore.instance;
  final now = DateTime.now();
  final todayStart = DateTime(now.year, now.month, now.day);
  final weekStart = now.subtract(const Duration(days: 7));

  final results = await Future.wait([
    db.collection('contacts').count().get(),
    db.collection('campaigns').count().get(),
    db.collection('email_logs').get(),
    db
        .collection('email_logs')
        .where('sentAt', isGreaterThanOrEqualTo: todayStart)
        .get(),
    db
        .collection('email_logs')
        .where('sentAt', isGreaterThanOrEqualTo: weekStart)
        .get(),
    db
        .collection('email_logs')
        .orderBy('sentAt', descending: true)
        .limit(15)
        .get(),
  ]);

  final contacts = results[0] as AggregateQuerySnapshot;
  final campaigns = results[1] as AggregateQuerySnapshot;
  final allLogs = results[2] as QuerySnapshot;
  final todayLogs = results[3] as QuerySnapshot;
  final weekLogs = results[4] as QuerySnapshot;
  final recentLogs = results[5] as QuerySnapshot;

  final sent = allLogs.docs.where((d) => d['status'] == 'sent').length;
  final failed = allLogs.docs.where((d) => d['status'] == 'failed').length;
  final total = sent + failed;

  return {
    'totalContacts': contacts.count,
    'totalCampaigns': campaigns.count,
    'totalEmailsSent': sent,
    'totalEmailsFailed': failed,
    'successRate': total > 0 ? (sent / total * 100).toStringAsFixed(1) : '0.0',
    'sentToday': todayLogs.size,
    'sentWeek': weekLogs.size,
    'recentLogs':
        recentLogs.docs.map((d) => {'id': d.id, ...d.data() as Map}).toList(),
  };
});

final _contactsProvider = StreamProvider<List<Map<String, dynamic>>>((ref) {
  return FirebaseFirestore.instance
      .collection('contacts')
      .orderBy('createdAt', descending: true)
      .limit(100)
      .snapshots()
      .map((snap) => snap.docs.map((d) => {'id': d.id, ...d.data()}).toList());
});

final _logsProvider = StreamProvider<List<Map<String, dynamic>>>((ref) {
  return FirebaseFirestore.instance
      .collection('email_logs')
      .orderBy('sentAt', descending: true)
      .limit(100)
      .snapshots()
      .map((snap) => snap.docs.map((d) => {'id': d.id, ...d.data()}).toList());
});

final _campaignsProvider = StreamProvider<List<Map<String, dynamic>>>((ref) {
  return FirebaseFirestore.instance
      .collection('campaigns')
      .orderBy('sequenceDay')
      .snapshots()
      .map((snap) => snap.docs.map((d) => {'id': d.id, ...d.data()}).toList());
});

// ── Main Screen ──────────────────────────────────────────────────────────────

class AdminPanelScreen extends ConsumerStatefulWidget {
  const AdminPanelScreen({super.key});
  @override
  ConsumerState<AdminPanelScreen> createState() => _AdminPanelScreenState();
}

class _AdminPanelScreenState extends ConsumerState<AdminPanelScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tab;
  String _contactSearch = '';

  @override
  void initState() {
    super.initState();
    _tab = TabController(length: 4, vsync: this);
  }

  @override
  void dispose() {
    _tab.dispose();
    super.dispose();
  }

  String _fmtDate(dynamic ts) {
    if (ts == null) return '—';
    final dt = ts is Timestamp ? ts.toDate() : ts as DateTime;
    return DateFormat('dd MMM HH:mm').format(dt);
  }

  Widget _statusBadge(String status) {
    final colors = {
      'sent': AppTheme.secondary,
      'active': AppTheme.secondary,
      'failed': AppTheme.danger,
      'blocked': AppTheme.danger,
      'pending': AppTheme.warning,
      'paused': AppTheme.warning,
      'cancelled': AppTheme.darkTextSecondary,
    };
    final c = colors[status] ?? AppTheme.darkTextSecondary;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: c.withOpacity(0.12),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: c.withOpacity(0.3)),
      ),
      child: Text(status,
          style:
              TextStyle(color: c, fontSize: 10, fontWeight: FontWeight.w600)),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.darkBg,
      appBar: AppBar(
        backgroundColor: AppTheme.darkCard,
        elevation: 0,
        title: Row(children: [
          Container(
            width: 28,
            height: 28,
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                  colors: [AppTheme.primary, Color(0xFF4A43D9)]),
              borderRadius: BorderRadius.circular(8),
            ),
            child: const Icon(Icons.insights_rounded,
                size: 14, color: Colors.white),
          ),
          const SizedBox(width: 10),
          Text('Admin Panel',
              style: GoogleFonts.inter(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                  color: AppTheme.darkText)),
        ]),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded,
                color: AppTheme.darkTextSecondary),
            onPressed: () {
              ref.invalidate(_analyticsProvider);
              ref.invalidate(_contactsProvider);
              ref.invalidate(_logsProvider);
            },
            tooltip: 'Refresh',
          ),
        ],
        bottom: TabBar(
          controller: _tab,
          indicatorColor: AppTheme.primary,
          labelColor: AppTheme.primary,
          unselectedLabelColor: AppTheme.darkTextSecondary,
          labelStyle:
              GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w600),
          tabs: const [
            Tab(
                text: 'Overview',
                icon: Icon(Icons.dashboard_rounded, size: 16)),
            Tab(
                text: 'Contacts',
                icon: Icon(Icons.people_alt_rounded, size: 16)),
            Tab(text: 'Logs', icon: Icon(Icons.list_alt_rounded, size: 16)),
            Tab(text: 'Campaigns', icon: Icon(Icons.email_rounded, size: 16)),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tab,
        children: [
          _OverviewTab(fmtDate: _fmtDate, statusBadge: _statusBadge),
          _ContactsTab(
              search: _contactSearch,
              onSearch: (v) => setState(() => _contactSearch = v),
              fmtDate: _fmtDate,
              statusBadge: _statusBadge),
          _LogsTab(fmtDate: _fmtDate, statusBadge: _statusBadge),
          _CampaignsTab(fmtDate: _fmtDate, statusBadge: _statusBadge),
        ],
      ),
    );
  }
}

// ── Overview Tab ─────────────────────────────────────────────────────────────

class _OverviewTab extends ConsumerWidget {
  final String Function(dynamic) fmtDate;
  final Widget Function(String) statusBadge;
  const _OverviewTab({required this.fmtDate, required this.statusBadge});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final analytics = ref.watch(_analyticsProvider);
    return analytics.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (e, _) => Center(
          child: Text('Error: $e',
              style: const TextStyle(color: AppTheme.danger))),
      data: (data) => ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // Stats grid
          GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            crossAxisSpacing: 12,
            mainAxisSpacing: 12,
            childAspectRatio: 1.5,
            children: [
              _StatCard(
                  label: 'Total Contacts',
                  value: '${data['totalContacts']}',
                  icon: Icons.people_rounded,
                  color: AppTheme.primary),
              _StatCard(
                  label: 'Emails Sent',
                  value: '${data['totalEmailsSent']}',
                  icon: Icons.send_rounded,
                  color: AppTheme.secondary),
              _StatCard(
                  label: 'Success Rate',
                  value: '${data['successRate']}%',
                  icon: Icons.check_circle_rounded,
                  color: AppTheme.warning),
              _StatCard(
                  label: 'Sent Today',
                  value: '${data['sentToday']}',
                  icon: Icons.today_rounded,
                  color: const Color(0xFF8B5CF6)),
            ],
          ),
          const SizedBox(height: 16),
          // Week sub-stat
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(
                color: AppTheme.primary.withOpacity(0.08),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppTheme.primary.withOpacity(0.2))),
            child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('This week',
                      style: TextStyle(
                          color: AppTheme.darkTextSecondary, fontSize: 13)),
                  Text(
                      '${data['sentWeek']} emails · ${data['totalEmailsFailed']} failed',
                      style: const TextStyle(
                          color: AppTheme.darkText,
                          fontSize: 13,
                          fontWeight: FontWeight.w600)),
                ]),
          ),
          const SizedBox(height: 20),
          Text('Recent Activity',
              style: GoogleFonts.inter(
                  fontSize: 14,
                  fontWeight: FontWeight.bold,
                  color: AppTheme.darkText)),
          const SizedBox(height: 10),
          ...(data['recentLogs'] as List).map<Widget>((log) =>
              _LogTile(log: log, fmtDate: fmtDate, statusBadge: statusBadge)),
        ],
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  final String label, value;
  final IconData icon;
  final Color color;
  const _StatCard(
      {required this.label,
      required this.value,
      required this.icon,
      required this.color});
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: AppTheme.darkCard,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: AppTheme.darkBorder),
        ),
        child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Icon(icon, color: color, size: 22),
              Text(value,
                  style: GoogleFonts.inter(
                      fontSize: 22,
                      fontWeight: FontWeight.bold,
                      color: AppTheme.darkText)),
              Text(label,
                  style: const TextStyle(
                      color: AppTheme.darkTextSecondary, fontSize: 11)),
            ]),
      );
}

class _LogTile extends StatelessWidget {
  final Map log;
  final String Function(dynamic) fmtDate;
  final Widget Function(String) statusBadge;
  const _LogTile(
      {required this.log, required this.fmtDate, required this.statusBadge});
  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
            color: AppTheme.darkCard,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: AppTheme.darkBorder)),
        child: Row(children: [
          Expanded(
              child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                Text(log['contactEmail'] ?? '—',
                    style: const TextStyle(
                        color: AppTheme.darkText,
                        fontSize: 13,
                        fontWeight: FontWeight.w500),
                    overflow: TextOverflow.ellipsis),
                const SizedBox(height: 2),
                Text(log['campaignTitle'] ?? log['campaignId'] ?? '—',
                    style: const TextStyle(
                        color: AppTheme.darkTextSecondary, fontSize: 11),
                    overflow: TextOverflow.ellipsis),
              ])),
          const SizedBox(width: 8),
          Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
            statusBadge(log['status'] ?? 'pending'),
            const SizedBox(height: 4),
            Text(fmtDate(log['sentAt']),
                style: const TextStyle(
                    color: AppTheme.darkTextSecondary, fontSize: 10)),
          ]),
        ]),
      );
}

// ── Contacts Tab ─────────────────────────────────────────────────────────────

class _ContactsTab extends ConsumerWidget {
  final String search;
  final void Function(String) onSearch;
  final String Function(dynamic) fmtDate;
  final Widget Function(String) statusBadge;
  const _ContactsTab(
      {required this.search,
      required this.onSearch,
      required this.fmtDate,
      required this.statusBadge});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final contacts = ref.watch(_contactsProvider);
    return Column(children: [
      Padding(
        padding: const EdgeInsets.all(12),
        child: TextField(
          style: const TextStyle(color: AppTheme.darkText, fontSize: 13),
          decoration: const InputDecoration(
              hintText: 'Search contacts...',
              prefixIcon: Icon(Icons.search_rounded, size: 18)),
          onChanged: onSearch,
        ),
      ),
      Expanded(
        child: contacts.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (e, _) => Center(
              child: Text('Error: $e',
                  style: const TextStyle(color: AppTheme.danger))),
          data: (list) {
            final filtered = search.isEmpty
                ? list
                : list
                    .where((c) =>
                        (c['name'] ?? '')
                            .toLowerCase()
                            .contains(search.toLowerCase()) ||
                        (c['email'] ?? '')
                            .toLowerCase()
                            .contains(search.toLowerCase()))
                    .toList();
            if (filtered.isEmpty)
              return const Center(
                  child: Text('No contacts found',
                      style: TextStyle(color: AppTheme.darkTextSecondary)));
            return ListView.builder(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              itemCount: filtered.length,
              itemBuilder: (_, i) {
                final c = filtered[i];
                return Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                      color: AppTheme.darkCard,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: AppTheme.darkBorder)),
                  child: Row(children: [
                    CircleAvatar(
                        radius: 18,
                        backgroundColor: AppTheme.primary.withOpacity(0.15),
                        child: Text((c['name'] ?? '?')[0].toUpperCase(),
                            style: const TextStyle(
                                color: AppTheme.primary,
                                fontSize: 13,
                                fontWeight: FontWeight.bold))),
                    const SizedBox(width: 10),
                    Expanded(
                        child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                          Text(c['name'] ?? '—',
                              style: const TextStyle(
                                  color: AppTheme.darkText,
                                  fontSize: 13,
                                  fontWeight: FontWeight.w600)),
                          Text(c['email'] ?? '—',
                              style: const TextStyle(
                                  color: AppTheme.darkTextSecondary,
                                  fontSize: 11),
                              overflow: TextOverflow.ellipsis),
                          if (c['businessName']?.isNotEmpty == true)
                            Text(c['businessName'],
                                style: const TextStyle(
                                    color: AppTheme.darkTextSecondary,
                                    fontSize: 11)),
                        ])),
                    Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          statusBadge(c['status'] ?? 'active'),
                          const SizedBox(height: 4),
                          Text('${c['followUpCount'] ?? 0} follow-ups',
                              style: const TextStyle(
                                  color: AppTheme.darkTextSecondary,
                                  fontSize: 10)),
                          Text(fmtDate(c['createdAt']),
                              style: const TextStyle(
                                  color: AppTheme.darkTextSecondary,
                                  fontSize: 10)),
                        ]),
                  ]),
                );
              },
            );
          },
        ),
      ),
    ]);
  }
}

// ── Logs Tab ─────────────────────────────────────────────────────────────────

class _LogsTab extends ConsumerWidget {
  final String Function(dynamic) fmtDate;
  final Widget Function(String) statusBadge;
  const _LogsTab({required this.fmtDate, required this.statusBadge});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final logs = ref.watch(_logsProvider);
    return logs.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (e, _) => Center(
          child: Text('Error: $e',
              style: const TextStyle(color: AppTheme.danger))),
      data: (list) => list.isEmpty
          ? const Center(
              child: Text('No logs yet',
                  style: TextStyle(color: AppTheme.darkTextSecondary)))
          : ListView.builder(
              padding: const EdgeInsets.all(12),
              itemCount: list.length,
              itemBuilder: (_, i) {
                final l = list[i];
                return _LogTile(
                    log: l, fmtDate: fmtDate, statusBadge: statusBadge);
              },
            ),
    );
  }
}

// ── Campaigns Tab ─────────────────────────────────────────────────────────────

class _CampaignsTab extends ConsumerWidget {
  final String Function(dynamic) fmtDate;
  final Widget Function(String) statusBadge;
  const _CampaignsTab({required this.fmtDate, required this.statusBadge});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final camps = ref.watch(_campaignsProvider);
    return camps.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (e, _) => Center(
          child: Text('Error: $e',
              style: const TextStyle(color: AppTheme.danger))),
      data: (list) => list.isEmpty
          ? const Center(
              child: Text('No campaigns',
                  style: TextStyle(color: AppTheme.darkTextSecondary)))
          : ListView.builder(
              padding: const EdgeInsets.all(12),
              itemCount: list.length,
              itemBuilder: (_, i) {
                final c = list[i];
                return Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                      color: AppTheme.darkCard,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: AppTheme.darkBorder)),
                  child: Row(children: [
                    Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                          color: AppTheme.primary.withOpacity(0.12),
                          borderRadius: BorderRadius.circular(10)),
                      child: Center(
                          child: Text('D${c['sequenceDay'] ?? 0}',
                              style: const TextStyle(
                                  color: AppTheme.primary,
                                  fontSize: 12,
                                  fontWeight: FontWeight.bold))),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                        child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                          Text(c['title'] ?? '—',
                              style: const TextStyle(
                                  color: AppTheme.darkText,
                                  fontSize: 13,
                                  fontWeight: FontWeight.w600)),
                          const SizedBox(height: 2),
                          Text(c['category'] ?? 'general',
                              style: const TextStyle(
                                  color: AppTheme.darkTextSecondary,
                                  fontSize: 11)),
                        ])),
                    statusBadge(c['active'] == true ? 'active' : 'paused'),
                  ]),
                );
              },
            ),
    );
  }
}
