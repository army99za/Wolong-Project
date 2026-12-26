-- Wolong 0.3 design review only. Run only in a new disposable database.
-- SQL Server 2016+ / compatibility level 130+. This script rolls back on success.
SET XACT_ABORT ON;
BEGIN TRANSACTION;

CREATE TABLE dbo.[Tenant] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    Code nvarchar(40) NOT NULL,
    Title nvarchar(160) NOT NULL,
    UNIQUE(Code)
);

CREATE TABLE dbo.[Company] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    Code nvarchar(40) NOT NULL,
    Title nvarchar(160) NOT NULL,
    ZoneId nvarchar(80) NOT NULL,
    UNIQUE(TenantId,Id),
    UNIQUE(TenantId,Code)
);

CREATE TABLE dbo.[Account] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    NormalizedUsername nvarchar(120) NOT NULL,
    Enabled bit NOT NULL,
    UNIQUE(TenantId,Id),
    UNIQUE(TenantId,NormalizedUsername)
);

CREATE TABLE dbo.[Person] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    DisplayName nvarchar(200) NOT NULL,
    UNIQUE(TenantId,Id)
);

CREATE TABLE dbo.[Entitlement] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    ModuleCode varchar(40) NOT NULL,
    Enabled bit NOT NULL,
    EffectiveFrom date NOT NULL,
    EndsOn date NULL,
    UNIQUE(TenantId,Id),
    UNIQUE(TenantId,ModuleCode,EffectiveFrom),
    CHECK(EndsOn IS NULL OR EndsOn>EffectiveFrom)
);

CREATE TABLE dbo.[Membership] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    Enabled bit NOT NULL,
    ExpiresAt datetimeoffset(3) NULL,
    AccountId bigint NOT NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,AccountId) REFERENCES dbo.[Account](TenantId,Id),
    UNIQUE(TenantId,CompanyId,AccountId)
);

CREATE TABLE dbo.[OrgUnit] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    Code nvarchar(40) NOT NULL,
    Title nvarchar(160) NOT NULL,
    ParentId bigint NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,ParentId) REFERENCES dbo.[OrgUnit](TenantId,CompanyId,Id),
    CHECK(ParentId<>Id),
    UNIQUE(TenantId,CompanyId,Code)
);
CREATE INDEX IX_OrgUnit_1 ON dbo.[OrgUnit](TenantId,CompanyId,ParentId);

CREATE TABLE dbo.[RoleGrant] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    RoleCode varchar(32) NOT NULL,
    ActionCode varchar(48) NOT NULL,
    ScopeType varchar(16) NOT NULL,
    ValidFrom datetimeoffset(3) NOT NULL,
    ValidTo datetimeoffset(3) NULL,
    MembershipId bigint NOT NULL,
    UnitId bigint NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,MembershipId) REFERENCES dbo.[Membership](TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId,UnitId) REFERENCES dbo.[OrgUnit](TenantId,CompanyId,Id),
    CHECK(ValidTo IS NULL OR ValidTo>ValidFrom),
    CHECK((ScopeType='UNIT' AND UnitId IS NOT NULL) OR (ScopeType IN ('SELF','COMPANY') AND UnitId IS NULL))
);
CREATE INDEX IX_RoleGrant_1 ON dbo.[RoleGrant](TenantId,CompanyId,MembershipId,ActionCode,ValidFrom);

CREATE TABLE dbo.[Employee] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    Code nvarchar(40) NOT NULL,
    DeletedAt datetimeoffset(3) NULL,
    PersonId bigint NOT NULL,
    MembershipId bigint NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,PersonId) REFERENCES dbo.[Person](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,MembershipId) REFERENCES dbo.[Membership](TenantId,CompanyId,Id),
    UNIQUE(TenantId,CompanyId,Code)
);
CREATE INDEX IX_Employee_1 ON dbo.[Employee](TenantId,CompanyId,PersonId);

CREATE TABLE dbo.[Employment] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    StartDate date NOT NULL,
    EndDate date NULL,
    EmployeeId bigint NOT NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,EmployeeId) REFERENCES dbo.[Employee](TenantId,CompanyId,Id),
    CHECK(EndDate IS NULL OR EndDate>StartDate)
);
CREATE INDEX IX_Employment_1 ON dbo.[Employment](TenantId,CompanyId,EmployeeId,StartDate);

