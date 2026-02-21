import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import '../../../shared/providers/firebase_providers.dart';
import '../../../shared/providers/app_models.dart';
import '../../../core/theme/app_theme.dart';

class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({super.key});
  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  SystemSettings _settings = const SystemSettings();
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final snap = await FirebaseFirestore.instance
        .collection('settings')
        .doc('system')
        .get();
    if (snap.exists) {
      setState(() => _settings = SystemSettings.fromFirestore(snap.data()!));
    }
  }

  Future<void> _save() async {
    setState(() => _saving = true);
    await FirebaseFirestore.instance
        .collection('settings')
        .doc('system')
        .set(_settings.toFirestore(), SetOptions(merge: true));
    setState(() => _saving = false);
    if (mounted)
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('✅ Settings saved')));
  }

  void _update(SystemSettings s) => setState(() => _settings = s);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.darkBg,
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'System Settings',
                      style: GoogleFonts.inter(
                        fontSize: 24,
                        fontWeight: FontWeight.bold,
                        color: AppTheme.darkText,
                      ),
                    ),
                    Text(
                      'Configure automation behavior and limits',
                      style: GoogleFonts.inter(
                        fontSize: 13,
                        color: AppTheme.darkTextSecondary,
                      ),
                    ),
                  ],
                ),
                ElevatedButton.icon(
                  icon: _saving
                      ? const SizedBox(
                          width: 14,
                          height: 14,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : const Icon(Icons.save_rounded, size: 16),
                  label: const Text('Save Settings'),
                  onPressed: _saving ? null : _save,
                ),
              ],
            ),
            const SizedBox(height: 24),

            // Stealth Mode
            _Section(
              title: 'Stealth Mode',
              icon: Icons.security_rounded,
              color: AppTheme.accent,
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: const [
                      Text(
                        'Enable Stealth Mode',
                        style: TextStyle(
                          color: AppTheme.darkText,
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      Text(
                        'Adds random delays to mimic human behavior',
                        style: TextStyle(
                          color: AppTheme.darkTextSecondary,
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                  Switch(
                    value: _settings.stealthMode,
                    onChanged: (v) => _update(
                      SystemSettings(
                        stealthMode: v,
                        workStart: _settings.workStart,
                        workEnd: _settings.workEnd,
                        dailyWhatsappLimit: _settings.dailyWhatsappLimit,
                        dailyInstagramLimit: _settings.dailyInstagramLimit,
                        minDelaySeconds: _settings.minDelaySeconds,
                        maxDelaySeconds: _settings.maxDelaySeconds,
                        warmupEnabled: _settings.warmupEnabled,
                        weeklyReportsEnabled: _settings.weeklyReportsEnabled,
                        recipientEmail: _settings.recipientEmail,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Work Hours
            _Section(
              title: 'Work Hours',
              icon: Icons.schedule_rounded,
              color: AppTheme.primary,
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Start Time',
                          style: TextStyle(
                            color: AppTheme.darkTextSecondary,
                            fontSize: 12,
                          ),
                        ),
                        const SizedBox(height: 4),
                        DropdownButton<String>(
                          value: _settings.workStart,
                          dropdownColor: AppTheme.darkCard,
                          style: const TextStyle(color: AppTheme.darkText),
                          items:
                              List.generate(
                                    24,
                                    (h) => '${h.toString().padLeft(2, '0')}:00',
                                  )
                                  .map(
                                    (t) => DropdownMenuItem(
                                      value: t,
                                      child: Text(t),
                                    ),
                                  )
                                  .toList(),
                          onChanged: (v) => _update(
                            SystemSettings(
                              stealthMode: _settings.stealthMode,
                              workStart: v!,
                              workEnd: _settings.workEnd,
                              dailyWhatsappLimit: _settings.dailyWhatsappLimit,
                              dailyInstagramLimit:
                                  _settings.dailyInstagramLimit,
                              minDelaySeconds: _settings.minDelaySeconds,
                              maxDelaySeconds: _settings.maxDelaySeconds,
                              warmupEnabled: _settings.warmupEnabled,
                              weeklyReportsEnabled:
                                  _settings.weeklyReportsEnabled,
                              recipientEmail: _settings.recipientEmail,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 24),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'End Time',
                          style: TextStyle(
                            color: AppTheme.darkTextSecondary,
                            fontSize: 12,
                          ),
                        ),
                        const SizedBox(height: 4),
                        DropdownButton<String>(
                          value: _settings.workEnd,
                          dropdownColor: AppTheme.darkCard,
                          style: const TextStyle(color: AppTheme.darkText),
                          items:
                              List.generate(
                                    24,
                                    (h) => '${h.toString().padLeft(2, '0')}:00',
                                  )
                                  .map(
                                    (t) => DropdownMenuItem(
                                      value: t,
                                      child: Text(t),
                                    ),
                                  )
                                  .toList(),
                          onChanged: (v) => _update(
                            SystemSettings(
                              stealthMode: _settings.stealthMode,
                              workStart: _settings.workStart,
                              workEnd: v!,
                              dailyWhatsappLimit: _settings.dailyWhatsappLimit,
                              dailyInstagramLimit:
                                  _settings.dailyInstagramLimit,
                              minDelaySeconds: _settings.minDelaySeconds,
                              maxDelaySeconds: _settings.maxDelaySeconds,
                              warmupEnabled: _settings.warmupEnabled,
                              weeklyReportsEnabled:
                                  _settings.weeklyReportsEnabled,
                              recipientEmail: _settings.recipientEmail,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Daily Limits
            _Section(
              title: 'Daily Limits',
              icon: Icons.numbers_rounded,
              color: AppTheme.warning,
              child: Column(
                children: [
                  _SliderRow(
                    label: 'WhatsApp Daily Limit',
                    value: _settings.dailyWhatsappLimit.toDouble(),
                    min: 5,
                    max: 100,
                    divisions: 19,
                    onChanged: (v) => _update(
                      SystemSettings(
                        stealthMode: _settings.stealthMode,
                        workStart: _settings.workStart,
                        workEnd: _settings.workEnd,
                        dailyWhatsappLimit: v.toInt(),
                        dailyInstagramLimit: _settings.dailyInstagramLimit,
                        minDelaySeconds: _settings.minDelaySeconds,
                        maxDelaySeconds: _settings.maxDelaySeconds,
                        warmupEnabled: _settings.warmupEnabled,
                        weeklyReportsEnabled: _settings.weeklyReportsEnabled,
                        recipientEmail: _settings.recipientEmail,
                      ),
                    ),
                  ),
                  _SliderRow(
                    label: 'Instagram Daily Limit',
                    value: _settings.dailyInstagramLimit.toDouble(),
                    min: 5,
                    max: 50,
                    divisions: 9,
                    onChanged: (v) => _update(
                      SystemSettings(
                        stealthMode: _settings.stealthMode,
                        workStart: _settings.workStart,
                        workEnd: _settings.workEnd,
                        dailyWhatsappLimit: _settings.dailyWhatsappLimit,
                        dailyInstagramLimit: v.toInt(),
                        minDelaySeconds: _settings.minDelaySeconds,
                        maxDelaySeconds: _settings.maxDelaySeconds,
                        warmupEnabled: _settings.warmupEnabled,
                        weeklyReportsEnabled: _settings.weeklyReportsEnabled,
                        recipientEmail: _settings.recipientEmail,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Safety Settings
            _Section(
              title: 'Safety Settings',
              icon: Icons.shield_rounded,
              color: AppTheme.secondary,
              child: Column(
                children: [
                  _SliderRow(
                    label: 'Min Delay (seconds)',
                    value: _settings.minDelaySeconds.toDouble(),
                    min: 30,
                    max: 600,
                    divisions: 19,
                    onChanged: (v) => _update(
                      SystemSettings(
                        stealthMode: _settings.stealthMode,
                        workStart: _settings.workStart,
                        workEnd: _settings.workEnd,
                        dailyWhatsappLimit: _settings.dailyWhatsappLimit,
                        dailyInstagramLimit: _settings.dailyInstagramLimit,
                        minDelaySeconds: v.toInt(),
                        maxDelaySeconds: _settings.maxDelaySeconds,
                        warmupEnabled: _settings.warmupEnabled,
                        weeklyReportsEnabled: _settings.weeklyReportsEnabled,
                        recipientEmail: _settings.recipientEmail,
                      ),
                    ),
                  ),
                  _SliderRow(
                    label: 'Max Delay (seconds)',
                    value: _settings.maxDelaySeconds.toDouble(),
                    min: 60,
                    max: 3600,
                    divisions: 20,
                    onChanged: (v) => _update(
                      SystemSettings(
                        stealthMode: _settings.stealthMode,
                        workStart: _settings.workStart,
                        workEnd: _settings.workEnd,
                        dailyWhatsappLimit: _settings.dailyWhatsappLimit,
                        dailyInstagramLimit: _settings.dailyInstagramLimit,
                        minDelaySeconds: _settings.minDelaySeconds,
                        maxDelaySeconds: v.toInt(),
                        warmupEnabled: _settings.warmupEnabled,
                        weeklyReportsEnabled: _settings.weeklyReportsEnabled,
                        recipientEmail: _settings.recipientEmail,
                      ),
                    ),
                  ),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Warmup Mode',
                        style: TextStyle(
                          color: AppTheme.darkText,
                          fontSize: 14,
                        ),
                      ),
                      Switch(
                        value: _settings.warmupEnabled,
                        onChanged: (v) => _update(
                          SystemSettings(
                            stealthMode: _settings.stealthMode,
                            workStart: _settings.workStart,
                            workEnd: _settings.workEnd,
                            dailyWhatsappLimit: _settings.dailyWhatsappLimit,
                            dailyInstagramLimit: _settings.dailyInstagramLimit,
                            minDelaySeconds: _settings.minDelaySeconds,
                            maxDelaySeconds: _settings.maxDelaySeconds,
                            warmupEnabled: v,
                            weeklyReportsEnabled:
                                _settings.weeklyReportsEnabled,
                            recipientEmail: _settings.recipientEmail,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Weekly Reports
            _Section(
              title: 'Weekly Reports',
              icon: Icons.summarize_rounded,
              color: AppTheme.info,
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Enable Weekly Reports',
                        style: TextStyle(
                          color: AppTheme.darkText,
                          fontSize: 14,
                        ),
                      ),
                      Switch(
                        value: _settings.weeklyReportsEnabled,
                        onChanged: (v) => _update(
                          SystemSettings(
                            stealthMode: _settings.stealthMode,
                            workStart: _settings.workStart,
                            workEnd: _settings.workEnd,
                            dailyWhatsappLimit: _settings.dailyWhatsappLimit,
                            dailyInstagramLimit: _settings.dailyInstagramLimit,
                            minDelaySeconds: _settings.minDelaySeconds,
                            maxDelaySeconds: _settings.maxDelaySeconds,
                            warmupEnabled: _settings.warmupEnabled,
                            weeklyReportsEnabled: v,
                            recipientEmail: _settings.recipientEmail,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: TextEditingController(
                      text: _settings.recipientEmail,
                    ),
                    style: const TextStyle(color: AppTheme.darkText),
                    onChanged: (v) => _update(
                      SystemSettings(
                        stealthMode: _settings.stealthMode,
                        workStart: _settings.workStart,
                        workEnd: _settings.workEnd,
                        dailyWhatsappLimit: _settings.dailyWhatsappLimit,
                        dailyInstagramLimit: _settings.dailyInstagramLimit,
                        minDelaySeconds: _settings.minDelaySeconds,
                        maxDelaySeconds: _settings.maxDelaySeconds,
                        warmupEnabled: _settings.warmupEnabled,
                        weeklyReportsEnabled: _settings.weeklyReportsEnabled,
                        recipientEmail: v,
                      ),
                    ),
                    decoration: const InputDecoration(
                      labelText: 'Report Recipient Email',
                      prefixIcon: Icon(Icons.email_outlined),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Section extends StatelessWidget {
  final String title;
  final IconData icon;
  final Color color;
  final Widget child;
  const _Section({
    required this.title,
    required this.icon,
    required this.color,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.darkCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: color.withOpacity(0.2)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, color: color, size: 18),
              const SizedBox(width: 8),
              Text(
                title,
                style: GoogleFonts.inter(
                  fontSize: 14,
                  fontWeight: FontWeight.bold,
                  color: AppTheme.darkText,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          child,
        ],
      ),
    );
  }
}

class _SliderRow extends StatelessWidget {
  final String label;
  final double value;
  final double min, max;
  final int divisions;
  final ValueChanged<double> onChanged;
  const _SliderRow({
    required this.label,
    required this.value,
    required this.min,
    required this.max,
    required this.divisions,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              label,
              style: const TextStyle(
                color: AppTheme.darkTextSecondary,
                fontSize: 13,
              ),
            ),
            Text(
              '${value.toInt()}',
              style: const TextStyle(
                color: AppTheme.darkText,
                fontSize: 13,
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ),
        Slider(
          value: value.clamp(min, max),
          min: min,
          max: max,
          divisions: divisions,
          onChanged: onChanged,
          activeColor: AppTheme.primary,
          inactiveColor: AppTheme.darkBorder,
        ),
      ],
    );
  }
}
