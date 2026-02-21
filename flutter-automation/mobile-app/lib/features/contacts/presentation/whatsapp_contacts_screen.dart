import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import '../../../shared/providers/firebase_providers.dart';
import '../../../shared/providers/app_models.dart';
import '../../../core/theme/app_theme.dart';

class WhatsAppContactsScreen extends ConsumerStatefulWidget {
  const WhatsAppContactsScreen({super.key});
  @override
  ConsumerState<WhatsAppContactsScreen> createState() => _WAContactsState();
}

class _WAContactsState extends ConsumerState<WhatsAppContactsScreen> {
  bool _showForm = false;
  final _nameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _catCtrl = TextEditingController(text: 'general');
  final _db = FirebaseFirestore.instance;

  Future<void> _add() async {
    if (_phoneCtrl.text.isEmpty) return;
    await _db.collection('whatsapp_contacts').add({
      'name': _nameCtrl.text.trim().isEmpty ? 'There' : _nameCtrl.text.trim(),
      'phone': _phoneCtrl.text.trim(),
      'category': _catCtrl.text.trim(),
      'status': 'active',
      'followUpCount': 0,
      'inRetryLoop': false,
      'createdAt': Timestamp.now(),
    });
    setState(() => _showForm = false);
    _nameCtrl.clear();
    _phoneCtrl.clear();
    if (mounted)
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('✅ WA Contact added')));
  }

  @override
  Widget build(BuildContext context) {
    final waAsync = ref.watch(whatsappContactsStreamProvider);
    return Scaffold(
      backgroundColor: AppTheme.darkBg,
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(24),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'WhatsApp Contacts',
                      style: GoogleFonts.inter(
                        fontSize: 24,
                        fontWeight: FontWeight.bold,
                        color: AppTheme.darkText,
                      ),
                    ),
                    Text(
                      'Manage contacts for WhatsApp automation',
                      style: GoogleFonts.inter(
                        fontSize: 13,
                        color: AppTheme.darkTextSecondary,
                      ),
                    ),
                  ],
                ),
                ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.secondary,
                  ),
                  icon: const Icon(Icons.add_rounded, size: 16),
                  label: const Text('Add Contact'),
                  onPressed: () => setState(() => _showForm = !_showForm),
                ),
              ],
            ),
          ),
          if (_showForm)
            Container(
              margin: const EdgeInsets.fromLTRB(24, 0, 24, 16),
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: AppTheme.darkCard,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppTheme.secondary.withOpacity(0.3)),
              ),
              child: Column(
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _nameCtrl,
                          style: const TextStyle(color: AppTheme.darkText),
                          decoration: const InputDecoration(labelText: 'Name'),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: TextField(
                          controller: _phoneCtrl,
                          style: const TextStyle(color: AppTheme.darkText),
                          decoration: const InputDecoration(
                            labelText: 'Phone * (+92...)',
                            hintText: '+923001234567',
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: TextField(
                          controller: _catCtrl,
                          style: const TextStyle(color: AppTheme.darkText),
                          decoration: const InputDecoration(
                            labelText: 'Category',
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: [
                      TextButton(
                        onPressed: () => setState(() => _showForm = false),
                        child: const Text('Cancel'),
                      ),
                      const SizedBox(width: 12),
                      ElevatedButton(onPressed: _add, child: const Text('Add')),
                    ],
                  ),
                ],
              ),
            ),
          Expanded(
            child: waAsync.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (e, _) => Center(child: Text('$e')),
              data: (contacts) {
                if (contacts.isEmpty)
                  return const Center(
                    child: Text(
                      'No WA contacts yet',
                      style: TextStyle(color: AppTheme.darkTextSecondary),
                    ),
                  );
                return ListView.builder(
                  padding: const EdgeInsets.symmetric(horizontal: 24),
                  itemCount: contacts.length,
                  itemBuilder: (ctx, i) {
                    final c = contacts[i];
                    return Container(
                      margin: const EdgeInsets.only(bottom: 8),
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: AppTheme.darkCard,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: AppTheme.darkBorder),
                      ),
                      child: Row(
                        children: [
                          const Icon(
                            Icons.message_rounded,
                            color: AppTheme.secondary,
                            size: 20,
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  c.name,
                                  style: GoogleFonts.inter(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w600,
                                    color: AppTheme.darkText,
                                  ),
                                ),
                                Text(
                                  c.phone,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: AppTheme.darkTextSecondary,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          _Chip(c.category, AppTheme.secondary),
                          const SizedBox(width: 8),
                          _Chip(
                            c.status,
                            c.status == 'active'
                                ? AppTheme.secondary
                                : AppTheme.danger,
                          ),
                          const SizedBox(width: 8),
                          Text(
                            '${c.followUpCount} msgs',
                            style: const TextStyle(
                              fontSize: 11,
                              color: AppTheme.darkTextSecondary,
                            ),
                          ),
                          IconButton(
                            icon: const Icon(
                              Icons.delete_rounded,
                              color: AppTheme.danger,
                              size: 16,
                            ),
                            onPressed: () => _db
                                .collection('whatsapp_contacts')
                                .doc(c.id)
                                .delete(),
                          ),
                        ],
                      ),
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class InstagramContactsScreen extends ConsumerStatefulWidget {
  const InstagramContactsScreen({super.key});
  @override
  ConsumerState<InstagramContactsScreen> createState() => _IGContactsState();
}

class _IGContactsState extends ConsumerState<InstagramContactsScreen> {
  bool _showForm = false;
  final _usernameCtrl = TextEditingController();
  final _nameCtrl = TextEditingController();
  final _catCtrl = TextEditingController(text: 'general');
  final _db = FirebaseFirestore.instance;

  Future<void> _add() async {
    if (_usernameCtrl.text.isEmpty) return;
    await _db.collection('instagram_contacts').add({
      'username': _usernameCtrl.text.trim(),
      'name': _nameCtrl.text.trim(),
      'category': _catCtrl.text.trim(),
      'status': 'active',
      'followUpCount': 0,
      'inRetryLoop': false,
      'createdAt': Timestamp.now(),
    });
    setState(() => _showForm = false);
    _usernameCtrl.clear();
    _nameCtrl.clear();
    if (mounted)
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('✅ IG Contact added')));
  }

  @override
  Widget build(BuildContext context) {
    final igAsync = ref.watch(instagramContactsStreamProvider);
    return Scaffold(
      backgroundColor: AppTheme.darkBg,
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(24),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Instagram Contacts',
                      style: GoogleFonts.inter(
                        fontSize: 24,
                        fontWeight: FontWeight.bold,
                        color: AppTheme.darkText,
                      ),
                    ),
                    Text(
                      'Manage contacts for Instagram DM automation',
                      style: GoogleFonts.inter(
                        fontSize: 13,
                        color: AppTheme.darkTextSecondary,
                      ),
                    ),
                  ],
                ),
                ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFFE1306C),
                  ),
                  icon: const Icon(Icons.add_rounded, size: 16),
                  label: const Text('Add Contact'),
                  onPressed: () => setState(() => _showForm = !_showForm),
                ),
              ],
            ),
          ),
          if (_showForm)
            Container(
              margin: const EdgeInsets.fromLTRB(24, 0, 24, 16),
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: AppTheme.darkCard,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(
                  color: const Color(0xFFE1306C).withOpacity(0.3),
                ),
              ),
              child: Column(
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _usernameCtrl,
                          style: const TextStyle(color: AppTheme.darkText),
                          decoration: const InputDecoration(
                            labelText: 'Username * (@handle)',
                            hintText: '@johndoe',
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: TextField(
                          controller: _nameCtrl,
                          style: const TextStyle(color: AppTheme.darkText),
                          decoration: const InputDecoration(
                            labelText: 'Full Name',
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: TextField(
                          controller: _catCtrl,
                          style: const TextStyle(color: AppTheme.darkText),
                          decoration: const InputDecoration(
                            labelText: 'Category',
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: [
                      TextButton(
                        onPressed: () => setState(() => _showForm = false),
                        child: const Text('Cancel'),
                      ),
                      const SizedBox(width: 12),
                      ElevatedButton(onPressed: _add, child: const Text('Add')),
                    ],
                  ),
                ],
              ),
            ),
          Expanded(
            child: igAsync.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (e, _) => Center(child: Text('$e')),
              data: (contacts) {
                if (contacts.isEmpty)
                  return const Center(
                    child: Text(
                      'No IG contacts yet',
                      style: TextStyle(color: AppTheme.darkTextSecondary),
                    ),
                  );
                return ListView.builder(
                  padding: const EdgeInsets.symmetric(horizontal: 24),
                  itemCount: contacts.length,
                  itemBuilder: (ctx, i) {
                    final c = contacts[i];
                    return Container(
                      margin: const EdgeInsets.only(bottom: 8),
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: AppTheme.darkCard,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: AppTheme.darkBorder),
                      ),
                      child: Row(
                        children: [
                          const Icon(
                            Icons.photo_camera_rounded,
                            color: Color(0xFFE1306C),
                            size: 20,
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  c.username,
                                  style: GoogleFonts.inter(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w600,
                                    color: AppTheme.darkText,
                                  ),
                                ),
                                if (c.name != null)
                                  Text(
                                    c.name!,
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: AppTheme.darkTextSecondary,
                                    ),
                                  ),
                              ],
                            ),
                          ),
                          _Chip(c.category, const Color(0xFFE1306C)),
                          const SizedBox(width: 8),
                          _Chip(
                            c.status,
                            c.status == 'active'
                                ? AppTheme.secondary
                                : AppTheme.danger,
                          ),
                          const SizedBox(width: 8),
                          Text(
                            '${c.followUpCount} msgs',
                            style: const TextStyle(
                              fontSize: 11,
                              color: AppTheme.darkTextSecondary,
                            ),
                          ),
                          IconButton(
                            icon: const Icon(
                              Icons.delete_rounded,
                              color: AppTheme.danger,
                              size: 16,
                            ),
                            onPressed: () => _db
                                .collection('instagram_contacts')
                                .doc(c.id)
                                .delete(),
                          ),
                        ],
                      ),
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _Chip extends StatelessWidget {
  final String label;
  final Color color;
  const _Chip(this.label, this.color);
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(5),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          color: color,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}