CREATE TABLE dbo.[Assignment] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    StartDate date NOT NULL,
    EndDate date NULL,
    PositionCode nvarchar(60) NOT NULL,
    IsPrimary bit NOT NULL,
    EmploymentId bigint NOT NULL,
    UnitId bigint NOT NULL,
    ManagerId bigint NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,EmploymentId) REFERENCES dbo.[Employment](TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId,UnitId) REFERENCES dbo.[OrgUnit](TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId,ManagerId) REFERENCES dbo.[Employment](TenantId,CompanyId,Id),
    CHECK(EndDate IS NULL OR EndDate>StartDate),
    CHECK(ManagerId<>EmploymentId)
);
CREATE INDEX IX_Assignment_1 ON dbo.[Assignment](TenantId,CompanyId,EmploymentId,IsPrimary,StartDate);
CREATE INDEX IX_Assignment_2 ON dbo.[Assignment](TenantId,CompanyId,UnitId,StartDate);

CREATE TABLE dbo.[Shift] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    WorkDate date NOT NULL,
    StartAt datetimeoffset(3) NOT NULL,
    EndAt datetimeoffset(3) NOT NULL,
    ZoneId nvarchar(80) NOT NULL,
    EmploymentId bigint NOT NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,EmploymentId) REFERENCES dbo.[Employment](TenantId,CompanyId,Id),
    CHECK(EndAt>StartAt)
);
CREATE INDEX IX_Shift_1 ON dbo.[Shift](TenantId,CompanyId,EmploymentId,WorkDate);

CREATE TABLE dbo.[TimeEvent] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    DeviceCode nvarchar(64) NOT NULL,
    SourceEventId nvarchar(100) NOT NULL,
    RawCode nvarchar(60) NOT NULL,
    RawAt datetimeoffset(3) NOT NULL,
    EmploymentId bigint NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,EmploymentId) REFERENCES dbo.[Employment](TenantId,CompanyId,Id),
    UNIQUE(TenantId,CompanyId,DeviceCode,SourceEventId)
);
CREATE INDEX IX_TimeEvent_1 ON dbo.[TimeEvent](TenantId,CompanyId,EmploymentId,RawAt);

CREATE TABLE dbo.[DefinitionVersion] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    Kind varchar(32) NOT NULL,
    Code nvarchar(60) NOT NULL,
    VersionNo int NOT NULL,
    Body nvarchar(max) NOT NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    CHECK(VersionNo>0 AND ISJSON(Body)=1),
    UNIQUE(TenantId,CompanyId,Kind,Code,VersionNo)
);

CREATE TABLE dbo.[ProfileValue] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    Payload nvarchar(max) NOT NULL,
    EmployeeId bigint NOT NULL,
    DefinitionId bigint NOT NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,EmployeeId) REFERENCES dbo.[Employee](TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId,DefinitionId) REFERENCES dbo.[DefinitionVersion](TenantId,CompanyId,Id),
    CHECK(ISJSON(Payload)=1),
    UNIQUE(TenantId,CompanyId,EmployeeId,DefinitionId)
);

CREATE TABLE dbo.[Request] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    DocumentNo nvarchar(60) NOT NULL,
    Kind varchar(32) NOT NULL,
    State varchar(16) NOT NULL,
    Payload nvarchar(max) NOT NULL,
    DueAt datetimeoffset(3) NULL,
    EmploymentId bigint NOT NULL,
    CreatorId bigint NOT NULL,
    WorkflowId bigint NOT NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,EmploymentId) REFERENCES dbo.[Employment](TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId,CreatorId) REFERENCES dbo.[Membership](TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId,WorkflowId) REFERENCES dbo.[DefinitionVersion](TenantId,CompanyId,Id),
    CHECK(State IN ('draft','pending','approved','rejected')),
    CHECK(ISJSON(Payload)=1),
    UNIQUE(TenantId,CompanyId,DocumentNo),
    UNIQUE(TenantId,CompanyId,Id,CreatorId)
);
CREATE INDEX IX_Request_1 ON dbo.[Request](TenantId,CompanyId,State,DueAt);

