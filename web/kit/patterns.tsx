import React, { useState } from "react";
import { Button, Field } from "../ui";
import { ChevronDown, ChevronRight, Check, Network } from "lucide-react";
export type Definition = {
  id: string;
  label: string;
  type: "text" | "date" | "number" | "select";
  required: boolean;
  options?: string[];
  when?: string;
};
export type Values = Record<string, string>;
export function DynamicForm({
  fields,
  values,
  stage,
  locked,
  onSave,
  en = false,
}: {
  fields: Definition[];
  values: Values;
  stage: string;
  locked: boolean;
  onSave: (v: Values) => void;
  en?: boolean;
}) {
  const [data, edit] = useState(values);
  const visible = fields.filter((f) => !f.when || f.when === stage);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!locked)
          onSave(
            Object.fromEntries(
              visible.map((f) => [f.id, (data[f.id] || "").trim()]),
            ),
          );
      }}
    >
      {visible.map((f) => {
        const props = {
          value: data[f.id] ?? "",
          required: f.required,
          disabled: locked,
          onChange: (
            e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>,
          ) => edit({ ...data, [f.id]: e.target.value }),
        };
        const label = f.label + (f.required ? " *" : "");
        return f.type === "select" ? (
          <label key={f.id}>
            {label}
            <select {...props}>
              <option value="">{en ? "Select" : "เลือก"}</option>
              {f.options?.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
        ) : (
          <Field
            key={f.id}
            label={label}
            type={f.type}
            {...props}
            maxLength={80}
            step={f.type === "number" ? "any" : undefined}
            pattern={f.required && f.type === "text" ? ".*\\S.*" : undefined}
          />
        );
      })}
      <Button type="submit" kind="primary" disabled={locked}>
        {en ? "Save profile" : "บันทึกข้อมูล"}
      </Button>
    </form>
  );
}
export type Unit = { id: string; parent: string | null; label: string };
export function OrgTree({
  units,
  selected,
  choose,
}: {
  units: Unit[];
  selected: string;
  choose: (v: string) => void;
}) {
  const [closed, toggle] = useState<string[]>([]);
  function branch(parent: string | null): React.ReactNode {
    return (
      <ul>
        {units
          .filter((u) => u.parent === parent)
          .map((u) => {
            const nested = units.some((c) => c.parent === u.id),
              hidden = closed.includes(u.id);
            return (
              <li key={u.id}>
                <div className="inline">
                  {nested ? (
                    <button
                      aria-label={"Toggle " + u.label}
                      aria-expanded={!hidden}
                      onClick={() =>
                        toggle(
                          hidden
                            ? closed.filter((k) => k !== u.id)
                            : [...closed, u.id],
                        )
                      }
                    >
                      {hidden ? <ChevronRight /> : <ChevronDown />}
                    </button>
                  ) : (
                    <Network />
                  )}
                  <button
                    aria-pressed={selected === u.id}
                    onClick={() => choose(u.id)}
                  >
                    {u.label}
                  </button>
                </div>
                {nested && !hidden && branch(u.id)}
              </li>
            );
          })}
      </ul>
    );
  }
  return <div className="org">{branch(null)}</div>;
}
export type Rights = Record<string, string[]>;
export function Matrix({
  grants,
  roles,
  actions,
  locked,
  save,
  en = false,
}: {
  grants: Rights;
  roles: string[];
  actions: string[];
  locked: boolean;
  save: (g: Rights) => void;
  en?: boolean;
}) {
  const [draft, edit] = useState(grants);
  return (
    <>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>{en ? "Role" : "บทบาท"}</th>
              {actions.map((a) => (
                <th key={a}>{a}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {roles.map((r) => (
              <tr key={r}>
                <th>{r}</th>
                {actions.map((a) => (
                  <td key={a}>
                    <input
                      type="checkbox"
                      disabled={locked}
                      aria-label={r + " " + a}
                      checked={draft[r].includes(a)}
                      onChange={(e) =>
                        edit({
                          ...draft,
                          [r]: e.target.checked
                            ? [...draft[r], a]
                            : draft[r].filter((x) => x !== a),
                        })
                      }
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Button
        disabled={locked || JSON.stringify(draft) === JSON.stringify(grants)}
        onClick={() => save(draft)}
      >
        {en ? "Save grants" : "บันทึกสิทธิ์"}
      </Button>
    </>
  );
}
export function Steps({
  items,
  current,
}: {
  items: string[];
  current: number;
}) {
  return (
    <ol className="steps">
      {items.map((s, i) => (
        <li key={i} aria-current={current === i ? "step" : undefined}>
          {i < current ? <Check aria-label="Done" /> : i + 1} {s}
        </li>
      ))}
    </ol>
  );
}
export function Approval({
  allow,
  decide,
  en = false,
  children,
}: {
  allow: boolean;
  decide: (ok: boolean, note: string) => void;
  en?: boolean;
  children: React.ReactNode;
}) {
  const [note, write] = useState("");
  return (
    <section>
      {children}
      <Field
        label={
          en
            ? "Decision note (required for rejection)"
            : "เหตุผล (จำเป็นเมื่อปฏิเสธ)"
        }
        disabled={!allow}
        value={note}
        maxLength={160}
        onChange={(e) => write(e.target.value)}
      />
      <div className="bar">
        <Button
          kind="danger"
          disabled={!allow || !note.trim()}
          onClick={() => decide(false, note.trim())}
        >
          {en ? "Reject" : "ปฏิเสธ"}
        </Button>
        <Button
          kind="primary"
          disabled={!allow}
          onClick={() => decide(true, note.trim())}
        >
          {en ? "Approve request" : "อนุมัติคำขอ"}
        </Button>
      </div>
    </section>
  );
}
