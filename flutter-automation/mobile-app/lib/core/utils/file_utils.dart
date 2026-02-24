import 'dart:io';
import 'dart:convert';
import 'package:csv/csv.dart';
import 'package:excel/excel.dart';
import 'package:file_picker/file_picker.dart';

class RecipientParser {
  /// Picks a file and parses it into a list of recipient maps
  /// Format: [{ "name": "...", "identifier": "..." }]
  /// identifier is either email, phone, or instagramId
  static Future<List<Map<String, String>>> parseRecipients(
      String identifierKey) async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['csv', 'xlsx', 'xls'],
    );

    if (result == null || result.files.single.path == null) return [];

    final file = File(result.files.single.path!);
    final bytes = await file.readAsBytes();
    final extension = file.path.split('.').last.toLowerCase();

    List<List<dynamic>> rows = [];

    if (extension == 'csv') {
      final input = file.openRead();
      rows = await input
          .transform(utf8.decoder)
          .transform(const CsvToListConverter())
          .toList();
    } else if (extension == 'xlsx' || extension == 'xls') {
      var excel = Excel.decodeBytes(bytes);
      for (var table in excel.tables.keys) {
        rows = excel.tables[table]!.rows
            .map((r) => r.map((c) => c?.value).toList())
            .toList();
        break; // only first sheet
      }
    }

    if (rows.isEmpty) return [];

    // Assuming first row is header: Name, Identifier
    // If no header, or simple list, we'll try to guess
    List<Map<String, String>> recipients = [];

    // Simple heuristic:
    // If 1 column -> identifier
    // If 2+ columns -> col 0 = name, col 1 = identifier

    int startIdx = 0;
    // Check if first row is header
    final firstRow = rows[0].map((e) => e.toString().toLowerCase()).toList();
    if (firstRow.contains('name') ||
        firstRow.contains(identifierKey.toLowerCase()) ||
        firstRow.contains('email') ||
        firstRow.contains('phone')) {
      startIdx = 1;
    }

    for (int i = startIdx; i < rows.length; i++) {
      final row = rows[i];
      if (row.isEmpty) continue;

      String name = 'there';
      String identifier = '';

      if (row.length == 1) {
        identifier = row[0].toString().trim();
      } else if (row.length >= 2) {
        name = row[0].toString().trim();
        identifier = row[1].toString().trim();
      }

      if (identifier.isNotEmpty) {
        recipients.add({
          'name': name,
          identifierKey: identifier,
        });
      }
    }

    return recipients;
  }

  static List<Map<String, String>> parseManualRecipients(
      String text, String identifierKey) {
    if (text.trim().isEmpty) return [];

    final lines = text.split('\n');
    List<Map<String, String>> recipients = [];

    for (var line in lines) {
      if (line.trim().isEmpty) continue;

      final parts = line.split(RegExp(r'[,;|\t]'));
      String name = 'there';
      String identifier = '';

      if (parts.length == 1) {
        identifier = parts[0].trim();
      } else {
        name = parts[0].trim();
        identifier = parts[1].trim();
      }

      if (identifier.isNotEmpty) {
        recipients.add({
          'name': name,
          identifierKey: identifier,
        });
      }
    }

    return recipients;
  }
}
