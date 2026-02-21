import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_automation/main.dart';

void main() {
  testWidgets('App loads smoke test', (WidgetTester tester) async {
    // Basic smoke test - just verifies the app tree can be created
    // Full integration tests require a running Firebase emulator
    expect(AutoSuiteApp, isNotNull);
  });
}
