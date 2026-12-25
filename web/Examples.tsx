import React, { useState, useRef } from "react";
import {
  Search,
  Users,
  Clock3,
  CalendarDays,
  Check,
  Box,
  Layers,
  Sun,
  Moon,
  Menu,
  RotateCcw,
  Building2,
  Download,
  ArrowUpRight,
  Code2,
  ChevronRight,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { Button, Field, Grid, type Options } from "./ui";
import t from "../design/tokens.json";

export function Guide({ en }: { en: boolean }) {
  const l = (a: string, b: string) => (en ? b : a);
  return (
    <section className="guide">
      <h2>{l("ออกแบบให้คนทำงานตรวจสอบได้", "Make every action reviewable")}</h2>
      <ol>
        <li>
          {l(
            "แสดงบริษัท คน และช่วงเวลาก่อนยืนยันเสมอ",
            "Show company, person and period before confirming.",
          )}
        </li>
        <li>
          {l(
            "แยกข้อมูลที่ยังไม่ครบออกจากผลตัดสิน ใช้ข้อความกำกับสี",
            "Distinguish incomplete records from decisions. Label every status.",
          )}
        </li>
        <li>
          {l(
            "รักษาค่าที่กรอกเมื่อเปลี่ยนธีม ทดสอบด้วย Tab และ Enter",
            "Keep input across themes. Check with Tab and Enter.",
          )}
        </li>
      </ol>
      <h3>Kanit · 400 / 500</h3>
      {[t.typeTitle, t.typeHeading, t.typeBody, t.typeLabel].map((n) => (
        <div className="sample" key={n}>
          <code>{n}px</code>
          <span style={{ fontSize: n, fontWeight: n >= 24 ? 500 : 400 }}>
            กะเช้า · Shift 08:30
          </span>
        </div>
      ))}
      <h3>Spacing · px</h3>
      {[t.spaceXs, t.spaceSm, t.spaceMd, t.gap, t.spaceLg, t.spaceXl].map(
        (n) => (
          <div className="sample" key={n}>
            <code>{n}</code>
            <div style={{ background: "var(--amber)", width: n, height: 12 }} />
          </div>
        ),
      )}
      <p>
        {l(
          "พื้นที่ทำงานย่อเมนูที่ 900 px ใช้เส้นแบ่ง 1 px มุมเหลี่ยมและพื้นต่างระดับแทนเงา ขนาดเป้าสัมผัสที่แนะนำ 48 px",
          "Collapse navigation at 900 px. Use 1 px dividers, square corners, layered surfaces and 48 px touch targets.",
        )}
      </p>
    </section>
  );
}
const glyphs = {
  Search,
  Users,
  Clock3,
  CalendarDays,
  Check,
  Box,
  Layers,
  Sun,
  Moon,
  Menu,
  RotateCcw,
  Building2,
  Download,
  ArrowUpRight,
  Code2,
  ChevronRight,
  FileText,
  ShieldCheck,
};
export function Icons({ en }: { en: boolean }) {
  const [q, set] = useState(""),
    [name, choose] = useState("Search");
  const matches = Object.entries(glyphs).filter(([k]) =>
    k.toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <>
      <Field
        label={en ? "Icon name" : "ค้นหาชื่อไอคอน"}
        type="search"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      <div className="icons">
        {matches.map(([k, Icon]) => (
          <button key={k} aria-pressed={name === k} onClick={() => choose(k)}>
            <Icon />
            {k}
          </button>
        ))}
      </div>
      {!matches.length && <p>{en ? "No results" : "ไม่พบไอคอน"}</p>}
      <pre aria-live="polite">
        {"import { " +
          name +
          ' } from "lucide-react"\n<' +
          name +
          " size={" +
          t.iconSize +
          "} aria-hidden />"}
      </pre>
      <p>
        {en
          ? "Label icon-only buttons with aria-label."
          : "ปุ่มที่มีเฉพาะไอคอนต้องระบุชื่อการทำงานด้วย aria-label"}
      </p>
    </>
  );
}
const minutes = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
export function Shift({ en, view }: Options) {
  const [from, start] = useState("22:00"),
    [to, end] = useState("06:00"),
    [next, check] = useState(true),
    [saved, save] = useState(false);
  const duration = minutes(to) - minutes(from) + (next ? 1440 : 0),
    valid = from && to && duration > 0 && duration <= 1440;
  const l = (a: string, b: string) => (en ? b : a);
  return (
    <section>
      <h2>DEMO · E01 · 10 Aug 2026</h2>
      <p>
        {l(
          "ตัวอย่างกะไม่เกิน 24 ชั่วโมง ยังไม่หักพัก",
          "Demo limit 24 h · Before breaks",
        )}
      </p>
      <div className="bar">
        <Field
          label={l("เริ่ม", "Start")}
          type="time"
          value={from}
          readOnly={view}
          onChange={(e) => {
            start(e.target.value);
            save(false);
          }}
        />
        <Field
          label={l("สิ้นสุด", "End")}
          type="time"
          value={to}
          readOnly={view}
          onChange={(e) => {
            end(e.target.value);
            save(false);
          }}
        />
        <label>
          <input
            type="checkbox"
            disabled={view}
            checked={next}
            onChange={(e) => {
              check(e.target.checked);
              save(false);
            }}
          />
          {l("สิ้นสุดวันถัดไป", "Ends next day")}
        </label>
      </div>
      <p role="status" className={!valid ? "error" : ""}>
        {valid
          ? from +
            " → " +
            to +
            (next ? " (+1)" : "") +
            " · " +
            Math.floor(duration / 60) +
            "h " +
            (duration % 60) +
            "m"
          : l("ตรวจเวลาและวันสิ้นสุดอีกครั้ง", "Check the end date and time")}
      </p>
      <Button
        kind="primary"
        disabled={view || !valid || saved}
        onClick={() => save(true)}
      >
        {saved ? l("บันทึกตัวอย่างแล้ว", "Sample saved") : l("บันทึก", "Save")}
      </Button>
    </section>
  );
}
const people = [
  "Aster",
  "Birch",
  "Cedar",
  "Dahlia",
  "Elm",
  "Fern",
  "Grove",
  "Hazel",
  "Iris",
  "Juniper",
  "Koa",
  "Lily",
];
const records = people.map((name, i) => ({
  id: "E" + String(i + 1).padStart(2, "0"),
  name,
  team: ["HR", "Sales", "Inventory"][i % 3],
  shift: i % 2 ? "09:00–17:00" : "22:00–06:00 (+1)",
}));
export function Workspace({ en, view }: Options) {
  const [q, search] = useState(""),
    [dept, filter] = useState(""),
    [company, change] = useState("DEMO A"),
    [selected, open] = useState(records[0]),
    [draft, set] = useState(""),
    [notes, save] = useState<Record<string, string>>({});
  const modal = useRef<HTMLDialogElement>(null);
  const l = (a: string, b: string) => (en ? b : a);
  const rows = (
    company === "DEMO A"
      ? records
      : records
          .slice(0, 3)
          .map((r, i) => ({ ...r, name: ["Maple", "Nutmeg", "Olive"][i] }))
  ).filter(
    (r) =>
      (!dept || r.team === dept) &&
      (r.id + " " + r.name).toLowerCase().includes(q.trim().toLowerCase()),
  );
  const key = company + selected.id;
  function close() {
    if (
      draft === (notes[key] || "") ||
      window.confirm(l("ละทิ้งข้อมูลที่ยังไม่ได้บันทึกหรือไม่", "Discard unsaved changes?"))
    )
      modal.current?.close();
  }
  return (
    <>
      <div className="bar">
        <Building2 />
        <h2>{l("หน้างานของฉัน", "My Workspace")}</h2>
        <i />
        <select
          aria-label="Company"
          value={company}
          onChange={(e) => {
            change(e.target.value);
            search("");
            filter("");
          }}
        >
          <option>DEMO A</option>
          <option>DEMO B</option>
        </select>
      </div>
      <div className="bar">
        <Field
          type="search"
          label={l("ค้นหาพนักงาน", "Employee search")}
          placeholder="E01"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <label>
          {l("แผนก", "Team")}
          <select value={dept} onChange={(e) => filter(e.target.value)}>
            <option value="">{l("ทั้งหมด", "All")}</option>
            {["HR", "Sales", "Inventory"].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
      </div>
      <Grid
        key={JSON.stringify([q, company, dept])}
        en={en}
        rows={rows}
        caption={company}
        columns={[
          {
            label: l("รหัส", "ID"),
            value: (r) => r.id,
            render: (r) => (
              <Button
                onClick={() => {
                  open(r);
                  set(notes[company + r.id] || "");
                  modal.current?.showModal();
                }}
              >
                {r.id}
              </Button>
            ),
          },
          { label: l("ชื่อ", "Name"), value: (r) => r.name },
          { label: l("แผนก", "Team"), value: (r) => r.team },
          { label: l("กะ", "Shift"), value: (r) => r.shift },
          {
            label: l("หมายเหตุ", "Note"),
            value: (r) => notes[company + r.id] || "—",
          },
        ]}
      />
      <dialog
        ref={modal}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        <h2>
          {company} · {selected.id}
        </h2>
        <p>
          {selected.name} / {selected.team} · {selected.shift}
        </p>
        <Field
          label={l("หมายเหตุ", "Note")}
          maxLength={80}
          readOnly={view}
          value={draft}
          onChange={(e) => set(e.target.value)}
        />
        <div className="bar">
          <Button onClick={close}>{l("ปิด", "Close")}</Button>
          <Button
            kind="primary"
            disabled={view || draft === (notes[key] || "")}
            onClick={() => {
              save({ ...notes, [key]: draft });
              modal.current?.close();
            }}
          >
            {l("บันทึก", "Save")}
          </Button>
        </div>
      </dialog>
    </>
  );
}
