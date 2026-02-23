import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../constants/app_strings.dart';
import '../../features/auth/presentation/auth_notifier.dart';
import '../../features/auth/presentation/login_screen.dart';
import '../../features/auth/presentation/register_screen.dart';
import '../../features/user/presentation/user_home_screen.dart';
import '../../features/dashboard/presentation/dashboard_screen.dart';
import '../../features/contacts/presentation/email_contacts_screen.dart';
import '../../features/contacts/presentation/whatsapp_contacts_screen.dart';
import '../../features/contacts/presentation/instagram_contacts_screen.dart';
import '../../features/campaigns/presentation/campaigns_screen.dart';
import '../../features/templates/presentation/email_templates_screen.dart';
import '../../features/templates/presentation/whatsapp_templates_screen.dart';
import '../../features/templates/presentation/instagram_templates_screen.dart';
import '../../features/analytics/presentation/analytics_screen.dart';
import '../../features/analytics/presentation/ab_testing_screen.dart';
import '../../features/analytics/presentation/template_analytics_screen.dart';
import '../../features/automation/presentation/automation_screen.dart';
import '../../features/logs/presentation/logs_screen.dart';
import '../../features/settings/presentation/settings_screen.dart';
import '../../features/admin/presentation/admin_management_screen.dart';
import '../../features/profile/presentation/profile_screen.dart';
import '../../features/whatsapp/presentation/whatsapp_screen.dart';
import '../../features/instagram/presentation/instagram_screen.dart';
import '../../features/scraper/presentation/web_scraper_screen.dart';
import '../../features/campaigns/presentation/whatsapp_campaigns_screen.dart';
import '../../features/campaigns/presentation/instagram_campaigns_screen.dart';
import '../../features/logs/presentation/whatsapp_logs_screen.dart';
import '../../features/logs/presentation/instagram_logs_screen.dart';
import '../../features/email/presentation/email_hub_screen.dart';
import '../../shared/widgets/main_scaffold.dart';

// Public routes — accessible without login
const _publicRoutes = [AppRoutes.login, AppRoutes.register];

// Admin-only routes — regular users are redirected to /home
const _adminRoutes = [
  AppRoutes.dashboard,
  AppRoutes.contacts,
  AppRoutes.campaigns,
  AppRoutes.templates,
  AppRoutes.logs,
  AppRoutes.emailHub,
  AppRoutes.whatsappHub,
  AppRoutes.whatsappContacts,
  AppRoutes.whatsappTemplates,
  AppRoutes.whatsappCampaigns,
  AppRoutes.whatsappLogs,
  AppRoutes.instagramHub,
  AppRoutes.instagramContacts,
  AppRoutes.instagramTemplates,
  AppRoutes.instagramCampaigns,
  AppRoutes.instagramLogs,
  AppRoutes.analytics,
  AppRoutes.templateAnalytics,
  AppRoutes.abTesting,
  AppRoutes.automation,
  AppRoutes.settings,
  AppRoutes.admins,
  AppRoutes.adminPanel,
  AppRoutes.profile,
  AppRoutes.webScraper,
];

