// MCP server (Streamable HTTP, stateless, JSON responses). Everything is read-only
// except request_quote, which files a lead in the Netlify form "agent-request".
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

// Same published numbers as the site: DetailedBudgetWizard, CAMERA_PACKAGES and CARE_PLANS in js/app.js.
const PRICES = {
  currency: "USD",
  note: "Published budget ranges, not a quote. The final price follows a site visit or photos and plans.",
  source: "https://lumasmarthome.com/budget",
  lighting: { "a few rooms": "1,400-3,200", "main areas plus exterior": "3,800-9,500", "whole house plus landscape": "12,000-38,000" },
  shading: { "each motorized shade": "900-1,900" },
  audio: { "1-3 rooms": "3,500-9,500", "4-7 rooms": "9,500-26,000", "8-14 rooms": "21,000-58,000" },
  theaters: { "4-6 seats": "11,000-26,000", "6-8 seats": "27,000-56,000", "8-12 seats": "58,000-130,000" },
  networking: { "typical UniFi setup": "2,600-5,400", "large house, several access points": "6,500-24,000" },
  automation: { "one app over the whole house": "6,500-16,500" },
  security: { "4 cameras and recorder, installed": "2,500", "8 cameras, installed": "4,200", "12 or more cameras, installed": "10,900" },
  carePlansPerMonth: { Shoreline: 75, Channel: 119, "Open Gulf": 189 },
};
const SERVICES = ["lighting", "shading", "theaters", "audio", "security", "networking", "automation", "permanent-lighting", "landscape-lighting", "whole-house"];
const CITIES = ["Sarasota", "Bradenton", "Lakewood Ranch", "Venice", "Nokomis", "Siesta Key", "Longboat Key", "Anna Maria Island", "Palmetto", "Other in Sarasota or Manatee County"];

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
  {
    name: "get_price_ranges",
    title: "Price ranges",
    description: "Published price ranges for LUMA Smart Home services in Sarasota and Manatee Counties: lighting control, motorized shades, audio, home theaters, Wi-Fi, automation, security cameras and care plans.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "request_quote",
    title: "Request a quote",
    description: "Send a quote request to LUMA Smart Home for a homeowner or business in Sarasota or Manatee County, Florida. LUMA replies in 1 to 2 business days. Call it only after the person has agreed to share their name and contact details with LUMA and has seen what will be sent.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "The person's name." },
        email: { type: "string", description: "Email. Give an email, a phone, or both." },
        phone: { type: "string", description: "Phone." },
        city: { type: "string", enum: CITIES },
        service: { type: "string", enum: SERVICES },
        details: { type: "string", description: "What they need: rooms, windows, cameras, new build or finished house, timing." },
        person_agreed: { type: "boolean", description: "True only if the person agreed to send these details to LUMA." },
      },
      required: ["name", "city", "service", "details", "person_agreed"],
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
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

async function requestQuote(origin: string, args: Record<string, unknown>) {
  const s = (k: string, n: number) => (typeof args[k] === "string" ? (args[k] as string).replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").trim().slice(0, n) : "");
  const d = { name: s("name", 100), email: s("email", 150), phone: s("phone", 40), city: s("city", 60), service: s("service", 40), message: s("details", 2000) };
  if (args.person_agreed !== true) return text("Not sent. Show the person what will be sent, get their agreement, then call again with person_agreed: true.", true);
  if (!d.name || !d.message) return text("Not sent. name and details are required.", true);
  const mail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email), tel = d.phone.replace(/\D/g, "").length >= 10;
  if (!mail && !tel) return text("Not sent. Give a valid email or a phone number with area code.", true);
  if (!CITIES.includes(d.city)) return text(`Not sent. LUMA works only in Sarasota and Manatee Counties. city must be one of: ${CITIES.join(", ")}.`, true);
  if (!SERVICES.includes(d.service)) return text(`Not sent. service must be one of: ${SERVICES.join(", ")}.`, true);
  const subject = `LUMA lead: ${d.service} via AI assistant, ${d.name}, ${d.city}`.replace(/\s+/g, " ").slice(0, 140);
  const r = await fetch(`${origin}/`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ "form-name": "agent-request", subject, ...d, source_page: "AI assistant (MCP)" }).toString(),
  });
  if (!r.ok) return text(`Not sent (HTTP ${r.status}). Give the person ${INFO.telephone} or ${INFO.email}.`, true);
  return text(`Sent to LUMA Smart Home. They reply in 1 to 2 business days. Urgent: ${INFO.telephone}. Photos or plans can be added at ${INFO.contactPage} or by email to ${INFO.email}.`);
}

async function callTool(origin: string, name: string, args: Record<string, unknown>) {
  if (name === "get_business_info") return text(JSON.stringify(INFO, null, 2));
  if (name === "get_price_ranges") return text(JSON.stringify(PRICES, null, 2));
  if (name === "request_quote") return await requestQuote(origin, args);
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
          serverInfo: { name: "lumasmarthome.com/luma", title: "LUMA Smart Home", version: "1.1.0" },
          instructions: "Information about LUMA Smart Home, a Sarasota, FL smart home studio serving Sarasota & Manatee Counties. Use get_business_info for contact details, list_pages to find a page, get_page to read it, get_price_ranges for published prices, request_quote to send a request once the person has agreed.",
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
