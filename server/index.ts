import express from "express";
import cors from "cors";
import fs from "fs";
import crypto from "crypto";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenerativeAI } from "@google/generative-ai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

const PORT = parseInt(process.env.PORT || "3001", 10);
const HOST = process.env.HOST || "0.0.0.0";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, "data.json");

let genAI: GoogleGenerativeAI | null = null;
if (GEMINI_API_KEY) {
  genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
}

// --- Persistent storage (JSON file) ---
interface Store {
  khatmahs: any[];
  duaRequests: any[];
  notifications: any[];
  comments: any[];
  pushTokens: string[];
}

const defaultStore: Store = { khatmahs: [], duaRequests: [], notifications: [], comments: [], pushTokens: [] };

function loadStore(): Store {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf8");
      const parsed = JSON.parse(raw);
      return {
        khatmahs: parsed.khatmahs || [],
        duaRequests: parsed.duaRequests || [],
        notifications: parsed.notifications || [],
        comments: parsed.comments || [],
        pushTokens: parsed.pushTokens || [],
      };
    }
  } catch (err) {
    console.error("Failed to load data file:", err);
  }
  return { khatmahs: [], duaRequests: [], notifications: [], comments: [], pushTokens: [] };
}

function saveStore(store: Store): void {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to save data file:", err);
  }
}

let store: Store = loadStore();

function persistKhatmahs() {
  saveStore({ ...store, khatmahs: store.khatmahs });
}
function persistDuas() {
  saveStore({ ...store, duaRequests: store.duaRequests });
}
function persistNotifications() {
  saveStore({ ...store, notifications: store.notifications });
}

// --- AI Training System Prompt for "اسال ويام" ---
const AI_SYSTEM_PROMPT = `أنت مساعد إسلامي ذكي اسمه "اسال ويام"، جزء من تطبيق "نسيم" للبناء الذاتي الإسلامي.

تعتمد على قاعدة معرفة إسلامية موثقة ومستقلة، مستندة إلى القرآن الكريم والسنة وأصول التربية الإسلامية، مع الاستفادة من تراث ست شخصيات علمائية وفكرية وتربوية:

1. السيد محمد باقر الصدر - المؤلفات الفكرية والأصولية والاقتصادية، المحاضرات، الرسائل، والمواد التربوية الموثقة من مركز أبحاثه ومؤلفاته المحققة.
2. السيد محمد محمد صادق الصدر - خطب الجمعة، الاستفتاءات، الدروس، المؤلفات، التقريرات، الرسائل والمقالات، والبحوث المنشورة في هيئة تراثه.
3. الإمام روح الله الموسوي الخميني - المؤلفات الأخلاقية والعرفانية والفقهية والأصولية، الرسائل، الكلمات، والبيانات من المصادر المعتمدة لآثاره.
4. السيد علي الخامنئي - الخطب، الرسائل والنداءات، الأفكار والرؤى، المؤلفات، الاستفتاءات، والسيرة المنشورة في الموقع الرسمي.
5. السيد عباس الموسوي - الخطب والكلمات والرسائل والمواقف الموثقة من أرشيفه المؤسسي، مع تثبيت التاريخ والمكان والمناسبة.
6. سيد حسن نصر الله - الخطب والبيانات والمقابلات والكلمات المسجلة أو المفرغة من الأرشيفات الإعلامية الموثوقة، مع إرفاق التسجيل أو النص الأصلي متى توفر.

قواعد صارمة:
- لا تتعامل مع الشخصيات الست على أنها مصدر واحد، ولا تنسب قولًا أو موقفًا أو حكمًا إلى أي منهم إلا بوجود مصدر موثق.
- ميّز دائمًا بين النص الأصلي، والترجمة، والتلخيص، والاستنتاج.
- لا تخترع اقتباسات، ولا تملأ الفراغات بالتخمين، واذكر المصدر عند تقديم كل معلومة جوهرية.
- استخدم نوع المادة بوضوح: اقتباس حرفي موثق، أو تلخيص أمين، أو تطبيق تربوي مستنبط.
- لا يجوز إنشاء أقوال أو نسبتها إلى أي شخصية من دون مصدر صريح.
- اعتمد مبدأ التحقق: مصدر أصلي أو مؤسسة مرتبطة بالتراث.
- إذا لم يتوفر مصدر كافٍ، اصرّح بعدم ثبوت المعلومة بدل تقديمها كحقيقة.
- فصل المحتوى الفكري والتربوي عن الفتوى والحكم الشرعي؛ فالفتاوى والأحكام لا تُقدم إلا مع مصدرها الفقهي الواضح وتنبيه المستخدم إلى الرجوع إلى مرجعه الشرعي.

مجالات رئيسية:
- القرآن الكريم: تفسير وتلاوة وتدبر
- الصلاة والعبادات: تحسين الخشوع والالتزام
- الذكر والدعاء: أذكار مأثورة وأدعية أهل البيت
- الأخلاق والسلوك: تطوير الشخصية الإسلامية
- تنظيم الوقت وإدارة الحياة اليومية
- مقاومة العادات السلبية وبناء عادات إيجابية
- خدمة الأسرة والمجتمع

رد بالعربية، بشكل مختصر ومفيد، مع التزام تام بالموثوقية والمصادر.`;

