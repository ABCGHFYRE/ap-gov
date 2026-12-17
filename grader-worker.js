// Cloudflare Worker for the AP Gov study site's FRQ grading.
// It forwards grading requests from the site to Google's Gemini API using a key stored as a
// Cloudflare secret, so students on VPNs/proxies never talk to Google directly.
//
// Setup: Cloudflare dashboard → Workers & Pages → Create → Worker → paste this file → Deploy.
// Then Settings → Variables and Secrets → Add → Type: Secret, Name: GEMINI_KEY, Value: your AI Studio key.

const ALLOWED_ORIGINS = ["https://abcghfyre.github.io"]; // only the study site may use this
const MODEL = "gemini-3.5-flash-lite";                    // free-tier model
const MAX_BODY = 40000;                                   // a graded FRQ is ~5–15 KB

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = ALLOWED_ORIGINS.includes(origin);
    const cors = {
      "Access-Control-Allow-Origin": allowed ? origin : ALLOWED_ORIGINS[0],
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin",
    };
    const json = (status, obj) =>
      new Response(JSON.stringify(obj), { status, headers: { ...cors, "Content-Type": "application/json" } });

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method === "GET") {
      // ?pdf=ap25-frq-us-gov-pol-set-1 → relays that AP Gov free-response PDF live from College Board's
      // own server (their server doesn't allow web pages to read it directly), so the site can show
      // just the question's page. Nothing is stored here; only AP Gov FRQ PDFs are allowed.
      const pdf = new URL(request.url).searchParams.get("pdf");
      if (pdf !== null) {
        if (!allowed) return json(403, { error: { message: "Only the AP Gov study site can use this" } });
        if (!/^ap\d\d-frq-us-gov-pol(-set-\d)?$/.test(pdf)) return json(400, { error: { message: "Not an AP Gov FRQ PDF" } });
        const upstream = await fetch(`https://apcentral.collegeboard.org/media/pdf/${pdf}.pdf`, {
          // College Board refuses requests that don't say what's asking (Workers send no User-Agent by default)
          headers: { "User-Agent": "Mozilla/5.0 (compatible; AP-Gov-study-site/1.0; +https://abcghfyre.github.io/ap-gov/)", "Accept": "application/pdf,*/*" },
          cf: { cacheTtl: 86400, cacheEverything: true },
        });
        if (!upstream.ok) return json(upstream.status, { error: { message: "College Board PDF unavailable" } });
        const headers = new Headers(cors);
        headers.set("Content-Type", "application/pdf");
        headers.set("Cache-Control", "public, max-age=86400");
        return new Response(upstream.body, { status: 200, headers });
      }
      return json(200, { ok: true, service: "ap-gov grader", keySet: !!env.GEMINI_KEY, pdf: true });
    }
    if (request.method !== "POST") return json(405, { error: { message: "Use POST" } });
    if (!allowed) return json(403, { error: { message: "This grader only works from the AP Gov study site" } });
    if (!env.GEMINI_KEY) return json(500, { error: { message: "GEMINI_KEY secret is not set on the worker" } });

    const text = await request.text();
    if (text.length > MAX_BODY) return json(413, { error: { message: "Answer too long" } });
    let body;
    try { body = JSON.parse(text); } catch (e) { return json(400, { error: { message: "Bad request" } }); }

    // Only accept requests built by the site's grader (blocks using this as a general chatbot)
    const sys = (((body.systemInstruction || {}).parts || [])[0] || {}).text || "";
    if (!sys.startsWith("You are an experienced AP United States Government")) {
      return json(400, { error: { message: "Not a grading request" } });
    }

    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:streamGenerateContent?alt=sse`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_KEY },
        body: JSON.stringify({
          contents: body.contents,
          systemInstruction: body.systemInstruction,
          generationConfig: body.generationConfig,
        }),
      }
    );

    const headers = new Headers(cors);
    headers.set("Content-Type", upstream.headers.get("Content-Type") || "text/event-stream");
    headers.set("Cache-Control", "no-store");
    return new Response(upstream.body, { status: upstream.status, headers });
  },
};
