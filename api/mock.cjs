const { randomUUID } = require("node:crypto");
const sessions = new Map();
// Preview ZIP can be started with Node 16.17. All mock data is plain JSON.
const copyData = (value) => JSON.parse(JSON.stringify(value));
const roles = ["Owner", "HR", "Reviewer", "Employee"];
const units = [
  { id: "all", label: "Wolong", parent: null },
  { id: "office", label: "Office", parent: "all" },
  { id: "HR", label: "HR", parent: "office" },
  { id: "Sales", label: "Sales", parent: "office" },
  { id: "Warehouse", label: "Warehouse", parent: "all" },
];
const actions = ["read", "edit", "request", "review"];
const defaults = {
  Owner: actions,
  HR: ["read", "edit", "request"],
  Reviewer: ["read", "review"],
  Employee: ["read", "request"],
};
const names =
  "Aster Birch Cedar Dahlia Elm Fern Grove Hazel Iris Juniper Koa Lily".split(
    " ",
  );
function initial(company) {
  const people = names.map((name, i) => ({
    id: "E" + String(i + 1).padStart(2, "0"),
    name: company === "A" ? name : "B · " + name,
    unit: ["HR", "Sales", "Warehouse"][i % 3],
    shift: i % 2 ? "09:00–17:00" : "22:00–06:00 (+1)",
    values: {},
  }));
  return {
    company,
    version: 1,
    people,
    units,
    grants: Object.fromEntries(
      units
        .filter((u) => people.some((p) => p.unit === u.id))
        .map((u) => [u.id, copyData(defaults)]),
    ),
    fields: [
      {
        id: "site",
        label: "Site",
        type: "select",
        options: ["Office", "Remote"],
        required: true,
      },
      { id: "since", label: "Start date", type: "date", required: false },
      {
        id: "ref",
        label: "Approval ref",
        type: "text",
        required: false,
        when: "approved",
      },
    ],
    request: { status: "draft" },
    pay: { status: "draft", hours: 80, revision: 1 },
    events: [],
  };
}
function fail(status, code) {
  throw Object.assign(new Error(code), { status });
}
function check(ok, code = "INVALID_INPUT") {
  if (!ok) fail(422, code);
}
function permit(ok) {
  if (!ok) fail(403, "FORBIDDEN");
}
const allowed = (s, role, unit, action) =>
  role === "Owner" || s.grants[unit]?.[role]?.includes(action);
const visible = (s, role, p) =>
  allowed(s, role, p.unit, "read") && (role !== "Employee" || p.id === "E02");
