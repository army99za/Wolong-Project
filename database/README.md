# Wolong 0.3 · SQL Server Data Dictionary

[สคริปต์ทบทวน](schema.sql) ครอบคลุม 29 ตาราง ร่างนี้ตรวจความถูกต้องทางไวยากรณ์แยกจากการทดสอบฐานจริง ใช้ในฐานว่างสำหรับทดสอบเท่านั้น สคริปต์ย้อนรายการเมื่อจบ ไม่ใช่ migration เพื่อใช้งานจริง

ทุกตารางมี Id BIGINT IDENTITY เป็น PK, PublicId UNIQUEIDENTIFIER ไม่ซ้ำสำหรับอ้างอิงภายนอก, CreatedAt DATETIMEOFFSET(3) และ VersionStamp ROWVERSION สำหรับตรวจการแก้ไขพร้อมกัน คอลัมน์ที่มี ? ยอมรับ NULL แถวระดับบริษัทมี TenantId และ CompanyId ชนิด BIGINT เสมอ FK ไปยังแถวระดับเดียวกันใช้สองค่านี้ประกอบ Id ปลายทาง

| ตาราง | ขอบเขต | คอลัมน์เฉพาะ | ความสัมพันธ์เพิ่มเติม |
|---|---|---|---|
| Tenant | ระบบ | Code nvarchar(40), Title nvarchar(160) | — |
| Company | Tenant | Code nvarchar(40), Title nvarchar(160), ZoneId nvarchar(80) | — |
| Account | Tenant | NormalizedUsername nvarchar(120), Enabled bit | — |
| Person | Tenant | DisplayName nvarchar(200) | — |
| Entitlement | Tenant | ModuleCode varchar(40), Enabled bit, EffectiveFrom date, EndsOn date? | — |
| Membership | บริษัท | Enabled bit, ExpiresAt datetimeoffset(3)? | AccountId → Account |
| OrgUnit | บริษัท | Code nvarchar(40), Title nvarchar(160) | ParentId → OrgUnit? |
| RoleGrant | บริษัท | RoleCode varchar(32), ActionCode varchar(48), ScopeType varchar(16), ValidFrom datetimeoffset(3), ValidTo datetimeoffset(3)? | MembershipId → Membership, UnitId → OrgUnit? |
| Employee | บริษัท | Code nvarchar(40), DeletedAt datetimeoffset(3)? | PersonId → Person, MembershipId → Membership? |
| Employment | บริษัท | StartDate date, EndDate date? | EmployeeId → Employee |
| Assignment | บริษัท | StartDate date, EndDate date?, PositionCode nvarchar(60), IsPrimary bit | EmploymentId → Employment, UnitId → OrgUnit, ManagerId → Employment? |
| Shift | บริษัท | WorkDate date, StartAt datetimeoffset(3), EndAt datetimeoffset(3), ZoneId nvarchar(80) | EmploymentId → Employment |
| TimeEvent | บริษัท | DeviceCode nvarchar(64), SourceEventId nvarchar(100), RawCode nvarchar(60), RawAt datetimeoffset(3) | EmploymentId → Employment? |
| DefinitionVersion | บริษัท | Kind varchar(32), Code nvarchar(60), VersionNo int, Body nvarchar(max) | — |
| ProfileValue | บริษัท | Payload nvarchar(max) | EmployeeId → Employee, DefinitionId → DefinitionVersion |
| Request | บริษัท | DocumentNo nvarchar(60), Kind varchar(32), State varchar(16), Payload nvarchar(max), DueAt datetimeoffset(3)? | EmploymentId → Employment, CreatorId → Membership, WorkflowId → DefinitionVersion |
| Decision | บริษัท | RoundNo int, StepNo int, Outcome varchar(16), Reason nvarchar(500)?, CreatorId bigint | RequestId → Request, ActorId → Membership, DelegatedForId → Membership? |
| LeaveEntry | บริษัท | MinutesDelta int, EntryKind varchar(16) | EmploymentId → Employment, RequestId → Request? |
| PayRun | บริษัท | PeriodStart date, PeriodEnd date, GroupCode nvarchar(50), ClosedRevisionId bigint? | — |
| Revision | บริษัท | RevisionNo int, State varchar(16), SourceVersion nvarchar(80) | PayRunId → PayRun, PreparedBy → Membership, ApprovedBy → Membership?, FormulaId → DefinitionVersion |
| InputSnapshot | บริษัท | Payload nvarchar(max) | RevisionId → Revision, EmploymentId → Employment |
| Result | บริษัท | Gross decimal(19,4), Deductions decimal(19,4), Net AS (Gross-Deductions) PERSISTED | RevisionId → Revision, EmploymentId → Employment |
| Payslip | บริษัท | PrivateObjectId uniqueidentifier, PublishedAt datetimeoffset(3)? | ResultId → Result |
| Wallet | Tenant | Currency char(3), CompanyId bigint? | — |
| UsageEvent | บริษัท | SourceKind varchar(32), SourceId uniqueidentifier, EventKind varchar(32), Units decimal(19,4), PriceVersion int | WalletId → Wallet |
| LedgerEntry | บริษัท | Amount decimal(19,4), EntryKind varchar(20) | UsageId → UsageEvent, ReversalOf → LedgerEntry? |
| Command | บริษัท | ClientCommandId uniqueidentifier, Operation varchar(50), ResultRef uniqueidentifier? | ActorId → Membership |
| Outbox | บริษัท | Topic varchar(60), Payload nvarchar(max), Attempt int, NextAttemptAt datetimeoffset(3), SentAt datetimeoffset(3)? | CommandId → Command |
| Audit | บริษัท | RequestId uniqueidentifier, ActionCode varchar(50), ObjectRef uniqueidentifier? | ActorId → Membership? |

## ข้อจำกัดและจุดตรวจ

- ตรวจชื่อผู้ใช้ด้วย TenantId และ NormalizedUsername แยกข้อมูลบุคลากรกับบัญชี สมาชิกที่ไม่มี Employee และ Employee ไม่มีบัญชีทำได้
- ตรวจช่วงการจ้างและการมอบหมายแบบรวมต้นไม่รวมปลาย ใช้ transaction และล็อกต่อ EmploymentId ป้องกันตำแหน่งหลักซ้อนกัน ตรวจวงจร OrgUnit หลายระดับในบริการ
- Approval ตัวอย่างเป็นหนึ่งผลต่อขั้นต่อรอบ กรณีหลายคนลงคะแนนต้องออกแบบ Decision ย่อยเพิ่ม ให้ตรวจผู้แทนและวันหมดอายุแยกด้วย
- เงินใช้ decimal(19,4) เป็นชนิดเสนอ ไม่กำหนดกฎปัดเศษจริง การปิดงวดต้องตรวจ revision ที่อนุมัติและล็อกผลรวม ภายใต้ transaction เดียว ห้ามแก้ข้อมูลย้อนหลังในรุ่นปิด
- ตรวจ Wallet ว่าเป็นของบริษัทต้นทางหรือส่วนกลางในบริการ ตรวจความถูกต้องรายการอ้างอิงและยอดคืนก่อนเขียน Ledger ห้ามข้ามบริษัท ใช้รายการปรับยอดแทนการเขียนทับ
- ทดสอบก่อนใช้งานจริงตาม [Stage 06](../docs/stage06-data.md) โดยเฉพาะ FK ข้ามบริษัท การเขียนพร้อมกัน แผนการใช้ดัชนี และการกู้คืน ยังไม่ใช่ schema ของ Sales, OMS หรือ WMS
