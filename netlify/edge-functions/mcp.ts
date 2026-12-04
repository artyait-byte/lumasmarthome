// Read-only MCP server (Streamable HTTP, stateless, JSON responses).
// Card: /.well-known/mcp/server-card.json. Data comes from the build:
// agent-pages.json and md/<path>.md (scripts/agent-files.mjs).
import type { Config } from "https://edge.netlify.com";

const PROTOCOL = "2025-06-18";
const INFO = {
  name: "LUMA Smart Home",
  legalName: "Tegra-Media LLC",
  locality: "Sarasota, FL, US",
  serviceArea: "Sarasota & Manatee Counties: Sarasota, Bradenton, Lakewood Ranch, Venice, Siesta Key, Longboat Key, Anna Maria Island, Palmetto",
  telephone: "+1-941-431-4640",
  email: "hello@lumasmarthome.com",
  hours: "Mon–Sat 9am–6pm Eastern",
  contactPage: "https://lumasmarthome.com/contact",
  budgetCalculator: "https://lumasmarthome.com/budget",
  services: {
    lighting: "https://lumasmarthome.com/lighting",
    shading: "https://lumasmarthome.com/shading",
    theaters: "https://lumasmarthome.com/theaters",
    audio: "https://lumasmarthome.com/audio",
    security: "https://lumasmarthome.com/security",
    networking: "https://lumasmarthome.com/networking",
    automation: "https://lumasmarthome.com/automation",
    permanentLighting: "https://lumasmarthome.com/permanent-lighting",
  },
  notAffiliatedWith: ["luma.com", "Luma AI", "Snap One Luma cameras"],
};

const TOOLS = [
  {
    name: "list_pages",
    title: "List pages",
    description: "List the public pages of lumasmarthome.com with title, description and kind (service, city, city-service, case, article, page). Optional filter by kind or a word in the title/description.",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string", description: "Only pages of this kind." },
        query: { type: "string", description: "Only pages whose title or description contains this text." },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_page",
    title: "Get page as Markdown",
    description: "Return one page of lumasmarthome.com as Markdown. Pass the path (e.g. /lighting, /service-areas/venice) or the full URL.",
    inputSchema: {
      type: "object",
      properties: { path: { type: "string", description: "Path or URL of the page." } },
      required: ["path"],
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_business_info",
    title: "Business info",
    description: "Name, phone, email, hours, service area, service pages and contact page of LUMA Smart Home.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

type Page = { path: string; url: string; title: string; description: string; kind: string };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
  });
const ok = (id: unknown, result: unknown) => json({ jsonrpc: "2.0", id, result });
const err = (id: unknown, code: number, message: string) => json({ jsonrpc: "2.0", id, error: { code, message } });
const text = (t: string, isError = false) => ({ content: [{ type: "text", text: t }], isError });

async function pages(origin: string): Promise<Page[]> {
  const r = await fetch(`${origin}/agent-pages.json`);
  if (!r.ok) throw new Error("page index unavailable");
  return await r.json();
}

async function callTool(origin: string, name: string, args: Record<string, unknown>) {
  if (name === "get_business_info") return text(JSON.stringify(INFO, null, 2));
  if (name === "list_pages") {
    const kind = typeof args.kind === "string" ? args.kind : "";
    const q = typeof args.query === "string" ? args.query.toLowerCase() : "";
    const xs = (await pages(origin)).filter((p) =>
      (!kind || p.kind === kind) && (!q || (p.title + " " + p.description).toLowerCase().includes(q)));
    return text(xs.map((p) => `- ${p.path} [${p.kind}] ${p.title}: ${p.description}`).join("\n") || "No pages match.");
  }
  if (name === "get_page") {
    let p = String(args.path || "").trim();
    try { if (/^https?:/i.test(p)) p = new URL(p).pathname; } catch { /* keep as is */ }
    p = ("/" + p.replace(/^\/+/, "")).replace(/\.html$/, "").replace(/\/+$/, "") || "/";
    const known = await pages(origin);
    if (!known.some((x) => x.path === (p || "/"))) return text(`Unknown page ${p}. Use list_pages to see the paths.`, true);
    const r = await fetch(`${origin}/md${p === "/" ? "/index" : p}.md`);
    return r.ok ? text(await r.text()) : text(`Page ${p} is unavailable.`, true);
  }
  return null;
}

export default async (req: Request) => {
  const origin = new URL(req.url).origin;
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "POST, GET, OPTIONS",
        "access-control-allow-headers": "content-type, accept, mcp-protocol-version, mcp-session-id",
      },
    });
  }
  if (req.method === "GET") {
    // No server-initiated stream; describe the endpoint for humans and agents.
    if ((req.headers.get("accept") || "").includes("text/event-stream")) return new Response(null, { status: 405, headers: { allow: "POST" } });
    return json({ mcp: "streamable-http", method: "POST JSON-RPC 2.0 here", card: `${origin}/.well-known/mcp/server-card.json` });
  }
  if (req.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST, GET, OPTIONS" } });

  let msg: any;
  try { msg = await req.json(); } catch { return err(null, -32700, "Parse error"); }
  if (Array.isArray(msg)) return err(null, -32600, "Batching is not supported");
  const { id, method, params } = msg || {};
  if (id === undefined || id === null) return new Response(null, { status: 202 }); // notification

  try {
    switch (method) {
      case "initialize":
        return ok(id, {
          protocolVersion: typeof params?.protocolVersion === "string" ? params.protocolVersion : PROTOCOL,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "lumasmarthome.com/luma", title: "LUMA Smart Home", version: "1.0.0" },
          instructions: "Read-only information about LUMA Smart Home, a Sarasota, FL smart home studio serving Sarasota & Manatee Counties. Use get_business_info for contact details, list_pages to find a page, get_page to read it.",
        });
      case "ping":
        return ok(id, {});
      case "tools/list":
        return ok(id, { tools: TOOLS });
      case "tools/call": {
        const res = await callTool(origin, params?.name, params?.arguments || {});
        return res ? ok(id, res) : err(id, -32602, `Unknown tool: ${params?.name}`);
      }
      case "resources/list":
        return ok(id, { resources: [] });
      case "prompts/list":
        return ok(id, { prompts: [] });
      default:
        return err(id, -32601, `Method not found: ${method}`);
    }
  } catch (e) {
    return err(id, -32603, e instanceof Error ? e.message : "Internal error");
  }
};

export const config: Config = { path: "/mcp" };
