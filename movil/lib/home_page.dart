import 'package:material_ui/material_ui.dart';

import 'api.dart';
import 'sheets.dart';
import 'theme.dart';

class HomePage extends StatelessWidget {
  const HomePage({super.key, required this.data, required this.showBalance, required this.onToggleBalance, required this.onDecide, required this.onOpenBudget, required this.onOpenCategorize, required this.onOpenPots, required this.onOpenChat});

  final HomeData data;
  final bool showBalance;
  final VoidCallback onToggleBalance;
  final void Function(bool approve) onDecide;
  final VoidCallback onOpenBudget;
  final VoidCallback onOpenCategorize;
  final VoidCallback onOpenPots;
  final VoidCallback onOpenChat;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
      children: [
        _Header(onOpenChat: onOpenChat),
        const SizedBox(height: 16),
        const _RechargeCard(),
        const SizedBox(height: 14),
        _BalanceCard(data: data, showBalance: showBalance, onToggleBalance: onToggleBalance, onOpenPots: onOpenPots),
        if (data.proposal != null) ...[
          const SizedBox(height: 14),
          _ProposalCard(proposal: data.proposal!, onDecide: onDecide),
        ],
        if (data.pending.isNotEmpty) ...[
          const SizedBox(height: 14),
          _MerchantCard(merchant: data.pending.first, extra: data.pending.length - 1, onOpen: onOpenCategorize),
        ],
        const SizedBox(height: 14),
        const _PromoCard(),
        const SizedBox(height: 22),
        _Shortcuts(onOpenBudget: onOpenBudget, onOpenCategorize: onOpenCategorize),
        if (data.error != null) ...[
          const SizedBox(height: 16),
          Text(data.error!, style: const TextStyle(color: BeloColors.muted)),
        ],
      ],
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.onOpenChat});
  final VoidCallback onOpenChat;

  @override
  Widget build(BuildContext context) {
    return Row(children: [
      const CircleAvatar(radius: 18, backgroundColor: Color(0xFFFFE8D6), child: Icon(Icons.person, color: Color(0xFF8A5A44), size: 20)),
      const SizedBox(width: 8),
      const Expanded(child: Text('\$manuelcastrobarinas', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: BeloColors.purple, fontWeight: FontWeight.w800, fontSize: 15))),
      _RoundIcon(icon: Icons.chat_bubble_outline, onTap: onOpenChat),
      _RoundIcon(icon: Icons.help_outline, onTap: () => beloNote(context, 'Ayuda', 'El agente propone. Tú decides. Recargar, intercambiar y transferir se hacen en Belo.')),
      _RoundIcon(icon: Icons.volume_up_outlined, onTap: () => beloNote(context, 'Sonido', 'Los avisos de esta pantalla siguen los de Belo.')),
      _RoundIcon(icon: Icons.notifications_none, onTap: () => beloNote(context, 'Avisos', 'Cuando el agente propone apartar plata, la tarjeta aparece en el inicio.')),
    ]);
  }
}

class _RoundIcon extends StatelessWidget {
  const _RoundIcon({required this.icon, required this.onTap});
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(left: 8),
      child: Material(
        color: const Color(0xFFF3EEFF),
        shape: const CircleBorder(),
        child: InkWell(customBorder: const CircleBorder(), onTap: onTap, child: SizedBox(width: 36, height: 36, child: Icon(icon, color: BeloColors.purple, size: 20))),
      ),
    );
  }
}

class _RechargeCard extends StatelessWidget {
  const _RechargeCard();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 16),
      decoration: beloCard(),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('0/5', style: TextStyle(color: BeloColors.muted, fontSize: 12, fontWeight: FontWeight.w600)),
            SizedBox(height: 2),
            Text('Recarga pesos', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: BeloColors.ink)),
            SizedBox(height: 2),
            Text('A través de PSE, Bancolombia, Daviplata o Bre-B', style: TextStyle(color: BeloColors.muted, height: 1.3)),
          ])),
          IconButton(onPressed: () => beloNote(context, 'Medios de recarga', 'PSE, Bancolombia, Daviplata o Bre-B. La recarga se hace en Belo.'), icon: const Icon(Icons.expand_more, color: BeloColors.muted)),
        ]),
        const SizedBox(height: 12),
        SizedBox(
          width: double.infinity,
          height: 52,
          child: FilledButton(
            style: FilledButton.styleFrom(backgroundColor: BeloColors.purple, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28))),
            onPressed: () => beloNote(context, 'Recargar pesos', 'La recarga se hace en Belo, por PSE, Bancolombia, Daviplata o Bre-B. Esta pantalla no mueve plata.'),
            child: const Text('Recargar pesos', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
          ),
        ),
      ]),
    );
  }
}

