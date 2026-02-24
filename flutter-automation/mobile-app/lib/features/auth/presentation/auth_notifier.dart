import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:firebase_auth/firebase_auth.dart';
import '../data/firebase_auth_repository.dart';

class AuthState {
  final AppUser? user;
  final bool isLoading;
  final String? error;

  const AuthState({this.user, this.isLoading = false, this.error});

  bool get isLoggedIn => user != null;
  bool get isAdmin => user?.isAdmin ?? false;
  bool get isRegularUser => isLoggedIn && !isAdmin;

  AuthState copyWith({AppUser? user, bool? isLoading, String? error}) =>
      AuthState(
        user: user ?? this.user,
        isLoading: isLoading ?? this.isLoading,
        error: error,
      );

  AuthState clearUser() => const AuthState();
}

class AuthNotifier extends StateNotifier<AuthState> {
  final FirebaseAuthRepository _repo;

  AuthNotifier(this._repo) : super(const AuthState(isLoading: true)) {
    _init();
  }

  void _init() {
    // 1. Listen for auth changes
    FirebaseAuth.instance.authStateChanges().listen((firebaseUser) async {
      if (firebaseUser == null) {
        state = state.copyWith(isLoading: false, user: null);
      } else {
        try {
          // Resolve current profile with timeout
          final user = await _repo.getCurrentUser().timeout(
                const Duration(seconds: 7),
                onTimeout: () => null,
              );
          state = AuthState(user: user, isLoading: false);
        } catch (_) {
          state = state.copyWith(isLoading: false, user: null);
        }
      }
    });

    // 2. Proactive check for already logged-in user to avoid stream delays on some platforms
    _repo.getCurrentUser().then((user) {
      if (state.isLoading) {
        state = AuthState(user: user, isLoading: false);
      }
    }).catchError((_) {
      if (state.isLoading) {
        state = state.copyWith(isLoading: false);
      }
    });
  }

  Future<void> signIn(String email, String password) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final user = await _repo.signIn(email, password);
      state = AuthState(user: user);
    } on AuthException catch (e) {
      state = AuthState(error: e.message);
    } catch (e) {
      state = AuthState(error: 'Login failed: $e');
    }
  }

  Future<void> signOut() async {
    await _repo.signOut();
    state = const AuthState();
  }

  Future<void> updateProfile({
    String? name,
    String? phone,
    String? image,
  }) async {
    if (state.user == null || !state.isAdmin) return;
    state = state.copyWith(isLoading: true);
    try {
      final updated = await _repo.updateProfile(
        uid: state.user!.uid,
        name: name,
        phone: phone,
        image: image,
      );
      state = AuthState(user: updated);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }
}

final authNotifierProvider = StateNotifierProvider<AuthNotifier, AuthState>((
  ref,
) {
  return AuthNotifier(ref.watch(authRepositoryProvider));
});