CREATE TABLE dbo.[Decision] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    RoundNo int NOT NULL,
    StepNo int NOT NULL,
    Outcome varchar(16) NOT NULL,
    Reason nvarchar(500) NULL,
    CreatorId bigint NOT NULL,
    RequestId bigint NOT NULL,
    ActorId bigint NOT NULL,
    DelegatedForId bigint NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,RequestId) REFERENCES dbo.[Request](TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId,ActorId) REFERENCES dbo.[Membership](TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId,DelegatedForId) REFERENCES dbo.[Membership](TenantId,CompanyId,Id),
    CHECK(ActorId<>CreatorId),
    CHECK(Outcome IN ('approved','rejected')),
    CHECK(StepNo>0 AND RoundNo>0),
    UNIQUE(TenantId,CompanyId,RequestId,RoundNo,StepNo),
    FOREIGN KEY(TenantId,CompanyId,RequestId,CreatorId) REFERENCES dbo.[Request](TenantId,CompanyId,Id,CreatorId)
);

CREATE TABLE dbo.[LeaveEntry] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    MinutesDelta int NOT NULL,
    EntryKind varchar(16) NOT NULL,
    EmploymentId bigint NOT NULL,
    RequestId bigint NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,EmploymentId) REFERENCES dbo.[Employment](TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId,RequestId) REFERENCES dbo.[Request](TenantId,CompanyId,Id),
    CHECK(MinutesDelta<>0)
);
CREATE INDEX IX_LeaveEntry_1 ON dbo.[LeaveEntry](TenantId,CompanyId,EmploymentId,CreatedAt);

CREATE TABLE dbo.[PayRun] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    PeriodStart date NOT NULL,
    PeriodEnd date NOT NULL,
    GroupCode nvarchar(50) NOT NULL,
    ClosedRevisionId bigint NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    CHECK(PeriodEnd>PeriodStart),
    UNIQUE(TenantId,CompanyId,GroupCode,PeriodStart,PeriodEnd)
);

CREATE TABLE dbo.[Revision] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    RevisionNo int NOT NULL,
    State varchar(16) NOT NULL,
    SourceVersion nvarchar(80) NOT NULL,
    PayRunId bigint NOT NULL,
    PreparedBy bigint NOT NULL,
    ApprovedBy bigint NULL,
    FormulaId bigint NOT NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,PayRunId) REFERENCES dbo.[PayRun](TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId,PreparedBy) REFERENCES dbo.[Membership](TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId,ApprovedBy) REFERENCES dbo.[Membership](TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId,FormulaId) REFERENCES dbo.[DefinitionVersion](TenantId,CompanyId,Id),
    CHECK(RevisionNo>0),
    CHECK(ApprovedBy<>PreparedBy),
    CHECK(State IN ('draft','review','approved','closed','stale')),
    CHECK(State NOT IN ('approved','closed') OR ApprovedBy IS NOT NULL),
    UNIQUE(TenantId,CompanyId,PayRunId,RevisionNo),
    UNIQUE(TenantId,CompanyId,PayRunId,Id)
);

CREATE TABLE dbo.[InputSnapshot] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    Payload nvarchar(max) NOT NULL,
    RevisionId bigint NOT NULL,
    EmploymentId bigint NOT NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,RevisionId) REFERENCES dbo.[Revision](TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId,EmploymentId) REFERENCES dbo.[Employment](TenantId,CompanyId,Id),
    CHECK(ISJSON(Payload)=1),
    UNIQUE(TenantId,CompanyId,RevisionId,EmploymentId)
);

CREATE TABLE dbo.[Result] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    Gross decimal(19,4) NOT NULL,
    Deductions decimal(19,4) NOT NULL,
    Net AS (Gross-Deductions) PERSISTED,
    RevisionId bigint NOT NULL,
    EmploymentId bigint NOT NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,RevisionId) REFERENCES dbo.[Revision](TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId,EmploymentId) REFERENCES dbo.[Employment](TenantId,CompanyId,Id),
    UNIQUE(TenantId,CompanyId,RevisionId,EmploymentId),
    FOREIGN KEY(TenantId,CompanyId,RevisionId,EmploymentId) REFERENCES dbo.[InputSnapshot](TenantId,CompanyId,RevisionId,EmploymentId)
);

CREATE TABLE dbo.[Payslip] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    PrivateObjectId uniqueidentifier NOT NULL,
    PublishedAt datetimeoffset(3) NULL,
    ResultId bigint NOT NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,ResultId) REFERENCES dbo.[Result](TenantId,CompanyId,Id),
    UNIQUE(TenantId,CompanyId,ResultId)
);

CREATE TABLE dbo.[Wallet] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    Currency char(3) NOT NULL,
    CompanyId bigint NULL,
    UNIQUE(TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    UNIQUE(TenantId,CompanyId,Currency)
);