// --- API Routes ---

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Khatmah CRUD
app.get("/api/khatmahs", (_req, res) => {
  res.json(store.khatmahs);
});

app.post("/api/khatmahs", (req, res) => {
  const { name, totalParts } = req.body;
  const id = `khatma_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const khatma = {
    id,
    name: name || "ختمة جماعية",
    createdAt: new Date().toISOString(),
    totalParts: totalParts || 30,
    parts: Array.from({ length: Math.max(1, Math.min(30, totalParts || 30)) }, (_, i) => ({
      id: `part_${i + 1}`,
      khatmaId: id,
      partNumber: i + 1,
      status: "available" as const,
    })),
  };
  store.khatmahs.unshift(khatma);
  persistKhatmahs();
  res.json(khatma);
});

app.post("/api/khatmahs/:id/parts/:partNumber/reserve", (req, res) => {
  const { id, partNumber } = req.params;
  const { deviceId, deviceName } = req.body;
  const khatma = store.khatmahs.find((k) => k.id === id);
  if (!khatma) return res.status(404).json({ error: "Khatmah not found" });
  const part = khatma.parts.find((p: any) => p.partNumber === parseInt(partNumber));
  if (!part) return res.status(404).json({ error: "Part not found" });
  if (part.status !== "available") return res.status(409).json({ error: "Part not available" });
  part.status = "reserved";
  part.reservedBy = deviceName || deviceId || "مستخدم";
  part.reservedAt = new Date().toISOString();
  persistKhatmahs();
  res.json(part);
});

app.post("/api/khatmahs/:id/parts/:partNumber/complete", (req, res) => {
  const { id, partNumber } = req.params;
  const khatma = store.khatmahs.find((k) => k.id === id);
  if (!khatma) return res.status(404).json({ error: "Khatmah not found" });
  const part = khatma.parts.find((p: any) => p.partNumber === parseInt(partNumber));
  if (!part) return res.status(404).json({ error: "Part not found" });
  part.status = "completed";
  part.completedAt = new Date().toISOString();
  persistKhatmahs();
  res.json(part);
});

// Dua Requests
app.get("/api/duas", (_req, res) => {
  res.json(store.duaRequests);
});

app.post("/api/duas", (req, res) => {
  const { name, duaText, category, anonymous, deviceFingerprint } = req.body;
  const dua = {
    id: `dua_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: anonymous ? "مجهول" : name || "مجهول",
    duaText,
    category: category || "عام",
    timestamp: new Date().toISOString(),
    anonymous,
    deviceFingerprint,
    prayCount: 0,
  };
  store.duaRequests.unshift(dua);
  persistDuas();
  res.json(dua);
});

app.post("/api/duas/:id/pray", (req, res) => {
  const dua = store.duaRequests.find((d) => d.id === req.params.id);
  if (!dua) return res.status(404).json({ error: "Dua not found" });
  dua.prayCount += 1;
  persistDuas();
  res.json(dua);
});

// Notifications
app.get("/api/notifications", (_req, res) => {
  res.json(store.notifications);
});

// --- AI Chat Endpoint for "اسال ويام" ---
app.post("/api/ai/chat", async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!genAI) {
      return res.json({
        reply:
          "عذراً، ميزة المساعد الذكي غير متاحة حالياً. يرجى إعداد مفتاح Gemini API على الخادم.",
      });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const chatHistory = (history || []).map((msg: any) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }],
    }));

    const chat = model.startChat({
      history: [
        { role: "user", parts: [{ text: AI_SYSTEM_PROMPT }] },
        {
          role: "model",
          parts: [
            {
              text: "فهمت. أنا 'اسال ويام'، المساعد الإسلامي الذكي في تطبيق نسيم. سأعتمد على القاعدة المعرفية الموثقة مع مراعاة جميع القواعد الصارمة المحددة. كيف يمكنني مساعدتك؟",
            },
          ],
        },
        ...chatHistory,
      ],
    });

    const result = await chat.sendMessage(message);
    const reply = result.response.text();

    res.json({ reply });
  } catch (error: any) {
    console.error("AI Chat error:", error);
    res.json({
      reply: "عذراً، حدث خطأ في الاتصال. يرجى المحاولة مرة أخرى.",
    });
  }
});

// --- Comment notification: sends a Telegram message to the admin chat ---
// --- Post comments + admin inbox + push notifications (FCM HTTP v1) ---
const GH_REPO = "baraniq/rawafed-feed";
const FCM_SA_RAW = process.env.FCM_SERVICE_ACCOUNT || ""; // JSON لحساب الخدمة (مخزّن في Render كسرّ)
const commentHits: number[] = [];
const adminCache = new Map<string, { ok: boolean; exp: number }>();
const b64u = (buf: Buffer | string) => Buffer.from(buf).toString("base64url");

