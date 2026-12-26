import React, { useState, useRef } from "react";
import {
  ArrowUpRight,
  Check,
  Clock3,
  Users,
  Palette,
  Layers,
  Sun,
  Moon,
  Menu,
  Search,
  Box,
  ChevronRight,
  Code2,
  RotateCcw,
  CalendarDays,
} from "lucide-react";
import data from "../docs/attendance-review.example.json";
import t from "../design/tokens.json";
import "@fontsource/kanit/400.css";
import "@fontsource/kanit/500.css";
import "./style.css";
import { Guide, Icons, Shift, Workspace } from "./Examples";
import { BookOpen, Shapes, Building2, Timer } from "lucide-react";
import "./catalog.css";
import { Payroll } from "./Payroll";
import { FileText } from "lucide-react";

const pages = [
  "Attendance",
  "Employee picker",
  "Leave approval",
  "Form controls",
  "Colors & type",
  "Design guide",
  "Icons",
  "Shift editor",
  "My Workspace",
  "Payroll review",
];
const icons = [
  Clock3,
  Users,
  CalendarDays,
  Box,
  Palette,
  BookOpen,
  Shapes,
  Timer,
  Building2,
  FileText,
];
const navigation = [5, 4, 6, 3, 7, 8, 0, 1, 2, 9];
const section = (i: number) =>
  [4, 5, 6].includes(i)
    ? "FOUNDATIONS"
    : [3, 7].includes(i)
      ? "COMPONENTS"
      : "ERP PATTERNS";
