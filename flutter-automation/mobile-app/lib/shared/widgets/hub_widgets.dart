import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_theme.dart';

class HubSectionHeader extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String title;
  final String subtitle;
  final Widget? action;
  const HubSectionHeader(
      {super.key,
      required this.icon,
      required this.color,
      required this.title,
      required this.subtitle,
      this.action});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Expanded(
          child: Row(children: [
            Icon(icon, color: color, size: 18),
            const SizedBox(width: 8),
            Expanded(
              child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title,
                        style: GoogleFonts.inter(
                            fontSize: 15,
                            fontWeight: FontWeight.w700,
                            color: AppTheme.darkText)),
                    Text(subtitle,
                        style: const TextStyle(
                            fontSize: 11, color: AppTheme.darkTextSecondary),
                        overflow: TextOverflow.ellipsis),
                  ]),
            ),
          ]),
        ),
        if (action != null) action!,
      ],
    );
  }
}

class HubTypeChip extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;
  final Color themeColor;
  const HubTypeChip(this.label, this.selected, this.onTap,
      {super.key, required this.themeColor});

  @override
  Widget build(BuildContext context) => GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          decoration: BoxDecoration(
            color: selected ? themeColor.withOpacity(0.15) : AppTheme.darkBg,
            borderRadius: BorderRadius.circular(8),
            border:
                Border.all(color: selected ? themeColor : AppTheme.darkBorder),
          ),
          child: Text(label,
              style: TextStyle(
                  color: selected ? themeColor : AppTheme.darkTextSecondary,
                  fontSize: 12,
                  fontWeight: FontWeight.w600)),
        ),
      );
}

class HubStatusBadge extends StatelessWidget {
  final String label;
  final Color color;
  const HubStatusBadge(this.label, this.color, {super.key});

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
        decoration: BoxDecoration(
          color: color.withOpacity(0.1),
          borderRadius: BorderRadius.circular(5),
        ),
        child: Text(label,
            style: TextStyle(
                fontSize: 10, color: color, fontWeight: FontWeight.w600)),
      );
}

class HubField extends StatelessWidget {
  final String label;
  final TextEditingController ctrl;
  final String hint;
  final bool obscure;
  final int maxLines;
  final Widget? prefixIcon;
  const HubField(
      {super.key,
      required this.label,
      required this.ctrl,
      required this.hint,
      this.obscure = false,
      this.maxLines = 1,
      this.prefixIcon});

  @override
  Widget build(BuildContext context) => TextField(
        controller: ctrl,
        obscureText: obscure,
        maxLines: obscure ? 1 : maxLines,
        style: const TextStyle(color: AppTheme.darkText),
        decoration: InputDecoration(
            labelText: label, hintText: hint, prefixIcon: prefixIcon),
      );
}

class HubInfoCard extends StatelessWidget {
  final Color color;
  final IconData icon;
  final String title;
  final List<String> steps;
  const HubInfoCard(
      {super.key,
      required this.color,
      required this.icon,
      required this.title,
      required this.steps});

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: color.withOpacity(0.06),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: color.withOpacity(0.2)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(children: [
              Icon(icon, color: color, size: 16),
              const SizedBox(width: 8),
              Text(title,
                  style: GoogleFonts.inter(
                      fontWeight: FontWeight.w600,
                      color: AppTheme.darkText,
                      fontSize: 13)),
            ]),
            const SizedBox(height: 8),
            ...steps.map((s) => Padding(
                  padding: const EdgeInsets.symmetric(vertical: 2),
                  child: Text(s,
                      style: const TextStyle(
                          fontSize: 12, color: AppTheme.darkTextSecondary)),
                )),
          ],
        ),
      );
}
