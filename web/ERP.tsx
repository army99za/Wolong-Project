import React, { useState, useRef } from "react";
import {
  Building2,
  Users,
  Workflow,
  PanelLeft,
  LayoutDashboard,
  ArrowRight,
  Sun,
  Moon,
  Network,
  LogOut,
  Settings2,
  FileText,
  CalendarClock,
  RefreshCcw,
  Layers,
} from "lucide-react";
import {
  Directory,
  Field,
  Button,
  OrgTree,
  Matrix,
  Steps,
  Approval,
  DynamicForm,
  type Person,
} from "./kit";
import { api, type Workspace, type Command } from "./api";
import tokens from "../design/tokens.json";
import "./erp.css";
type Props = {
  w: Workspace;
  role: string;
  send: (body: Command) => Promise<boolean>;
  go: (i: number) => void;
  t: (a: string, b: string) => string;
  en: boolean;
};
const sections = [
  ["หน้างานของฉัน", "My workspace"],
  ["ทะเบียนพนักงาน", "Employees"],
  ["ฟิลด์เพิ่มเติม", "Custom fields"],
  ["องค์กรและสิทธิ์", "Organization"],
  ["เวลาและการอนุมัติ", "Approvals"],
  ["เงินเดือน", "Payroll"],
  ["สลิปเงินเดือน", "Payslip"],
];
const icons = [
  LayoutDashboard,
  Users,
  Settings2,
  Network,
  Workflow,
  CalendarClock,
  FileText,
];
const roles = ["Owner", "HR", "Reviewer", "Employee"];
const baht = (v: number) =>
  "฿" + v.toLocaleString("en-US", { minimumFractionDigits: 2 });
