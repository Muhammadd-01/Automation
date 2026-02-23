import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:file_picker/file_picker.dart';
import 'package:excel/excel.dart' hide Border;
import 'package:csv/csv.dart';
import '../../../shared/providers/firebase_providers.dart';
import '../../../shared/providers/app_models.dart';
import '../../../core/theme/app_theme.dart';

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

  Future<void> _add() async {
    if (_usernameCtrl.text.isEmpty) return;
    await ref
        .read(instagramContactsNotifierProvider.notifier)
        .addContact(InstagramContact(
          id: '',
          username: _usernameCtrl.text.trim(),
          name: _nameCtrl.text.trim().isEmpty ? null : _nameCtrl.text.trim(),
          category: _catCtrl.text.trim(),
          status: 'active',
          followUpCount: 0,
          inRetryLoop: false,
          createdAt: DateTime.now(),
        ));
    setState(() => _showForm = false);
    _usernameCtrl.clear();
    _nameCtrl.clear();
    if (mounted)
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('✅ IG Contact added')));
  }

  Future<void> _importContacts() async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['csv', 'xlsx', 'xls'],
      withData: true,
    );
    if (result == null || result.files.isEmpty) return;

    final file = result.files.first;
    final bytes = file.bytes;
    if (bytes == null) return;

    final contacts = <Map<String, String>>[];

    try {
      if (file.extension == 'csv') {
        final content = String.fromCharCodes(bytes);
        final rows = const CsvToListConverter().convert(content);
        if (rows.isEmpty) return;

        final header =
            rows.first.map((e) => e.toString().toLowerCase().trim()).toList();
        final userIdx =
            header.indexWhere((h) => h == 'username' || h == 'handle');
        final nameIdx = header.indexOf('name');
        final catIdx = header.indexOf('category');

        if (userIdx == -1)
          throw 'CSV must have a "username" or "handle" column';

        for (final row in rows.skip(1)) {
          if (row.length <= userIdx) continue;
          contacts.add({
            'username': row[userIdx]?.toString() ?? '',
            'name': nameIdx != -1 && row.length > nameIdx
                ? row[nameIdx]?.toString() ?? ''
                : '',
            'category': catIdx != -1 && row.length > catIdx
                ? row[catIdx]?.toString() ?? 'general'
                : 'general',
          });
        }
      } else {
        final excel = Excel.decodeBytes(bytes);
        for (final table in excel.tables.keys) {
          final sheet = excel.tables[table]!;
          if (sheet.rows.isEmpty) continue;

          final header = sheet.rows.first
              .map((e) => e?.value?.toString().toLowerCase().trim() ?? '')
              .toList();
          final userIdx =
              header.indexWhere((h) => h == 'username' || h == 'handle');
          final nameIdx = header.indexOf('name');
          final catIdx = header.indexOf('category');

          if (userIdx == -1) continue;

          for (final row in sheet.rows.skip(1)) {
            if (row.length <= userIdx) continue;
            contacts.add({
              'username': row[userIdx]?.value?.toString() ?? '',
              'name': nameIdx != -1 && row.length > nameIdx
                  ? row[nameIdx]?.value?.toString() ?? ''
                  : '',
              'category': catIdx != -1 && row.length > catIdx
                  ? row[catIdx]?.value?.toString() ?? 'general'
                  : 'general',
            });
          }
        }
      }

      if (contacts.isEmpty) throw 'No valid contacts found';

      final added = await ref
          .read(instagramContactsNotifierProvider.notifier)
          .bulkUploadContacts(contacts);

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
              content: Text('✅ Added $added / ${contacts.length} IG contacts')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('❌ $e')));
      }
    }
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
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Instagram Contacts',
                        style: GoogleFonts.inter(
                          fontSize: 22,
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
                ),
                const SizedBox(width: 16),
                Row(
                  children: [
                    OutlinedButton.icon(
                      icon: const Icon(Icons.upload_file_rounded, size: 16),
                      label: const Text('Import'),
                      onPressed: _importContacts,
                    ),
                    const SizedBox(width: 12),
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
                          _IGChip(c.category, const Color(0xFFE1306C)),
                          const SizedBox(width: 8),
                          _IGChip(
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
                            onPressed: () => ref
                                .read(
                                    instagramContactsNotifierProvider.notifier)
                                .deleteContact(c.id),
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

class _IGChip extends StatelessWidget {
  final String label;
  final Color color;
  const _IGChip(this.label, this.color);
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
