import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:file_picker/file_picker.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:excel/excel.dart' hide Border;
import 'package:csv/csv.dart';
import '../../../shared/providers/firebase_providers.dart';
import '../../../shared/providers/app_models.dart';
import '../../../core/theme/app_theme.dart';

class EmailContactsScreen extends ConsumerStatefulWidget {
  const EmailContactsScreen({super.key});
  @override
  ConsumerState<EmailContactsScreen> createState() =>
      _EmailContactsScreenState();
}

class _EmailContactsScreenState extends ConsumerState<EmailContactsScreen> {
  final _search = TextEditingController();
  String _statusFilter = 'all';
  String _categoryFilter = 'all';
  final Set<String> _selected = {};
  bool _showAddForm = false;

  // Add form
  final _nameCtrl = TextEditingController();
  final _emailCtrl2 = TextEditingController();
  final _categoryCtrl = TextEditingController(text: 'general');
  final _bizCtrl = TextEditingController();

  @override
  void dispose() {
    _search.dispose();
    _nameCtrl.dispose();
    _emailCtrl2.dispose();
    _categoryCtrl.dispose();
    _bizCtrl.dispose();
    super.dispose();
  }

  List<ContactModel> _filter(List<ContactModel> all) {
    final q = _search.text.toLowerCase();
    return all.where((c) {
      final matchSearch = q.isEmpty ||
          c.name.toLowerCase().contains(q) ||
          c.email.toLowerCase().contains(q) ||
          (c.businessName ?? '').toLowerCase().contains(q);
      final matchStatus = _statusFilter == 'all' || c.status == _statusFilter;
      final matchCat =
          _categoryFilter == 'all' || c.category == _categoryFilter;
      return matchSearch && matchStatus && matchCat;
    }).toList();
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
        final emailIdx = header.indexOf('email');
        final nameIdx = header.indexOf('name');
        final catIdx = header.indexOf('category');
        final bizIdx = header.indexOf('businessname');

        if (emailIdx == -1) throw 'CSV must have an "email" column';

        for (final row in rows.skip(1)) {
          if (row.length <= emailIdx) continue;
          contacts.add({
            'email': row[emailIdx]?.toString() ?? '',
            'name': nameIdx != -1 && row.length > nameIdx
                ? row[nameIdx]?.toString() ?? 'There'
                : 'There',
            'category': catIdx != -1 && row.length > catIdx
                ? row[catIdx]?.toString() ?? 'general'
                : 'general',
            'businessName': bizIdx != -1 && row.length > bizIdx
                ? row[bizIdx]?.toString() ?? ''
                : '',
          });
        }
      } else {
        // Excel
        final excel = Excel.decodeBytes(bytes);
        for (final table in excel.tables.keys) {
          final sheet = excel.tables[table]!;
          if (sheet.rows.isEmpty) continue;

          final header = sheet.rows.first
              .map((e) => e?.value?.toString().toLowerCase().trim() ?? '')
              .toList();
          final emailIdx = header.indexOf('email');
          final nameIdx = header.indexOf('name');
          final catIdx = header.indexOf('category');
          final bizIdx = header.indexOf('businessname');

          if (emailIdx == -1) continue;

          for (final row in sheet.rows.skip(1)) {
            if (row.length <= emailIdx) continue;
            contacts.add({
              'email': row[emailIdx]?.value?.toString() ?? '',
              'name': nameIdx != -1 && row.length > nameIdx
                  ? row[nameIdx]?.value?.toString() ?? 'There'
                  : 'There',
              'category': catIdx != -1 && row.length > catIdx
                  ? row[catIdx]?.value?.toString() ?? 'general'
                  : 'general',
              'businessName': bizIdx != -1 && row.length > bizIdx
                  ? row[bizIdx]?.value?.toString() ?? ''
                  : '',
            });
          }
        }
      }

      if (contacts.isEmpty) {
        throw 'No valid contacts found in file';
      }

