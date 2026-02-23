import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../shared/providers/firebase_providers.dart';
import '../../../shared/providers/app_models.dart';
import '../../../core/theme/app_theme.dart';

class WhatsAppCampaignsScreen extends ConsumerStatefulWidget {
  const WhatsAppCampaignsScreen({super.key});
  @override
  ConsumerState<WhatsAppCampaignsScreen> createState() =>
      _WhatsAppCampaignsScreenState();
}

class _WhatsAppCampaignsScreenState
    extends ConsumerState<WhatsAppCampaignsScreen> {
  bool _showForm = false;
  CampaignModel? _editing;
  final _titleCtrl = TextEditingController();
  final _contentCtrl = TextEditingController();
  final _categoryCtrl = TextEditingController(text: 'general');
  final _seqCtrl = TextEditingController(text: '0');

  void _openForm([CampaignModel? c]) {
    _editing = c;
    _titleCtrl.text = c?.title ?? '';
    _contentCtrl.text = c?.content ?? '';
    _categoryCtrl.text = c?.category ?? 'general';
    _seqCtrl.text = '${c?.sequenceDay ?? 0}';
    setState(() => _showForm = true);
  }

  Future<void> _submit() async {
    final notifier = ref.read(whatsappCampaignsNotifierProvider.notifier);
    if (_editing != null) {
      await notifier.updateCampaign(_editing!.id, {
        'title': _titleCtrl.text.trim(),
        'content': _contentCtrl.text.trim(),
        'category': _categoryCtrl.text.trim(),
        'sequenceDay': int.tryParse(_seqCtrl.text) ?? 0,
      });
    } else {
      await notifier.createCampaign(
        title: _titleCtrl.text.trim(),
        content: _contentCtrl.text.trim(),
        category: _categoryCtrl.text.trim(),
        sequenceDay: int.tryParse(_seqCtrl.text) ?? 0,
      );
    }
    setState(() => _showForm = false);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            _editing == null
                ? '✅ WA Campaign created'
                : '✅ WA Campaign updated',
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final campaigns = ref.watch(whatsappCampaignsStreamProvider);
    return Scaffold(
      backgroundColor: AppTheme.darkBg,
      body: Column(
        children: [
          _BuildHeader(onAdd: () => _openForm()),
          if (_showForm) _buildForm(),
          Expanded(
            child: campaigns.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (e, _) => Center(child: Text('$e')),
              data: (list) => _buildList(list),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildForm() {
    return Container(
      margin: const EdgeInsets.fromLTRB(24, 0, 24, 16),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.darkCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFF25D366).withOpacity(0.3)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            _editing == null ? 'Create WA Campaign' : 'Edit WA Campaign',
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
                  controller: _titleCtrl,
                  style: const TextStyle(color: AppTheme.darkText),
                  decoration: const InputDecoration(
                    labelText: 'Campaign Title *',
                  ),
                ),
              ),
              const SizedBox(width: 12),
              SizedBox(
                width: 180,
                child: TextField(
                  controller: _categoryCtrl,
                  style: const TextStyle(color: AppTheme.darkText),
                  decoration: const InputDecoration(labelText: 'Category *'),
                ),
              ),
              const SizedBox(width: 12),
              SizedBox(
                width: 120,
                child: TextField(
                  controller: _seqCtrl,
                  style: const TextStyle(color: AppTheme.darkText),
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(
                    labelText: 'Sequence Day',
                    hintText: '0=immediate',
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          // Template Selection
          ref.watch(whatsappTemplatesStreamProvider).when(
                data: (templates) => Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Select from WhatsApp Templates',
                      style: TextStyle(
                        color: AppTheme.darkTextSecondary,
                        fontSize: 12,
                      ),
                    ),
                    const SizedBox(height: 8),
                    SizedBox(
                      height: 40,
                      child: ListView(
                        scrollDirection: Axis.horizontal,
                        children: templates
                            .map(
                              (TemplateModel t) => Padding(
                                padding: const EdgeInsets.only(right: 8),
                                child: ActionChip(
                                  label: Text(
                                    t.title,
                                    style: const TextStyle(fontSize: 11),
                                  ),
                                  backgroundColor: AppTheme.darkBg,
                                  onPressed: () {
                                    _contentCtrl.text = t.content;
                                  },
                                ),
                              ),
                            )
                            .toList(),
                      ),
                    ),
                    const SizedBox(height: 16),
                  ],
                ),
                loading: () => const LinearProgressIndicator(),
                error: (_, __) => const SizedBox(),
              ),
          TextField(
            controller: _contentCtrl,
            style: const TextStyle(color: AppTheme.darkText),
            maxLines: 6,
            decoration: const InputDecoration(
              labelText: 'Message Content',
              hintText: 'Hi {name}, ...',
              alignLabelWithHint: true,
            ),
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
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF25D366),
                ),
                onPressed: _submit,
                child: Text(_editing == null ? 'Create' : 'Update'),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildList(List<CampaignModel> list) {
    if (list.isEmpty) {
      return const Center(
        child: Text(
          'No WhatsApp campaigns yet',
          style: TextStyle(color: AppTheme.darkTextSecondary),
        ),
      );
    }
    return ListView.builder(
      padding: const EdgeInsets.symmetric(horizontal: 24),
      itemCount: list.length,
      itemBuilder: (ctx, i) {
        final c = list[i];
        return Container(
          margin: const EdgeInsets.only(bottom: 10),
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: AppTheme.darkCard,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: AppTheme.darkBorder),
          ),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: const Color(0xFF25D366).withOpacity(0.1),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Icon(
                  Icons.chat_rounded,
                  color: Color(0xFF25D366),
                  size: 22,
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      c.title,
                      style: GoogleFonts.inter(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: AppTheme.darkText,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        _Tag(c.category, const Color(0xFF25D366)),
                        const SizedBox(width: 8),
                        _Tag('Day ${c.sequenceDay}', AppTheme.accent),
                        const SizedBox(width: 8),
                        _Tag(
                          c.active ? 'Active' : 'Inactive',
                          c.active ? AppTheme.secondary : AppTheme.danger,
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              Switch(
                activeColor: const Color(0xFF25D366),
                value: c.active,
                onChanged: (v) => ref
                    .read(whatsappCampaignsNotifierProvider.notifier)
                    .toggleActive(c.id, v),
              ),
              IconButton(
                icon: const Icon(
                  Icons.edit_rounded,
                  color: AppTheme.darkTextSecondary,
                  size: 18,
                ),
                onPressed: () => _openForm(c),
              ),
              IconButton(
                icon: const Icon(
                  Icons.delete_rounded,
                  color: AppTheme.danger,
                  size: 18,
                ),
                onPressed: () => ref
                    .read(whatsappCampaignsNotifierProvider.notifier)
                    .deleteCampaign(c.id),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _Tag extends StatelessWidget {
  final String label;
  final Color color;
  const _Tag(this.label, this.color);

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

class _BuildHeader extends StatelessWidget {
  final VoidCallback onAdd;
  const _BuildHeader({required this.onAdd});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'WA Campaigns',
                  style: GoogleFonts.inter(
                    fontSize: 22,
                    fontWeight: FontWeight.bold,
                    color: AppTheme.darkText,
                  ),
                ),
                Text(
                  'WhatsApp message sequences & automation',
                  style: GoogleFonts.inter(
                    fontSize: 13,
                    color: AppTheme.darkTextSecondary,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 16),
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF25D366),
            ),
            icon: const Icon(Icons.add_rounded, size: 16),
            label: const Text('New WA Campaign'),
            onPressed: onAdd,
          ),
        ],
      ),
    );
  }
}
