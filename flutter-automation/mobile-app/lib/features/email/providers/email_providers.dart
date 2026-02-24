import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import '../../../shared/providers/app_models.dart';
import '../../../shared/providers/firebase_providers.dart';

final emailContactsStreamProvider =
    StreamProvider.autoDispose<List<ContactModel>>((ref) {
  return ref
      .watch(firestoreProvider)
      .collection('contacts')
      .orderBy('createdAt', descending: true)
      .snapshots()
      .map((s) => s.docs.map(ContactModel.fromFirestore).toList());
});

final emailTemplatesStreamProvider =
    StreamProvider.autoDispose<List<TemplateModel>>((ref) {
  return ref
      .watch(firestoreProvider)
      .collection('email_templates')
      .orderBy('createdAt', descending: true)
      .snapshots()
      .map((s) => s.docs.map(TemplateModel.fromFirestore).toList());
});

final emailLogsStreamProvider =
    StreamProvider.autoDispose<List<Map<String, dynamic>>>((ref) {
  return FirebaseFirestore.instance
      .collection('email_logs')
      .orderBy('sentAt', descending: true)
      .limit(200)
      .snapshots()
      .map((s) => s.docs.map((d) => {'id': d.id, ...d.data()}).toList());
});
