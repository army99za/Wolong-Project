import type { Person, Definition, Unit, Rights } from "./kit";
export type Workspace = {
  company: string;
  version: number;
  people: Person[];
  fields: Definition[];
  units: Unit[];
  grants: Record<string, Rights>;
  events: { version: number; action: string; actor: string }[];
  request: null | {
    status: string;
    note?: string;
    maker?: string;
    by?: string;
  };
  pay: null | {
    status: string;
    net: number;
    total: number;
    hours: number;
    revision: number;
  };
  slip: null | { id: string; net: number; revision: number };
};
export type Command = { action: string; [key: string]: unknown };
export async function api<T>(
  path: string,
  session = "",
  role = "",
  payload?: unknown,
  remove = false,
): Promise<T> {
  const resp = await fetch("/api/v1/" + path, {
    method: remove ? "DELETE" : payload ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      "X-Demo-Role": role,
      "X-Demo-Session": session,
    },
    body: payload ? JSON.stringify(payload) : undefined,
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.headers.get("content-type")?.includes("application/json"))
    throw Error("MOCK_OFFLINE");
  const json = await resp.json();
  if (!resp.ok) throw Error(json.error);
  return json;
}
