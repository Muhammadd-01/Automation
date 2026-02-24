import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'app_models.dart';

final firestoreProvider = Provider<FirebaseFirestore>((ref) {
  return FirebaseFirestore.instance;
});

// ===== CONTACTS =====
final contactsStreamProvider = StreamProvider<List<ContactModel>>((ref) {
  return ref
      .watch(firestoreProvider)
      .collection('contacts')
      .orderBy('createdAt', descending: true)
      .snapshots()
      .map((snap) => snap.docs.map(ContactModel.fromFirestore).toList());
});

class ContactsNotifier extends StateNotifier<AsyncValue<List<ContactModel>>> {
  final FirebaseFirestore _db;
  ContactsNotifier(this._db) : super(const AsyncValue.loading());

  Future<void> addContact({
    required String name,
    required String email,
    required String category,
    String? businessName,
  }) async {
    final existing =
        await _db.collection('contacts').where('email', isEqualTo: email).get();
    if (existing.docs.isNotEmpty)
      throw Exception('Contact with this email already exists');

    final contact = ContactModel(
      id: '',
      name: name,
      email: email,
      businessName: businessName,
      category: category,
      createdAt: DateTime.now(),
    );
    final ref = await _db.collection('contacts').add(contact.toFirestore());
    // Queue day-0 campaign
    await _queueImmediate(email, category);
  }

  Future<void> _queueImmediate(String email, String category) async {
    final campaigns = await _db
        .collection('campaigns')
        .where('category', isEqualTo: category)
        .where('sequenceDay', isEqualTo: 0)
        .where('active', isEqualTo: true)
        .get();

    for (final camp in campaigns.docs) {
      await _db.collection('email_queue').add({
        'contactEmail': email,
        'campaignId': camp.id,
        'status': 'pending',
        'retryAttempt': 0,
        'scheduledAt': Timestamp.now(),
        'createdAt': Timestamp.now(),
      });
    }
  }

  Future<void> deleteContact(String id, String email) async {
    await _db.collection('contacts').doc(id).delete();
    // Also delete associated logs
    final logs = await _db
        .collection('email_logs')
        .where('contactEmail', isEqualTo: email)
        .get();
    for (final log in logs.docs) {
      await log.reference.delete();
    }
    final queue = await _db
        .collection('email_queue')
        .where('contactEmail', isEqualTo: email)
        .get();
    for (final q in queue.docs) {
      await q.reference.delete();
    }
  }

  Future<void> bulkDelete(List<String> ids, List<String> emails) async {
    final batch = _db.batch();
    for (final id in ids) {
      batch.delete(_db.collection('contacts').doc(id));
    }
    await batch.commit();
    for (final email in emails) {
      final logs = await _db
          .collection('email_logs')
          .where('contactEmail', isEqualTo: email)
          .get();
      final qBatch = _db.batch();
      for (final l in logs.docs) qBatch.delete(l.reference);
      await qBatch.commit();
    }
  }

  Future<void> updateStatus(String id, String status) async {
    await _db.collection('contacts').doc(id).update({'status': status});
  }

  Future<void> resendEmail(String contactId, String category) async {
    final contactDoc = await _db.collection('contacts').doc(contactId).get();
    final contact = ContactModel.fromFirestore(contactDoc);
    await _queueImmediate(contact.email, category);
  }

  Future<int> bulkUploadContacts(List<Map<String, String>> contacts) async {
    int added = 0;
    for (final row in contacts) {
      final email = row['email']?.trim();
      if (email == null || email.isEmpty) continue;
      final existing = await _db
          .collection('contacts')
          .where('email', isEqualTo: email)
          .get();
      if (existing.docs.isNotEmpty) continue;
      await _db.collection('contacts').add({
        'name': row['name'] ?? 'There',
        'email': email,
        'businessName': row['businessName'] ?? '',
        'category': row['category'] ?? 'general',
        'status': 'active',
        'followUpCount': 0,
        'inRetryLoop': false,
        'replyReceived': false,
        'history': [],
        'createdAt': Timestamp.now(),
      });
      await _queueImmediate(email, row['category'] ?? 'general');
      added++;
    }
    return added;
  }
}

final emailContactsNotifierProvider =
    StateNotifierProvider<ContactsNotifier, AsyncValue<List<ContactModel>>>((
  ref,
) {
  return ContactsNotifier(ref.watch(firestoreProvider));
});

