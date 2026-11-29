import 'package:material_ui/material_ui.dart';

import 'api.dart';
import 'budget_page.dart';
import 'chat_page.dart';
import 'home_page.dart';
import 'sheets.dart';
import 'theme.dart';

void main() {
  runApp(const FincrewApp());
}

class FincrewApp extends StatelessWidget {
  const FincrewApp({super.key, this.api});
  final FincrewApi? api;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Fincrew',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        scaffoldBackgroundColor: BeloColors.bg,
        colorScheme: ColorScheme.fromSeed(seedColor: BeloColors.purple),
        fontFamily: null,
      ),
      home: AppShell(api: api ?? FincrewApi()),
    );
  }
}

class AppShell extends StatefulWidget {
  const AppShell({super.key, required this.api, this.initial});
  final FincrewApi api;
  final HomeData? initial;

  @override
  State<AppShell> createState() => _AppShellState();
}

class _AppShellState extends State<AppShell> {
  late HomeData _data = widget.initial ?? HomeData.empty('Cargando…');
  var _tab = 0;
  var _showBalance = true;
  var _busy = false;

  @override
  void initState() {
    super.initState();
    if (widget.initial == null) _reload();
  }

  Future<void> _reload() async {
    try {
      final data = await widget.api.load();
      if (mounted) setState(() => _data = data);
    } catch (error) {
      if (mounted) setState(() => _data = HomeData.empty('No llegué al agente. Con el backend en el puerto 3000, el disponible y las propuestas salen de ahí.'));
    }
  }

  Future<void> _decide(bool approve) async {
    final proposal = _data.proposal;
    if (proposal == null || _busy) return;
    setState(() => _busy = true);
    try {
      await widget.api.decide(proposal.id, approve);
      await _reload();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(approve ? 'Aprobaste la propuesta.' : 'Rechazaste la propuesta.')));
      }
    } catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$error')));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _send(String text) async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      await widget.api.sendChat(text);
      await _reload();
    } catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$error')));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _choose(MerchantPending merchant, String category) async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      await widget.api.categorize(merchant.label, category);
      await _reload();
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('${merchant.label} quedó en $category.')));
    } catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$error')));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _pots() {
    final lines = _data.pots.isEmpty ? 'Todavía no hay alcancías. Crear una se hace en Belo.' : _data.pots.map((pot) => '${pot.name}: ${pesos(pot.balance)} COP').join('\n');
    beloNote(context, 'Alcancías', lines);
  }

  @override
  Widget build(BuildContext context) {
    final pages = [
      HomePage(data: _data, showBalance: _showBalance, onToggleBalance: () => setState(() => _showBalance = !_showBalance), onDecide: _decide, onOpenBudget: () => setState(() => _tab = 1), onOpenCategorize: () => setState(() => _tab = 4), onOpenPots: _pots, onOpenChat: () => setState(() => _tab = 5)),
      BudgetPage(categories: _data.categories, pots: _data.pots),
      const _CardsPage(),
      MorePage(activity: _data.activity, onOpenBudget: () => setState(() => _tab = 1), onOpenCategorize: () => setState(() => _tab = 4), onOpenChat: () => setState(() => _tab = 5)),
      CategorizePage(pending: _data.pending, assigned: _data.assigned, onChoose: _choose),
      ChatPage(messages: _data.messages, onSend: _send),
    ];
    return Scaffold(
      backgroundColor: BeloColors.bg,
      body: SafeArea(child: IndexedStack(index: _tab.clamp(0, pages.length - 1), children: pages)),
      floatingActionButton: FloatingActionButton(
        elevation: 2,
        backgroundColor: BeloColors.purple,
        shape: const CircleBorder(),
        onPressed: () => beloNote(context, 'Código QR', 'El QR de cobro se abre en Belo. Desde aquí no se cobra.'),
        child: const Icon(Icons.qr_code_2, color: Colors.white, size: 30),
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerDocked,
      bottomNavigationBar: NavigationBar(
        height: 68,
        backgroundColor: Colors.white,
        indicatorColor: const Color(0xFFF3EEFF),
        selectedIndex: switch (_tab) { 0 => 0, 1 => 1, 2 => 3, 5 => 0, _ => 4 },
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        onDestinationSelected: (index) {
          if (index == 2) {
            beloNote(context, 'Código QR', 'El QR de cobro se abre en Belo. Desde aquí no se cobra.');
            return;
          }
          setState(() => _tab = switch (index) { 0 => 0, 1 => 1, 3 => 2, _ => 3 });
        },
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home, color: BeloColors.purple), label: 'Inicio'),
          NavigationDestination(icon: Icon(Icons.attach_money), label: 'Fondos'),
          NavigationDestination(icon: Icon(Icons.qr_code_2, color: Colors.transparent), label: 'QR'),
          NavigationDestination(icon: Icon(Icons.credit_card_outlined), label: 'Tarjetas'),
          NavigationDestination(icon: Icon(Icons.add), label: 'Más'),
        ],
      ),
    );
  }
}

class _CardsPage extends StatelessWidget {
  const _CardsPage();

  @override
  Widget build(BuildContext context) {
    return const Padding(
      padding: EdgeInsets.all(24),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('Tarjetas', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
        SizedBox(height: 8),
        Text('Las tarjetas siguen en Belo. El gasto con tarjeta no entra en el listado de movimientos que lee el agente.', style: TextStyle(color: BeloColors.muted, height: 1.4)),
      ]),
    );
  }
}