const thai = [
  "ตรวจสอบเวลาทำงาน",
  "เลือกพนักงาน",
  "อนุมัติการลา",
  "ตัวควบคุมฟอร์ม",
  "สีและตัวอักษร",
  "คู่มือการออกแบบ",
  "ไอคอน",
  "ตั้งเวลากะ",
  "หน้างานของฉัน",
  "ตรวจสอบงวดจ่าย",
];
const labels: Record<string, string[]> = {
  complete: ["ครบคู่", "Complete"],
  missingOut: ["ขาดเวลาออก", "Missing out"],
  dayOff: ["วันหยุด", "Day off"],
  loading: ["กำลังโหลด", "Loading"],
  absent: ["ขาดงาน", "Absent"],
  verified: ["ตรวจแล้ว", "Verified"],
};
type Row = (typeof data.rows)[number];
const names = ["Aster", "Birch", "Cedar", "Dahlia", "Elm"];
function time(row: Row, key: "planned" | "actual") {
  const range = row[key];
  return range
    ? range
        .map((v) =>
          v
            ? v.slice(11, 16) +
              (v.slice(0, 10) !== data.workDate ? " (+1)" : "")
            : "—",
        )
        .join(" – ")
    : "—";
}
export function Badge({ state, en = false }: { state: string; en?: boolean }) {
  return <span className={"badge " + state}>{labels[state][+en]}</span>;
}
export function Library({
  start = 0,
  english = false,
  dark = false,
  readonly = false,
  embedded = false,
}) {
  const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const readPage = () => {
    if (embedded || typeof window === "undefined") return start;
    const index = pages.findIndex(
      (name) => slug(name) === location.hash.slice(1),
    );
    return index < 0 ? start : index;
  };
  const [page, setPage] = useState(readPage),
    [en, setEn] = useState(english),
    [night, setNight] = useState(dark),
    [open, setOpen] = useState(false),
    [code, setCode] = useState(false),
    [view, setView] = useState(readonly),
    [seed, reset] = useState(0);
  React.useEffect(() => {
    if (embedded) return;
    const navigate = () => {
      setPage(readPage());
      setCode(false);
      setOpen(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, [embedded, start]);
  const l = (a: string, b: string) => (en ? b : a);
  const base = import.meta.env?.DEV ? "http://localhost:6006/" : "./storybook/";
  const vars = Object.fromEntries(
    Object.entries(t).map(([k, v]) => [
      "--" + k,
      typeof v === "number" ? v + "px" : v,
    ]),
  );
  return (
    <div
      style={vars as React.CSSProperties}
      className={
        "wl " +
        (night ? "night " : "") +
        (open ? "open " : "") +
        (embedded ? "embedded" : "")
      }
      lang={en ? "en" : "th"}
    >
      {!embedded && (
        <aside>
          <div className="brand">
            <svg width="40" height="34" viewBox="0 0 40 34">
              <path
                fill="#ffb61d"
                d="M0 4h8l6 15 6-15h7L16 30h-5zm21 21L30 4h9L27 30z"
              />
            </svg>
            WOLONG
          </div>
          <small>TEAM LIBRARY　/　0.3</small>
          <a
            className="launch"
            href={
              location.port === "4181" ? "/erp" : "http://127.0.0.1:4181/erp"
            }
          >
            ERP Demo <ArrowUpRight />
          </a>
          {navigation.map((i) => {
            const p = pages[i];
            const Icon = icons[i];
            return (
              <React.Fragment key={p}>
                {[5, 3, 8].includes(i) && <h4>{section(i)}</h4>}
                <button
                  aria-current={page === i ? "page" : undefined}
                  className={page === i ? "active" : ""}
                  onClick={() => {
                    location.hash = slug(p);
                    setPage(i);
                    setOpen(false);
                    setCode(false);
                  }}
                >
                  <Icon />
                  {p}
                </button>
              </React.Fragment>
            );
          })}
          <h4>EXPLORERS</h4>
          <a href={base}>
            <Layers />
            Storybook <ArrowUpRight />
          </a>
          <a href="./widgetbook/">
            <Box />
            Widgetbook <ArrowUpRight />
          </a>
        </aside>
      )}
      <main>
        <header>
          {!embedded && (
            <button
              className="hamb"
              aria-label="Menu"
              onClick={() => setOpen(!open)}
            >
              <Menu />
            </button>
          )}
          <span>Design System</span>
          <ChevronRight />
          {pages[page]}
          <i />
          <button onClick={() => setEn(!en)}>{en ? "ไทย" : "EN"}</button>
          <button aria-label="Theme" onClick={() => setNight(!night)}>
            {night ? <Sun /> : <Moon />}
          </button>
        </header>
        <article>
          <div className="eyebrow">
            WOLONG　 /　 {section(page)}　 /　{" "}
            {String(page + 1).padStart(2, "0")}
          </div>
          <h1>{l(thai[page], pages[page])}</h1>
          <div className="tools">
            <button
              className={!code ? "tab" : ""}
              onClick={() => setCode(false)}
            >
              Preview
            </button>
            <button className={code ? "tab" : ""} onClick={() => setCode(true)}>
              <Code2 />
              Code
            </button>
            <i />
            {section(page) !== "FOUNDATIONS" && (
              <label>
                <input
                  type="checkbox"
                  checked={view}
                  onChange={() => setView(!view)}
                />
                {l("ดูอย่างเดียว", "Read only")}
              </label>
            )}
            <button
              aria-label="Reset"
              onClick={() => {
                reset(seed + 1);
                setView(false);
              }}
            >
              <RotateCcw />
            </button>
          </div>
          <div className="panel">
            <div hidden={code}>
              <Demo key={page + "-" + seed} {...{ page, en, view }} />
            </div>
            {code && (
              <pre>
                {page === 4
                  ? JSON.stringify(t, null, 2)
                  : 'import { Library } from "./web/Library"\n\n<Library embedded start={' +
                    page +
                    "} english={" +
                    en +
                    "} dark={" +
                    night +
                    "} readonly={" +
                    view +
                    "} />"}
              </pre>
            )}
          </div>
          <footer>
            DEMO　 /　{" "}
            {l("ข้อมูลสมมติ • รีเซ็ตได้ทุกเมื่อ", "Sample data • Reset anytime")}
            <i />
            React + TypeScript
          </footer>
        </article>
      </main>
    </div>
  );
}

export function Demo({
  page,
  en,
  view,
}: {
  page: number;
  en: boolean;
  view: boolean;
}) {
  const [q, search] = useState(""),
    [ids, select] = useState<string[]>([]),
    [done, save] = useState(""),
    [detail, show] = useState<Row>(),
    [note, write] = useState(""),
    [decision, decide] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const l = (a: string, b: string) => (en ? b : a);
  const rows = data.rows.filter((r, i) =>
    (r.employee + " " + names[i] + " " + labels[r.state].join(" "))
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  const ready = rows.filter((r) => r.eligible && !done),
    pick = page === 1,
    all = rows.length > 0 && rows.every((r) => ids.includes(r.id));
  const toggle = (added: string[], on: boolean) =>
    select(
      on
        ? [...new Set([...ids, ...added])]
        : ids.filter((x) => !added.includes(x)),
    );
  const launch = (action: string, row?: Row) => {
    show(row);
    decide(action);
    dialog.current?.showModal();
  };
  const verify = l("ยืนยันเวลา", "Verify"),
    approve = l("อนุมัติ", "Approve"),
    reject = l("ปฏิเสธ", "Reject");
  if (page === 5) return <Guide en={en} />;
  if (page === 6) return <Icons en={en} />;
  if (page === 7) return <Shift en={en} view={view} />;
  if (page === 8) return <Workspace en={en} view={view} />;
  if (page === 9) return <Payroll en={en} view={view} />;
  if (page === 4)
    return (
      <>
        <div className="swatches">
          {Object.entries(t).map(([key, v]) => (
            <div key={key}>
              {typeof v === "string" && (
                <div style={{ background: v, height: 74 }} />
              )}
              <b>{key}</b>　{v}
            </div>
          ))}
        </div>
        <h2>Kanit · กะทำงาน 09:00</h2>Regular 400 / Medium 500 · 14 / 16 / 24 /
        36 px
      </>
    );
  if (page === 3)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save("saved");
        }}
        onChange={() => save("")}
      >
        <label>
          {l("รหัสพนักงาน", "Employee ID")}
          <input
            required
            placeholder="E01"
            pattern="E[0-9]{2}"
            title="E01–E99"
            readOnly={view}
          />
        </label>
        <label>
          {l("วันทำงาน", "Work date")}
          <input type="date" required readOnly={view} />
        </label>
        <label>
          {l("กะ", "Shift")}
          <select disabled={view}>
            <option>22:00 – 06:00 (+1)</option>
            <option>09:00 – 17:00</option>
          </select>
        </label>
        <button className="primary" disabled={view}>
          {l("บันทึก", "Save")}
        </button>
        {done && l("บันทึกตัวอย่างแล้ว", "Sample saved")}
      </form>
    );
  return (
    <>
      {page === 2 ? (
        <>
          <span className="badge">
            {done === "approve"
              ? approve
              : done
                ? reject
                : l("รออนุมัติ", "Pending")}
          </span>
          <h2>LV-001 · E02 / Birch</h2>
          <p>10 Aug 2026　11:00 – 14:00</p>
          <p>
            {l(
              "หักพัก 12:00–13:00 เหลือลา 2 ชั่วโมง",
              "Excluding break 12:00–13:00 · 2 hours leave",
            )}
          </p>
          <input
            placeholder={l("เหตุผลเมื่อปฏิเสธ", "Reason for rejection")}
            value={note}
            onChange={(e) => write(e.target.value)}
            disabled={view || !!done}
          />
          <div className="bar">
            <button
              disabled={view || !!done || !note.trim()}
              onClick={() => launch("reject")}
            >
              {reject}
            </button>
            <button
              className="primary"
              disabled={view || !!done}
              onClick={() => launch("approve")}
            >
              {approve}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="bar">
            <h2>
              {pick ? l("รายชื่อ", "Directory") : l("กะกลางคืน", "Night shift")}
            </h2>
            <i />
            <span>DEMO　·　10 Aug 2026</span>
          </div>
          <div className="bar">
            <label className="search">
              <Search />
              <input
                type="search"
                placeholder={l("ค้นหาชื่อ รหัส หรือสถานะ", "Name, ID or status")}
                value={q}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <i />
            <button
              className="primary"
              disabled={view || !(pick ? ids.length : ready.length)}
              onClick={() => launch(pick ? "pick" : "verify")}
            >
              <Check />
              {pick ? l("เลือก", "Select") : verify} (
              {pick ? ids.length : ready.length})
            </button>
          </div>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {pick && (
                    <th>
                      <input
                        type="checkbox"
                        aria-label="Select filtered"
                        ref={(e) => {
                          if (e)
                            e.indeterminate =
                              !all && rows.some((r) => ids.includes(r.id));
                        }}
                        disabled={view || !rows.length}
                        checked={all}
                        onChange={(e) =>
                          toggle(
                            rows.map((r) => r.id),
                            e.target.checked,
                          )
                        }
                      />
                    </th>
                  )}
                  <th>{l("พนักงาน", "Employee")}</th>
                  <th>{l("เวลาตามกะ", "Scheduled")}</th>
                  <th>{l("เวลาจริง", "Actual")}</th>
                  <th>{l("สถานะ", "Status")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    {pick && (
                      <td>
                        <input
                          type="checkbox"
                          aria-label={r.employee}
                          disabled={view}
                          checked={ids.includes(r.id)}
                          onChange={(e) => toggle([r.id], e.target.checked)}
                        />
                      </td>
                    )}
                    <td>
                      <button onClick={() => launch("detail", r)}>
                        <b>{r.employee}</b>
                        {names[data.rows.indexOf(r)]}
                      </button>
                    </td>
                    <td>{time(r, "planned")}</td>
                    <td>{time(r, "actual")}</td>
                    <td>
                      <Badge
                        state={
                          !pick && done && r.eligible ? "verified" : r.state
                        }
                        en={en}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            {rows.length ? rows.length + " / 5" : l("ไม่พบข้อมูล", "No results")}　
            {pick
              ? l("เลือกนอกตัวกรอง ", "Hidden selections ") +
                ids.filter((id) => !rows.some((r) => r.id === id)).length
              : l("ข้าม ", "Skipped ") + (rows.length - ready.length)}
          </p>
        </>
      )}
      <strong role="status">
        {done &&
          (done === "approve"
            ? approve
            : done === "reject"
              ? reject
              : l("สำเร็จ ", "Confirmed ") + done)}
      </strong>
      <dialog ref={dialog}>
        <h2>DEMO · 10 Aug 2026</h2>
        {detail ? (
          <>
            <h3>{detail.employee}</h3>
            {time(detail, "actual")}
            <p>{detail.planned ? "10 Aug 22:00 → 11 Aug 06:00" : ""}</p>
          </>
        ) : page === 2 ? (
          "LV-001 · E02 · 11:00–14:00 · 2h " + note
        ) : pick ? (
          data.rows
            .filter((r) => ids.includes(r.id))
            .map((r) => r.employee)
            .join(", ")
        ) : (
          <>
            {verify} · {ready.map((r) => r.employee)}
            {rows
              .filter((r) => !r.eligible)
              .map((r) => (
                <p key={r.id}>
                  {r.employee} · {labels[r.state][+en]}
                </p>
              ))}
          </>
        )}
        <div className="bar">
          <button onClick={() => dialog.current?.close()}>
            {l("ปิด", "Close")}
          </button>
          {!detail && (
            <button
              disabled={view}
              className="primary"
              onClick={() => {
                save(
                  page === 2 ? decision : pick ? ids.length.toString() : "E01",
                );
                dialog.current?.close();
              }}
            >
              {page === 2
                ? decision === "approve"
                  ? approve
                  : reject
                : l("ยืนยัน", "Confirm")}
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
