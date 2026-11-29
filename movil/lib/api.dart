import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

// Al publicar se pasa con --dart-define=API_URL=... ; sin eso usa el agente local.
const _apiUrl = String.fromEnvironment('API_URL');

String get apiBase {
  if (_apiUrl.isNotEmpty) return _apiUrl;
  if (kIsWeb) return 'http://127.0.0.1:3000';
  if (defaultTargetPlatform == TargetPlatform.android) return 'http://10.0.2.2:3000';
  return 'http://127.0.0.1:3000';
}

class Proposal {
  Proposal({required this.id, required this.title, required this.amount, required this.description, required this.rule, required this.account});
  final String id;
  final String title;
  final String amount;
  final String description;
  final String rule;
  final String account;

  factory Proposal.fromJson(Map<String, dynamic> json) => Proposal(
        id: '${json['id']}',
        title: '${json['title'] ?? 'Transferencia a ahorro'}',
        amount: '${json['amount'] ?? ''}',
        description: '${json['description'] ?? ''}',
        rule: '${json['rule'] ?? ''}',
        account: '${json['account'] ?? ''}',
      );
}

class SpendCategory {
  SpendCategory({required this.name, required this.spent, required this.limit});
  final String name;
  final int spent;
  final int limit;
}

class Pot {
  Pot({required this.name, required this.balance});
  final String name;
  final int balance;
}

class Movement {
  Movement({required this.date, required this.type, required this.amount, required this.currency});
  final String date;
  final String type;
  final num amount;
  final String currency;
}

class MerchantPending {
  MerchantPending({required this.label, required this.suggestion, required this.movements});
  final String label;
  final String suggestion;
  final List<Movement> movements;
}

class ActivityItem {
  ActivityItem({required this.title, required this.detail, required this.time});
  final String title;
  final String detail;
  final String time;
}

class AssignedMerchant {
  AssignedMerchant({required this.label, required this.category, required this.decidedBy, required this.movements});
  final String label;
  final String category;
  final String decidedBy;
  final List<Movement> movements;
}

class ChatMessage {
  ChatMessage({required this.from, required this.text});
  final String from;
  final String text;
}

class HomeData {
  HomeData({
    required this.available,
    required this.saved,
    required this.proposal,
    required this.categories,
    required this.pots,
    required this.pending,
    required this.assigned,
    required this.activity,
    required this.messages,
    this.error,
  });
  final int available;
  final int saved;
  final Proposal? proposal;
  final List<SpendCategory> categories;
  final List<Pot> pots;
  final List<MerchantPending> pending;
  final List<AssignedMerchant> assigned;
  final List<ActivityItem> activity;
  final List<ChatMessage> messages;
  final String? error;

  factory HomeData.empty(String error) => HomeData(available: 0, saved: 0, proposal: null, categories: const [], pots: const [], pending: const [], assigned: const [], activity: const [], messages: const [], error: error);
}

List<Movement> _movements(Map<String, dynamic> item) => [
      for (final move in (item['movements'] as List? ?? []))
        if (move is Map<String, dynamic>)
          Movement(date: '${move['date'] ?? ''}', type: '${move['movementType'] ?? ''}', amount: move['amount'] as num? ?? 0, currency: '${move['currency'] ?? ''}'),
    ];

class FincrewApi {
  FincrewApi({http.Client? client, String? base}) : _client = client ?? http.Client(), base = base ?? apiBase;
  final http.Client _client;
  final String base;
  String? _token;

  Future<void> login() async {
    final res = await _client.post(
      Uri.parse('$base/api/front/auth/login'),
      headers: {'content-type': 'application/json'},
      body: jsonEncode({'email': 'demo@fincrew.app', 'password': 'Demo1234'}),
    );
    final json = jsonDecode(res.body);
    if (res.statusCode != 200 || json['token'] == null) {
      throw Exception('No pude entrar al agente.');
    }
    _token = json['token'] as String;
  }