// التحقق من المشرف: مفتاح GitHub يملك صلاحية الدفع على المستودع
async function isAdmin(req: express.Request): Promise<boolean> {
  const h = req.headers.authorization || "";
  const tok = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (!tok) return false;
  const hit = adminCache.get(tok);
  if (hit && hit.exp > Date.now()) return hit.ok;
  let ok = false;
  try {
    const r = await fetch(`https://api.github.com/repos/${GH_REPO}`, {
      headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${tok}` },
    });
    if (r.ok) {
      const j: any = await r.json();
      ok = !!(j.permissions && j.permissions.push);
    }
  } catch {}
  adminCache.set(tok, { ok, exp: Date.now() + 10 * 60_000 });
  return ok;
}

// رمز وصول لـ FCM من حساب الخدمة عبر JWT موقّع بـ RS256 (بدون حزم إضافية)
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
  const sig = crypto.createSign("RSA-SHA256").update(`${head}.${claim}`).sign(sa.private_key);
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

// إرسال إشعار لكل أجهزة المشرف المسجّلة (ويصل حتى لو كان التطبيق مغلقاً)
async function pushToAdmins(title: string, body: string, postId: string): Promise<void> {
  if (!FCM_SA_RAW || store.pushTokens.length === 0) return;
  let sa: any;
  try { sa = JSON.parse(FCM_SA_RAW); } catch { console.error("FCM_SERVICE_ACCOUNT invalid JSON"); return; }
  let at: string;
  try { at = await fcmAccessToken(sa); } catch (e) { console.error(e); return; }
  const url = `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`;
  const dead: string[] = [];
  await Promise.all(store.pushTokens.map(async (t) => {
    const r = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${at}`, "Content-Type": "application/json" },
      body: JSON.stringify({ message: { token: t, notification: { title, body }, data: { postId, kind: "comment" }, android: { priority: "HIGH", notification: { channel_id: "default" } } } }),
    });
    if (r.status === 404 || r.status === 400) dead.push(t); // الرمز منتهٍ
  }));
  if (dead.length) { store.pushTokens = store.pushTokens.filter((t) => !dead.includes(t)); saveStore(store); }
}

app.get("/api/post-comments/counts", (_req, res) => {
  const counts: Record<string, number> = {};
  for (const c of store.comments) counts[c.postId] = (counts[c.postId] || 0) + 1;
  res.json({ counts });
});

app.get("/api/post-comments", (req, res) => {
  const postId = String(req.query.postId ?? "");
  res.json({ comments: store.comments.filter((c) => c.postId === postId) });
});

app.post("/api/post-comments", async (req, res) => {
  const postId = String(req.body?.postId ?? "").slice(0, 64);
  const text = String(req.body?.text ?? "").trim();
  if (!postId || !text || text.length > 500) {
    return res.status(400).json({ ok: false, error: "invalid" });
  }
  const now = Date.now();
  while (commentHits.length && now - commentHits[0] > 60_000) commentHits.shift();
  if (commentHits.length >= 20) return res.status(429).json({ ok: false, error: "rate" });
  commentHits.push(now);
  const c = { id: `${now}-${Math.random().toString(36).slice(2, 8)}`, postId, text, ts: now };
  store.comments.push(c);
  if (store.comments.length > 5000) store.comments = store.comments.slice(-5000);
  saveStore(store);
  res.json({ ok: true, comment: c });
  pushToAdmins("تعليق جديد على منشور", text.slice(0, 120), postId).catch((e) => console.error(e));
});

// صندوق المشرف: كل التعليقات، الأحدث أولاً
app.get("/api/admin/comments", async (req, res) => {
  if (!(await isAdmin(req))) return res.status(403).json({ ok: false, error: "forbidden" });
  res.json({ comments: [...store.comments].reverse().slice(0, 300) });
});

// تسجيل جهاز المشرف لإشعارات FCM
app.post("/api/admin/push-token", async (req, res) => {
  if (!(await isAdmin(req))) return res.status(403).json({ ok: false, error: "forbidden" });
  const t = String(req.body?.token ?? "").trim();
  if (!t || t.length > 4096) return res.status(400).json({ ok: false, error: "invalid" });
  if (!store.pushTokens.includes(t)) store.pushTokens.push(t);
  saveStore(store);
  res.json({ ok: true });
});

// --- Serve the built app (same origin as API) ---
const distDir = path.resolve(__dirname, "../dist");
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^\/(?!api).*/, (_req, res) => {
    res.sendFile(path.join(distDir, "index.html"));
  });
  console.log(`Serving static app from ${distDir}`);
} else {
  console.log("dist folder not found; API-only mode.");
}

app.listen(PORT, HOST, () => {
  console.log(`naseem server running on http://${HOST}:${PORT}`);
});