import React, { useState } from "react";
import {
  Directory,
  OrgTree,
  Matrix,
  Steps,
  Approval,
  DynamicForm,
} from "./index";
import tokens from "../../design/tokens.json";
import "../style.css";
import "../catalog.css";
import "../erp.css";
import "@fontsource/kanit/400.css";
export default {
  title: "Wolong/ERP",
  decorators: [
    (Story: React.ComponentType) => (
      <div
        className="wl embedded"
        style={Object.fromEntries(
          Object.entries(tokens).map(([k, v]) => [
            "--" + k,
            typeof v === "number" ? v + "px" : v,
          ]),
        )}
      >
        <div className="panel" style={{ width: "100%" }}>
          <Story />
        </div>
      </div>
    ),
  ],
};
export function AdvancedGrid() {
  const [id, pick] = useState("");
  return (
    <>
      <Directory
        people={Array.from({ length: 16 }, (_, i) => ({
          id: "E" + (i + 1),
          name: "Demo " + (i + 1),
          shift: "22–06",
          unit: i % 2 ? "HR" : "Sales",
          values: {},
        }))}
        company="DEMO"
        onOpen={(p) => pick(p.id)}
      />
      <output>{id}</output>
    </>
  );
}
export function CustomFields() {
  const [stage, set] = useState("draft"),
    [saved, save] = useState({});
  return (
    <>
      <select
        aria-label="Stage"
        value={stage}
        onChange={(e) => set(e.target.value)}
      >
        <option>draft</option>
        <option>approved</option>
      </select>
      <DynamicForm
        fields={[
          { id: "name", label: "Name", type: "text", required: true },
          {
            id: "date",
            label: "Effective date",
            type: "date",
            required: true,
            when: "approved",
          },
        ]}
        stage={stage}
        values={{}}
        locked={false}
        onSave={save}
      />
      <output>{JSON.stringify(saved)}</output>
    </>
  );
}
export function Organization() {
  const [id, pick] = useState("A");
  return (
    <OrgTree
      units={[
        { id: "A", label: "Company", parent: null },
        { id: "B", label: "Warehouse", parent: "A" },
      ]}
      selected={id}
      choose={pick}
    />
  );
}
export function Permissions() {
  const [g, save] = useState<Record<string, string[]>>({
    HR: ["read"],
    Reviewer: ["review"],
  });
  return (
    <Matrix
      grants={g}
      actions={["read", "edit", "review"]}
      roles={Object.keys(g)}
      locked={false}
      save={save}
    />
  );
}
export function Workflow() {
  const [status, set] = useState("Pending");
  return (
    <>
      <Steps
        current={status === "Pending" ? 1 : 2}
        items={["Draft", "Pending", status === "Pending" ? "Decision" : status]}
      />
      <Approval
        allow={status === "Pending"}
        decide={(ok) => set(ok ? "Approved" : "Rejected")}
      >
        <p>E02 · 80h → 82h</p>
      </Approval>
    </>
  );
}