  Future<Map<String, dynamic>> _send(String method, String path, {Object? body}) async {
    if (_token == null) await login();
    final headers = {'content-type': 'application/json', 'authorization': 'Bearer $_token'};
    final uri = Uri.parse('$base$path');
    final res = switch (method) {
      'POST' => await _client.post(uri, headers: headers, body: body == null ? null : jsonEncode(body)),
      'PUT' => await _client.put(uri, headers: headers, body: body == null ? null : jsonEncode(body)),
      _ => await _client.get(uri, headers: headers),
    };
    final json = res.body.isEmpty ? <String, dynamic>{} : jsonDecode(res.body);
    if (res.statusCode == 401) {
      _token = null;
      throw Exception('La sesión del agente venció.');
    }
    if (res.statusCode >= 400) {
      throw Exception(json is Map && json['error'] is String ? json['error'] as String : 'El agente no respondió.');
    }
    return json is Map<String, dynamic> ? json : <String, dynamic>{};
  }

  Future<HomeData> load() async {
    final home = await _send('GET', '/api/front/home');
    final agent = await _send('GET', '/api/home');
    final budget = await _send('GET', '/api/front/budget');
    final merchants = await _send('GET', '/api/merchants/pending');
    final savedMerchants = await _send('GET', '/api/merchants');
    final chat = await _send('GET', '/api/front/chat');
    final proposal = home['proposal'];
    return HomeData(
      available: (home['available'] as num?)?.round() ?? 0,
      saved: (home['saved'] as num?)?.round() ?? 0,
      proposal: proposal is Map<String, dynamic> ? Proposal.fromJson(proposal) : null,
      categories: [
        for (final item in (budget['categories'] as List? ?? []))
          if (item is Map<String, dynamic>)
            SpendCategory(name: '${item['name']}', spent: (item['spent'] as num?)?.round() ?? 0, limit: (item['limit'] as num?)?.round() ?? 0),
      ],
      pots: [
        for (final item in (agent['pots'] as List? ?? []))
          if (item is Map<String, dynamic>) Pot(name: '${item['name']}', balance: (item['balance'] as num?)?.round() ?? 0),
      ],
      pending: [
        for (final item in (merchants['merchants'] as List? ?? []))
          if (item is Map<String, dynamic>)
            MerchantPending(
              label: '${item['label'] ?? item['merchant']}',
              suggestion: '${item['suggestion'] ?? ''}',
              movements: _movements(item),
            ),
      ],
      assigned: [
        for (final item in (savedMerchants['assigned'] as List? ?? []))
          if (item is Map<String, dynamic>)
            AssignedMerchant(
              label: () {
                final moves = item['movements'];
                if (moves is List && moves.isNotEmpty && moves.first is Map && moves.first['description'] != null) return '${moves.first['description']}';
                return '${item['merchant']}';
              }(),
              category: '${item['category'] ?? ''}',
              decidedBy: '${item['decided_by'] ?? ''}',
              movements: _movements(item),
            ),
      ],
      activity: [
        for (final item in (home['activities'] as List? ?? []))
          if (item is Map<String, dynamic>) ActivityItem(title: '${item['title'] ?? ''}', detail: '${item['detail'] ?? ''}', time: '${item['time'] ?? ''}'),
      ],
      messages: [
        for (final item in (chat['messages'] as List? ?? []))
          if (item is Map<String, dynamic>) ChatMessage(from: '${item['from'] ?? 'agent'}', text: '${item['text'] ?? ''}'),
      ],
    );
  }

  Future<void> sendChat(String text) => _send('POST', '/api/front/chat', body: {'text': text});

  Future<void> decide(String id, bool approve) => _send('POST', '/api/front/approvals/$id/${approve ? 'approve' : 'reject'}');

  Future<void> categorize(String merchant, String category) => _send('POST', '/api/merchants/categorize', body: {'merchant': merchant, 'category': category});
}
