import 'package:material_ui/material_ui.dart';

import 'api.dart';
import 'theme.dart';

class BudgetPage extends StatelessWidget {
  const BudgetPage({super.key, required this.categories, required this.pots});
  final List<SpendCategory> categories;
  final List<Pot> pots;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 120),
      children: [
        const Text('Fondos', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
        const SizedBox(height: 6),
        const Text('Lo que el agente ya tiene clasificado, con el tope de cada regla.', style: TextStyle(color: BeloColors.muted)),
        const SizedBox(height: 16),
        if (pots.isNotEmpty) ...[
          const Text('Alcancías', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 18)),
          const SizedBox(height: 8),
          for (final pot in pots)
            Container(
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(16),
              decoration: beloCard(radius: 16),
              child: Row(children: [
                const Icon(Icons.savings_outlined, color: BeloColors.purple),
                const SizedBox(width: 12),
                Expanded(child: Text(pot.name, style: const TextStyle(fontWeight: FontWeight.w700))),
                Text(pesos(pot.balance), style: const TextStyle(fontWeight: FontWeight.w800)),
              ]),
            ),
          const SizedBox(height: 12),
        ],
        const Text('Presupuesto', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 18)),
        const SizedBox(height: 8),
        if (categories.isEmpty) const Text('Todavía no hay categorías con tope.', style: TextStyle(color: BeloColors.muted)),
        for (final category in categories)
          Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(16),
            decoration: beloCard(radius: 16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Expanded(child: Text(category.name, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 18))),
                Text('${category.limit == 0 ? 0 : (category.spent / category.limit * 100).round()}%', style: const TextStyle(color: BeloColors.purple, fontWeight: FontWeight.w800)),
              ]),
              const SizedBox(height: 6),
              Text('${pesos(category.spent)} / ${pesos(category.limit)}', style: const TextStyle(color: BeloColors.muted)),
              const SizedBox(height: 8),
              ClipRRect(
                borderRadius: BorderRadius.circular(8),
                child: LinearProgressIndicator(
                  minHeight: 8,
                  value: category.limit == 0 ? 0 : (category.spent / category.limit).clamp(0, 1),
                  backgroundColor: const Color(0xFFF1F1F4),
                  color: BeloColors.purple,
                ),
              ),
            ]),
          ),
      ],
    );
  }
}

class CategorizePage extends StatelessWidget {
  const CategorizePage({super.key, required this.pending, required this.assigned, required this.onChoose});
  final List<MerchantPending> pending;
  final List<AssignedMerchant> assigned;
  final Future<void> Function(MerchantPending merchant, String category) onChoose;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 120),
      children: [
        const Text('Categorizar', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
        const SizedBox(height: 6),
        const Text('Si Belo no trae categoría, eliges comida, transporte o suscripciones. El comercio queda asociado a esa categoría.', style: TextStyle(color: BeloColors.muted, height: 1.35)),
        const SizedBox(height: 16),
        if (pending.isEmpty) const Text('No hay comercios pendientes.', style: TextStyle(color: BeloColors.muted)),
        for (final merchant in pending)
          Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(16),
            decoration: beloCard(radius: 16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(merchant.label, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
              const SizedBox(height: 4),
              Text(merchant.suggestion.isEmpty ? 'Belo no trajo categoría para este comercio.' : 'Pista por el nombre: ${merchant.suggestion}. No se aplicó sola.', style: const TextStyle(color: BeloColors.muted)),
              for (final move in merchant.movements)
                Padding(padding: const EdgeInsets.only(top: 6), child: Text('${move.date} · ${move.type.isEmpty ? 'movimiento' : move.type} · ${pesos(move.amount)} ${move.currency}', style: const TextStyle(color: BeloColors.ink))),
              const SizedBox(height: 12),
              Wrap(spacing: 8, runSpacing: 8, children: [
                for (final choice in ['comida', 'transporte', 'suscripciones'])
                  FilledButton(
                    style: FilledButton.styleFrom(backgroundColor: BeloColors.purple),
                    onPressed: () => onChoose(merchant, choice),
                    child: Text(choice),
                  ),
              ]),
            ]),
          ),
        const SizedBox(height: 8),
        const Text('Ya clasificados', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 18)),
        const SizedBox(height: 8),
        if (assigned.isEmpty) const Text('Cuando clasifiques un comercio, queda aquí con sus movimientos.', style: TextStyle(color: BeloColors.muted)),
        for (final merchant in assigned)
          Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(16),
            decoration: beloCard(radius: 16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(merchant.label, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
              const SizedBox(height: 4),
              Text('${merchant.category} · lo decidió ${merchant.decidedBy}', style: const TextStyle(color: BeloColors.muted)),
              for (final move in merchant.movements)
                Padding(padding: const EdgeInsets.only(top: 6), child: Text('${move.date} · ${move.type.isEmpty ? 'movimiento' : move.type} · ${pesos(move.amount)} ${move.currency}', style: const TextStyle(color: BeloColors.ink))),
            ]),
          ),
      ],
    );
  }
}

class MorePage extends StatelessWidget {
  const MorePage({super.key, required this.activity, required this.onOpenCategorize, required this.onOpenBudget, required this.onOpenChat});
  final List<ActivityItem> activity;
  final VoidCallback onOpenCategorize;
  final VoidCallback onOpenBudget;
  final VoidCallback onOpenChat;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 120),
      children: [
        const Text('Más', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
        const SizedBox(height: 12),
        ListTile(contentPadding: EdgeInsets.zero, leading: const Icon(Icons.chat_bubble_outline, color: BeloColors.purple), title: const Text('Hablar con el agente'), trailing: const Icon(Icons.chevron_right), onTap: onOpenChat),
        ListTile(contentPadding: EdgeInsets.zero, leading: const Icon(Icons.pie_chart_outline, color: BeloColors.purple), title: const Text('Presupuesto'), trailing: const Icon(Icons.chevron_right), onTap: onOpenBudget),
        ListTile(contentPadding: EdgeInsets.zero, leading: const Icon(Icons.storefront_outlined, color: BeloColors.purple), title: const Text('Categorizar comercios'), trailing: const Icon(Icons.chevron_right), onTap: onOpenCategorize),
        const SizedBox(height: 12),
        const Text('Actividad del agente', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 18)),
        const SizedBox(height: 8),
        if (activity.isEmpty) const Text('Todavía no hay movimientos del agente.', style: TextStyle(color: BeloColors.muted)),
        for (final item in activity)
          Container(
            margin: const EdgeInsets.only(bottom: 8),
            padding: const EdgeInsets.all(14),
            decoration: beloCard(radius: 16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(item.title, style: const TextStyle(fontWeight: FontWeight.w800)),
              const SizedBox(height: 4),
              Text(item.detail, style: const TextStyle(color: BeloColors.muted)),
              const SizedBox(height: 4),
              Text(item.time, style: const TextStyle(color: BeloColors.muted, fontSize: 12)),
            ]),
          ),
      ],
    );
  }
}
