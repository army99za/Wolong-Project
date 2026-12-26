const { test } = require("node:test");
const assert = require("node:assert/strict");
const { route } = require("./mock.cjs");
const api = require("./openapi.json");
function start() {
  const { session } = route(
    "POST",
    "/sessions",
    {},
    { username: "demo@wolong", simulateEmail: true },
  );
  const h = (role) => ({ "x-demo-session": session, "x-demo-role": role });
  const read = (role = "HR", company = "A") =>
    route("GET", "/companies/" + company + "/workspace", h(role));
  let i = 0;
  const send = (role, action, data = {}, company = "A") =>
    route("POST", "/companies/" + company + "/commands", h(role), {
      action,
      commandId: "c" + ++i,
      version: read(role, company).version,
      ...data,
    });
  return {
    read,
    send,
    stop: () => route("DELETE", "/sessions/current", h("HR")),
  };
}
test("Session, role and company isolation", () => {
  const { read, send, stop } = start();
  send("HR", "profile", { id: "E02", values: { site: "Remote" } });
  assert.equal(read().people[1].values.site, "Remote");
  assert.deepEqual(read("HR", "B").people[1].values, {});
  assert.deepEqual(start().read().people[1].values, {});
  assert.equal(read("Employee").people.length, 1);
  assert.throws(
    () =>
      send("Employee", "profile", { id: "E01", values: { site: "Office" } }),
    /FORBIDDEN/,
  );
  assert.throws(() => read("Other"), /FORBIDDEN/);
  stop();
  assert.throws(() => read(), /SESSION/);
});
test("Dynamic field visibility, required choices, invalid date and atomic updates", () => {
  const { send, read } = start();
  const field = {
    label: "Team",
    type: "select",
    options: ["Red", "Blue"],
    required: true,
  };
  assert.throws(() => send("HR", "field", { field }), /FORBIDDEN/);
  send("Owner", "field", { field });
  assert.throws(() => send("Owner", "field", { field }), /DUPLICATE/);
  for (const extra of [
    {},
    { custom3: "Green" },
    { custom3: "Red", ref: "hidden" },
    { custom3: "Blue", since: "2026-02-30" },
  ]) {
    assert.throws(
      () =>
        send("HR", "profile", {
          id: "E02",
          values: { site: "Office", ...extra },
        }),
      /INVALID/,
    );
  }
  assert.deepEqual(read().people[1].values, {});
  send("HR", "profile", {
    id: "E02",
    values: { site: "Office", custom3: "Red" },
  });
});
test("Permission changes apply only to selected organization and cannot be bypassed", () => {
  const { send, read } = start();
  const grants = read("Owner").grants.Sales;
  send("Owner", "grants", {
    unit: "Sales",
    grants: { ...grants, HR: ["edit"] },
  });
  assert.ok(!read().people.some((p) => p.id === "E02"));
  assert.equal(read().pay, null);
  assert.throws(
    () => send("HR", "profile", { id: "E02", values: { site: "Remote" } }),
    /FORBIDDEN/,
  );
  send("HR", "profile", { id: "E01", values: { site: "Office" } });
  assert.equal(read("HR", "B").people.length, 12);
});
test("Command replay and conflicts", () => {
  const { send } = start();
  const payload = { commandId: "unique", version: 1 };
  assert.equal(send("HR", "submit", payload).version, 2);
  assert.equal(send("HR", "submit", payload).version, 2);
  assert.throws(() => send("HR", "calculate", payload), /REUSED_ID/);
  assert.throws(
    () => send("Reviewer", "approve", { version: 1, note: "" }),
    /STALE/,
  );
});
test("Cannot approve own work, rejection requires reason and leaves hours unchanged", () => {
  const { send } = start();
  send("Owner", "submit");
  assert.throws(() => send("Owner", "approve", { note: "" }), /FORBIDDEN/);
  assert.throws(() => send("Reviewer", "reject", { note: " " }), /INVALID/);
  assert.equal(
    send("Reviewer", "reject", { note: "verify source" }).pay.hours,
    80,
  );
  assert.equal(send("HR", "submit").request.status, "pending");
});
test("Recalculation invalidates approval. Closed slip is immutable and scoped", () => {
  const { send, read } = start();
  assert.equal(send("HR", "calculate").pay.total, 29200);
  assert.throws(() => send("HR", "authorize"), /FORBIDDEN/);
  send("Reviewer", "authorize");
  send("HR", "submit");
  assert.throws(() => send("Reviewer", "close"), /STATE/);
  const result = send("Reviewer", "approve", { note: "" });
  assert.equal(result.pay.total, 29400);
  assert.equal(result.pay.status, "draft");
  assert.throws(() => send("Reviewer", "close"), /STATE/);
  send("HR", "calculate");
  send("Reviewer", "authorize");
  send("Reviewer", "close");
  assert.equal(read("Employee").slip.net, 8500);
  assert.equal(read("Employee").pay, null);
  assert.equal(read("Employee", "B").slip, null);
  assert.throws(() => send("HR", "calculate"), /STATE/);
  assert.throws(() => send("HR", "submit"), /STATE/);
});
test("Contract references and command set", () => {
  function visit(n) {
    if (!n || typeof n !== "object") return;
    if (n.$ref) assert(api.components.schemas[n.$ref.split("/").pop()]);
    Object.values(n).forEach(visit);
  }
  visit(api);
  assert.deepEqual(
    api.components.schemas.Command.oneOf
      .map((s) => s.properties.action.enum[0])
      .sort(),
    [
      "approve",
      "authorize",
      "calculate",
      "close",
      "field",
      "grants",
      "profile",
      "reject",
      "submit",
    ],
  );
});