class WhatsAppContactsNotifier
    extends StateNotifier<AsyncValue<List<WhatsAppContact>>> {
  final FirebaseFirestore _db;
  WhatsAppContactsNotifier(this._db) : super(const AsyncValue.loading());

  Future<void> addContact(WhatsAppContact contact) async {
    await _db.collection('whatsapp_contacts').add(contact.toFirestore());
  }

  Future<void> deleteContact(String id) async {
    await _db.collection('whatsapp_contacts').doc(id).delete();
  }

  Future<void> updateStatus(String id, String status) async {
    await _db
        .collection('whatsapp_contacts')
        .doc(id)
        .update({'status': status});
  }

  Future<int> bulkUploadContacts(List<Map<String, String>> contacts) async {
    int added = 0;
    for (final row in contacts) {
      final phone = row['phone']?.trim();
      if (phone == null || phone.isEmpty) continue;
      final existing = await _db
          .collection('whatsapp_contacts')
          .where('phone', isEqualTo: phone)
          .get();
      if (existing.docs.isNotEmpty) continue;
      await _db.collection('whatsapp_contacts').add({
        'name': row['name'] ?? 'There',
        'phone': phone,
        'category': row['category'] ?? 'general',
        'status': 'active',
        'followUpCount': 0,
        'inRetryLoop': false,
        'createdAt': Timestamp.now(),
      });
      added++;
    }
    return added;
  }
}

final whatsappContactsNotifierProvider = StateNotifierProvider<
    WhatsAppContactsNotifier, AsyncValue<List<WhatsAppContact>>>((ref) {
  return WhatsAppContactsNotifier(ref.watch(firestoreProvider));
});

class InstagramContactsNotifier
    extends StateNotifier<AsyncValue<List<InstagramContact>>> {
  final FirebaseFirestore _db;
  InstagramContactsNotifier(this._db) : super(const AsyncValue.loading());

  Future<void> addContact(InstagramContact contact) async {
    await _db.collection('instagram_contacts').add(contact.toFirestore());
  }

  Future<void> deleteContact(String id) async {
    await _db.collection('instagram_contacts').doc(id).delete();
  }

  Future<void> updateStatus(String id, String status) async {
    await _db
        .collection('instagram_contacts')
        .doc(id)
        .update({'status': status});
  }

  Future<int> bulkUploadContacts(List<Map<String, String>> contacts) async {
    int added = 0;
    for (final row in contacts) {
      final username = row['username']?.trim() ?? row['handle']?.trim();
      if (username == null || username.isEmpty) continue;
      final existing = await _db
          .collection('instagram_contacts')
          .where('username', isEqualTo: username)
          .get();
      if (existing.docs.isNotEmpty) continue;
      await _db.collection('instagram_contacts').add({
        'username': username,
        'name': row['name'],
        'category': row['category'] ?? 'general',
        'status': 'active',
        'followUpCount': 0,
        'inRetryLoop': false,
        'createdAt': Timestamp.now(),
      });
      added++;
    }
    return added;
  }
}

final instagramContactsNotifierProvider = StateNotifierProvider<
    InstagramContactsNotifier, AsyncValue<List<InstagramContact>>>((ref) {
  return InstagramContactsNotifier(ref.watch(firestoreProvider));
});

// ===== CAMPAIGNS =====
final campaignsStreamProvider = StreamProvider<List<CampaignModel>>((ref) {
  return ref
      .watch(firestoreProvider)
      .collection('campaigns')
      .orderBy('createdAt', descending: true)
      .snapshots()
      .map((snap) => snap.docs.map(CampaignModel.fromFirestore).toList());
});

final whatsappCampaignsStreamProvider =
    StreamProvider<List<CampaignModel>>((ref) {
  return ref
      .watch(firestoreProvider)
      .collection('whatsapp_campaigns')
      .orderBy('createdAt', descending: true)
      .snapshots()
      .map((snap) => snap.docs.map(CampaignModel.fromFirestore).toList());
});

final instagramCampaignsStreamProvider =
    StreamProvider<List<CampaignModel>>((ref) {
  return ref
      .watch(firestoreProvider)
      .collection('instagram_campaigns')
      .orderBy('createdAt', descending: true)
      .snapshots()
      .map((snap) => snap.docs.map(CampaignModel.fromFirestore).toList());
});

class CampaignsNotifier extends StateNotifier<void> {
  final FirebaseFirestore _db;
  final String _collection;
  CampaignsNotifier(this._db, this._collection) : super(null);

