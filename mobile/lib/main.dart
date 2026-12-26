import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:widgetbook/widgetbook.dart';
import 'shift_editor.dart';
import 'demo_pay.dart';

late final Map tokens;
late final List rows;

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  tokens = jsonDecode(await rootBundle.loadString('assets/tokens.json'));
  rows = jsonDecode(await rootBundle.loadString('assets/cases.json'))['rows'];
  runApp(Widgetbook.material(directories: [
    WidgetbookComponent(name: 'Wolong HR', useCases: [
      for (final name in [
        'Attendance',
        'Employee picker',
        'Leave approval',
        'Colors',
        'Shift editor',
        'HR API'
      ])
        WidgetbookUseCase(
            name: name,
            builder: (context) => Gallery(key: ValueKey(name), name: name))
    ])
  ]));
}

Color token(String key) =>
    Color(int.parse(tokens[key].replaceFirst('#', 'ff'), radix: 16));

class Gallery extends StatefulWidget {
  final String name;
  const Gallery({super.key, required this.name});
  @override
  State<Gallery> createState() => _GalleryState();
}

class _GalleryState extends State<Gallery> {
  bool en = false, dark = false, locked = false;
  int revision = 0;
  String result = '', query = '';
  final filter = TextEditingController();
  @override
  void dispose() {
    filter.dispose();
    super.dispose();
  }

  final selected = <String>{};
  String tr(String a, String b) => en ? b : a;
  String status(Map row) => {
        'complete': tr('ครบคู่', 'Complete'),
        'missingOut': tr('ขาดเวลาออก', 'Missing out'),
        'dayOff': tr('วันหยุด', 'Day off'),
        'loading': tr('กำลังโหลด', 'Loading'),
        'absent': tr('ขาดงาน', 'Absent')
      }[row['state']]!;
  Future<void> confirm(String label, String summary) async {
    final ok = await showDialog<bool>(
        context: context,
        builder: (ctx) =>
            AlertDialog(title: Text(label), content: Text(summary), actions: [
              TextButton(
                  onPressed: () => Navigator.pop(ctx),
                  child: Text(tr('ปิด', 'Close'))),
              FilledButton(
                  onPressed: () => Navigator.pop(ctx, true),
                  child: Text(tr('ยืนยัน', 'Confirm')))
            ]));
    if (mounted && ok == true) setState(() => result = label);
  }

