import 'package:material_ui/material_ui.dart';

import 'theme.dart';

Future<void> beloNote(BuildContext context, String title, String body) {
  return showModalBottomSheet<void>(
    context: context,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
    builder: (context) => Padding(
      padding: const EdgeInsets.fromLTRB(24, 16, 24, 28),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
        Center(child: Container(width: 40, height: 4, decoration: BoxDecoration(color: BeloColors.line, borderRadius: BorderRadius.circular(4)))),
        const SizedBox(height: 18),
        Text(title, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: BeloColors.ink)),
        const SizedBox(height: 8),
        Text(body, style: const TextStyle(fontSize: 16, height: 1.4, color: BeloColors.muted)),
        const SizedBox(height: 18),
        SizedBox(width: double.infinity, child: FilledButton(onPressed: () => Navigator.pop(context), child: const Text('Entendido'))),
      ]),
    ),
  );
}
