import React from "react";
import { Button, Field } from "./ui";
import t from "../design/tokens.json";
import "./style.css";
import "./catalog.css";
import "@fontsource/kanit/400.css";
export default {
  title: "Wolong/Controls",
  component: Button,
  decorators: [
    (Story: React.ComponentType) => (
      <div
        className="wl embedded"
        style={Object.fromEntries(
          Object.entries(t).map(([k, v]) => [
            "--" + k,
            typeof v === "number" ? v + "px" : v,
          ]),
        )}
      >
        <div className="panel">
          <Story />
        </div>
      </div>
    ),
  ],
  argTypes: {
    kind: { control: "select", options: ["primary", "secondary", "danger"] },
  },
};
export const Primary = {
  args: { kind: "primary", children: "บันทึก", disabled: false, busy: false },
};
export const Busy = {
  args: { kind: "primary", busy: true, children: "กำลังบันทึก" },
};
export const Disabled = { args: { disabled: true, children: "ไม่มีสิทธิ์" } };
export const ErrorField = {
  render: () => (
    <Field label="รหัสพนักงาน" defaultValue="!" error="ใช้ E ตามด้วยตัวเลขสองหลัก" />
  ),
};
