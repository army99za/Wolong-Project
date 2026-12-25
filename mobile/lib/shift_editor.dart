import 'package:flutter/material.dart';

class ShiftEditor extends StatefulWidget {
  final bool english, readOnly;
  final double target;
  const ShiftEditor(
      {super.key,
      required this.english,
      required this.readOnly,
      required this.target});
  @override
  State<ShiftEditor> createState() => _Editor();
}

class _Editor extends State<ShiftEditor> {
  int start = 1320, end = 360;
  bool nextDay = true, saved = false;
  String l(String th, String en) => widget.english ? en : th;
  String clock(int n) =>
      '${(n ~/ 60).toString().padLeft(2, "0")}:${(n % 60).toString().padLeft(2, "0")}';
  Widget timeButton(bool first) {
    final value = first ? start : end;
    return SizedBox(
        height: widget.target,
        child: OutlinedButton(
            onPressed: widget.readOnly
                ? null
                : () async {
                    final picked = await showTimePicker(
                        context: context,
                        initialTime:
                            TimeOfDay(hour: value ~/ 60, minute: value % 60));
                    if (mounted && picked != null && !widget.readOnly)
                      setState(() {
                        final time = picked.hour * 60 + picked.minute;
                        if (first) {
                          start = time;
                        } else {
                          end = time;
                        }
                        saved = false;
                      });
                  },
            child: Text(
                '${first ? l("เริ่ม", "Start") : l("สิ้นสุด", "End")}  ${clock(value)}')));
  }

  @override
  Widget build(BuildContext context) {
    final minutes = end - start + (nextDay ? 1440 : 0);
    final valid = minutes > 0 && minutes <= 1440;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      const SizedBox(height: 16),
      timeButton(true),
      const SizedBox(height: 8),
      timeButton(false),
      CheckboxListTile(
          title: Text(l('สิ้นสุดวันถัดไป', 'Ends next day')),
          value: nextDay,
          onChanged: widget.readOnly
              ? null
              : (v) => setState(() {
                    nextDay = v!;
                    saved = false;
                  })),
      Semantics(
          liveRegion: true,
          child: Text(valid
              ? '${l("ก่อนหักพัก", "Before breaks")} · ${minutes ~/ 60}h ${minutes % 60}m'
              : l('ตัวอย่างรองรับกะยาวกว่า 0 ถึง 24 ชั่วโมง',
                  'Demo supports shifts over 0 and up to 24 hours'))),
      FilledButton(
          onPressed: widget.readOnly || !valid || saved
              ? null
              : () => setState(() => saved = true),
          child: Text(saved
              ? l('บันทึกตัวอย่างแล้ว', 'Sample saved')
              : l('บันทึก', 'Save')))
    ]);
  }
}
