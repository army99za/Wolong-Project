import React, { useState } from "react";
import { Button, Grid, Field, type Column } from "../ui";
import { Download, Columns3 } from "lucide-react";
export type Person = {
  id: string;
  name: string;
  unit: string;
  shift: string;
  values: Record<string, string>;
};
const csvCell = (v: string) =>
  '"' + (/^[\s]*[=+@-]/.test(v) ? "'" : "") + v.replaceAll('"', '""') + '"';
export function Directory({
  people,
  onOpen,
  en = false,
  company,
}: {
  people: Person[];
  onOpen: (p: Person) => void;
  en?: boolean;
  company: string;
}) {
  const [q, find] = useState(""),
    [unit, team] = useState(""),
    [selection, select] = useState<string[]>([]),
    [hide, omit] = useState<string[]>([]),
    [dense, compact] = useState(false);
  const t = (a: string, b: string) => (en ? b : a);
  const filtered = people.filter(
    (p) =>
      (!unit || unit === p.unit) &&
      (p.name + " " + p.id).toLowerCase().includes(q.trim().toLowerCase()),
  );
  const selected = people.filter((p) => selection.includes(p.id));
  const chosen = filtered.filter((p) => selection.includes(p.id));
  const all = filtered.length > 0 && chosen.length === filtered.length;
  function setRows(ids: string[], on: boolean) {
    select(
      on
        ? [...new Set([...selection, ...ids])]
        : selection.filter((id) => !ids.includes(id)),
    );
  }
  const columns = [
    { key: "id", label: t("รหัส", "ID") },
    { key: "name", label: t("ชื่อ", "Name") },
    { key: "unit", label: t("หน่วยงาน", "Unit") },
    { key: "shift", label: t("กะ", "Shift") },
  ] as const;
  const visible = columns.filter((c) => !hide.includes(c.key));
  function download() {
    const csv = [
      visible.map((c) => c.label),
      ...selected.map((p) => visible.map((c) => p[c.key])),
    ]
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );
    a.download = "roster-" + company + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
  const defs: Column<Person>[] = visible.map((c) => ({
    label: c.label,
    value: (r) => r[c.key],
    render:
      c.key === "id"
        ? (r) => (
            <div className="inline">
              <input
                type="checkbox"
                aria-label={"Select " + r.id}
                checked={selection.includes(r.id)}
                onChange={(e) => setRows([r.id], e.target.checked)}
              />
              <Button onClick={() => onOpen(r)}>{r.id}</Button>
            </div>
          )
        : undefined,
  }));
  return (
    <section className={dense ? "dense" : ""}>
      <div className="bar">
        <Field
          type="search"
          label={t("ค้นหาชื่อหรือรหัส", "Name or ID")}
          value={q}
          onChange={(e) => find(e.target.value)}
        />
        <label>
          {t("หน่วยงาน", "Unit")}
          <select value={unit} onChange={(e) => team(e.target.value)}>
            <option value="">{t("ทั้งหมด", "All")}</option>
            {[...new Set(people.map((p) => p.unit))].map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
        <i />
        <details>
          <summary>
            <Columns3 /> {t("จัดคอลัมน์", "Columns")}
          </summary>
          {columns.slice(1).map((c) => (
            <label key={c.key}>
              <input
                type="checkbox"
                checked={!hide.includes(c.key)}
                onChange={(e) =>
                  omit(
                    e.target.checked
                      ? hide.filter((k) => k !== c.key)
                      : [...hide, c.key],
                  )
                }
              />
              {c.label}
            </label>
          ))}
          <label>
            <input
              type="checkbox"
              checked={dense}
              onChange={(e) => compact(e.target.checked)}
            />
            {t("แถวกระชับ", "Compact")}
          </label>
        </details>
      </div>
      <div className="bar">
        <label>
          <input
            type="checkbox"
            ref={(el) => {
              if (el) el.indeterminate = chosen.length > 0 && !all;
            }}
            checked={all}
            disabled={!filtered.length}
            onChange={(e) =>
              setRows(
                filtered.map((p) => p.id),
                e.target.checked,
              )
            }
          />
          {t("ทุกผลค้นหา", "All results")} ({filtered.length})
        </label>
        <span role="status">
          {t("เลือก", "Selected")} {selected.length} · {t("นอกตัวกรอง", "Hidden")}{" "}
          {selected.length - chosen.length}
        </span>
        <i />
        <Button disabled={!selected.length} onClick={() => select([])}>
          {t("ล้าง", "Clear")}
        </Button>
        <Button disabled={!selected.length} onClick={download}>
          <Download />
          CSV ({selected.length})
        </Button>
      </div>
      <Grid
        key={JSON.stringify([q, unit, hide])}
        rows={filtered}
        columns={defs}
        caption={company + " roster"}
        en={en}
      />
    </section>
  );
}
