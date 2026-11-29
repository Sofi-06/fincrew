import 'package:material_ui/material_ui.dart';

class BeloColors {
  static const purple = Color(0xFF6A22E6);
  static const purpleDeep = Color(0xFF5416C9);
  static const ink = Color(0xFF17171A);
  static const muted = Color(0xFF8E8E93);
  static const line = Color(0xFFE8E8ED);
  static const bg = Color(0xFFF5F5F7);
  static const greenBg = Color(0xFFE6F8EE);
  static const green = Color(0xFF1B9A64);
  static const card = Colors.white;
}

String pesos(num value) {
  final digits = value.round().abs().toString();
  final out = StringBuffer();
  for (var i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 == 0) out.write('.');
    out.write(digits[i]);
  }
  return value < 0 ? '-$out' : '$out';
}

BoxDecoration beloCard({double radius = 22}) {
  return BoxDecoration(
    color: BeloColors.card,
    borderRadius: BorderRadius.circular(radius),
    boxShadow: const [BoxShadow(color: Color(0x14000000), blurRadius: 18, offset: Offset(0, 8))],
  );
}
