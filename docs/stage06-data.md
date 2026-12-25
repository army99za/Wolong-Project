# Stage 06 · แบบจำลองข้อมูล HR Standalone รุ่นทบทวน

[ขอบเขตบริการ](stage05-architecture.md) · แบบเชิงตรรกะสำหรับออกแบบ SQL Server ยังไม่ได้สร้างฐานจริง

## ความสัมพันธ์หลัก

```mermaid
erDiagram
 TENANT ||--o{ COMPANY : includes
 TENANT ||--o{ ACCOUNT : identifies
 ACCOUNT ||--o{ MEMBERSHIP : joins
 COMPANY ||--o{ MEMBERSHIP : admits
 MEMBERSHIP ||--o{ ROLE_GRANT : receives
 TENANT ||--o{ PERSON : owns
 PERSON ||--o{ EMPLOYEE : represents
 COMPANY ||--o{ EMPLOYEE : employs
 MEMBERSHIP o|--o| EMPLOYEE : links
 EMPLOYEE ||--o{ EMPLOYMENT : contracts
 EMPLOYMENT ||--o{ ASSIGNMENT : places
 EMPLOYMENT ||--o{ SHIFT : schedules
 EMPLOYMENT o|--o{ TIME_EVENT : matches
 EMPLOYMENT ||--o{ REQUEST : submits
 REQUEST ||--o{ DECISION : records
 COMPANY ||--o{ PAY_RUN : groups
 PAY_RUN ||--o{ REVISION : versions
 REVISION ||--o{ RESULT : contains
 EMPLOYMENT ||--o{ RESULT : earns
 RESULT ||--o| PAYSLIP : publishes
 TENANT ||--o{ WALLET : funds
 WALLET ||--o{ LEDGER_ENTRY : records
 USAGE_EVENT ||--o{ LEDGER_ENTRY : settles
```

## พจนานุกรมระดับออกแบบ

เสนอ BIGINT เป็นคีย์ภายในและ UUID สำหรับอ้างอิงภายนอก รหัสบริษัทและพนักงานเป็น NVARCHAR แยกจากชื่อแสดงผล ทุกแถวระดับบริษัทมี TenantId, CompanyId เสมอ ใช้ unique key (TenantId, CompanyId, Id) ทางฝั่งแม่และ FK ครบชุดทางฝั่งลูก ป้องกันการผูกข้ามบริษัทแม้โปรแกรมส่ง Id ผิด การอ่านยังต้องตรวจสิทธิ์ทุกครั้ง

