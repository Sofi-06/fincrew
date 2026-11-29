import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:fincrew_movil/api.dart';
import 'package:fincrew_movil/main.dart';

void main() {
  testWidgets('el inicio de Belo muestra el saldo, la propuesta y el comercio sin categoría', (tester) async {
    final data = HomeData(
      available: 1250000,
      saved: 700000,
      proposal: Proposal(id: '1', title: 'Transferencia a ahorro', amount: r'$50.000 COP', description: 'Comida va en 93%', rule: 'aviso al 80%', account: 'Alcancía Viaje'),
      categories: [SpendCategory(name: 'Comida', spent: 280000, limit: 300000), SpendCategory(name: 'Transporte', spent: 98000, limit: 150000)],
      pots: [Pot(name: 'Viaje', balance: 200000), Pot(name: 'Emergencias', balance: 500000)],
      pending: [MerchantPending(label: 'Farmatodo', suggestion: '', movements: [Movement(date: '2026-11-18', type: 'withdrawal', amount: 22000, currency: 'COP')])],
      assigned: [AssignedMerchant(label: 'Éxito supermercado', category: 'comida', decidedBy: 'demo@fincrew.app', movements: [Movement(date: '2026-11-12', type: 'withdrawal', amount: 120000, currency: 'COP')])],
      activity: [ActivityItem(title: 'Propuesta de ahorro', detail: 'Esperando tu respuesta', time: 'Hoy')],
      messages: [
        ChatMessage(from: 'user', text: 'cuánto tengo en comida'),
        ChatMessage(from: 'agent', text: r'En Comida llevas $280.000 de $300.000 (93%). Te quedan $20.000.'),
      ],
    );

    await tester.pumpWidget(MaterialApp(home: AppShell(api: FincrewApi(), initial: data)));
    await tester.pumpAndSettle();

    expect(find.text('Recarga pesos'), findsWidgets);
    expect(find.text('Disponible para usar'), findsOneWidget);
    expect(find.text('1.250.000'), findsOneWidget);
    expect(find.text('Inicio'), findsOneWidget);

    await tester.scrollUntilVisible(find.text('Aprobar'), 200);
    expect(find.text('Aprobar'), findsOneWidget);
    await tester.scrollUntilVisible(find.text('Farmatodo'), 200);
    expect(find.text('Farmatodo'), findsOneWidget);

    await tester.scrollUntilVisible(find.text('Categorizar'), 200);
    await tester.tap(find.text('Categorizar'));
    await tester.pumpAndSettle();
    expect(find.text('comida'), findsOneWidget);
    expect(find.text('transporte'), findsOneWidget);
    expect(find.text('suscripciones'), findsOneWidget);

    await tester.scrollUntilVisible(find.text('Ya clasificados'), 200);
    expect(find.text('Éxito supermercado'), findsOneWidget);
    expect(find.textContaining('lo decidió demo@fincrew.app'), findsOneWidget);
    expect(find.textContaining('120.000 COP'), findsOneWidget);

    await tester.tap(find.text('Fondos'));
    await tester.pumpAndSettle();
    expect(find.text('Comida'), findsOneWidget);
    expect(find.text('280.000 / 300.000'), findsOneWidget);

    await tester.tap(find.text('Más'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Hablar con el agente'));
    await tester.pumpAndSettle();
    expect(find.text('cuánto tengo en comida'), findsWidgets);
    expect(find.textContaining(r'$280.000 de $300.000 (93%)'), findsOneWidget);
  });
}