      final added = await ref
          .read(emailContactsNotifierProvider.notifier)
          .bulkUploadContacts(contacts);

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
              content: Text('✅ Added $added / ${contacts.length} contacts')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('❌ $e')));
      }
    }
  }

  Future<void> _addContact() async {
    if (_emailCtrl2.text.isEmpty || _categoryCtrl.text.isEmpty) return;
    try {
      await ref.read(emailContactsNotifierProvider.notifier).addContact(
            name:
                _nameCtrl.text.trim().isEmpty ? 'There' : _nameCtrl.text.trim(),
            email: _emailCtrl2.text.trim(),
            category: _categoryCtrl.text.trim(),
            businessName: _bizCtrl.text.trim(),
          );
      setState(() => _showAddForm = false);
      _nameCtrl.clear();
      _emailCtrl2.clear();
      _bizCtrl.clear();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('✅ Contact added & email queued')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text('Error: $e')));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final contactsAsync = ref.watch(contactsStreamProvider);
    return Scaffold(
      backgroundColor: AppTheme.darkBg,
      body: contactsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('Error: $e')),
        data: (contacts) {
          final filtered = _filter(contacts);
          final categories = {
            'all',
            ...contacts.map((c) => c.category),
          }.toList();
          return Column(
            children: [
              _buildHeader(contacts.length, filtered.length),
              _buildFilters(categories),
              if (_showAddForm) _buildAddForm(),
              Expanded(child: _buildTable(filtered)),
            ],
          );
        },
      ),
    );
  }

  Widget _buildHeader(int total, int shown) {
    return Container(
      padding: const EdgeInsets.all(24),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Contacts',
                  style: GoogleFonts.inter(
                    fontSize: 24,
                    fontWeight: FontWeight.bold,
                    color: AppTheme.darkText,
                  ),
                ),
                Text(
                  '$total total · $shown shown',
                  style: GoogleFonts.inter(
                    fontSize: 13,
                    color: AppTheme.darkTextSecondary,
                  ),
                ),
              ],
            ),
          ),
          Row(
            children: [
              OutlinedButton.icon(
                icon: const Icon(Icons.upload_file_rounded, size: 16),
                label: const Text('Import Contacts'),
                onPressed: _importContacts,
              ),
              const SizedBox(width: 12),
              ElevatedButton.icon(
                icon: const Icon(Icons.add_rounded, size: 16),
                label: const Text('Add Contact'),
                onPressed: () => setState(() => _showAddForm = !_showAddForm),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildFilters(List<String> categories) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 0, 24, 16),
      child: Row(
        children: [
          Expanded(
            child: TextField(
              controller: _search,
              onChanged: (_) => setState(() {}),
              style: const TextStyle(color: AppTheme.darkText, fontSize: 14),
              decoration: const InputDecoration(
                hintText: 'Search by name, email...',
                prefixIcon: Icon(Icons.search_rounded, size: 18),
              ),
            ),
          ),
          const SizedBox(width: 12),
          DropdownButton<String>(
            value: _statusFilter,
            dropdownColor: AppTheme.darkCard,
            style: const TextStyle(color: AppTheme.darkText, fontSize: 13),
            items: const [
              DropdownMenuItem(value: 'all', child: Text('All Status')),
              DropdownMenuItem(value: 'active', child: Text('Active')),
              DropdownMenuItem(value: 'paused', child: Text('Paused')),
              DropdownMenuItem(value: 'blocked', child: Text('Blocked')),
              DropdownMenuItem(value: 'completed', child: Text('Completed')),
            ],
            onChanged: (v) => setState(() => _statusFilter = v!),
          ),
          const SizedBox(width: 12),
          if (_selected.isNotEmpty)
            ElevatedButton.icon(
              style: ElevatedButton.styleFrom(backgroundColor: AppTheme.danger),
              icon: const Icon(Icons.delete_rounded, size: 16),
              label: Text('Delete (${_selected.length})'),
              onPressed: _bulkDelete,
            ),
        ],
      ),
    );
  }

  Widget _buildAddForm() {
    return Container(
      margin: const EdgeInsets.fromLTRB(24, 0, 24, 16),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.darkCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.primary.withOpacity(0.3)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Add New Contact',
            style: GoogleFonts.inter(
              fontSize: 15,
              fontWeight: FontWeight.bold,
              color: AppTheme.darkText,
            ),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _nameCtrl,
                  style: const TextStyle(color: AppTheme.darkText),
                  decoration: const InputDecoration(
                    labelText: 'Name',
                    hintText: 'John Doe',
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: TextField(
                  controller: _emailCtrl2,
                  style: const TextStyle(color: AppTheme.darkText),
                  decoration: const InputDecoration(
                    labelText: 'Email *',
                    hintText: 'john@example.com',
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: TextField(
                  controller: _categoryCtrl,
                  style: const TextStyle(color: AppTheme.darkText),
                  decoration: const InputDecoration(
                    labelText: 'Category *',
                    hintText: 'software',
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: TextField(
                  controller: _bizCtrl,
                  style: const TextStyle(color: AppTheme.darkText),
                  decoration: const InputDecoration(
                    labelText: 'Business Name',
                    hintText: 'Acme Corp',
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
                onPressed: () => setState(() => _showAddForm = false),
                child: const Text('Cancel'),
              ),
              const SizedBox(width: 12),
              ElevatedButton(
                onPressed: _addContact,
                child: const Text('Add Contact'),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildTable(List<ContactModel> contacts) {
    if (contacts.isEmpty) {
      return const Center(
        child: Text(
          'No contacts found',
          style: TextStyle(color: AppTheme.darkTextSecondary),
        ),
      );
    }
    return ListView.builder(
      padding: const EdgeInsets.symmetric(horizontal: 24),
      itemCount: contacts.length,
      itemBuilder: (ctx, i) {
        final c = contacts[i];
        final selected = _selected.contains(c.id);
        return Container(
          margin: const EdgeInsets.only(bottom: 8),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: BoxDecoration(
            color: selected
                ? AppTheme.primary.withOpacity(0.1)
                : AppTheme.darkCard,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: selected
                  ? AppTheme.primary.withOpacity(0.4)
                  : AppTheme.darkBorder,
            ),
          ),
          child: Row(
            children: [
              Checkbox(
                value: selected,
                visualDensity: VisualDensity.compact,
                onChanged: (v) => setState(() {
                  if (v!)
                    _selected.add(c.id);
                  else
                    _selected.remove(c.id);
                }),
                activeColor: AppTheme.primary,
              ),
              const SizedBox(width: 4),
              CircleAvatar(
                radius: 16,
                backgroundColor: AppTheme.primary.withOpacity(0.15),
                child: Text(
                  c.name.isNotEmpty ? c.name[0].toUpperCase() : '?',
                  style: const TextStyle(
                    color: AppTheme.primary,
                    fontWeight: FontWeight.bold,
                    fontSize: 12,
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                flex: 3,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      c.name,
                      style: GoogleFonts.inter(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                        color: AppTheme.darkText,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    Text(
                      c.email,
                      style: const TextStyle(
                        fontSize: 11,
                        color: AppTheme.darkTextSecondary,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              if (MediaQuery.of(context).size.width > 600)
                Expanded(
                  flex: 2,
                  child: Text(
                    c.businessName ?? '—',
                    style: const TextStyle(
                      fontSize: 12,
                      color: AppTheme.darkTextSecondary,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              if (MediaQuery.of(context).size.width > 800)
                Expanded(
                  flex: 1,
                  child: _Chip(c.category, AppTheme.primary),
                ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: c.statusColor.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(
                  c.status,
                  style: TextStyle(
                    fontSize: 10,
                    color: c.statusColor,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Text(
                '${c.followUpCount} follow-ups',
                style: const TextStyle(
                  fontSize: 11,
                  color: AppTheme.darkTextSecondary,
                ),
              ),
              const SizedBox(width: 12),
              PopupMenuButton<String>(
                color: AppTheme.darkCard,
                icon: const Icon(
                  Icons.more_vert_rounded,
                  color: AppTheme.darkTextSecondary,
                  size: 18,
                ),
                onSelected: (action) => _handleAction(action, c),
                itemBuilder: (ctx) => [
                  const PopupMenuItem(
                    value: 'pause',
                    child: Text(
                      'Pause',
                      style: TextStyle(color: AppTheme.darkText),
                    ),
                  ),
                  const PopupMenuItem(
                    value: 'active',
                    child: Text(
                      'Set Active',
                      style: TextStyle(color: AppTheme.darkText),
                    ),
                  ),
                  const PopupMenuItem(
                    value: 'block',
                    child: Text(
                      'Block',
                      style: TextStyle(color: AppTheme.darkText),
                    ),
                  ),
                  const PopupMenuItem(
                    value: 'resend',
                    child: Text(
                      'Resend Day-0',
                      style: TextStyle(color: AppTheme.darkText),
                    ),
                  ),
                  const PopupMenuItem(
                    value: 'delete',
                    child: Text(
                      'Delete',
                      style: TextStyle(color: AppTheme.danger),
                    ),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }

  Future<void> _handleAction(String action, ContactModel c) async {
    final notifier = ref.read(emailContactsNotifierProvider.notifier);
    switch (action) {
      case 'pause':
        await notifier.updateStatus(c.id, 'paused');
        break;
      case 'active':
        await notifier.updateStatus(c.id, 'active');
        break;
      case 'block':
        await notifier.updateStatus(c.id, 'blocked');
        break;
      case 'resend':
        await notifier.resendEmail(c.id, c.category);
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Email queued for resend')),
          );
        }
        break;
      case 'delete':
        await notifier.deleteContact(c.id, c.email);
        break;
    }
  }

  Future<void> _bulkDelete() async {
    final ids = _selected.toList();
    final contacts = (ref.read(contactsStreamProvider).value ?? [])
        .where((c) => ids.contains(c.id))
        .map((c) => c.email)
        .toList();
    await ref
        .read(emailContactsNotifierProvider.notifier)
        .bulkDelete(ids, contacts);
    setState(() => _selected.clear());
  }
}

class _Chip extends StatelessWidget {
  final String label;
  final Color color;
  const _Chip(this.label, this.color);

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: color.withOpacity(0.3)),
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