final appRouterProvider = Provider<GoRouter>((ref) {
  final auth = ref.watch(authNotifierProvider);

  return GoRouter(
    initialLocation: AppRoutes.login,
    redirect: (context, state) {
      final location = state.matchedLocation;

      // Wait while auth is resolving
      if (auth.isLoading) return null;

      final loggedIn = auth.isLoggedIn;
      final isAdmin = auth.isAdmin;
      final isUser = auth.isRegularUser;

      // Not logged in → send to login (allow public routes through)
      if (!loggedIn && !_publicRoutes.contains(location)) {
        return AppRoutes.login;
      }

      // Logged in, on a public route → redirect based on role
      if (loggedIn && _publicRoutes.contains(location)) {
        return isAdmin ? AppRoutes.dashboard : AppRoutes.userHome;
      }

      // Regular user trying to access admin routes → send to /home
      if (isUser && _adminRoutes.contains(location)) {
        return AppRoutes.userHome;
      }

      return null;
    },
    routes: [
      // ── Public ────────────────────────────────────────────────────────
      GoRoute(
        path: AppRoutes.login,
        builder: (ctx, state) => const LoginScreen(),
      ),
      GoRoute(
        path: AppRoutes.register,
        builder: (ctx, state) => const RegisterScreen(),
      ),

      // ── Regular User ──────────────────────────────────────────────────
      GoRoute(
        path: AppRoutes.userHome,
        builder: (ctx, state) => const UserHomeScreen(),
      ),

      // ── Admin (all wrapped in MainScaffold sidebar) ────────────────────
      ShellRoute(
        builder: (ctx, state, child) => MainScaffold(child: child),
        routes: [
          GoRoute(
            path: AppRoutes.dashboard,
            builder: (ctx, state) => const DashboardScreen(),
          ),
          // Email
          GoRoute(
            path: AppRoutes.contacts,
            builder: (ctx, state) => const EmailContactsScreen(),
          ),
          GoRoute(
            path: AppRoutes.campaigns,
            builder: (ctx, state) => const CampaignsScreen(),
          ),
          GoRoute(
            path: AppRoutes.templates,
            builder: (ctx, state) => const EmailTemplatesScreen(),
          ),
          GoRoute(
            path: AppRoutes.logs,
            builder: (ctx, state) => const LogsScreen(),
          ),
          // Email Hub
          GoRoute(
            path: AppRoutes.emailHub,
            builder: (ctx, state) => const EmailHubScreen(),
          ),
          // WhatsApp
          GoRoute(
            path: AppRoutes.whatsappHub,
            builder: (ctx, state) => const WhatsAppScreen(),
          ),
          GoRoute(
            path: AppRoutes.whatsappContacts,
            builder: (ctx, state) => const WhatsAppContactsScreen(),
          ),
          GoRoute(
            path: AppRoutes.whatsappTemplates,
            builder: (ctx, state) => const WhatsAppTemplatesScreen(),
          ),
          GoRoute(
            path: AppRoutes.whatsappCampaigns,
            builder: (ctx, state) => const WhatsAppCampaignsScreen(),
          ),
          GoRoute(
            path: AppRoutes.whatsappLogs,
            builder: (ctx, state) => const WhatsAppLogsScreen(),
          ),
          // Instagram
          GoRoute(
            path: AppRoutes.instagramHub,
            builder: (ctx, state) => const InstagramScreen(),
          ),
          GoRoute(
            path: AppRoutes.instagramContacts,
            builder: (ctx, state) => const InstagramContactsScreen(),
          ),
          GoRoute(
            path: AppRoutes.instagramTemplates,
            builder: (ctx, state) => const InstagramTemplatesScreen(),
          ),
          GoRoute(
            path: AppRoutes.instagramCampaigns,
            builder: (ctx, state) => const InstagramCampaignsScreen(),
          ),
          GoRoute(
            path: AppRoutes.instagramLogs,
            builder: (ctx, state) => const InstagramLogsScreen(),
          ),
          // Analytics
          GoRoute(
            path: AppRoutes.analytics,
            builder: (ctx, state) => const AnalyticsScreen(),
          ),
          GoRoute(
            path: AppRoutes.templateAnalytics,
            builder: (ctx, state) => const TemplateAnalyticsScreen(),
          ),
          GoRoute(
            path: AppRoutes.abTesting,
            builder: (ctx, state) => const ABTestingScreen(),
          ),
          // System
          GoRoute(
            path: AppRoutes.automation,
            builder: (ctx, state) => const AutomationScreen(),
          ),
          GoRoute(
            path: AppRoutes.settings,
            builder: (ctx, state) => const SettingsScreen(),
          ),
          GoRoute(
            path: AppRoutes.admins,
            builder: (ctx, state) => const AdminManagementScreen(),
          ),
          GoRoute(
            path: AppRoutes.profile,
            builder: (ctx, state) => const ProfileScreen(),
          ),
          GoRoute(
            path: AppRoutes.webScraper,
            builder: (ctx, state) => const WebScraperScreen(),
          ),
        ],
      ),
    ],
  );
});
