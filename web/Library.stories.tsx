import React from "react";
import { Library } from "./Library";
export default {
  title: "Wolong/Playground",
  component: Library,
  args: { embedded: true, english: false, dark: false, readonly: false },
  argTypes: { start: { control: false } },
  render: (args: React.ComponentProps<typeof Library>) => (
    <Library key={JSON.stringify(args)} {...args} />
  ),
};
export const Attendance = { args: { start: 0 } };
export const EmployeePicker = { args: { start: 1 } };
export const LeaveApproval = { args: { start: 2 } };
export const FormControls = { args: { start: 3 } };
export const Foundations = { args: { start: 4 } };
export const Guide = { args: { start: 5 } };
export const Icons = { args: { start: 6 } };
export const ShiftEditor = { args: { start: 7 } };
export const Workspace = { args: { start: 8 } };
export const PayrollReview = { args: { start: 9 } };
