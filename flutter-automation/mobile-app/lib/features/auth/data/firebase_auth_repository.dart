import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../domain/admin_entity.dart';

/// Unified auth entity that handles both admins and regular users.
class AppUser {
  final String uid;
  final String email;
  final String name;
  final String role; // 'superadmin' | 'admin' | 'user'
  final String? businessName;
  final String? phone;
  final String? image;
  final DateTime createdAt;

  bool get isAdmin => role == 'admin' || role == 'superadmin';
  bool get isSuperAdmin => role == 'superadmin';

  const AppUser({
    required this.uid,
    required this.email,
    required this.name,
    required this.role,
    this.businessName,
    this.phone,
    this.image,
    required this.createdAt,
  });

  factory AppUser.fromAdmin(AdminEntity admin) => AppUser(
        uid: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
        phone: admin.phone,
        image: admin.image,
        createdAt: admin.createdAt,
      );

  factory AppUser.fromContactDoc(String uid, Map<String, dynamic> data) =>
      AppUser(
        uid: uid,
        email: data['email'] ?? '',
        name: data['name'] ?? 'User',
        role: 'user',
        businessName: data['businessName'],
        createdAt:
            (data['createdAt'] as Timestamp?)?.toDate() ?? DateTime.now(),
      );
}

class FirebaseAuthRepository {
  final FirebaseAuth _auth;
  final FirebaseFirestore _firestore;

  FirebaseAuthRepository({FirebaseAuth? auth, FirebaseFirestore? firestore})
      : _auth = auth ?? FirebaseAuth.instance,
        _firestore = firestore ?? FirebaseFirestore.instance;

  Stream<User?> get authStateChanges => _auth.authStateChanges();

  /// Sign in — checks admins collection first, falls back to contacts.
  Future<AppUser> signIn(String email, String password) async {
    try {
      final cred = await _auth.signInWithEmailAndPassword(
        email: email,
        password: password,
      );
      return _resolveUser(cred.user!.uid, email);
    } on FirebaseAuthException catch (e) {
      throw AuthException(e.message ?? 'Authentication failed');
    }
  }

  /// Resolves whether a logged-in UID is an admin or regular user.
  Future<AppUser> _resolveUser(String uid, String email) async {
    // 1. Check admins collection first (direct UID lookup)
    final adminDoc = await _firestore.collection('admins').doc(uid).get();
    if (adminDoc.exists) {
      final admin = AdminEntity.fromFirestore(adminDoc);
      return AppUser.fromAdmin(admin);
    }

    // 2. Check users collection (created on registration, keyed by UID)
    final userDoc = await _firestore.collection('users').doc(uid).get();
    if (userDoc.exists) {
      return AppUser(
        uid: uid,
        email: userDoc.data()!['email'] ?? email,
        name: userDoc.data()!['name'] ?? 'User',
        role: 'user',
        businessName: userDoc.data()!['businessName'],
        createdAt: (userDoc.data()!['createdAt'] as Timestamp?)?.toDate() ??
            DateTime.now(),
      );
    }

    // 3. Fall back to contacts collection (for users registered before this update)
    final contactQuery = await _firestore
        .collection('contacts')
        .where('email', isEqualTo: email)
        .limit(1)
        .get();
    if (contactQuery.docs.isNotEmpty) {
      final doc = contactQuery.docs.first;
      // Link the UID to the contact document if not already set
      if (doc.data()['uid'] == null) {
        await doc.reference.update({'uid': uid});
      }
      // Also backfill the users collection for next time
      await _firestore.collection('users').doc(uid).set({
        'uid': uid,
        'name': doc.data()['name'] ?? 'User',
        'email': email,
        'businessName': doc.data()['businessName'],
        'category': doc.data()['category'] ?? 'general',
        'role': 'user',
        'status': doc.data()['status'] ?? 'active',
        'createdAt': doc.data()['createdAt'] ?? FieldValue.serverTimestamp(),
      }, SetOptions(merge: true));
      return AppUser.fromContactDoc(uid, doc.data());
    }

    // Authenticated but no record found — sign out and throw
    await _auth.signOut();
    throw AuthException('No account found. Please register first.');
  }

  /// Get the current user on app start (persists across restarts).
  Future<AppUser?> getCurrentUser() async {
    final user = _auth.currentUser;
    if (user == null) return null;
    try {
      return _resolveUser(user.uid, user.email ?? '');
    } catch (_) {
      return null;
    }
  }

  Future<void> signOut() => _auth.signOut();

  // ── Admin-only operations ──────────────────────────────────────────────

  Future<AdminEntity> createAdmin({
    required String name,
    required String email,
    required String password,
    String role = 'admin',
    String? phone,
  }) async {
    final cred = await _auth.createUserWithEmailAndPassword(
      email: email,
      password: password,
    );
    final admin = AdminEntity(
      id: cred.user!.uid,
      name: name,
      email: email,
      role: role,
      phone: phone,
      createdAt: DateTime.now(),
    );
    await _firestore
        .collection('admins')
        .doc(cred.user!.uid)
        .set(admin.toFirestore());
    return admin;
  }

  Future<void> deleteAdmin(String uid) async {
    await _firestore.collection('admins').doc(uid).delete();
  }

  Future<List<AdminEntity>> getAllAdmins() async {
    final snap =
        await _firestore.collection('admins').orderBy('createdAt').get();
    return snap.docs.map(AdminEntity.fromFirestore).toList();
  }

  Future<AppUser> updateProfile({
    required String uid,
    String? name,
    String? phone,
    String? image,
  }) async {
    final updates = <String, dynamic>{};
    if (name != null) updates['name'] = name;
    if (phone != null) updates['phone'] = phone;
    if (image != null) updates['image'] = image;
    await _firestore.collection('admins').doc(uid).update(updates);
    final doc = await _firestore.collection('admins').doc(uid).get();
    return AppUser.fromAdmin(AdminEntity.fromFirestore(doc));
  }
}

class AuthException implements Exception {
  final String message;
  const AuthException(this.message);
  @override
  String toString() => message;
}

final authRepositoryProvider = Provider<FirebaseAuthRepository>(
  (ref) => FirebaseAuthRepository(),
);