CREATE TABLE dbo.[UsageEvent] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    SourceKind varchar(32) NOT NULL,
    SourceId uniqueidentifier NOT NULL,
    EventKind varchar(32) NOT NULL,
    Units decimal(19,4) NOT NULL,
    PriceVersion int NOT NULL,
    WalletId bigint NOT NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,WalletId) REFERENCES dbo.[Wallet](TenantId,Id),
    UNIQUE(TenantId,CompanyId,SourceKind,SourceId,EventKind),
    CHECK(Units>=0)
);

CREATE TABLE dbo.[LedgerEntry] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    Amount decimal(19,4) NOT NULL,
    EntryKind varchar(20) NOT NULL,
    UsageId bigint NOT NULL,
    ReversalOf bigint NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,UsageId) REFERENCES dbo.[UsageEvent](TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId,ReversalOf) REFERENCES dbo.[LedgerEntry](TenantId,CompanyId,Id),
    CHECK(Amount<>0 AND (ReversalOf IS NULL OR ReversalOf<>Id)),
    UNIQUE(TenantId,CompanyId,UsageId,EntryKind)
);

CREATE TABLE dbo.[Command] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    ClientCommandId uniqueidentifier NOT NULL,
    Operation varchar(50) NOT NULL,
    ResultRef uniqueidentifier NULL,
    ActorId bigint NOT NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,ActorId) REFERENCES dbo.[Membership](TenantId,CompanyId,Id),
    UNIQUE(TenantId,CompanyId,ActorId,Operation,ClientCommandId)
);

CREATE TABLE dbo.[Outbox] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    Topic varchar(60) NOT NULL,
    Payload nvarchar(max) NOT NULL,
    Attempt int NOT NULL,
    NextAttemptAt datetimeoffset(3) NOT NULL,
    SentAt datetimeoffset(3) NULL,
    CommandId bigint NOT NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,CommandId) REFERENCES dbo.[Command](TenantId,CompanyId,Id),
    CHECK(Attempt>=0 AND ISJSON(Payload)=1)
);
CREATE INDEX IX_Outbox_1 ON dbo.[Outbox](TenantId,CompanyId,SentAt,NextAttemptAt);

CREATE TABLE dbo.[Audit] (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PublicId uniqueidentifier NOT NULL DEFAULT NEWID() UNIQUE,
    CreatedAt datetimeoffset(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    VersionStamp rowversion NOT NULL,
    TenantId bigint NOT NULL REFERENCES dbo.[Tenant](Id),
    CompanyId bigint NOT NULL,
    RequestId uniqueidentifier NOT NULL,
    ActionCode varchar(50) NOT NULL,
    ObjectRef uniqueidentifier NULL,
    ActorId bigint NULL,
    UNIQUE(TenantId,CompanyId,Id),
    FOREIGN KEY(TenantId,CompanyId) REFERENCES dbo.[Company](TenantId,Id),
    FOREIGN KEY(TenantId,CompanyId,ActorId) REFERENCES dbo.[Membership](TenantId,CompanyId,Id)
);
CREATE INDEX IX_Audit_1 ON dbo.[Audit](TenantId,CompanyId,RequestId);
CREATE INDEX IX_Audit_2 ON dbo.[Audit](TenantId,CompanyId,CreatedAt);

ALTER TABLE dbo.PayRun ADD CONSTRAINT FK_ClosedRevision
FOREIGN KEY(TenantId,CompanyId,Id,ClosedRevisionId)
REFERENCES dbo.Revision(TenantId,CompanyId,PayRunId,Id);
CREATE UNIQUE INDEX UX_EmployeeMember ON dbo.Employee(TenantId,CompanyId,MembershipId) WHERE MembershipId IS NOT NULL;
CREATE UNIQUE INDEX UX_Reversal ON dbo.LedgerEntry(TenantId,CompanyId,ReversalOf) WHERE ReversalOf IS NOT NULL;
CREATE UNIQUE INDEX UX_LeaveEffect ON dbo.LeaveEntry(TenantId,CompanyId,RequestId,EntryKind) WHERE RequestId IS NOT NULL;
CREATE UNIQUE INDEX UX_ClosedRun ON dbo.Revision(TenantId,CompanyId,PayRunId) WHERE State='closed';
ROLLBACK TRANSACTION;
