import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../../../core/theme/app_theme.dart';
import '../../auth/presentation/auth_notifier.dart';

// ── Firestore stream providers ────────────────────────────────────────────

/// Fetches all email_logs for this user's email
final userEmailLogsProvider =
    StreamProvider.family<QuerySnapshot, String>((ref, email) {
  return FirebaseFirestore.instance
      .collection('email_logs')
      .where('contactEmail', isEqualTo: email)
      .orderBy('sentAt', descending: true)
      .snapshots();
});

/// Fetches WhatsApp messages sent to this user's contact doc
final userWhatsappLogsProvider =
    StreamProvider.family<QuerySnapshot, String>((ref, email) {
  return FirebaseFirestore.instance
      .collection('whatsapp_contacts')
      .where('email', isEqualTo: email)
      .snapshots();
});

/// Fetches Instagram DMs sent to this contact
final userInstagramLogsProvider =
    StreamProvider.family<QuerySnapshot, String>((ref, email) {
  return FirebaseFirestore.instance
      .collection('instagram_contacts')
      .where('email', isEqualTo: email)
      .snapshots();
});

// ── Main Screen ───────────────────────────────────────────────────────────

class UserHomeScreen extends ConsumerWidget {
  const UserHomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final auth = ref.watch(authNotifierProvider);
    final user = auth.user;

    // Guard: show loading while auth is still resolving
    if (user == null) {
      return const Scaffold(
        backgroundColor: AppTheme.darkBg,
        body: Center(child: CircularProgressIndicator()),
      );
    }

    final emailSnap = ref.watch(userEmailLogsProvider(user.email));
    final waSnap = ref.watch(userWhatsappLogsProvider(user.email));
    final igSnap = ref.watch(userInstagramLogsProvider(user.email));

    final emailCount = emailSnap.value?.docs.length ?? 0;
    final waCount = waSnap.value?.docs.length ?? 0;
    final igCount = igSnap.value?.docs.length ?? 0;

    // Count opened emails
    final openedCount = emailSnap.value?.docs
            .where((d) => (d.data() as Map)['opened'] == true)
            .length ??
        0;

