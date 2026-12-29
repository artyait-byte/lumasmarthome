/**
 * Every form on the site (contact, camera quote, lighting calculators) goes to the CRM,
 * which announces it in Telegram. Netlify calls this by its file name whenever a submission is stored,
 * so the name must stay `submission-created`.
 *
 * Settings on the Netlify site, never in this repo:
 *   CRM_URL, CRM_LEAD_SECRET               -> the CRM and the secret shared with it
 *   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID   -> only used when the CRM does not answer
 *
 * Nothing here may throw: the lead is already safe in Netlify Forms.
 */
const env = (k) => process.env[k] || "";
const esc = (s) => String(s ?? "").replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]));
const list = (v) => (Array.isArray(v) ? v.join(", ") : v);

async function telegram(text) {
  if (!env("TELEGRAM_BOT_TOKEN") || !env("TELEGRAM_CHAT_ID")) return "telegram: not configured";
  const r = await fetch(`https://api.telegram.org/bot${env("TELEGRAM_BOT_TOKEN")}/sendMessage`, {
    method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(4000),
    body: JSON.stringify({ chat_id: env("TELEGRAM_CHAT_ID"), text, parse_mode: "HTML", disable_web_page_preview: true }),
  });
  return `telegram: ${r.status}`;
}

async function crm(lead) {
  if (!env("CRM_URL") || !env("CRM_LEAD_SECRET")) return "crm: not configured";
  let last = "";
  for (let i = 0; i < 3; i++) {
    if (i) await new Promise((ok) => setTimeout(ok, 500 * i));
    try {
      const r = await fetch(`${env("CRM_URL")}/api/lead`, {
        method: "POST", headers: { "content-type": "application/json", "x-lead-secret": env("CRM_LEAD_SECRET") },
        body: JSON.stringify(lead), signal: AbortSignal.timeout(2500),
      });
      if (r.ok) return `crm: ${r.status}`;
      last = `HTTP ${r.status}`;
      if (r.status < 500) break; // wrong secret or bad data: another try will not help
    } catch (e) { last = String(e); }
  }
  throw new Error(last);
}

export default async (req) => {
  const body = await req.json().catch(() => ({}));
  const p = body.payload || body, d = p.data || {};
  if (d["bot-field"]) return new Response("spam ignored");
  const lead = { ...d, id: p.id || "", form: p.form_name || d["form-name"] || "", systems: list(d.systems), page: d.source_page || d.page || "" };
  for (const k of ["ip", "user_agent", "bot-field", "form-name", "subject"]) delete lead[k];
  // Uploaded files arrive as {url, filename, …}. Pass plain links, and repeat them
  // in the message so they are visible even where the CRM has no photo field.
  const photos = Object.keys(d).filter((k) => /^photo\d+$/.test(k)).map((k) => {
    const url = typeof d[k] === "string" ? d[k] : d[k]?.url;
    delete lead[k];
    return url;
  }).filter(Boolean);
  if (d.scope) lead.message = [d.message, `Scope: ${d.scope}`].filter(Boolean).join("\n");
  if (photos.length) {
    lead.photos = photos;
    lead.message = [lead.message, d.windows && `Windows: ${d.windows}, facing ${d.facing || "not given"}`, `Photos:\n${photos.join("\n")}`].filter(Boolean).join("\n");
  }
  const name = d.name || [d.first_name, d.last_name].filter(Boolean).join(" ");
  const line = (label, v) => (v ? `\n<b>${label}:</b> ${esc(String(v).slice(0, 1500))}` : "");
  const text = `<b>New smart home request</b>${line("Form", lead.form)}${line("Name", name)}${line("Phone", d.phone)}${line("Email", d.email)}${line("Address", [d.address, d.city, d.zip].filter(Boolean).join(", "))}${line("Service", d.service)}${line("Inquiry", d.inquiry)}${line("Systems", lead.systems)}${line("Cameras", d.cameras)}${line("Estimate shown", d.estimate)}${line("Best way to reach", d.preferred_contact)}${line("Message", lead.message)}`;
  // The CRM announces the lead in Telegram itself, with buttons. From here only what it could not take.
  let report;
  try {
    report = await crm(lead);
    if (report === "crm: not configured") report += ` | ${await telegram(text).catch((x) => `telegram: ${x.message}`)}`;
  } catch (e) {
    const sent = await telegram(`⚠️ <b>This request did NOT reach the CRM</b> (${esc(e.message)}). Add it by hand, it is safe in Netlify Forms.\n\n${text}`).catch((x) => `telegram: ${x.message}`);
    report = `crm failed: ${e.message} | ${sent}`;
  }
  console.log("lead:", report);
  return new Response(report);
};
