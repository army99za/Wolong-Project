# Wolong · Team Library 0.1

โหมดสว่างใช้ #111827 สำหรับ Sidebar และข้อความหลัก #FFB61D สำหรับปุ่มหลักและจุดเน้น และ #FFFFFF สำหรับพื้นหน้าจอและพื้นที่เนื้อหา สีสถานะแยกตามความหมาย

โหมดมืดรุ่นทดลองใช้ Sidebar #181818 พื้นหน้าจอ #222222 แผงเนื้อหา #2D2D2D และแถวที่เลือก #3B3B3B โดยใช้ Amber และสีขาวร่วมกับโหมดสว่าง

เว็บไซต์ทดลอง Stage 04 สำหรับทีมออกแบบและพัฒนา ตัวอย่างทำงานในหน่วยความจำและใช้ข้อมูลสมมติเท่านั้น การกดยืนยันไม่มีผลต่อเวลา สิทธิ์ หรือเงินเดือนจริง

## เปิดชุดสำเร็จรูป

แตกไฟล์ Wolong-Preview.zip แล้วเปิด Start.cmd บน Windows ที่มี Node.js หรือใช้ `node serve.cjs` จากโฟลเดอร์ที่แตกไฟล์ เปิด [หน้ารวม](http://127.0.0.1:4180/) ระหว่างเปิดโปรแกรม ถ้าใช้เครื่องบริการภายในให้วางเนื้อหา dist ที่รากของเว็บไซต์เฉพาะที่จำกัดสิทธิ์ทีมและรองรับ .wasm เป็น application/wasm

## สร้างจากซอร์ส

ใช้ Node 22.12+ ในสาย 22, npm 10 และ Flutter stable ที่มีคำสั่ง flutter ใน PATH ทดสอบด้วย Flutter 3.50.4

```sh
npm ci
npm run build
npm run mobile
npm run preview -- --host 127.0.0.1 --port 4180 --strictPort
```

build สร้าง dist ใหม่รวมเว็บ React และ Storybook แล้ว mobile คัดลอก tokens, Kanit และ fixture ไปสร้าง Widgetbook ที่ dist/widgetbook จึงต้องทำตามลำดับ หากแก้เฉพาะเว็บใช้ npm run dev และ npm run storybook แยก terminal ส่วนลิงก์ Widgetbook ใช้บนชุด build รวม

- [Storybook](http://127.0.0.1:4180/storybook/) มี Attendance, Employee picker, Leave approval, Form controls และ Colors & type ปรับ english, dark และ readonly ใน Controls
- [Widgetbook](http://127.0.0.1:4180/widgetbook/#/?path=wolong-hr%2Fattendance) มีตัวอย่าง Flutter สี่รายการ ใช้ปุ่มภาษา ธีม ล็อก และรีเซ็ตเหนือการ์ด
- [ข้อมูลร่วม](docs/attendance-review.example.json) และ [สีและระยะ](design/tokens.json) แก้ที่ต้นทางแล้ว build ทั้งสองฝั่ง
- [React](web/Library.tsx) และ [Flutter](mobile/lib/main.dart) เป็นตัวอย่างอ้างอิง ใช้ Vite เพื่อให้เปิดแยกจากแอป Next.js ได้ ยังไม่ได้เผยแพร่แพ็กเกจ UI สำหรับ production

## ตรวจรับ

เปิดเว็บตามคำสั่งข้างต้น แล้วใช้ Chrome และ `node scripts/smoke.js` จาก terminal ที่สอง ทดสอบกรอง E02 ให้ยอดยืนยันเป็นศูนย์ ปิดการแก้ไขในโหมดอ่านอย่างเดียว ยืนยัน E01 เก็บรายการเลือกนอกตัวกรอง ปิดปุ่มปฏิเสธเมื่อไม่มีเหตุผล เปิด Storybook และบันทึกภาพ Widgetbook ใน .tools เพื่อตรวจด้วยตา

ทดสอบเพิ่มด้วยมือโดยขยาย E01 ดูกะข้ามวัน ทดลองภาษาและธีม ตรวจ E02 ขาดเวลาออกแยกจาก E05 ขาดงาน และกรอกฟอร์มรหัสรูปแบบ E ตามด้วยตัวเลขสองหลัก ตรวจ PR ด้วยข้อมูลสมมติและแนบภาพทั้งสองภาษา การเปลี่ยนกฎจริงต้องให้เจ้าของผลิตภัณฑ์ทบทวนก่อน