    return Scaffold(
      backgroundColor: AppTheme.darkBg,
      body: CustomScrollView(
        slivers: [
          // ── App Bar ──────────────────────────────────────────────────────
          SliverAppBar(
            backgroundColor: AppTheme.darkCard,
            elevation: 0,
            pinned: true,
            title: Row(children: [
              Container(
                width: 28,
                height: 28,
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                      colors: [AppTheme.primary, Color(0xFF4A43D9)]),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Icon(Icons.auto_awesome_rounded,
                    size: 14, color: Colors.white),
              ),
              const SizedBox(width: 10),
              Text('AutoSuite',
                  style: GoogleFonts.inter(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                      color: AppTheme.darkText)),
            ]),
            actions: [
              IconButton(
                icon: const Icon(Icons.logout_rounded,
                    color: AppTheme.darkTextSecondary),
                onPressed: () =>
                    ref.read(authNotifierProvider.notifier).signOut(),
                tooltip: 'Sign Out',
              ),
            ],
          ),

          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // ── Welcome card ────────────────────────────────────────
                  _WelcomeCard(user: user),
                  const SizedBox(height: 20),

                  // ── Section: Communication Stats ────────────────────────
                  Text('Messages Sent to You',
                      style: GoogleFonts.inter(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: AppTheme.darkText)),
                  const SizedBox(height: 12),

                  // Stat cards row
                  Row(children: [
                    Expanded(
                      child: _StatCard(
                        icon: Icons.email_rounded,
                        label: 'Emails',
                        count: emailCount,
                        color: AppTheme.primary,
                        subtitle: '$openedCount opened',
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _StatCard(
                        icon: Icons.chat_rounded,
                        label: 'WhatsApp',
                        count: waCount,
                        color: const Color(0xFF25D366),
                        subtitle: 'messages',
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _StatCard(
                        icon: Icons.camera_alt_rounded,
                        label: 'Instagram',
                        count: igCount,
                        color: const Color(0xFFE1306C),
                        subtitle: 'DMs',
                      ),
                    ),
                  ]),
                  const SizedBox(height: 20),

                  // ── Account Details ─────────────────────────────────────
                  _InfoCard(
                    title: 'Account Details',
                    icon: Icons.person_outlined,
                    children: [
                      _InfoRow('Email', user.email),
                      _InfoRow(
                          'Business',
                          user.businessName?.isNotEmpty == true
                              ? user.businessName!
                              : '—'),
                      _InfoRow('Status', '✅ Active'),
                      _InfoRow('Member since',
                          DateFormat('dd MMM yyyy').format(user.createdAt)),
                    ],
                  ),
                  const SizedBox(height: 14),

                  // ── Email History ───────────────────────────────────────
                  _EmailHistorySection(emailSnap: emailSnap),
                  const SizedBox(height: 14),

                  // ── WhatsApp History ────────────────────────────────────
                  _ChannelSection(
                    title: 'WhatsApp Messages',
                    icon: Icons.chat_rounded,
                    iconColor: const Color(0xFF25D366),
                    snap: waSnap,
                    emptyMessage: 'No WhatsApp messages sent yet.',
                    itemBuilder: (data) => _ChannelTile(
                      title: data['message'] ?? 'WhatsApp message',
                      icon: Icons.chat_bubble_rounded,
                      iconColor: const Color(0xFF25D366),
                      timestamp: (data['sentAt'] as Timestamp?)?.toDate(),
                      status: data['status'] ?? '',
                    ),
                  ),
                  const SizedBox(height: 14),

                  // ── Instagram History ───────────────────────────────────
                  _ChannelSection(
                    title: 'Instagram DMs',
                    icon: Icons.camera_alt_rounded,
                    iconColor: const Color(0xFFE1306C),
                    snap: igSnap,
                    emptyMessage: 'No Instagram DMs sent yet.',
                    itemBuilder: (data) => _ChannelTile(
                      title: data['message'] ?? 'Instagram DM',
                      icon: Icons.send_rounded,
                      iconColor: const Color(0xFFE1306C),
                      timestamp: (data['sentAt'] as Timestamp?)?.toDate(),
                      status: data['status'] ?? '',
                    ),
                  ),
                  const SizedBox(height: 14),

                  // ── Info notice ─────────────────────────────────────────
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppTheme.secondary.withOpacity(0.07),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                          color: AppTheme.secondary.withOpacity(0.2)),
                    ),
                    child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Icon(Icons.info_outline_rounded,
                              color: AppTheme.secondary, size: 18),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              'You are subscribed to our automation sequence. Messages are sent based on your registration date and category.',
                              style: const TextStyle(
                                  color: AppTheme.darkTextSecondary,
                                  fontSize: 13,
                                  height: 1.4),
                            ),
                          ),
                        ]),
                  ),
                  const SizedBox(height: 30),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ── Welcome Card ──────────────────────────────────────────────────────────

class _WelcomeCard extends StatelessWidget {
  final dynamic user;
  const _WelcomeCard({required this.user});

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: [
              AppTheme.primary.withOpacity(0.2),
              AppTheme.primary.withOpacity(0.04)
            ],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: AppTheme.primary.withOpacity(0.3)),
        ),
        child: Row(children: [
          CircleAvatar(
            radius: 28,
            backgroundColor: AppTheme.primary.withOpacity(0.2),
            child: Text(
              user.name.isNotEmpty ? user.name[0].toUpperCase() : '?',
              style: const TextStyle(
                  color: AppTheme.primary,
                  fontSize: 22,
                  fontWeight: FontWeight.bold),
            ),
          ),
          const SizedBox(width: 16),
          Expanded(
              child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                Text('Welcome back!',
                    style: GoogleFonts.inter(
                        fontSize: 12, color: AppTheme.darkTextSecondary)),
                Text(user.name,
                    style: GoogleFonts.inter(
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                        color: AppTheme.darkText)),
                if (user.businessName?.isNotEmpty == true)
                  Text(user.businessName!,
                      style: const TextStyle(
                          color: AppTheme.darkTextSecondary, fontSize: 13)),
              ])),
        ]),
      );
}

// ── Stat Card ─────────────────────────────────────────────────────────────

