import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';

class ContactModel {
  final String id;
  final String name;
  final String email;
  final String? businessName;
  final String category;
  final String status; // active, paused, manual, completed, blocked
  final DateTime? lastInteraction;
  final bool replyReceived;
  final int followUpCount;
  final bool inRetryLoop;
  final List<Map<String, dynamic>> history;
  final DateTime createdAt;

  const ContactModel({
    required this.id,
    required this.name,
    required this.email,
    this.businessName,
    required this.category,
    this.status = 'active',
    this.lastInteraction,
    this.replyReceived = false,
    this.followUpCount = 0,
    this.inRetryLoop = false,
    this.history = const [],
    required this.createdAt,
  });

  factory ContactModel.fromFirestore(DocumentSnapshot doc) {
    final d = doc.data() as Map<String, dynamic>;
    return ContactModel(
      id: doc.id,
      name: d['name'] ?? '',
      email: d['email'] ?? '',
      businessName: d['businessName'],
      category: d['category'] ?? 'general',
      status: d['status'] ?? 'active',
      lastInteraction: (d['lastInteraction'] as Timestamp?)?.toDate(),
      replyReceived: d['replyReceived'] ?? false,
      followUpCount: d['followUpCount'] ?? 0,
      inRetryLoop: d['inRetryLoop'] ?? false,
      history: List<Map<String, dynamic>>.from(d['history'] ?? []),
      createdAt: (d['createdAt'] as Timestamp?)?.toDate() ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toFirestore() => {
        'name': name,
        'email': email,
        'businessName': businessName,
        'category': category,
        'status': status,
        'lastInteraction': lastInteraction != null
            ? Timestamp.fromDate(lastInteraction!)
            : null,
        'replyReceived': replyReceived,
        'followUpCount': followUpCount,
        'inRetryLoop': inRetryLoop,
        'history': history,
        'createdAt': Timestamp.fromDate(createdAt),
      };

  ContactModel copyWith({String? status, bool? replyReceived}) => ContactModel(
        id: id,
        name: name,
        email: email,
        businessName: businessName,
        category: category,
        status: status ?? this.status,
        lastInteraction: lastInteraction,
        replyReceived: replyReceived ?? this.replyReceived,
        followUpCount: followUpCount,
        inRetryLoop: inRetryLoop,
        history: history,
        createdAt: createdAt,
      );

  Color get statusColor {
    switch (status) {
      case 'active':
        return const Color(0xFF10B981);
      case 'paused':
        return const Color(0xFFF59E0B);
      case 'blocked':
        return const Color(0xFFEF4444);
      case 'completed':
        return const Color(0xFF6C63FF);
      default:
        return const Color(0xFF94A3B8);
    }
  }
}

class CampaignModel {
  final String id;
  final String title;
  final String content; // HTML
  final String category;
  final int sequenceDay;
  final bool active;
  final DateTime createdAt;

  const CampaignModel({
    required this.id,
    required this.title,
    required this.content,
    required this.category,
    required this.sequenceDay,
    this.active = true,
    required this.createdAt,
  });

  factory CampaignModel.fromFirestore(DocumentSnapshot doc) {
    final d = doc.data() as Map<String, dynamic>;
    return CampaignModel(
      id: doc.id,
      title: d['title'] ?? '',
      content: d['content'] ?? '',
      category: d['category'] ?? 'general',
      sequenceDay: d['sequenceDay'] ?? 0,
      active: d['active'] ?? true,
      createdAt: (d['createdAt'] as Timestamp?)?.toDate() ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toFirestore() => {
        'title': title,
        'content': content,
        'category': category,
        'sequenceDay': sequenceDay,
        'active': active,
        'createdAt': Timestamp.fromDate(createdAt),
      };
}

class EmailLogModel {
  final String id;
  final String contactEmail;
  final String? campaignId;
  final String? campaignTitle;
  final String? campaignCategory;
  final String status; // pending, sent, failed
  final int retryAttempt;
  final String? error;
  final DateTime sentAt;
  final DateTime? openedAt;
  final DateTime? clickedAt;

  const EmailLogModel({
    required this.id,
    required this.contactEmail,
    this.campaignId,
    this.campaignTitle,
    this.campaignCategory,
    required this.status,
    this.retryAttempt = 0,
    this.error,
    required this.sentAt,
    this.openedAt,
    this.clickedAt,
  });

  factory EmailLogModel.fromFirestore(DocumentSnapshot doc) {
    final d = doc.data() as Map<String, dynamic>;
    return EmailLogModel(
      id: doc.id,
      contactEmail: d['contactEmail'] ?? d['email'] ?? '',
      campaignId: d['campaignId'],
      campaignTitle: d['campaignTitle'],
      campaignCategory: d['campaignCategory'],
      status: d['status'] ?? 'pending',
      retryAttempt: d['retryAttempt'] ?? 0,
      error: d['error'],
      sentAt: (d['sentAt'] as Timestamp?)?.toDate() ?? DateTime.now(),
      openedAt: (d['openedAt'] as Timestamp?)?.toDate(),
      clickedAt: (d['clickedAt'] as Timestamp?)?.toDate(),
    );
  }

  Color get statusColor {
    switch (status) {
      case 'sent':
        return const Color(0xFF10B981);
      case 'failed':
        return const Color(0xFFEF4444);
      default:
        return const Color(0xFFF59E0B);
    }
  }
}

class WhatsAppLogModel {
  final String id;
  final String contactPhone;
  final String? campaignId;
  final String? campaignTitle;
  final String status; // pending, sent, failed
  final String? error;
  final DateTime sentAt;

  const WhatsAppLogModel({
    required this.id,
    required this.contactPhone,
    this.campaignId,
    this.campaignTitle,
    required this.status,
    this.error,
    required this.sentAt,
  });

  factory WhatsAppLogModel.fromFirestore(DocumentSnapshot doc) {
    final d = doc.data() as Map<String, dynamic>;
    return WhatsAppLogModel(
      id: doc.id,
      contactPhone: d['contactPhone'] ?? d['phone'] ?? '',
      campaignId: d['campaignId'],
      campaignTitle: d['campaignTitle'],
      status: d['status'] ?? 'pending',
      error: d['error'],
      sentAt: (d['sentAt'] as Timestamp?)?.toDate() ?? DateTime.now(),
    );
  }

  Color get statusColor {
    switch (status) {
      case 'sent':
        return const Color(0xFF25D366);
      case 'failed':
        return const Color(0xFFEF4444);
      default:
        return const Color(0xFFF59E0B);
    }
  }
}

class InstagramLogModel {
  final String id;
  final String contactUsername;
  final String? campaignId;
  final String? campaignTitle;
  final String status; // pending, sent, failed
  final String? error;
  final DateTime sentAt;

  const InstagramLogModel({
    required this.id,
    required this.contactUsername,
    this.campaignId,
    this.campaignTitle,
    required this.status,
    this.error,
    required this.sentAt,
  });

  factory InstagramLogModel.fromFirestore(DocumentSnapshot doc) {
    final d = doc.data() as Map<String, dynamic>;
    return InstagramLogModel(
      id: doc.id,
      contactUsername: d['contactUsername'] ?? d['username'] ?? '',
      campaignId: d['campaignId'],
      campaignTitle: d['campaignTitle'],
      status: d['status'] ?? 'pending',
      error: d['error'],
      sentAt: (d['sentAt'] as Timestamp?)?.toDate() ?? DateTime.now(),
    );
  }

  Color get statusColor {
    switch (status) {
      case 'sent':
        return const Color(0xFFE1306C);
      case 'failed':
        return const Color(0xFFEF4444);
      default:
        return const Color(0xFFF59E0B);
    }
  }
}

class EmailQueueItem {
  final String id;
  final String contactEmail;
  final String campaignId;
  final String status; // pending, sent, failed
  final int retryAttempt;
  final DateTime scheduledAt;
  final String? error;

  const EmailQueueItem({
    required this.id,
    required this.contactEmail,
    required this.campaignId,
    this.status = 'pending',
    this.retryAttempt = 0,
    required this.scheduledAt,
    this.error,
  });

  factory EmailQueueItem.fromFirestore(DocumentSnapshot doc) {
    final d = doc.data() as Map<String, dynamic>;
    return EmailQueueItem(
      id: doc.id,
      contactEmail: d['contactEmail'] ?? '',
      campaignId: d['campaignId'] ?? '',
      status: d['status'] ?? 'pending',
      retryAttempt: d['retryAttempt'] ?? 0,
      scheduledAt: (d['scheduledAt'] as Timestamp?)?.toDate() ?? DateTime.now(),
      error: d['error'],
    );
  }
}

class SystemSettings {
  final bool stealthMode;
  final String workStart;
  final String workEnd;
  final int dailyWhatsappLimit;
  final int dailyInstagramLimit;
  final int minDelaySeconds;
  final int maxDelaySeconds;
  final bool warmupEnabled;
  final bool weeklyReportsEnabled;
  final String recipientEmail;
  final String backendUrl;

  const SystemSettings({
    this.stealthMode = true,
    this.workStart = '10:00',
    this.workEnd = '21:00',
    this.dailyWhatsappLimit = 20,
    this.dailyInstagramLimit = 15,
    this.minDelaySeconds = 180,
    this.maxDelaySeconds = 720,
    this.warmupEnabled = true,
    this.weeklyReportsEnabled = true,
    this.recipientEmail = 'nexovatedigital.co@gmail.com',
    this.backendUrl = 'http://localhost:3001',
  });

  factory SystemSettings.fromFirestore(Map<String, dynamic> d) =>
      SystemSettings(
        stealthMode: d['stealthMode'] ?? true,
        workStart: d['workHours']?['start'] ?? '10:00',
        workEnd: d['workHours']?['end'] ?? '21:00',
        dailyWhatsappLimit: d['dailyLimits']?['whatsapp'] ?? 20,
        dailyInstagramLimit: d['dailyLimits']?['instagram'] ?? 15,
        minDelaySeconds: d['safety']?['minDelaySeconds'] ?? 180,
        maxDelaySeconds: d['safety']?['maxDelaySeconds'] ?? 720,
        warmupEnabled: d['safety']?['warmupEnabled'] ?? true,
        weeklyReportsEnabled: d['weeklyReports']?['enabled'] ?? true,
        recipientEmail: d['weeklyReports']?['recipientEmail'] ??
            'nexovatedigital.co@gmail.com',
        backendUrl: d['backendUrl'] ?? 'http://localhost:3001',
      );

  SystemSettings copyWith({
    bool? stealthMode,
    String? workStart,
    String? workEnd,
    int? dailyWhatsappLimit,
    int? dailyInstagramLimit,
    int? minDelaySeconds,
    int? maxDelaySeconds,
    bool? warmupEnabled,
    bool? weeklyReportsEnabled,
    String? recipientEmail,
    String? backendUrl,
  }) {
    return SystemSettings(
      stealthMode: stealthMode ?? this.stealthMode,
      workStart: workStart ?? this.workStart,
      workEnd: workEnd ?? this.workEnd,
      dailyWhatsappLimit: dailyWhatsappLimit ?? this.dailyWhatsappLimit,
      dailyInstagramLimit: dailyInstagramLimit ?? this.dailyInstagramLimit,
      minDelaySeconds: minDelaySeconds ?? this.minDelaySeconds,
      maxDelaySeconds: maxDelaySeconds ?? this.maxDelaySeconds,
      warmupEnabled: warmupEnabled ?? this.warmupEnabled,
      weeklyReportsEnabled: weeklyReportsEnabled ?? this.weeklyReportsEnabled,
      recipientEmail: recipientEmail ?? this.recipientEmail,
      backendUrl: backendUrl ?? this.backendUrl,
    );
  }

  Map<String, dynamic> toFirestore() => {
        'stealthMode': stealthMode,
        'workHours': {'start': workStart, 'end': workEnd},
        'dailyLimits': {
          'whatsapp': dailyWhatsappLimit,
          'instagram': dailyInstagramLimit,
        },
        'safety': {
          'minDelaySeconds': minDelaySeconds,
          'maxDelaySeconds': maxDelaySeconds,
          'warmupEnabled': warmupEnabled,
        },
        'weeklyReports': {
          'enabled': weeklyReportsEnabled,
          'recipientEmail': recipientEmail,
        },
        'backendUrl': backendUrl,
      };
}

class WhatsAppContact {
  final String id;
  final String name;
  final String phone;
  final String category;
  final String status;
  final int followUpCount;
  final bool inRetryLoop;
  final DateTime createdAt;

  const WhatsAppContact({
    required this.id,
    required this.name,
    required this.phone,
    required this.category,
    this.status = 'active',
    this.followUpCount = 0,
    this.inRetryLoop = false,
    required this.createdAt,
  });

  factory WhatsAppContact.fromFirestore(DocumentSnapshot doc) {
    final d = doc.data() as Map<String, dynamic>;
    return WhatsAppContact(
      id: doc.id,
      name: d['name'] ?? '',
      phone: d['phone'] ?? '',
      category: d['category'] ?? 'general',
      status: d['status'] ?? 'active',
      followUpCount: d['followUpCount'] ?? 0,
      inRetryLoop: d['inRetryLoop'] ?? false,
      createdAt: (d['createdAt'] as Timestamp?)?.toDate() ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toFirestore() => {
        'name': name,
        'phone': phone,
        'category': category,
        'status': status,
        'followUpCount': followUpCount,
        'inRetryLoop': inRetryLoop,
        'createdAt': Timestamp.fromDate(createdAt),
      };
}

class InstagramContact {
  final String id;
  final String username;
  final String? name;
  final String category;
  final String status;
  final int followUpCount;
  final bool inRetryLoop;
  final DateTime createdAt;

  const InstagramContact({
    required this.id,
    required this.username,
    this.name,
    required this.category,
    this.status = 'active',
    this.followUpCount = 0,
    this.inRetryLoop = false,
    required this.createdAt,
  });

  factory InstagramContact.fromFirestore(DocumentSnapshot doc) {
    final d = doc.data() as Map<String, dynamic>;
    return InstagramContact(
      id: doc.id,
      username: d['username'] ?? '',
      name: d['name'],
      category: d['category'] ?? 'general',
      status: d['status'] ?? 'active',
      followUpCount: d['followUpCount'] ?? 0,
      inRetryLoop: d['inRetryLoop'] ?? false,
      createdAt: (d['createdAt'] as Timestamp?)?.toDate() ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toFirestore() => {
        'username': username,
        'name': name,
        'category': category,
        'status': status,
        'followUpCount': followUpCount,
        'inRetryLoop': inRetryLoop,
        'createdAt': Timestamp.fromDate(createdAt),
      };
}

class TemplateModel {
  final String id;
  final String title;
  final String content;
  final String? subject;
  final String category;
  final bool active;
  final DateTime createdAt;

  const TemplateModel({
    required this.id,
    required this.title,
    required this.content,
    this.subject,
    required this.category,
    this.active = true,
    required this.createdAt,
  });

  factory TemplateModel.fromFirestore(DocumentSnapshot doc) {
    final d = doc.data() as Map<String, dynamic>;
    return TemplateModel(
      id: doc.id,
      title: d['title'] ?? '',
      content: d['content'] ?? '',
      subject: d['subject'],
      category: d['category'] ?? 'general',
      active: d['active'] ?? true,
      createdAt: (d['createdAt'] as Timestamp?)?.toDate() ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toFirestore() => {
        'title': title,
        'content': content,
        'subject': subject,
        'category': category,
        'active': active,
        'createdAt': Timestamp.fromDate(createdAt),
      };
}
