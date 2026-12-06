// خادم روافد على Deno Deploy (مجاني، بلا بطاقة): التعليقات + صندوق المشرف + إشعارات FCM.
// يعمل أيضاً في Node 18+ للاختبار المحلي عبر handler المُصدَّر.

const GH_REPO = "baraniq/rawafed-feed";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

// تخزين: Deno KV دائم، أو ذاكرة للاختبار المحلي
type KvLike = {
  get(k: unknown[]): Promise<{ value: any } | null>;
  set(k: unknown[], v: any): Promise<unknown>;
  delete(k: unknown[]): Promise<unknown>;
  list(prefix: unknown[]): AsyncIterable<{ key: unknown[]; value: any }>;
};
function memoryKv(): KvLike {
  const m = new Map<string, any>();
  return {
    async get(k) { return m.has(JSON.stringify(k)) ? { value: m.get(JSON.stringify(k)) } : null; },
    async set(k, v) { m.set(JSON.stringify(k), v); },
    async delete(k) { m.delete(JSON.stringify(k)); },
    async *list(prefix) {
      const p = JSON.stringify(prefix).slice(0, -1);
      for (const [ks, v] of m) if (ks.startsWith(p)) yield { key: JSON.parse(ks), value: v };
    },
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const D: any = (globalThis as any).Deno;
const kv: KvLike = D?.openKv ? await D.openKv() : memoryKv();

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...CORS } });

// ---------- المشرف: مفتاح GitHub يملك صلاحية الدفع على المستودع ----------
const adminCache = new Map<string, { ok: boolean; exp: number }>();
async function isAdmin(req: Request): Promise<boolean> {
  const h = req.headers.get("authorization") || "";
  const tok = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (!tok) return false;
  const hit = adminCache.get(tok);
  if (hit && hit.exp > Date.now()) return hit.ok;
  let ok = false;
  try {
    const r = await fetch(`https://api.github.com/repos/${GH_REPO}`, {
      headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${tok}` },
    });
    if (r.ok) ok = !!(((await r.json()) as any).permissions?.push);
  } catch { /* ignore */ }
  adminCache.set(tok, { ok, exp: Date.now() + 10 * 60_000 });
  return ok;
}

// ---------- FCM HTTP v1 عبر JWT موقّع (WebCrypto) ----------
const enc = new TextEncoder();
const b64u = (buf: ArrayBuffer | Uint8Array | string) => {
  const bytes = typeof buf === "string" ? enc.encode(buf) : buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
let fcmCache: { token: string; exp: number } | null = null;
async function fcmAccessToken(sa: any): Promise<string> {
  if (fcmCache && fcmCache.exp > Date.now() + 60_000) return fcmCache.token;
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64u(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const pem: string = sa.private_key;
  const der = Uint8Array.from(atob(pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(`${head}.${claim}`));
  const body = new URLSearchParams({
    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
    assertion: `${head}.${claim}.${b64u(sig)}`,
  });
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body });
  const j: any = await r.json();
  if (!r.ok || !j.access_token) throw new Error("fcm-token: " + JSON.stringify(j).slice(0, 200));
  fcmCache = { token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return j.access_token;
}

async function pushToAdmins(title: string, body: string, postId: string): Promise<void> {
  const raw = D?.env?.get?.("FCM_SERVICE_ACCOUNT") || (globalThis as any).__FCM__ || "";
  if (!raw) return;
  const tokens: string[] = [];
  for await (const e of kv.list(["token"])) tokens.push(e.key[1] as string);
  if (!tokens.length) return;
  const sa = JSON.parse(raw);
  const at = await fcmAccessToken(sa);
  const url = `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`;
  await Promise.all(tokens.map(async (t) => {
    const r = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${at}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: {
          token: t,
          notification: { title, body },
          data: { postId, kind: "comment" },
          android: { priority: "HIGH", notification: { channel_id: "default" } },
        },
      }),
    });
    if (r.status === 404 || r.status === 400) await kv.delete(["token", t]); // رمز منتهٍ
  }));
}

// ---------- حد بسيط للتعليقات: 20 في الدقيقة ----------
const hits: number[] = [];

export async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const url = new URL(req.url);
  const p = url.pathname;

  if (p === "/api/health") return json({ ok: true });

  if (p === "/api/post-comments/counts" && req.method === "GET") {
    const counts: Record<string, number> = {};
    for await (const e of kv.list(["comment"])) {
      const c = e.value;
      counts[c.postId] = (counts[c.postId] || 0) + 1;
    }
    return json({ counts });
  }

  if (p === "/api/post-comments" && req.method === "GET") {
    const postId = url.searchParams.get("postId") || "";
    const comments: any[] = [];
    for await (const e of kv.list(["comment"])) if (e.value.postId === postId) comments.push(e.value);
    comments.sort((a, b) => a.ts - b.ts);
    return json({ comments });
  }

  if (p === "/api/post-comments" && req.method === "POST") {
    const body: any = await req.json().catch(() => ({}));
    const postId = String(body?.postId ?? "").slice(0, 64);
    const text = String(body?.text ?? "").trim();
    if (!postId || !text || text.length > 500) return json({ ok: false, error: "invalid" }, 400);
    const now = Date.now();
    while (hits.length && now - hits[0] > 60_000) hits.shift();
    if (hits.length >= 20) return json({ ok: false, error: "rate" }, 429);
    hits.push(now);
    const c = { id: `${now}-${Math.random().toString(36).slice(2, 8)}`, postId, text, ts: now };
    await kv.set(["comment", now, c.id], c);
    try {
      await pushToAdmins("تعليق جديد على منشور", text.slice(0, 120), postId);
    } catch (e) {
      console.error("push failed", e);
    }
    return json({ ok: true, comment: c });
  }

  if (p === "/api/admin/comments" && req.method === "GET") {
    if (!(await isAdmin(req))) return json({ ok: false, error: "forbidden" }, 403);
    const all: any[] = [];
    for await (const e of kv.list(["comment"])) all.push(e.value);
    all.sort((a, b) => b.ts - a.ts);
    return json({ comments: all.slice(0, 300) });
  }

  if (p === "/api/admin/push-token" && req.method === "POST") {
    if (!(await isAdmin(req))) return json({ ok: false, error: "forbidden" }, 403);
    const body: any = await req.json().catch(() => ({}));
    const t = String(body?.token ?? "").trim();
    if (!t || t.length > 4096) return json({ ok: false, error: "invalid" }, 400);
    await kv.set(["token", t], true);
    return json({ ok: true });
  }

  return json({ ok: false, error: "not-found" }, 404);
}

if (D?.serve) D.serve(handler);
