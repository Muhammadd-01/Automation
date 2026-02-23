import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../features/auth/presentation/auth_notifier.dart';
import '../../core/theme/app_theme.dart';
import '../../core/constants/app_strings.dart';

class MainScaffold extends ConsumerStatefulWidget {
  final Widget child;
  const MainScaffold({super.key, required this.child});

  @override
  ConsumerState<MainScaffold> createState() => _MainScaffoldState();
}

class _MainScaffoldState extends ConsumerState<MainScaffold> {
  bool _sidebarCollapsed = false;

  static const _navItems = [
    _NavItem(AppRoutes.dashboard, Icons.dashboard_rounded, 'Dashboard', null),
    _NavItem(null, null, 'EMAIL', null), // Section header
    _NavItem(AppRoutes.contacts, Icons.people_rounded, 'Email Contacts', null),
    _NavItem(AppRoutes.campaigns, Icons.campaign_rounded, 'Campaigns', null),
    _NavItem(
      AppRoutes.templates,
      Icons.description_rounded,
      'Email Templates',
      null,
    ),
    _NavItem(AppRoutes.logs, Icons.list_alt_rounded, 'Logs', null),
    _NavItem(AppRoutes.emailHub, Icons.send_rounded, 'Email Hub', null),
    _NavItem(null, null, 'WHATSAPP', null), // Section header
    _NavItem(AppRoutes.whatsappContacts, Icons.contact_phone_rounded,
        'WA Contacts', null),
    _NavItem(AppRoutes.whatsappCampaigns, Icons.campaign_rounded,
        'WA Campaigns', null),
    _NavItem(AppRoutes.whatsappTemplates, Icons.description_rounded,
        'WA Templates', null),
    _NavItem(AppRoutes.whatsappLogs, Icons.list_alt_rounded, 'WA Logs', null),
    _NavItem(
      AppRoutes.whatsappHub,
      Icons.chat_rounded,
      'WhatsApp Hub',
      null,
    ),
    _NavItem(null, null, 'INSTAGRAM', null), // Section header
    _NavItem(AppRoutes.instagramContacts, Icons.contact_page_rounded,
        'IG Contacts', null),
    _NavItem(AppRoutes.instagramCampaigns, Icons.campaign_rounded,
        'IG Campaigns', null),
    _NavItem(AppRoutes.instagramTemplates, Icons.description_rounded,
        'IG Templates', null),
    _NavItem(AppRoutes.instagramLogs, Icons.list_alt_rounded, 'IG Logs', null),
    _NavItem(
      AppRoutes.instagramHub,
      Icons.camera_alt_rounded,
      'Instagram Hub',
      null,
    ),
    _NavItem(null, null, 'ANALYTICS', null), // Section header
    _NavItem(AppRoutes.analytics, Icons.analytics_rounded, 'Analytics', null),
    _NavItem(
      AppRoutes.templateAnalytics,
      Icons.bar_chart_rounded,
      'Template Stats',
      null,
    ),
    _NavItem(AppRoutes.abTesting, Icons.science_rounded, 'A/B Testing', null),
    _NavItem(AppRoutes.webScraper, Icons.radar_rounded, 'Lead Hunter', null),
    _NavItem(null, null, 'SYSTEM', null), // Section header
    _NavItem(
      AppRoutes.automation,
      Icons.auto_awesome_rounded,
      'Automation',
      null,
    ),
    _NavItem(AppRoutes.settings, Icons.settings_rounded, 'Settings', null),
    _NavItem(
      AppRoutes.admins,
      Icons.admin_panel_settings_rounded,
      'Admins',
      null,
    ),
    _NavItem(AppRoutes.profile, Icons.person_rounded, 'Profile', null),
  ];

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authNotifierProvider);
    final location = GoRouterState.of(context).matchedLocation;
    final isMobile = MediaQuery.of(context).size.width < 800;

    return Scaffold(
      backgroundColor: AppTheme.darkBg,
      drawer: isMobile
          ? _buildSidebar(location, auth, context, isMobile: true)
          : null,
      appBar: isMobile
          ? AppBar(
              backgroundColor: AppTheme.darkSurface,
              title: Text(
                AppStrings.appName,
                style: GoogleFonts.inter(
                  fontWeight: FontWeight.bold,
                  fontSize: 16,
                ),
              ),
              elevation: 0,
              bottom: const PreferredSize(
                preferredSize: Size.fromHeight(1),
                child: Divider(height: 1, color: AppTheme.darkBorder),
              ),
            )
          : null,
      body: Row(
        children: [
          if (!isMobile)
            AnimatedContainer(
              duration: const Duration(milliseconds: 250),
              width: _sidebarCollapsed ? 70 : 240,
              child: _buildSidebar(location, auth, context, isMobile: false),
            ),
          Expanded(
            child: Column(
              children: [
                if (!isMobile) _buildTopBar(context, location),
                Expanded(child: widget.child),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTopBar(BuildContext context, String location) {
    final user = ref.read(authNotifierProvider).user;
    return Container(
      height: 60,
      padding: const EdgeInsets.symmetric(horizontal: 24),
      decoration: const BoxDecoration(
        color: AppTheme.darkSurface,
        border: Border(bottom: BorderSide(color: AppTheme.darkBorder)),
      ),
      child: Row(
        children: [
          IconButton(
            icon: Icon(
              _sidebarCollapsed ? Icons.menu_open_rounded : Icons.menu_rounded,
              color: AppTheme.darkTextSecondary,
            ),
            onPressed: () =>
                setState(() => _sidebarCollapsed = !_sidebarCollapsed),
          ),
          const Spacer(),
          // Admin info
          Row(
            children: [
              CircleAvatar(
                radius: 16,
                backgroundColor: AppTheme.primary.withOpacity(0.2),
                child: Text(
                  (user?.name ?? 'A')[0].toUpperCase(),
                  style: const TextStyle(
                    color: AppTheme.primary,
                    fontSize: 14,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Text(
                user?.name ?? 'Admin',
                style: GoogleFonts.inter(
                  fontSize: 13,
                  fontWeight: FontWeight.w500,
                  color: AppTheme.darkText,
                ),
              ),
              const SizedBox(width: 4),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: AppTheme.primary.withOpacity(0.15),
                  borderRadius: BorderRadius.circular(4),
                ),
                child: Text(
                  user?.role ?? 'admin',
                  style: const TextStyle(
                    color: AppTheme.primary,
                    fontSize: 10,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildSidebar(
    String location,
    AuthState auth,
    BuildContext context, {
    required bool isMobile,
  }) {
    return Container(
      decoration: const BoxDecoration(
        color: AppTheme.darkSurface,
        border: Border(right: BorderSide(color: AppTheme.darkBorder)),
      ),
      child: Column(
        children: [
          // Logo Header
          Container(
            height: 64,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: [
                Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [AppTheme.primary, AppTheme.primaryDark],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(
                    Icons.email_rounded,
                    color: Colors.white,
                    size: 18,
                  ),
                ),
                if (!_sidebarCollapsed || isMobile) ...[
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'AutoSuite',
                      style: GoogleFonts.inter(
                        fontWeight: FontWeight.bold,
                        fontSize: 16,
                        color: AppTheme.darkText,
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
          const Divider(height: 1, color: AppTheme.darkBorder),
          // Nav Items
          Expanded(
            child: ListView(
              padding: const EdgeInsets.symmetric(vertical: 8),
              children: _navItems.map((item) {
                if (item.route == null && item.icon == null) {
                  // Section Header
                  if (_sidebarCollapsed && !isMobile)
                    return const SizedBox(height: 8);
                  return Padding(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 4),
                    child: Text(
                      item.label,
                      style: GoogleFonts.inter(
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                        color: AppTheme.darkTextSecondary,
                        letterSpacing: 1.2,
                      ),
                    ),
                  );
                }
                final isActive = location == item.route;
                return _NavButton(
                  item: item,
                  isActive: isActive,
                  collapsed: _sidebarCollapsed && !isMobile,
                  onTap: () {
                    if (isMobile) Navigator.pop(context);
                    context.go(item.route!);
                  },
                );
              }).toList(),
            ),
          ),
          const Divider(height: 1, color: AppTheme.darkBorder),
          // Logout button
          Padding(
            padding: const EdgeInsets.all(12),
            child: InkWell(
              onTap: () => ref.read(authNotifierProvider.notifier).signOut(),
              borderRadius: BorderRadius.circular(10),
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 10,
                ),
                decoration: BoxDecoration(
                  color: AppTheme.danger.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: AppTheme.danger.withOpacity(0.2)),
                ),
                child: Row(
                  mainAxisAlignment: (_sidebarCollapsed && !isMobile)
                      ? MainAxisAlignment.center
                      : MainAxisAlignment.start,
                  children: [
                    const Icon(
                      Icons.logout_rounded,
                      color: AppTheme.danger,
                      size: 18,
                    ),
                    if (!_sidebarCollapsed || isMobile) ...[
                      const SizedBox(width: 10),
                      Text(
                        'Logout',
                        style: GoogleFonts.inter(
                          color: AppTheme.danger,
                          fontWeight: FontWeight.w600,
                          fontSize: 13,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _NavItem {
  final String? route;
  final IconData? icon;
  final String label;
  final Widget? badge;
  const _NavItem(this.route, this.icon, this.label, this.badge);
}

class _NavButton extends StatelessWidget {
  final _NavItem item;
  final bool isActive;
  final bool collapsed;
  final VoidCallback onTap;

  const _NavButton({
    required this.item,
    required this.isActive,
    required this.collapsed,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 1),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          padding: EdgeInsets.symmetric(
            horizontal: collapsed ? 0 : 12,
            vertical: 10,
          ),
          decoration: BoxDecoration(
            color: isActive
                ? AppTheme.primary.withOpacity(0.15)
                : Colors.transparent,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(
              color: isActive
                  ? AppTheme.primary.withOpacity(0.3)
                  : Colors.transparent,
            ),
          ),
          child: Row(
            mainAxisAlignment:
                collapsed ? MainAxisAlignment.center : MainAxisAlignment.start,
            children: [
              Icon(
                item.icon,
                size: 18,
                color: isActive ? AppTheme.primary : AppTheme.darkTextSecondary,
              ),
              if (!collapsed) ...[
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    item.label,
                    style: GoogleFonts.inter(
                      fontSize: 13,
                      fontWeight: isActive ? FontWeight.w600 : FontWeight.w400,
                      color: isActive
                          ? AppTheme.primary
                          : AppTheme.darkTextSecondary,
                    ),
                  ),
                ),
                if (item.badge != null) item.badge!,
              ],
            ],
          ),
        ),
      ),
    );
  }
}