class _StatCard extends StatelessWidget {
  final IconData icon;
  final String label;
  final int count;
  final Color color;
  final String subtitle;
  const _StatCard({
    required this.icon,
    required this.label,
    required this.count,
    required this.color,
    required this.subtitle,
  });

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 12),
        decoration: BoxDecoration(
          color: AppTheme.darkCard,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: color.withOpacity(0.25)),
        ),
        child: Column(children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: color.withOpacity(0.12),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, color: color, size: 20),
          ),
          const SizedBox(height: 10),
          Text('$count',
              style: GoogleFonts.inter(
                  fontSize: 22,
                  fontWeight: FontWeight.bold,
                  color: AppTheme.darkText)),
          Text(label,
              style: const TextStyle(
                  color: AppTheme.darkTextSecondary, fontSize: 11),
              textAlign: TextAlign.center),
          const SizedBox(height: 2),
          Text(subtitle,
              style: TextStyle(color: color, fontSize: 10),
              textAlign: TextAlign.center),
        ]),
      );
}

// ── Info Card ────────────────────────────────────────────────────────────

class _InfoCard extends StatelessWidget {
  final String title;
  final IconData icon;
  final List<Widget> children;
  const _InfoCard(
      {required this.title, required this.icon, required this.children});

  @override
  Widget build(BuildContext context) => Container(
        decoration: BoxDecoration(
            color: AppTheme.darkCard,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppTheme.darkBorder)),
        child: Column(children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(children: [
              Icon(icon, color: AppTheme.primary, size: 18),
              const SizedBox(width: 8),
              Text(title,
                  style: GoogleFonts.inter(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: AppTheme.darkText)),
            ]),
          ),
          const Divider(height: 1, color: AppTheme.darkBorder),
          ...children,
        ]),
      );
}

class _InfoRow extends StatelessWidget {
  final String label, value;
  const _InfoRow(this.label, this.value);

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 11),
        child:
            Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          Text(label,
              style: const TextStyle(
                  color: AppTheme.darkTextSecondary, fontSize: 13)),
          Flexible(
            child: Text(value,
                textAlign: TextAlign.right,
                style: const TextStyle(
                    color: AppTheme.darkText,
                    fontSize: 13,
                    fontWeight: FontWeight.w500)),
          ),
        ]),
      );
}

// ── Email History Section ─────────────────────────────────────────────────

class _EmailHistorySection extends StatelessWidget {
  final AsyncValue<QuerySnapshot> emailSnap;
  const _EmailHistorySection({required this.emailSnap});

  @override
  Widget build(BuildContext context) {
    final docs = emailSnap.value?.docs ?? [];

    return Container(
      decoration: BoxDecoration(
          color: AppTheme.darkCard,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppTheme.darkBorder)),
      child: Column(children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: Row(children: [
            const Icon(Icons.email_outlined, color: AppTheme.primary, size: 18),
            const SizedBox(width: 8),
            Text('Email History',
                style: GoogleFonts.inter(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: AppTheme.darkText)),
            const Spacer(),
            Text('${docs.length} total',
                style: const TextStyle(
                    color: AppTheme.darkTextSecondary, fontSize: 11)),
          ]),
        ),
        const Divider(height: 1, color: AppTheme.darkBorder),
        if (emailSnap.isLoading)
          const Padding(
              padding: EdgeInsets.all(20), child: CircularProgressIndicator())
        else if (docs.isEmpty)
          const Padding(
            padding: EdgeInsets.all(20),
            child: Text('No emails yet — your first email is on its way! 🚀',
                style:
                    TextStyle(color: AppTheme.darkTextSecondary, fontSize: 13)),
          )
        else
          ...docs.take(8).map((doc) {
            final d = doc.data() as Map<String, dynamic>;
            final sentAt = (d['sentAt'] as Timestamp?)?.toDate();
            final isSent = d['status'] == 'sent';
            return ListTile(
              contentPadding:
                  const EdgeInsets.symmetric(horizontal: 16, vertical: 3),
              leading: Container(
                width: 34,
                height: 34,
                decoration: BoxDecoration(
                  color: (isSent ? AppTheme.secondary : AppTheme.danger)
                      .withOpacity(0.12),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Icon(
                  isSent ? Icons.check_circle_rounded : Icons.error_rounded,
                  color: isSent ? AppTheme.secondary : AppTheme.danger,
                  size: 18,
                ),
              ),
              title: Text(d['campaignTitle'] ?? d['campaignId'] ?? 'Email',
                  style:
                      const TextStyle(color: AppTheme.darkText, fontSize: 13)),
              subtitle: sentAt != null
                  ? Text(DateFormat('dd MMM yyyy, HH:mm').format(sentAt),
                      style: const TextStyle(
                          color: AppTheme.darkTextSecondary, fontSize: 11))
                  : null,
              trailing: d['opened'] == true
                  ? Tooltip(
                      message: 'Opened',
                      child: Row(mainAxisSize: MainAxisSize.min, children: [
                        const Icon(Icons.visibility_rounded,
                            color: AppTheme.secondary, size: 14),
                        const SizedBox(width: 4),
                        const Text('Opened',
                            style: TextStyle(
                                color: AppTheme.secondary, fontSize: 10)),
                      ]))
                  : null,
            );
          }),
      ]),
    );
  }
}