function project(s, role) {
  const people = s.people.filter((p) => visible(s, role, p));
  const subject = people.some((p) => p.id === "E02");
  const payroll =
    role !== "Employee" && subject && people.some((p) => p.id === "E01");
  const net = 100 * s.pay.hours + 300;
  const pay = payroll ? { ...s.pay, net, total: 20900 + net } : null;
  return {
    ...s,
    people,
    pay,
    request: subject ? s.request : null,
    events: role === "Owner" ? s.events : [],
    slip:
      subject && s.pay.status === "closed"
        ? { id: "E02", net, revision: s.pay.revision }
        : null,
    grants:
      role === "Owner"
        ? s.grants
        : Object.fromEntries(
            Object.entries(s.grants).map(([unit, g]) => [
              unit,
              { [role]: g[role] },
            ]),
          ),
  };
}
function define(s, d) {
  check(
    d &&
      typeof d.label === "string" &&
      d.label.trim() &&
      d.label.length <= 40 &&
      ["text", "date", "number", "select"].includes(d.type) &&
      typeof d.required === "boolean" &&
      [undefined, "draft", "pending", "approved", "rejected"].includes(d.when),
  );
  check(
    s.fields.length < 20 &&
      !s.fields.some(
        (f) => f.label.toLowerCase() === d.label.trim().toLowerCase(),
      ),
    "DUPLICATE_OR_LIMIT",
  );
  const field = {
    id: "custom" + s.fields.length,
    label: d.label.trim(),
    type: d.type,
    required: d.required,
    when: d.when,
  };
  if (d.type === "select") {
    check(
      Array.isArray(d.options) &&
        d.options.length > 0 &&
        d.options.length <= 12 &&
        new Set(d.options).size === d.options.length &&
        d.options.every(
          (x) => typeof x === "string" && x.trim() && x.length <= 40,
        ),
    );
    field.options = d.options;
  }
  s.fields.push(field);
}
function edit(s, p, values) {
  const fields = s.fields.filter((f) => !f.when || f.when === s.request.status);
  check(
    values &&
      typeof values === "object" &&
      !Array.isArray(values) &&
      Object.keys(values).every((k) => fields.some((f) => f.id === k)),
  );
  for (const f of fields) {
    const v = Object.hasOwn(values, f.id) ? values[f.id] : "";
    check(typeof v === "string" && v.length <= 80 && (!f.required || v.trim()));
    if (v) {
      if (f.type === "number") check(v.trim() && Number.isFinite(Number(v)));
      if (f.type === "date")
        check(
          /^\d{4}-\d\d-\d\d$/.test(v) &&
            Number.isFinite(Date.parse(v)) &&
            new Date(v).toISOString().slice(0, 10) === v,
        );
      if (f.type === "select") check(f.options.includes(v));
    }
    p.values[f.id] = v;
  }
}
function apply(s, role, c) {
  const r = s.request,
    pay = s.pay,
    rights = (a) =>
      allowed(s, role, "Sales", a) && allowed(s, role, "Sales", "read");
  const canPay =
    role !== "Employee" && rights("read") && allowed(s, role, "HR", "read");
  switch (c.action) {
    case "field":
      permit(role === "Owner");
      define(s, c.field);
      break;
    case "grants": {
      permit(role === "Owner");
      check(
        Object.hasOwn(s.grants, c.unit || "") &&
          typeof c.unit === "string" &&
          c.grants,
      );
      for (const key of roles.slice(1)) {
        const list = c.grants[key];
        check(Array.isArray(list) && list.every((a) => actions.includes(a)));
        s.grants[c.unit][key] = [...new Set(list)];
      }
      break;
    }
    case "profile": {
      const p = s.people.find((x) => x.id === c.id);
      permit(p && visible(s, role, p) && allowed(s, role, p.unit, "edit"));
      edit(s, p, c.values);
      break;
    }
    case "submit":
      permit(rights("request"));
      if (pay.status === "closed" || !["draft", "rejected"].includes(r.status))
        fail(409, "STATE");
      s.request = {
        status: "pending",
        maker: role,
        employee: "E02",
        hours: 82,
      };
      break;
    case "approve":
    case "reject":
      permit(rights("review") && role !== r.maker);
      if (r.status !== "pending" || pay.status === "closed") fail(409, "STATE");
      check(
        typeof c.note === "string" &&
          c.note.length <= 160 &&
          (c.action !== "reject" || c.note.trim()),
      );
      Object.assign(r, {
        status: c.action === "approve" ? "approved" : "rejected",
        by: role,
        note: c.note,
      });
      if (c.action === "approve")
        Object.assign(pay, {
          hours: 82,
          status: "draft",
          revision: pay.revision + 1,
          maker: null,
        });
      break;
    case "calculate":
      permit(
        canPay &&
          role === "HR" &&
          rights("edit") &&
          allowed(s, role, "HR", "edit"),
      );
      if (pay.status === "closed" || r.status === "pending") fail(409, "STATE");
      pay.status = "review";
      pay.maker = role;
      break;
    case "authorize":
    case "close":
      permit(
        canPay &&
          role === "Reviewer" &&
          rights("review") &&
          allowed(s, role, "HR", "review") &&
          pay.maker !== role,
      );
      if (
        r.status === "pending" ||
        pay.status !== (c.action === "authorize" ? "review" : "approved")
      )
        fail(409, "STATE");
      pay.status = c.action === "authorize" ? "approved" : "closed";
      break;
    default:
      fail(422, "UNKNOWN_ACTION");
  }
  s.version++;
  s.events.unshift({ version: s.version, actor: role, action: c.action });
}
function route(method, path, headers, body) {
  if (method === "POST" && path === "/sessions") {
    check(
      body?.username === "demo@wolong" && body?.simulateEmail === true,
      "DEMO_LOGIN_ONLY",
    );
    const session = randomUUID();
    for (const [id, item] of sessions)
      if (item.until < Date.now()) sessions.delete(id);
    if (sessions.size >= 100) fail(429, "DEMO_LIMIT");
    sessions.set(session, {
      until: Date.now() + 3600000,
      A: initial("A"),
      B: initial("B"),
      commands: new Map(),
    });
    return { session, roles, companies: ["A", "B"] };
  }
  const session = headers["x-demo-session"],
    ctx = sessions.get(session);
  if (!ctx || ctx.until < Date.now()) fail(401, "SESSION");
  if (path === "/sessions/current" && method === "DELETE") {
    sessions.delete(session);
    return { ended: true };
  }
  const match = /^\/companies\/([AB])\/(workspace|commands)$/.exec(path);
  if (!match) fail(404, "NOT_FOUND");
  const [, company, resource] = match,
    role = headers["x-demo-role"];
  permit(roles.includes(role));
  const s = ctx[company];
  if (resource === "workspace" && method === "GET") return project(s, role);
  if (resource !== "commands" || method !== "POST") fail(405, "METHOD");
  check(
    typeof body?.commandId === "string" &&
      /^[a-zA-Z0-9-]{1,64}$/.test(body.commandId) &&
      Number.isSafeInteger(body.version),
  );
  const key = company + ":" + role + ":" + body.commandId,
    previous = ctx.commands.get(key);
  const signature = JSON.stringify(body);
  if (previous) {
    if (previous !== signature) fail(409, "REUSED_ID");
    return project(s, role);
  }
  if (body.version !== s.version) fail(409, "STALE");
  const copy = copyData(s);
  apply(copy, role, body);
  ctx[company] = copy;
  ctx.commands.set(key, signature);
  return project(copy, role);
}
async function handler(req, res, path) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  try {
    let raw = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 16384) fail(413, "TOO_LARGE");
    }
    let body;
    try {
      body = raw ? JSON.parse(raw) : {};
    } catch {
      fail(400, "BAD_JSON");
    }
    const result = route(req.method, path, req.headers, body);
    res.end(JSON.stringify(result));
  } catch (e) {
    res.statusCode = e.status || 500;
    res.end(JSON.stringify({ error: e.status ? e.message : "INTERNAL" }));
  }
}
module.exports = { handler, route };