  Future<void> createCampaign({
    required String title,
    required String content,
    required String category,
    required int sequenceDay,
  }) async {
    await _db.collection(_collection).add({
      'title': title,
      'content': content,
      'category': category,
      'sequenceDay': sequenceDay,
      'active': true,
      'createdAt': Timestamp.now(),
    });
  }

  Future<void> updateCampaign(String id, Map<String, dynamic> data) async {
    await _db.collection(_collection).doc(id).update(data);
  }

  Future<void> deleteCampaign(String id) async {
    await _db.collection(_collection).doc(id).delete();
  }

  Future<void> toggleActive(String id, bool active) async {
    await _db.collection(_collection).doc(id).update({'active': active});
  }
}

final campaignsNotifierProvider =
    StateNotifierProvider<CampaignsNotifier, void>((ref) {
  return CampaignsNotifier(ref.watch(firestoreProvider), 'campaigns');
});

final whatsappCampaignsNotifierProvider =
    StateNotifierProvider<CampaignsNotifier, void>((ref) {
  return CampaignsNotifier(ref.watch(firestoreProvider), 'whatsapp_campaigns');
});

final instagramCampaignsNotifierProvider =
    StateNotifierProvider<CampaignsNotifier, void>((ref) {
  return CampaignsNotifier(ref.watch(firestoreProvider), 'instagram_campaigns');
});

// ===== LOGS =====
final emailLogsStreamProvider = StreamProvider<List<EmailLogModel>>((ref) {
  return ref
      .watch(firestoreProvider)
      .collection('email_logs')
      .orderBy('sentAt', descending: true)
      .limit(200)
      .snapshots()
      .map((snap) => snap.docs.map(EmailLogModel.fromFirestore).toList());
});

final whatsappLogsStreamProvider =
    StreamProvider<List<WhatsAppLogModel>>((ref) {
  return ref
      .watch(firestoreProvider)
      .collection('whatsapp_logs')
      .orderBy('sentAt', descending: true)
      .limit(200)
      .snapshots()
      .map((snap) => snap.docs.map(WhatsAppLogModel.fromFirestore).toList());
});

final instagramLogsStreamProvider =
    StreamProvider<List<InstagramLogModel>>((ref) {
  return ref
      .watch(firestoreProvider)
      .collection('instagram_logs')
      .orderBy('sentAt', descending: true)
      .limit(200)
      .snapshots()
      .map((snap) => snap.docs.map(InstagramLogModel.fromFirestore).toList());
});

// ===== EMAIL QUEUE =====
final emailQueueStreamProvider = StreamProvider<List<EmailQueueItem>>((ref) {
  return ref
      .watch(firestoreProvider)
      .collection('email_queue')
      .orderBy('scheduledAt', descending: false)
      .limit(100)
      .snapshots()
      .map((snap) => snap.docs.map(EmailQueueItem.fromFirestore).toList());
});