// ── Generic Channel Section (WhatsApp / Instagram) ────────────────────────

class _ChannelSection extends StatelessWidget {
  final String title;
  final IconData icon;
  final Color iconColor;
  final AsyncValue<QuerySnapshot> snap;
  final String emptyMessage;
  final Widget Function(Map<String, dynamic> data) itemBuilder;

  const _ChannelSection({
    required this.title,
    required this.icon,
    required this.iconColor,
    required this.snap,
    required this.emptyMessage,
    required this.itemBuilder,
  });

  @override
  Widget build(BuildContext context) {
    final docs = snap.value?.docs ?? [];
    return Container(
      decoration: BoxDecoration(
          color: AppTheme.darkCard,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppTheme.darkBorder)),
      child: Column(children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: Row(children: [
            Icon(icon, color: iconColor, size: 18),
            const SizedBox(width: 8),
            Text(title,
                style: GoogleFonts.inter(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: AppTheme.darkText)),
            const Spacer(),
            Text('${docs.length} sent',
                style: const TextStyle(
                    color: AppTheme.darkTextSecondary, fontSize: 11)),
          ]),
        ),
        const Divider(height: 1, color: AppTheme.darkBorder),
        if (snap.isLoading)
          const Padding(
              padding: EdgeInsets.all(20), child: CircularProgressIndicator())
        else if (docs.isEmpty)
          Padding(
            padding: const EdgeInsets.all(20),
            child: Text(emptyMessage,
                style: const TextStyle(
                    color: AppTheme.darkTextSecondary, fontSize: 13)),
          )
        else
          ...docs
              .take(5)
              .map((doc) => itemBuilder(doc.data() as Map<String, dynamic>)),
      ]),
    );
  }
}

class _ChannelTile extends StatelessWidget {
  final String title;
  final IconData icon;
  final Color iconColor;
  final DateTime? timestamp;
  final String status;

  const _ChannelTile({
    required this.title,
    required this.icon,
    required this.iconColor,
    this.timestamp,
    required this.status,
  });

  @override
  Widget build(BuildContext context) => ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 3),
        leading: Container(
          width: 34,
          height: 34,
          decoration: BoxDecoration(
            color: iconColor.withOpacity(0.12),
            borderRadius: BorderRadius.circular(8),
          ),
          child: Icon(icon, color: iconColor, size: 16),
        ),
        title: Text(title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(color: AppTheme.darkText, fontSize: 13)),
        subtitle: timestamp != null
            ? Text(DateFormat('dd MMM yyyy, HH:mm').format(timestamp!),
                style: const TextStyle(
                    color: AppTheme.darkTextSecondary, fontSize: 11))
            : null,
        trailing: status.isNotEmpty
            ? Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color:
                      (status == 'sent' ? AppTheme.secondary : AppTheme.primary)
                          .withOpacity(0.12),
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(status,
                    style: TextStyle(
                        fontSize: 10,
                        color: status == 'sent'
                            ? AppTheme.secondary
                            : AppTheme.primary,
                        fontWeight: FontWeight.w500)),
              )
            : null,
      );
}
