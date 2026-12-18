// cli/src/supabase/api.ts
// The few Supabase Management API calls `semi supabase create` needs.
// Reference: https://supabase.com/docs/reference/api/introduction
import { NetworkError } from "../errors.js";

export type Fetch = typeof fetch;

export const API = "https://api.supabase.com";

export type Organization = { slug: string; name: string };
export type Project = { ref: string; status: string; name?: string };
export type ApiKey = { name: string; type?: string | null; api_key?: string | null };
export type Pooler = { db_user: string; db_host: string; db_port: number; db_name: string; pool_mode?: string };

export class SupabaseApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function client(token: string, fetchImpl: Fetch = fetch) {
  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    let res: Response;
    try {
      res = await fetchImpl(`${API}${path}`, {
        method,
        headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new NetworkError("Couldn't reach Supabase (api.supabase.com). Check your internet connection and try again.");
    }
    const text = await res.text();
    if (!res.ok) {
      let message = text.slice(0, 300);
      try {
        const parsed = JSON.parse(text) as { message?: string };
        if (typeof parsed.message === "string") message = parsed.message;
      } catch {
        /* keep the raw text */
      }
      throw new SupabaseApiError(res.status, message);
    }
    return (text ? JSON.parse(text) : null) as T;
  }
  return {
    organizations: () => call<Organization[]>("GET", "/v1/organizations"),
    createProject: (b: { name: string; organization_slug: string; db_pass: string; region_selection: { type: "smartGroup"; code: string } | { type: "specific"; code: string } }) =>
      call<Project>("POST", "/v1/projects", b),
    project: (ref: string) => call<Project>("GET", `/v1/projects/${ref}`),
    apiKeys: (ref: string) => call<ApiKey[]>("GET", `/v1/projects/${ref}/api-keys?reveal=true`),
    pooler: (ref: string) => call<Pooler[]>("GET", `/v1/projects/${ref}/config/database/pooler`),
  };
}

export type Api = ReturnType<typeof client>;