const vars = Object.fromEntries(
  Object.entries(tokens).map(([k, v]) => [
    "--" + k,
    typeof v === "number" ? v + "px" : v,
  ]),
) as React.CSSProperties;
function Overview({ w, go, t }: Props) {
  const pay = w.pay;
  return (
    <>
      <div className="kpis">
        {[
          [1, t("พนักงานที่มองเห็น", "Visible employees"), w.people.length],
          [4, t("คำขอแก้เวลา", "Time request"), w.request?.status || "—"],
          [
            5,
            t("สุทธิกลุ่มทดลอง", "Sample group net"),
            pay ? baht(pay.total) : "—",
          ],
        ].map(([i, label, value]) => (
          <button key={i} onClick={() => go(Number(i))}>
            <span>{label}</span>
            <strong>{value}</strong>
            <ArrowRight />
          </button>
        ))}
      </div>
      <section className="panel">
        <div className="bar">
          <h2>{t("รอบทำงาน · สิงหาคม 2026", "Work cycle · August 2026")}</h2>
          <i />
          <span>DEMO {w.company}</span>
        </div>
        <Steps
          items={[
            t("ตรวจข้อมูล", "Review profile"),
            t("อนุมัติเวลา", "Review hours"),
            t("ปิดงวด", "Close payroll"),
            t("เปิดสลิป", "View slip"),
          ]}
          current={
            w.slip
              ? 3
              : w.request?.status === "approved"
                ? 2
                : w.request?.status === "pending"
                  ? 1
                  : 0
          }
        />
        <p>
          {t(
            "เริ่มด้วย HR เปิด E02 แล้วส่งคำขอแก้เวลา สลับเป็น Reviewer เพื่ออนุมัติ กลับมาใช้ HR คำนวณ แล้วให้ Reviewer ตรวจและปิดงวด",
            "As HR open E02 and request corrected hours. Switch to Reviewer to approve, HR to calculate, then Reviewer to approve and close.",
          )}
        </p>
        <div className="bar">
          {[1, 4, 5, 6].map((i) => (
            <Button key={i} onClick={() => go(i)}>
              {t(...(sections[i] as [string, string]))}
              <ArrowRight />
            </Button>
          ))}
        </div>
      </section>
      {w.events.length > 0 && (
        <section className="panel">
          <h2>{t("เหตุการณ์ล่าสุด", "Recent events")}</h2>
          {w.events.slice(0, 6).map((e) => (
            <p key={e.version}>
              #{e.version}　{e.actor}　·　{e.action}
            </p>
          ))}
        </section>
      )}
    </>
  );
}
function Registry({ w, role, send, t, en, go }: Props) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const [id, open] = useState(""),
    [dirty, mark] = useState(false);
  const p = w.people.find((p) => p.id === id);
  function launch(row: Person) {
    setFailed(false);
    open(row.id);
    mark(false);
    ref.current?.showModal();
  }
  function close() {
    if (
      !dirty ||
      window.confirm(t("ละทิ้งข้อมูลที่ยังไม่ได้บันทึก?", "Discard unsaved data?"))
    ) {
      ref.current?.close();
      open("");
    }
  }
  return (
    <section className="panel">
      <Directory
        company={w.company}
        people={w.people}
        onOpen={launch}
        en={en}
      />
      <dialog
        aria-label="Employee profile"
        ref={ref}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {p && (
          <>
            <h2>
              DEMO {w.company} · {p.id} / {p.name}
            </h2>
            <p>
              {p.unit} · {p.shift}
            </p>
            <div onChange={() => mark(true)}>
              <DynamicForm
                key={id}
                fields={w.fields}
                stage={w.request?.status || "draft"}
                values={p.values}
                locked={!w.grants[p.unit][role]?.includes("edit")}
                en={en}
                onSave={async (values) => {
                  if (await send({ action: "profile", id, values })) {
                    ref.current?.close();
                    open("");
                  } else setFailed(true);
                }}
              />
            </div>
            {failed && (
              <p role="alert">
                {t(
                  "บันทึกไม่สำเร็จ ตรวจข้อมูลและสิทธิ์ก่อนลองอีกครั้ง",
                  "Save failed. Check the fields and permissions.",
                )}
              </p>
            )}
            <div className="bar">
              <Button onClick={close}>{t("ปิด", "Close")}</Button>
              {p.id === "E02" && (
                <Button disabled={dirty} onClick={() => go(4)}>
                  {t("ไปคำขอแก้เวลา", "Review hours")}
                  <ArrowRight />
                </Button>
              )}
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
function Fields({ w, send, role, t }: Props) {
  const [type, set] = useState("text"),
    [label, rename] = useState(""),
    [required, requireField] = useState(false),
    [when, stage] = useState(""),
    [opts, options] = useState("");
  return (
    <section className="panel">
      <h2>{t("แบบฟอร์มพนักงาน", "Employee form")}</h2>
      <p>
        {t(
          "Owner เพิ่มช่องได้สูงสุด 20 ช่องรวมช่องตั้งต้น เงื่อนไขตัวอย่างอิงสถานะคำขอ E02 เฉพาะบริษัทนี้",
          "Owner can add up to 20 fields including defaults. Demo conditions follow E02’s request in this company.",
        )}
      </p>
      {w.fields.map((f) => (
        <div key={f.id} className="fact">
          <b>
            {f.label}
            {f.required ? " *" : ""}
          </b>
          <code>
            {f.type} · {f.when || "all"}
          </code>
        </div>
      ))}
      {role === "Owner" ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const field = {
              label: label.trim(),
              type,
              required,
              when: when || undefined,
              options:
                type === "select"
                  ? opts.split(",").map((s) => s.trim())
                  : undefined,
            };
            if (await send({ action: "field", field })) {
              rename("");
              options("");
            }
          }}
        >
          <Field
            label={t("ชื่อฟิลด์", "Field label")}
            value={label}
            required
            maxLength={40}
            onChange={(e) => rename(e.target.value)}
          />
          <label>
            {t("ชนิด", "Type")}
            <select value={type} onChange={(e) => set(e.target.value)}>
              {["text", "number", "date", "select"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          {type === "select" && (
            <Field
              required
              label={t("ตัวเลือกคั่นด้วยจุลภาค", "Comma-separated choices")}
              value={opts}
              onChange={(e) => options(e.target.value)}
            />
          )}
          <label>
            {t("แสดงเมื่อ", "Visible when")}
            <select value={when} onChange={(e) => stage(e.target.value)}>
              <option value="">All</option>
              {["draft", "pending", "approved", "rejected"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={required}
              onChange={(e) => requireField(e.target.checked)}
            />
            {t("จำเป็น", "Required")}
          </label>
          <Button kind="primary" type="submit" disabled={!label.trim()}>
            {t("เพิ่มฟิลด์", "Add field")}
          </Button>
        </form>
      ) : (
        <p>
          {t("เลือก Owner เพื่อกำหนดฟิลด์", "Switch to Owner to configure fields")}
        </p>
      )}
    </section>
  );
}
function Organization({ w, send, role, t, en }: Props) {
  const [unit, choose] = useState("Sales");
  const g = w.grants[unit];
  return (
    <section className="panel">
      <p>
        {t(
          "เลือกหน่วยงานปลายทางเพื่อดูสิทธิ์เฉพาะหน่วยงาน ไม่มีการสืบทอดในตัวอย่างนี้",
          "Select a leaf unit. Grants in this demo apply only to that unit.",
        )}
      </p>
      <div className="split">
        <OrgTree units={w.units} selected={unit} choose={choose} />
        <div>
          <h2>{w.units.find((u) => u.id === unit)?.label}</h2>
          {g ? (
            <Matrix
              key={unit + w.version}
              grants={g}
              roles={role === "Owner" ? roles.slice(1) : [role]}
              actions={["read", "edit", "request", "review"]}
              locked={role !== "Owner"}
              save={(grants) => send({ action: "grants", unit, grants })}
              en={en}
            />
          ) : (
            <p>{t("เลือกหน่วยงานย่อย", "Select a child unit")}</p>
          )}
        </div>
      </div>
    </section>
  );
}
function Review({ w, send, role, t, en, go }: Props) {
  const r = w.request;
  if (!r) return <Denied />;
  const rights = w.grants.Sales[role];
  return (
    <section className="panel">
      <h2>E02 · {w.people.find((p) => p.id === "E02")?.name}</h2>
      <p>DEMO {w.company} / Aug 2026 · 80h → 82h (+2h)</p>
      <Steps
        current={r.status === "pending" ? 1 : r.status === "draft" ? 0 : 2}
        items={[
          t("ร่าง", "Draft"),
          t("รอตรวจ", "Pending"),
          r.status === "rejected"
            ? t("ปฏิเสธ", "Rejected")
            : t("อนุมัติ", "Approved"),
        ]}
      />
      <p>
        {r.maker} {r.by && " → " + r.by} {r.note}
      </p>
      {r.status === "pending" ? (
        <Approval
          en={en}
          allow={rights.includes("review") && r.maker !== role}
          decide={(ok, note) =>
            send({ action: ok ? "approve" : "reject", note })
          }
        >
          <p>
            {t(
              "ผู้ส่งอนุมัติเองไม่ได้ ลองสลับเป็น Reviewer",
              "The author cannot approve. Switch to Reviewer.",
            )}
          </p>
        </Approval>
      ) : r.status === "approved" ? (
        <Button onClick={() => go(5)}>{t("ไปเงินเดือน", "Open payroll")}</Button>
      ) : (
        <Button
          kind="primary"
          disabled={
            !rights.includes("request") ||
            w.pay?.status === "closed" ||
            !!w.slip
          }
          onClick={() => send({ action: "submit" })}
        >
          {t("ส่งขอแก้เวลา", "Submit correction")}
        </Button>
      )}
    </section>
  );
}
function Denied() {
  return <div className="panel">ไม่มีสิทธิ์ดูข้อมูล · Access restricted</div>;
}
function Pay({ w, send, t, role, go }: Props) {
  const confirm = useRef<HTMLDialogElement>(null);
  const p = w.pay;
  if (!p) return <Denied />;
  const can = (a: string) =>
    ["HR", "Sales"].every((u) => w.grants[u][role]?.includes(a));
  const blocked = w.request?.status === "pending";
  return (
    <section className="panel">
      <h2>
        {t("กลุ่มตัวอย่าง 2 คน", "Two-person sample")} · Aug 2026 / R{p.revision}
      </h2>
      <Steps
        items={["Draft", "Review", "Approved", "Closed"]}
        current={["draft", "review", "approved", "closed"].indexOf(p.status)}
      />
      <div className="fact">
        <span>E01 · 20,000 + 1,200 − 300</span>
        <b>{baht(20900)}</b>
      </div>
      <div className="fact">
        <span>E02 · {p.hours} × 100 + 500 − 200</span>
        <b>{baht(p.net)}</b>
      </div>
      <div className="fact">
        <span>{t("สุทธิ", "Net")}</span>
        <strong className="total">{baht(p.total)}</strong>
      </div>
      {blocked && <p>{t("มีคำขอแก้เวลารอตรวจ", "A correction is pending")}</p>}
      {p.status === "closed" ? (
        <Button onClick={() => go(6)}>{t("เปิดสลิป", "Open payslip")}</Button>
      ) : p.status === "draft" ? (
        <Button
          kind="primary"
          disabled={blocked || role !== "HR" || !can("edit")}
          onClick={() => send({ action: "calculate" })}
        >
          {t("คำนวณโดย HR", "Calculate as HR")}
        </Button>
      ) : (
        <Button
          kind="primary"
          disabled={blocked || role !== "Reviewer" || !can("review")}
          onClick={() =>
            p.status === "review"
              ? send({ action: "authorize" })
              : confirm.current?.showModal()
          }
        >
          {p.status === "review"
            ? t("อนุมัติงวด", "Authorize payroll")
            : t("ปิดงวด", "Close run")}
        </Button>
      )}
      <dialog ref={confirm} aria-label="Confirm payroll">
        <h2>
          DEMO {w.company} · Aug 2026 / R{p.revision}
        </h2>
        <p>
          {t(
            "ปิดงวดพนักงาน 2 คนแล้วจะแก้ไขไม่ได้",
            "Closing this run locks the results for both employees.",
          )}
        </p>
        <strong className="total">{baht(p.total)}</strong>
        <div className="bar">
          <Button onClick={() => confirm.current?.close()}>
            {t("ยกเลิก", "Cancel")}
          </Button>
          <Button
            kind="primary"
            onClick={() => {
              confirm.current?.close();
              send({ action: "close" });
            }}
          >
            {t("ยืนยันปิดงวด", "Confirm close")}
          </Button>
        </div>
      </dialog>
      <p>
        {t(
          "ใช้ HR เพื่อคำนวณ และ Reviewer เพื่ออนุมัติและปิดงวด",
          "HR calculates. Reviewer authorizes and closes.",
        )}
      </p>
    </section>
  );
}
function Slip({ w, t }: Props) {
  return (
    <section className="panel">
      {w.slip ? (
        <>
          <h2>DEMO {w.company} · E02 · Aug 2026</h2>
          <p>
            {t("สลิปตัวอย่างหลังปิดงวด", "Closed sample payslip")} · R
            {w.slip.revision}
          </p>
          <strong className="total">{baht(w.slip.net)}</strong>
        </>
      ) : (
        t("ต้องปิดงวดและมีสิทธิ์ของ E02", "Close the run first. E02 access required.")
      )}
    </section>
  );
}
const screens = [Overview, Registry, Fields, Organization, Review, Pay, Slip];
export function ERP() {
  const [session, setSession] = useState(""),
    [challenge, step] = useState(false),
    [username, user] = useState("demo@wolong"),
    [role, actor] = useState("HR"),
    [w, set] = useState<Workspace>(),
    [page, go] = useState(0),
    [en, english] = useState(false),
    [night, dark] = useState(false),
    [menu, toggle] = useState(false),
    [busy, wait] = useState(false),
    [error, issue] = useState(""),
    [msg, notify] = useState("");
  const t = (a: string, b: string) => (en ? b : a);
  const pending = useRef(false);
  async function perform(job: () => Promise<void>) {
    if (pending.current) return false;
    pending.current = true;
    wait(true);
    issue("");
    notify("");
    try {
      await job();
      return true;
    } catch (e) {
      const err = (e as Error).message;
      issue(err);
      if (err === "SESSION") {
        set(undefined);
        step(false);
      }
      return false;
    } finally {
      pending.current = false;
      wait(false);
    }
  }
  async function load(company: string, r: string, s = session) {
    const state = await api<Workspace>(
      "companies/" + company + "/workspace",
      s,
      r,
    );
    actor(r);
    set(state);
  }
  function send(body: Command) {
    return perform(async () => {
      const result = await api<Workspace>(
        "companies/" + w!.company + "/commands",
        session,
        role,
        { ...body, commandId: crypto.randomUUID(), version: w!.version },
      );
      set(result);
      notify(t("บันทึกข้อมูลจำลองแล้ว", "Sample saved") + " · v" + result.version);
    });
  }
  const Screen = screens[page];
  const options = (
    <>
      <button aria-label="Language" onClick={() => english(!en)}>
        {en ? "ไทย" : "EN"}
      </button>
      <button aria-label="Theme" onClick={() => dark(!night)}>
        {night ? <Sun /> : <Moon />}
      </button>
    </>
  );
  const problem = error && (
    <div className="error" role="alert">
      {error} ·{" "}
      {t(
        "ตรวจสิทธิ์และข้อมูล หรือลองโหลดใหม่",
        "Check permissions and values or reload",
      )}
    </div>
  );
  return (
    <div
      className={"wl erp " + (night ? "night " : "") + (menu ? "open" : "")}
      lang={en ? "en" : "th"}
      style={vars}
    >
      {!w ? (
        <div className="login">
          <div className="cover">
            <b>WOLONG　 /　 ERP</b>
            <h1>{t("หน้างานของฉัน", "My workspace")}</h1>
            <p>HR　 /　 Attendance　 /　 Payroll</p>
          </div>
          <section className="panel">
            <div className="bar">
              {options}
              <i />
              <a href="/">Library</a>
            </div>
            <h2>
              {challenge ? "Email OTP" : t("เข้าสู่ระบบทดลอง", "Demo login")}
            </h2>
            <p>
              {t(
                "ใช้เฉพาะ demo@wolong ไม่มีการส่งอีเมลหรือรับรหัสผ่านจริง",
                "Use demo@wolong. No real email or password.",
              )}
            </p>
            <Field
              label="Username"
              value={username}
              disabled={challenge}
              onChange={(e) => user(e.target.value)}
            />
            {problem}
            <Button
              busy={busy}
              kind="primary"
              disabled={username !== "demo@wolong"}
              onClick={() =>
                challenge
                  ? perform(async () => {
                      const x = await api<{ session: string }>(
                        "sessions",
                        "",
                        "",
                        { username, simulateEmail: true },
                      );
                      setSession(x.session);
                      await load("A", "HR", x.session);
                    })
                  : step(true)
              }
            >
              {challenge
                ? t("จำลองการยืนยัน OTP", "Simulate OTP")
                : t("ดำเนินการต่อ", "Continue")}
              <ArrowRight />
            </Button>
          </section>
        </div>
      ) : (
        <>
          <aside>
            <div className="brand">
              <Layers />
              WOLONG
            </div>
            <small>ERP　/　DEMO 0.3</small>
            <h4>PEOPLE</h4>
            {sections.map(([th, eng], i) => {
              const Icon = icons[i];
              return (
                <button
                  key={eng}
                  className={page === i ? "active" : ""}
                  aria-current={page === i ? "page" : undefined}
                  onClick={() => {
                    go(i);
                    toggle(false);
                    notify("");
                    issue("");
                  }}
                >
                  <Icon />
                  {t(th, eng)}
                </button>
              );
            })}
            <h4>TOOLS</h4>
            <a href="/">Team Library</a>
            <a href="/openapi.json">OpenAPI</a>
            <button
              onClick={() =>
                perform(async () => {
                  await api("sessions/current", session, role, undefined, true);
                  setSession("");
                  set(undefined);
                  step(false);
                  go(0);
                  toggle(false);
                })
              }
            >
              <LogOut />
              {t("ออกจากระบบ", "Sign out")}
            </button>
          </aside>
          <main>
            <header>
              <button
                className="hamb"
                aria-label="Menu"
                onClick={() => toggle(!menu)}
              >
                <PanelLeft />
              </button>
              <Building2 />
              <select
                disabled={busy}
                aria-label="Company"
                value={w.company}
                onChange={(e) => {
                  const v = e.target.value;
                  perform(async () => {
                    await load(v, role);
                    go(0);
                  });
                }}
              >
                <option value="A">DEMO A</option>
                <option value="B">DEMO B</option>
              </select>
              <i />
              <select
                aria-label="Demo role"
                value={role}
                disabled={busy}
                onChange={(e) => {
                  const v = e.target.value;
                  perform(() => load(w.company, v));
                }}
              >
                {roles.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
              {options}
            </header>
            <article>
              <div className="eyebrow">
                MOCK API　/　DEMO {w.company}　/　V{w.version}
              </div>
              <div className="bar">
                <h1>{t(...(sections[page] as [string, string]))}</h1>
                <i />
                <button
                  aria-label="Reload"
                  onClick={() => perform(() => load(w.company, role))}
                >
                  <RefreshCcw />
                </button>
              </div>
              {problem}
              <div role="status">{busy ? "…" : msg}</div>
              <Screen
                key={w.company + role + page}
                {...{ w, role, go, send, t, en }}
              />
            </article>
          </main>
        </>
      )}
    </div>
  );
}
