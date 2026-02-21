import 'package:cloud_firestore/cloud_firestore.dart';

class AdminEntity {
  final String id;
  final String name;
  final String email;
  final String role; // 'superadmin' | 'admin'
  final String? phone;
  final String? image;
  final DateTime createdAt;

  const AdminEntity({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    this.phone,
    this.image,
    required this.createdAt,
  });

  bool get isSuperAdmin => role == 'superadmin';

  factory AdminEntity.fromFirestore(DocumentSnapshot doc) {
    final data = doc.data() as Map<String, dynamic>;
    return AdminEntity(
      id: doc.id,
      name: data['name'] ?? '',
      email: data['email'] ?? '',
      role: data['role'] ?? 'admin',
      phone: data['phone'],
      image: data['image'],
      createdAt: (data['createdAt'] as Timestamp?)?.toDate() ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toFirestore() => {
    'name': name,
    'email': email,
    'role': role,
    'phone': phone,
    'image': image,
    'createdAt': Timestamp.fromDate(createdAt),
  };

  AdminEntity copyWith({String? name, String? phone, String? image}) =>
      AdminEntity(
        id: id,
        name: name ?? this.name,
        email: email,
        role: role,
        phone: phone ?? this.phone,
        image: image ?? this.image,
        createdAt: createdAt,
      );
}