class _BalanceCard extends StatelessWidget {
  const _BalanceCard({required this.data, required this.showBalance, required this.onToggleBalance, required this.onOpenPots});
  final HomeData data;
  final bool showBalance;
  final VoidCallback onToggleBalance;
  final VoidCallback onOpenPots;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(18, 18, 18, 8),
      decoration: beloCard(),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          const Expanded(child: Text('Disponible para usar', style: TextStyle(color: BeloColors.muted, fontWeight: FontWeight.w600))),
          const Text('🇨🇴', style: TextStyle(fontSize: 16)),
          const SizedBox(width: 4),
          const Text('COP', style: TextStyle(fontWeight: FontWeight.w800)),
          const Icon(Icons.expand_more, size: 18, color: BeloColors.muted),
        ]),
        const SizedBox(height: 8),
        Row(children: [
          Expanded(child: Text(showBalance ? pesos(data.available) : '••••', style: const TextStyle(fontSize: 48, fontWeight: FontWeight.w800, height: 1, letterSpacing: -1))),
          IconButton(onPressed: onToggleBalance, icon: Icon(showBalance ? Icons.visibility_outlined : Icons.visibility_off_outlined, color: BeloColors.ink)),
        ]),
        const SizedBox(height: 8),
        Align(
          alignment: Alignment.centerLeft,
          child: Material(
            color: BeloColors.greenBg,
            borderRadius: BorderRadius.circular(20),
            child: InkWell(
              borderRadius: BorderRadius.circular(20),
              onTap: () => beloNote(context, 'Rendimientos', 'Ese aviso es de Belo. Aquí no se activan rendimientos ni se mueve plata.'),
              child: const Padding(padding: EdgeInsets.symmetric(horizontal: 12, vertical: 8), child: Text('↗  Activa tus rendimientos  ›', style: TextStyle(color: BeloColors.green, fontWeight: FontWeight.w700))),
            ),
          ),
        ),
        const SizedBox(height: 18),
        Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [
          _Action(icon: Icons.south_west, label: 'Recargar', onTap: () => beloNote(context, 'Recargar', 'La recarga se hace en Belo. Esta pantalla no mueve plata.')),
          _Action(icon: Icons.sync, label: 'Intercambiar', onTap: () => beloNote(context, 'Intercambiar', 'El cambio de moneda se hace en Belo. Aquí no se convierte plata.')),
          _Action(icon: Icons.north_east, label: 'Transferir', onTap: () => beloNote(context, 'Transferir', 'La transferencia se hace en Belo. El agente solo propone apartar, y tú apruebas.')),
        ]),
        const Divider(height: 22, color: BeloColors.line),
        GestureDetector(
          onTap: onOpenPots,
          behavior: HitTestBehavior.opaque,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Row(children: [
              Container(width: 36, height: 36, decoration: BoxDecoration(color: const Color(0xFFF4F4F6), borderRadius: BorderRadius.circular(12)), child: const Icon(Icons.savings_outlined, color: BeloColors.muted)),
              const SizedBox(width: 12),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                const Text('Crear alcancía', style: TextStyle(fontWeight: FontWeight.w700)),
                if (data.pots.isNotEmpty) Text(data.pots.map((pot) => '${pot.name} ${pesos(pot.balance)}').join(' · '), style: const TextStyle(color: BeloColors.muted, fontSize: 13)),
              ])),
              const Icon(Icons.chevron_right, color: BeloColors.muted),
            ]),
          ),
        ),
      ]),
    );
  }
}

class _Action extends StatelessWidget {
  const _Action({required this.icon, required this.label, required this.onTap});
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: SizedBox(
        width: 96,
        child: Column(children: [
          Container(width: 64, height: 64, decoration: const BoxDecoration(color: BeloColors.purple, shape: BoxShape.circle), child: Icon(icon, color: Colors.white, size: 28)),
          const SizedBox(height: 8),
          Text(label, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
        ]),
      ),
    );
  }
}

class _ProposalCard extends StatelessWidget {
  const _ProposalCard({required this.proposal, required this.onDecide});
  final Proposal proposal;
  final void Function(bool approve) onDecide;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: beloCard(),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Text('Tu agente propone', style: TextStyle(color: BeloColors.purple, fontWeight: FontWeight.w800)),
        const SizedBox(height: 6),
        Text(proposal.amount, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
        const SizedBox(height: 6),
        Text(proposal.description, style: const TextStyle(color: BeloColors.muted, height: 1.35)),
        const SizedBox(height: 4),
        Text(proposal.account, style: const TextStyle(fontWeight: FontWeight.w700)),
        const SizedBox(height: 12),
        Row(children: [
          Expanded(child: OutlinedButton(onPressed: () => onDecide(false), child: const Text('Rechazar'))),
          const SizedBox(width: 10),
          Expanded(child: FilledButton(style: FilledButton.styleFrom(backgroundColor: BeloColors.purple), onPressed: () => onDecide(true), child: const Text('Aprobar'))),
        ]),
      ]),
    );
  }
}

