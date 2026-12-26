import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

class DemoPay extends StatefulWidget {
  final bool en, locked;
  const DemoPay({super.key, required this.en, required this.locked});
  @override
  State<DemoPay> createState() => _Pay();
}

class _Pay extends State<DemoPay> {
  String session = '', role = 'HR', error = '';
  Map? state;
  bool busy = false;
  int counter = 0;
  String l(String th, String en) => widget.en ? en : th;
  Future<void> run(String action) async {
    if (busy) return;
    setState(() {
      busy = true;
      error = '';
    });
    try {
      final root = Uri.parse(const String.fromEnvironment('WOLONG_API',
          defaultValue: 'http://127.0.0.1:4181'));
      final url = root.resolve('/api/v1/');
      final headers = {'Content-Type': 'application/json', 'X-Demo-Role': role};
      if (session.isEmpty) {
        final response = await http
            .post(url.resolve('sessions'),
                headers: headers,
                body: jsonEncode(
                    {'username': 'demo@wolong', 'simulateEmail': true}))
            .timeout(const Duration(seconds: 8));
        if (response.statusCode != 200) throw Exception('Demo session');
        session = jsonDecode(response.body)['session'];
      }
      headers['X-Demo-Session'] = session;
      final target = url.resolve('companies/A/');
      final response = await (action == 'load'
              ? http.get(target.resolve('workspace'), headers: headers)
              : http.post(target.resolve('commands'),
                  headers: headers,
                  body: jsonEncode({
                    'commandId': 'm-${++counter}',
                    'version': state!['version'],
                    'action': action,
                    'note': ''
                  })))
          .timeout(const Duration(seconds: 8));
      final data = jsonDecode(utf8.decode(response.bodyBytes));
      if (response.statusCode != 200) {
        if (response.statusCode == 401) {
          session = '';
          state = null;
        }
        throw Exception(data['error']);
      }
      state = data;
    } catch (e) {
      error = e.toString();
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final pay = state?['pay'], req = state?['request'];
    final pending = req?['status'] == 'pending';
    final closed = pay?['status'] == 'closed';
    final reviewer = role == 'Reviewer';
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Text(l('ข้อมูลจำลอง · บริษัท A · เซสชันแยก',
          'Mock API · Company A · Separate session')),
      FilledButton(
          onPressed: busy ? null : () => run('load'),
          child: Text(busy
              ? '…'
              : state == null
                  ? l('เริ่มทดสอบ API', 'Start API demo')
                  : l('โหลดใหม่', 'Reload'))),
      if (error.isNotEmpty) Text(error),
      if (state != null) ...[
        SwitchListTile(
            title: Text(role),
            value: reviewer,
            onChanged: busy
                ? null
                : (b) {
                    setState(() => role = b ? 'Reviewer' : 'HR');
                    run('load');
                  }),
        Text('E02 · ${pay['hours']}h · ${req['status']}'),
        Text('฿${pay['total']} · ${pay['status']}',
            style: const TextStyle(fontSize: 24)),
        if (!closed && !widget.locked) ...[
          if (!reviewer && req['status'] == 'draft')
            FilledButton(
                onPressed: busy ? null : () => run('submit'),
                child: Text(l('ขอแก้เป็น 82 ชั่วโมง', 'Submit 82h'))),
          if (reviewer && pending)
            FilledButton(
                onPressed: busy ? null : () => run('approve'),
                child: Text(l('อนุมัติเวลา', 'Approve time'))),
          if (!pending && !reviewer && pay['status'] == 'draft')
            FilledButton(
                onPressed: busy ? null : () => run('calculate'),
                child: Text(l('คำนวณ', 'Calculate'))),
          if (!pending &&
              reviewer &&
              ['review', 'approved'].contains(pay['status']))
            FilledButton(
                onPressed: busy
                    ? null
                    : () =>
                        run(pay['status'] == 'review' ? 'authorize' : 'close'),
                child: Text(pay['status'] == 'review'
                    ? l('อนุมัติงวด', 'Authorize')
                    : l('ปิดงวด', 'Close run')))
        ],
        if (closed)
          Text('E02 · ${l("สลิป", "Payslip")} ฿${state!['slip']['net']}')
      ]
    ]);
  }
}
