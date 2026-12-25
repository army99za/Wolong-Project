import React, { useState } from "react";
import { Button, type Options } from "./ui";
export function Payroll({ view, en }: Options) {
  const l = (a: string, b: string) => (en ? b : a);
  const [role, change] = useState("maker"),
    [step, advance] = useState(0),
    [hours, edit] = useState(80);
  const steps = [
    l("รอตรวจ", "Review"),
    l("อนุมัติแล้ว", "Approved"),
    l("ปิดงวด", "Closed"),
  ];
  const net = hours * 100 + 500 - 200;
  const money = (n: number) =>
    n.toLocaleString("en-US", { minimumFractionDigits: 2 });
  const maker = role === "maker";
  return (
    <section>
      <div className="bar">
        <h2>DEMO · Aug 2026</h2>
        <i />
        <label>
          {l("จำลองบทบาท", "Simulate role")}
          <select value={role} onChange={(e) => change(e.target.value)}>
            <option value="maker">{l("ผู้จัดทำ", "Preparer")}</option>
            <option value="review">{l("ผู้ตรวจอีกคน", "Reviewer")}</option>
          </select>
        </label>
      </div>
      <ol className="steps">
        {steps.map((s, i) => (
          <li key={i} aria-current={step === i ? "step" : undefined}>
            {i + 1} · {s}
          </li>
        ))}
      </ol>
      <p>
        {l(
          "ตัวเลขทดสอบจาก SRS · ไม่มีการจ่ายเงินจริง",
          "SRS example · No payment is issued",
        )}
      </p>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "ID",
                l("ฐาน", "Base"),
                l("เพิ่ม", "Extra"),
                l("หัก", "Deductions"),
                l("สุทธิ", "Net"),
              ].map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>E01</td>
              <td>20,000</td>
              <td>1,200</td>
              <td>300</td>
              <td>20,900</td>
            </tr>
            <tr>
              <td>E02</td>
              <td>{hours} × 100</td>
              <td>500</td>
              <td>200</td>
              <td>{money(net)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="bar">
        <strong className="total" role="status">
          ฿{money(20900 + net)}
        </strong>
        {hours === 82 && <span>+200 · {l("ปรับชั่วโมงแล้ว", "Updated")}</span>}
      </div>
      {step !== 2 ? (
        <>
          <div className="bar">
            <Button
              disabled={view || !maker || hours === 82}
              onClick={() => {
                advance(0);
                edit(82);
              }}
            >
              {l("นำเวลาที่อนุมัติแล้วมาใช้", "Apply approved hours")} · 82h
            </Button>
            <Button
              kind="primary"
              disabled={view || maker}
              onClick={() => advance(step + 1)}
            >
              {step === 0
                ? l("อนุมัติงวด", "Approve run")
                : l("ปิดงวดตัวอย่าง", "Close sample run")}
            </Button>
          </div>
          <p>
            {maker
              ? l(
                  "ผู้จัดทำอนุมัติเองไม่ได้ ลองสลับเป็นผู้ตรวจอีกคน",
                  "Switch to reviewer to approve.",
                )
              : l("หากแก้ชั่วโมงต้องตรวจใหม่", "Changes require another review.")}
          </p>
        </>
      ) : (
        <p>{l("ปิดงวดแล้ว · ล็อกผลลัพธ์", "Closed · Results locked")}</p>
      )}
    </section>
  );
}