| ตาราง | ข้อมูลและดัชนีสำคัญ | การรักษาความถูกต้อง |
|---|---|---|
| Tenant / Company | TenantCode ไม่ซ้ำทั้งระบบ, CompanyCode ไม่ซ้ำต่อ Tenant | เปลี่ยนชื่อแสดงผลไม่เปลี่ยน Login |
| Account / Membership | NormalizedUsername ไม่ซ้ำต่อ Tenant, AccountId ไม่ซ้ำในบริษัทเดียวกัน | อ้างบัญชีด้วย TenantId และ AccountId ตรวจสถานะและวันหมดอายุ |
| RoleGrant | MembershipId, Action, ScopeType, ScopeId, ValidFrom, ValidTo | ประเมินการกระทำกับขอบเขตของสิทธิ์เดียวกัน |
| Person / Employee | PersonId ระดับ Tenant, EmployeeCode ไม่ซ้ำต่อบริษัท, MembershipId เป็นค่าว่างได้ | มีพนักงานโดยไม่มีบัญชีได้ แยกข้อมูล HR เพิ่มเติมออกจากทะเบียนขั้นต่ำ จำกัดการเชื่อมบุคคลข้ามบริษัทตามสิทธิ์ |
| Employment / Assignment | EmployeeId, StartDate, EndDate, UnitId, PositionId, ManagerId, IsPrimary | ช่วงเวลาแบบรวมวันเริ่มและไม่รวมปลาย ตรวจช่วงตำแหน่งหลักไม่ซ้อนภายใต้ล็อกเดียวกันขณะเขียน เก็บประวัติเมื่อย้าย |
| Shift / TimeEvent | WorkDate, StartAt, EndAt, ZoneId, DeviceId, SourceEventId, RawAt | เก็บเวลาแบบ datetimeoffset พร้อมเขตเวลา ตรวจซ้ำตามบริษัท เครื่อง และรหัสต้นทาง เก็บกรณีจับคู่ไม่ได้ไว้ตรวจ |
| Request / Decision | DocumentNo, Kind, EmploymentId, WorkflowVersionId, Status, RowVersion, DecidedBy, DelegatedFor, Reason | ป้องกันชนด้วย rowversion บันทึกคำตัดสินต่อขั้นและรอบ ไม่อนุมัติแทนตนเอง |
| PayRun / Revision | Period, PayGroup, RevisionNo, InputVersion, FormulaVersion, ClosedRevisionId | เลขรุ่นไม่ซ้ำในงวด ผูก ClosedRevision กับงวดเดิมเท่านั้น ล็อกเมื่อปิด |
| Result / Payslip | RevisionId, EmploymentId, Gross, Deduction, Net, FileRef | หนึ่งผลต่อการจ้างต่อรุ่น เก็บเงินแบบ decimal ตามระดับความละเอียดรอยืนยัน D04 ตรวจเจ้าของไฟล์ก่อนอ่าน |
| Wallet / UsageEvent / LedgerEntry | WalletId, SourceType, SourceId, EventKind, PriceVersion, AppliedAmount, ReversalOf | เก็บบัญชีแยกประเภทแบบเพิ่มรายการ คืนด้วยรายการอ้างอิงเดิม มีคีย์ป้องกันการตัดและคืนซ้ำ แยก Wallet กลางจากรายบริษัท |
| Command / Outbox / Audit | Actor, Scope, CommandId, EventId, Attempt, NextAttemptAt, RequestId | ดัชนีงานค้างตามสถานะและเวลาลองครั้งถัดไป เก็บผลการทำงานโดยไม่ใส่ข้อมูลลับ |

## ตรวจรับก่อนทำ Migration

- สร้าง A และ B ด้วย E01 เหมือนกันใน Tenant เดียวกัน ให้สร้างได้ แต่สร้าง E01 ซ้ำใน A ไม่ได้ ลองผูก Assignment ของ A กับการจ้าง B ต้องล้มเหลวที่ FK
- ตรวจบัญชีไม่มีพนักงานและพนักงานไม่มีบัญชี การเปิดปิดโมดูลไม่ลบ Membership ทดสอบบุคคลออกแล้วกลับเข้าทำงานใหม่ ประวัติงวดเดิมไม่เปลี่ยน
- ส่งสองคำสั่งสร้างตำแหน่งหลักซ้อนพร้อมกัน ให้สำเร็จเพียงหนึ่งครั้ง ตรวจกรณีวันสิ้นสุดเท่ากับวันเริ่มรายการใหม่
- ตรวจการคำนวณซ้ำตาม AT15–17 เก็บรุ่นที่ยอด 29,200 และรุ่น 29,400 ออกสลิปจากรุ่นปิดเท่านั้น ลองเปลี่ยนสูตรหลังปิดและตรวจยอดเดิม
- ทดสอบการส่งซ้ำหลังหมดเวลาและการคืนข้ามรอบโดยดึงรายการ ledger เทียบยอดคงเหลือ ปิดงานค้างและตรวจ Outbox ซ้ำหลัง Worker เริ่มใหม่

ก่อนสร้าง DDL ให้ทวน D01–D06, กติกาการใช้รหัสซ้ำหลัง Soft Delete, อายุข้อมูล, การปัดเศษ และความสามารถของ SQL Server ที่ติดตั้งจริง เริ่ม migration ในฐานทดสอบแยกและพิสูจน์การกู้คืนก่อนใช้จริง
