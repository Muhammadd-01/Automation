import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../constants/app_strings.dart';
import '../../features/auth/presentation/auth_notifier.dart';
import '../../features/auth/presentation/login_screen.dart';
import '../../features/auth/presentation/register_screen.dart';
import '../../features/user/presentation/user_home_screen.dart';
import '../../features/dashboard/presentation/dashboard_screen.dart';
import '../../features/analytics/presentation/analytics_screen.dart';
import '../../features/analytics/presentation/ab_testing_screen.dart';
import '../../features/automation/presentation/automation_screen.dart';
import '../../features/settings/presentation/settings_screen.dart';
import '../../features/admin/presentation/admin_management_screen.dart';
import '../../features/profile/presentation/profile_screen.dart';
import '../../features/whatsapp/presentation/whatsapp_screen.dart';
import '../../features/instagram/presentation/instagram_screen.dart';
import '../../features/scraper/presentation/web_scraper_screen.dart';
import '../../features/email/presentation/email_hub_screen.dart';
import '../../features/auth/presentation/splash_screen.dart';
import '../../shared/widgets/main_scaffold.dart';

// Public routes — accessible without login
const _publicRoutes = [AppRoutes.login, AppRoutes.register];

// Admin-only routes — regular users are redirected to /home
const _adminRoutes = [
  AppRoutes.dashboard,
  AppRoutes.emailSend,
  AppRoutes.emailHistory,
  AppRoutes.emailTemplates,
  AppRoutes.emailCredentials,
  AppRoutes.whatsappSend,
  AppRoutes.whatsappHistory,
  AppRoutes.whatsappTemplates,
  AppRoutes.whatsappCredentials,
  AppRoutes.instagramSend,
  AppRoutes.instagramHistory,
  AppRoutes.instagramTemplates,
  AppRoutes.instagramCredentials,
  AppRoutes.analytics,
  AppRoutes.abTesting,
  AppRoutes.automation,
  AppRoutes.settings,
  AppRoutes.admins,
  AppRoutes.adminPanel,
  AppRoutes.profile,
  AppRoutes.webScraper,
];

// RouterNotifier listens to AuthNotifier and notifies GoRouter to re-run redirect.
class RouterNotifier extends ChangeNotifier {
  final Ref _ref;
  RouterNotifier(this._ref) {
    _ref.listen(authNotifierProvider, (_, __) => notifyListeners());
  }
}

final routerNotifierProvider = Provider((ref) => RouterNotifier(ref));

final appRouterProvider = Provider<GoRouter>((ref) {
  // Use read here to prevent recreating the ENTIRE GoRouter instance when state changes.
  // The refreshListenable will trigger the redirect logic internally.
  final notifier = ref.read(routerNotifierProvider);

  return GoRouter(
    initialLocation: AppRoutes.splash,
    refreshListenable: notifier,
    redirect: (context, state) {
      final auth = ref.read(authNotifierProvider);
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

      // Logged in, on a public route or splash → redirect based on role
      if (loggedIn &&
          (_publicRoutes.contains(location) || location == AppRoutes.splash)) {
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
        path: AppRoutes.splash,
        builder: (ctx, state) => const SplashScreen(),
      ),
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
              path: AppRoutes.emailSend,
              builder: (ctx, s) => const EmailSendScreen()),
          GoRoute(
              path: AppRoutes.emailHistory,
              builder: (ctx, s) => const EmailHistoryScreen()),
          GoRoute(
              path: AppRoutes.emailTemplates,
              builder: (ctx, s) => const EmailTemplatesScreen()),
          GoRoute(
              path: AppRoutes.emailCredentials,
              builder: (ctx, s) => const EmailCredentialsScreen()),

          // WhatsApp
          GoRoute(
              path: AppRoutes.whatsappSend,
              builder: (ctx, s) => const WhatsAppSendScreen()),
          GoRoute(
              path: AppRoutes.whatsappHistory,
              builder: (ctx, s) => const WhatsAppHistoryScreen()),
          GoRoute(
              path: AppRoutes.whatsappTemplates,
              builder: (ctx, s) => const WhatsAppTemplatesScreen()),
          GoRoute(
              path: AppRoutes.whatsappCredentials,
              builder: (ctx, s) => const WhatsAppCredentialsScreen()),

          // Instagram
          GoRoute(
              path: AppRoutes.instagramSend,
              builder: (ctx, s) => const InstagramSendScreen()),
          GoRoute(
              path: AppRoutes.instagramHistory,
              builder: (ctx, s) => const InstagramHistoryScreen()),
          GoRoute(
              path: AppRoutes.instagramTemplates,
              builder: (ctx, s) => const InstagramTemplatesScreen()),
          GoRoute(
              path: AppRoutes.instagramCredentials,
              builder: (ctx, s) => const InstagramCredentialsScreen()),
          // Analytics
          GoRoute(
            path: AppRoutes.analytics,
            builder: (ctx, state) => const AnalyticsScreen(),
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