// ===== ANALYTICS =====
final analyticsProvider = FutureProvider<Map<String, dynamic>>((ref) async {
  final db = ref.watch(firestoreProvider);
  final today = DateTime.now();
  final todayStart = DateTime(today.year, today.month, today.day);

  final results = await Future.wait([
    db.collection('contacts').count().get(),
    db
        .collection('email_logs')
        .where('status', isEqualTo: 'sent')
        .count()
        .get(),
    db
        .collection('email_logs')
        .where('status', isEqualTo: 'failed')
        .count()
        .get(),
    db.collection('campaigns').where('active', isEqualTo: true).count().get(),
    db.collection('whatsapp_contacts').count().get(),
    db.collection('instagram_contacts').count().get(),
    db
        .collection('whatsapp_logs')
        .where('status', isEqualTo: 'sent')
        .count()
        .get(),
    db
        .collection('whatsapp_logs')
        .where('status', isEqualTo: 'failed')
        .count()
        .get(),
    db
        .collection('instagram_logs')
        .where('status', isEqualTo: 'sent')
        .count()
        .get(),
    db
        .collection('instagram_logs')
        .where('status', isEqualTo: 'failed')
        .count()
        .get(),
    db
        .collection('email_logs')
        .where('status', isEqualTo: 'sent')
        .where('sentAt', isGreaterThanOrEqualTo: Timestamp.fromDate(todayStart))
        .count()
        .get(),
    db
        .collection('email_logs')
        .orderBy('sentAt', descending: true)
        .limit(10)
        .get(),
  ]);

  final totalContacts = (results[0] as AggregateQuerySnapshot).count ?? 0;
  final totalEmailsSent = (results[1] as AggregateQuerySnapshot).count ?? 0;
  final totalEmailsFailed = (results[2] as AggregateQuerySnapshot).count ?? 0;
  final activeCampaigns = (results[3] as AggregateQuerySnapshot).count ?? 0;
  final whatsappContacts = (results[4] as AggregateQuerySnapshot).count ?? 0;
  final igContacts = (results[5] as AggregateQuerySnapshot).count ?? 0;
  final totalWaSent = (results[6] as AggregateQuerySnapshot).count ?? 0;
  final totalWaFailed = (results[7] as AggregateQuerySnapshot).count ?? 0;
  final totalIgSent = (results[8] as AggregateQuerySnapshot).count ?? 0;
  final totalIgFailed = (results[9] as AggregateQuerySnapshot).count ?? 0;
  final emailsToday = (results[10] as AggregateQuerySnapshot).count ?? 0;
  final recentLogs = (results[11] as QuerySnapshot)
      .docs
      .map(EmailLogModel.fromFirestore)
      .toList();

  final totalSent = totalEmailsSent + totalWaSent + totalIgSent;
  final totalFailed = totalEmailsFailed + totalWaFailed + totalIgFailed;
  final total = totalSent + totalFailed;
  final successRate =
      total > 0 ? ((totalSent / total) * 100).toStringAsFixed(1) : '0.0';

  return {
    'totalContacts': totalContacts,
    'totalEmailsSent': totalEmailsSent,
    'totalEmailsFailed': totalEmailsFailed,
    'totalWaSent': totalWaSent,
    'totalWaFailed': totalWaFailed,
    'totalIgSent': totalIgSent,
    'totalIgFailed': totalIgFailed,
    'activeCampaigns': activeCampaigns,
    'whatsappContacts': whatsappContacts,
    'igContacts': igContacts,
    'emailsToday': emailsToday,
    'successRate': successRate,
    'recentLogs': recentLogs,
  };
});

// ===== SETTINGS =====
final settingsProvider = FutureProvider<SystemSettings>((ref) async {
  final db = ref.watch(firestoreProvider);
  final snap = await db.collection('settings').doc('system').get();
  if (!snap.exists) return const SystemSettings();
  return SystemSettings.fromFirestore(snap.data()!);
});

final backendUrlProvider = Provider<String>((ref) {
  final settings = ref.watch(settingsProvider).value;
  String url = (settings?.backendUrl ?? 'http://localhost:3001').trim();

  // Remove trailing slashes
  while (url.endsWith('/')) {
    url = url.substring(0, url.length - 1);
  }

  // Remove redundant /api if the user added it to the setting
  if (url.endsWith('/api')) {
    url = url.substring(0, url.length - 4);
  }

  return url;
});

// ===== WHATSAPP CONTACTS =====
final whatsappContactsStreamProvider = StreamProvider<List<WhatsAppContact>>((
  ref,
) {
  return ref
      .watch(firestoreProvider)
      .collection('whatsapp_contacts')
      .orderBy('createdAt', descending: true)
      .snapshots()
      .map((snap) => snap.docs.map(WhatsAppContact.fromFirestore).toList());
});

// ===== INSTAGRAM CONTACTS =====
final instagramContactsStreamProvider = StreamProvider<List<InstagramContact>>((
  ref,
) {
  return ref
      .watch(firestoreProvider)
      .collection('instagram_contacts')
      .orderBy('createdAt', descending: true)
      .snapshots()
      .map((snap) => snap.docs.map(InstagramContact.fromFirestore).toList());
});
// ===== TEMPLATES =====
final templatesStreamProvider = StreamProvider<List<TemplateModel>>((ref) {
  return ref
      .watch(firestoreProvider)
      .collection('email_templates')
      .orderBy('createdAt', descending: true)
      .snapshots()
      .map((snap) => snap.docs.map(TemplateModel.fromFirestore).toList());
});

final whatsappTemplatesStreamProvider =
    StreamProvider<List<TemplateModel>>((ref) {
  return ref
      .watch(firestoreProvider)
      .collection('whatsapp_templates')
      .orderBy('createdAt', descending: true)
      .snapshots()
      .map((snap) => snap.docs.map(TemplateModel.fromFirestore).toList());
});

final instagramTemplatesStreamProvider =
    StreamProvider<List<TemplateModel>>((ref) {
  return ref
      .watch(firestoreProvider)
      .collection('instagram_templates')
      .orderBy('createdAt', descending: true)
      .snapshots()
      .map((snap) => snap.docs.map(TemplateModel.fromFirestore).toList());
});
