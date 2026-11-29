import 'package:material_ui/material_ui.dart';

import 'api.dart';
import 'theme.dart';

class ChatPage extends StatefulWidget {
  const ChatPage({super.key, required this.messages, required this.onSend});
  final List<ChatMessage> messages;
  final Future<void> Function(String text) onSend;

  @override
  State<ChatPage> createState() => _ChatPageState();
}

class _ChatPageState extends State<ChatPage> {
  final _text = TextEditingController();
  final _scroll = ScrollController();

  @override
  void dispose() {
    _text.dispose();
    _scroll.dispose();
    super.dispose();
  }

  @override
  void didUpdateWidget(ChatPage oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.messages.length != oldWidget.messages.length) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (_scroll.hasClients) _scroll.jumpTo(_scroll.position.maxScrollExtent);
      });
    }
  }

  Future<void> _send(String value) async {
    final text = value.trim();
    if (text.isEmpty) return;
    _text.clear();
    await widget.onSend(text);
  }

  @override
  Widget build(BuildContext context) {
    return Column(children: [
      const Padding(
        padding: EdgeInsets.fromLTRB(16, 12, 16, 0),
        child: Align(alignment: Alignment.centerLeft, child: Text('Agente', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800))),
      ),
      const Padding(
        padding: EdgeInsets.fromLTRB(16, 4, 16, 8),
        child: Align(alignment: Alignment.centerLeft, child: Text('Si preguntas por una categoría, responde el gasto. El saldo solo sale si no nombras ninguna.', style: TextStyle(color: BeloColors.muted))),
      ),
      Expanded(
        child: ListView(
          controller: _scroll,
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
          children: [
            for (final message in widget.messages)
              Align(
                alignment: message.from == 'user' ? Alignment.centerRight : Alignment.centerLeft,
                child: Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  constraints: const BoxConstraints(maxWidth: 300),
                  decoration: BoxDecoration(
                    color: message.from == 'user' ? BeloColors.purple : Colors.white,
                    borderRadius: BorderRadius.circular(18),
                  ),
                  child: Text(message.text, style: TextStyle(color: message.from == 'user' ? Colors.white : BeloColors.ink, height: 1.35)),
                ),
              ),
          ],
        ),
      ),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
        child: Align(
          alignment: Alignment.centerLeft,
          child: ActionChip(
            label: const Text('cuánto tengo en comida'),
            onPressed: () => _send('cuánto tengo en comida'),
          ),
        ),
      ),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 88),
        child: Row(children: [
          Expanded(child: TextField(controller: _text, decoration: const InputDecoration(hintText: 'Escribe un mensaje', filled: true, fillColor: Colors.white, border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(24)), borderSide: BorderSide.none)), onSubmitted: _send)),
          const SizedBox(width: 8),
          IconButton.filled(style: IconButton.styleFrom(backgroundColor: BeloColors.purple), onPressed: () => _send(_text.text), icon: const Icon(Icons.send, color: Colors.white)),
        ]),
      ),
    ]);
  }
}
