// Content negotiation for AI agents: a request with "Accept: text/markdown"
// gets the page's Markdown copy (md/<path>.md, built by scripts/agent-files.mjs)
// instead of HTML. Everyone else gets the normal page plus "Vary: Accept".
import type { Config, Context } from "https://edge.netlify.com";

export default async (req: Request, context: Context) => {
  const accept = req.headers.get("accept") || "";
  const wantsMd = /text\/markdown/i.test(accept) && req.method === "GET";
  if (wantsMd) {
    const url = new URL(req.url);
    let p = url.pathname.replace(/\.html$/, "").replace(/\/+$/, "");
    if (p === "" || p === "/index") p = "/index";
    const md = await fetch(new URL(`/md${p}.md`, url.origin));
    if (md.ok) {
      return new Response(await md.text(), {
        headers: {
          "content-type": "text/markdown; charset=utf-8",
          "vary": "Accept",
          "cache-control": "public, max-age=0, must-revalidate",
          "x-robots-tag": "noindex",
          "link": `<${url.origin}${p === "/index" ? "/" : p}>; rel="canonical"`,
        },
      });
    }
  }
  const res = await context.next();
  const type = res.headers.get("content-type") || "";
  if (type.includes("text/html")) {
    const vary = res.headers.get("vary");
    res.headers.set("vary", vary ? `${vary}, Accept` : "Accept");
  }
  return res;
};

export const config: Config = {
  path: "/*",
  excludedPath: [
    "/assets/*", "/images/*", "/css/*", "/js/*", "/md/*", "/.well-known/*",
    "/mcp", "/agent-pages.json", "/*.xml", "/*.txt", "/*.pdf", "/*.webp", "/*.jpg", "/*.png", "/*.svg",
  ],
};
