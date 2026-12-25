import React, { useId, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
} from "lucide-react";

export type Options = { en: boolean; view: boolean };
export function Button({
  busy = false,
  kind = "secondary",
  children,
  disabled,
  ...p
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  busy?: boolean;
  kind?: "primary" | "secondary" | "danger";
}) {
  return (
    <button
      type="button"
      className={kind}
      aria-busy={busy}
      disabled={disabled || busy}
      {...p}
    >
      {busy && <LoaderCircle className="spinner" aria-hidden />}
      {children}
    </button>
  );
}
export function Field({
  label,
  error,
  help,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  help?: string;
}) {
  const id = useId();
  return (
    <label className="field">
      {label}
      <input {...props} aria-invalid={!!error} aria-describedby={id} />
      <span id={id} aria-live="polite" className={error ? "error" : ""}>
        {error || help}
      </span>
    </label>
  );
}
export type Column<T> = {
  label: string;
  value: (row: T) => string | number;
  render?: (row: T) => React.ReactNode;
};
export function Grid<T extends { id: string }>({
  rows,
  columns,
  en,
  caption,
}: {
  rows: T[];
  columns: Column<T>[];
  en: boolean;
  caption: string;
}) {
  const [order, sort] = useState({ index: 0, direction: 1 }),
    [page, jump] = useState(0),
    [size, resize] = useState(5);
  const last = Math.max(0, Math.ceil(rows.length / size) - 1),
    current = Math.min(page, last);
  const col = columns[order.index];
  const sorted = rows
    .slice()
    .sort(
      (a, b) =>
        order.direction *
        String(col.value(a)).localeCompare(
          String(col.value(b)),
          en ? "en" : "th",
          { numeric: true },
        ),
    );
  return (
    <>
      <div
        className="scroll grid-scroll"
        tabIndex={0}
        role="region"
        aria-label={caption}
      >
        <table aria-label={caption}>
          <thead>
            <tr>
              {columns.map(({ label }, index) => {
                const active = index === order.index,
                  Icon = !active
                    ? ChevronsUpDown
                    : order.direction === 1
                      ? ArrowUp
                      : ArrowDown;
                return (
                  <th
                    key={index}
                    aria-sort={
                      active
                        ? order.direction === 1
                          ? "ascending"
                          : "descending"
                        : undefined
                    }
                  >
                    <button
                      onClick={() => {
                        sort({
                          index,
                          direction: active ? -order.direction : 1,
                        });
                        jump(0);
                      }}
                    >
                      {label}
                      <Icon aria-hidden />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.slice(current * size, (current + 1) * size).map((r) => (
              <tr key={r.id}>
                {columns.map((c, i) => (
                  <td key={i}>{c.render ? c.render(r) : c.value(r)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && (
        <p role="status">{en ? "No matching rows" : "ไม่พบข้อมูลที่ตรงกับตัวกรอง"}</p>
      )}
      <div className="bar pager">
        <label>
          {en ? "Rows" : "แถว"}
          <select
            value={size}
            onChange={(e) => {
              resize(+e.target.value);
              jump(0);
            }}
          >
            {[5, 10, 20].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <i />
        <span aria-live="polite">
          {rows.length ? current * size + 1 : 0}–
          {Math.min(rows.length, (current + 1) * size)} / {rows.length}
        </span>
        <button
          aria-label={en ? "Previous" : "ก่อนหน้า"}
          disabled={!current}
          onClick={() => jump(current - 1)}
        >
          <ChevronLeft />
        </button>
        <button
          aria-label={en ? "Next" : "ถัดไป"}
          disabled={current >= last}
          onClick={() => jump(current + 1)}
        >
          <ChevronRight />
        </button>
      </div>
    </>
  );
}