  @override
  Widget build(BuildContext context) {
    final picker = widget.name == 'Employee picker';
    final filtered = rows
        .where((r) => r['employee'].toString().toLowerCase().contains(query))
        .toList();
    final eligible =
        filtered.where((r) => r['eligible'] && result.isEmpty).toList();
    return Theme(
        data: ThemeData(
            fontFamily: 'Kanit',
            brightness: dark ? Brightness.dark : Brightness.light,
            colorScheme: dark
                ? ColorScheme.dark(
                    primary: token('amber'),
                    onPrimary: token('darkSidebar'),
                    secondary: token('amber'),
                    onSecondary: token('darkSidebar'),
                    surface: token('darkCanvas'),
                    surfaceContainer: token('darkSurface'),
                    surfaceContainerHigh: token('darkSurface'),
                    surfaceContainerHighest: token('darkSelected'),
                    outlineVariant: token('darkBorder'),
                    onSurfaceVariant: token('darkMuted'),
                    onSurface: token('white'))
                : ColorScheme.fromSeed(seedColor: token('navy')).copyWith(
                    primary: token('navy'),
                    onPrimary: token('white'),
                    secondary: token('amber'),
                    onSecondary: token('navy'),
                    surface: token('white'),
                    onSurface: token('navy')),
            outlinedButtonTheme: OutlinedButtonThemeData(
                style: OutlinedButton.styleFrom(
                    shape: const RoundedRectangleBorder())),
            filledButtonTheme: FilledButtonThemeData(
                style: FilledButton.styleFrom(
                    minimumSize: Size(64, tokens['touchTarget'].toDouble()),
                    backgroundColor: token('amber'),
                    foregroundColor: token(dark ? 'darkSidebar' : 'navy'),
                    shape: const RoundedRectangleBorder()))),
        child: Scaffold(
            body: Center(
                child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 430),
                    child: ListView(
                        padding: EdgeInsets.all(tokens['gap'].toDouble()),
                        children: [
                          Wrap(
                              crossAxisAlignment: WrapCrossAlignment.center,
                              children: [
                                TextButton(
                                    onPressed: () => setState(() => en = !en),
                                    child: Text(en ? 'ไทย' : 'EN')),
                                IconButton(
                                    tooltip: 'Theme',
                                    onPressed: () =>
                                        setState(() => dark = !dark),
                                    icon: const Icon(Icons.contrast)),
                                IconButton(
                                    tooltip: 'Read only',
                                    onPressed: () =>
                                        setState(() => locked = !locked),
                                    icon: Icon(
                                        locked ? Icons.lock : Icons.lock_open)),
                                IconButton(
                                    tooltip: 'Reset',
                                    onPressed: () => setState(() {
                                          filter.clear();
                                          revision++;
                                          selected.clear();
                                          result = '';
                                          query = '';
                                          locked = false;
                                        }),
                                    icon: const Icon(Icons.refresh))
                              ]),
                          Text(widget.name,
                              style: const TextStyle(fontSize: 24)),
                          const Text('DEMO · 10 Aug 2026'),
                          if (widget.name == 'HR API')
                            DemoPay(
                                key: ValueKey(revision), en: en, locked: locked)
                          else if (widget.name == 'Shift editor')
                            ShiftEditor(
                                key: ValueKey(revision),
                                english: en,
                                readOnly: locked,
                                target: tokens['touchTarget'].toDouble())
                          else if (widget.name == 'Colors')
                            for (final k in tokens.keys
                                .where((k) => tokens[k] is String))
                              ListTile(
                                  leading: ColoredBox(
                                      color: token(k),
                                      child:
                                          const SizedBox.square(dimension: 36)),
                                  title: Text('$k   ${tokens[k]}'))
                          else if (widget.name == 'Leave approval') ...[
                            const ListTile(
                                title: Text('LV-001 · E02'),
                                subtitle: Text('11:00–14:00 · 2h')),
                            FilledButton(
                                onPressed: locked || result.isNotEmpty
                                    ? null
                                    : () => confirm(tr('อนุมัติ', 'Approve'),
                                        'LV-001 · E02 · 2h'),
                                child: Text(tr('อนุมัติ', 'Approve')))
                          ] else ...[
                            TextFormField(
                                controller: filter,
                                decoration: InputDecoration(
                                    labelText:
                                        tr('รหัสพนักงาน', 'Employee ID')),
                                onChanged: (v) =>
                                    setState(() => query = v.toLowerCase())),
                            for (final r in filtered)
                              if (picker)
                                CheckboxListTile(
                                    title: Text(r['employee']),
                                    value: selected.contains(r['employee']),
                                    onChanged: locked
                                        ? null
                                        : (v) => setState(() {
                                              result = '';
                                              if (v == true) {
                                                selected.add(r['employee']);
                                              } else {
                                                selected.remove(r['employee']);
                                              }
                                            }))
                              else
                                ExpansionTile(
                                    title: Text(r['employee']),
                                    subtitle: Text(
                                        r['eligible'] && result.isNotEmpty
                                            ? tr('ตรวจแล้ว', 'Verified')
                                            : status(r)),
                                    children: [
                                      if (r['planned'] != null)
                                        const Text(
                                            '10 Aug 22:00 → 11 Aug 06:00 (+1)'),
                                      Text((r['actual'] as List?)
                                              ?.map((x) => x == null
                                                  ? '—'
                                                  : x.substring(11, 16))
                                              .join(' – ') ??
                                          '—')
                                    ]),
                            if (filtered.isEmpty)
                              Text(tr('ไม่พบข้อมูล', 'No results')),
                            if (!picker)
                              Text(
                                  '${tr("ข้าม", "Skipped")} ${filtered.length - eligible.length}'),
                            FilledButton(
                                onPressed: locked ||
                                        (picker
                                            ? selected.isEmpty
                                            : eligible.isEmpty)
                                    ? null
                                    : () => confirm(
                                        picker
                                            ? tr('เลือก', 'Select')
                                            : tr('ยืนยันเวลา', 'Verify'),
                                        picker
                                            ? selected.join(', ')
                                            : filtered
                                                .map((r) =>
                                                    '${r["employee"]} · ${status(r)}')
                                                .join('\n')),
                                child: Text(
                                    '${picker ? tr("เลือก", "Select") : tr("ยืนยันเวลา", "Verify")} (${picker ? selected.length : eligible.length})'))
                          ],
                          if (result.isNotEmpty) Text('✓ $result')
                        ])))));
  }
}