class _MerchantCard extends StatelessWidget {
  const _MerchantCard({required this.merchant, required this.extra, required this.onOpen});
  final MerchantPending merchant;
  final int extra;
  final VoidCallback onOpen;

  @override
  Widget build(BuildContext context) {
    final hint = merchant.suggestion.isEmpty ? 'Belo no trajo categoría.' : 'Pista por el nombre: ${merchant.suggestion}. No se aplicó sola.';
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: beloCard(),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Text('Sin categoría', style: TextStyle(color: BeloColors.purple, fontWeight: FontWeight.w800)),
        const SizedBox(height: 6),
        Text(merchant.label, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
        const SizedBox(height: 4),
        Text(hint, style: const TextStyle(color: BeloColors.muted)),
        if (extra > 0) Text('Y $extra más.', style: const TextStyle(color: BeloColors.muted)),
        const SizedBox(height: 12),
        SizedBox(width: double.infinity, child: FilledButton(style: FilledButton.styleFrom(backgroundColor: BeloColors.purple), onPressed: onOpen, child: const Text('Categorizar'))),
      ]),
    );
  }
}

class _PromoCard extends StatelessWidget {
  const _PromoCard();

  @override
  Widget build(BuildContext context) {
    return Row(children: [
      Expanded(
        child: Container(
          padding: const EdgeInsets.all(16),
          decoration: beloCard(radius: 18),
          child: GestureDetector(
            onTap: () => beloNote(context, 'Recompensa en USDT', 'Esa promo es de Belo. Aquí no se acredita USDT.'),
            child: const Row(children: [
              Text('🎁', style: TextStyle(fontSize: 28)),
              SizedBox(width: 10),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('¡Hasta 10% en USDT!', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                SizedBox(height: 2),
                Text('Tu saldo en USDT te da recompensas extra.', style: TextStyle(color: BeloColors.muted, height: 1.3)),
              ])),
              Icon(Icons.chevron_right, color: BeloColors.muted),
            ]),
          ),
        ),
      ),
      const SizedBox(width: 10),
      Container(
        width: 64,
        height: 88,
        decoration: beloCard(radius: 18),
        alignment: Alignment.center,
        child: const Text('🇺🇸', style: TextStyle(fontSize: 28)),
      ),
    ]);
  }
}

class _Shortcuts extends StatelessWidget {
  const _Shortcuts({required this.onOpenBudget, required this.onOpenCategorize});
  final VoidCallback onOpenBudget;
  final VoidCallback onOpenCategorize;

  @override
  Widget build(BuildContext context) {
    return Column(children: [
      Row(children: [
        const Expanded(child: Text('Atajos', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800))),
        TextButton(onPressed: onOpenBudget, child: const Text('Ver más  ›', style: TextStyle(color: BeloColors.purple, fontWeight: FontWeight.w700))),
      ]),
      const SizedBox(height: 8),
      Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
        _Shortcut(color: const Color(0xFFFFF4E5), icon: '🎁', label: 'Regalo', onTap: () => beloNote(context, 'Regalo', 'Ese atajo es de Belo.')),
        _Shortcut(color: const Color(0xFFFFF6E8), icon: '💱', label: 'Cambio', onTap: () => beloNote(context, 'Cambio', 'El cambio de moneda se hace en Belo.')),
        _Shortcut(color: const Color(0xFFE9F8F1), icon: '✦', label: 'Presupuesto', onTap: onOpenBudget),
        _Shortcut(color: const Color(0xFFF3EEFF), icon: '▣', label: 'Comercios', onTap: onOpenCategorize),
      ]),
    ]);
  }
}

class _Shortcut extends StatelessWidget {
  const _Shortcut({required this.color, required this.icon, required this.label, required this.onTap});
  final Color color;
  final String icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: SizedBox(
        width: 74,
        child: Column(children: [
          Container(width: 56, height: 56, decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(16)), alignment: Alignment.center, child: Text(icon, style: const TextStyle(fontSize: 22))),
          const SizedBox(height: 6),
          Text(label, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600), textAlign: TextAlign.center),
        ]),
      ),
    );
  }
}
