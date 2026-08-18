import { Khatma, KhatmaPart, DuaRequest } from "../types";
import { db } from "./firebase";
import {
  ref,
  get,
  set,
  update,
  remove,
  onValue,
  off,
  DataSnapshot,
} from "firebase/database";

function getDeviceId(): string {
  let id = localStorage.getItem("naseem_device_id");
  if (!id) {
    id = `dev_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem("naseem_device_id", id);
  }
  return id;
}

export function getDeviceProfile() {
  return {
    id: getDeviceId(),
    name: `مستخدم_${getDeviceId().slice(-4)}`,
  };
}

function partsToArray(khatma: any): KhatmaPart[] {
  if (Array.isArray(khatma.parts)) return khatma.parts;
  if (khatma.parts && typeof khatma.parts === "object") {
    const parts: KhatmaPart[] = [];
    for (const key of Object.keys(khatma.parts)) {
      const p = khatma.parts[key];
      parts.push({
        id: p.id || `${khatma.id}_part_${p.partNumber}`,
        khatmaId: khatma.id,
        partNumber: p.partNumber,
        status: p.status || "available",
        reservedBy: p.reservedBy,
        completedAt: p.completedAt,
      });
    }
    return parts.sort((a, b) => a.partNumber - b.partNumber);
  }
  return [];
}

function rawToKhatma(raw: any): Khatma {
  return {
    id: raw.id,
    name: raw.name || "ختمة جماعية",
    createdAt: raw.createdAt || "",
    totalParts: raw.totalParts || (raw.parts ? Object.keys(raw.parts).length : 30),
    parts: partsToArray(raw),
  };
}

function rawToDua(raw: any): DuaRequest {
  return {
    id: raw.id,
    name: raw.name || "مجهول",
    duaText: raw.duaText || "",
    category: raw.category || "عام",
    timestamp: raw.timestamp || "",
    anonymous: !!raw.anonymous,
    deviceFingerprint: raw.deviceFingerprint || "",
    prayCount: raw.prayCount || 0,
  };
}

// --- Real-time subscriptions ---

export function subscribeKhatmahs(callback: (khatmahs: Khatma[]) => void): () => void {
  const khatmahsRef = ref(db, "khatmahs");
  const handler = (snapshot: DataSnapshot) => {
    const val = snapshot.val();
    if (!val) return callback([]);
    const list = Object.values(val)
      .map(rawToKhatma)
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    callback(list);
  };
  onValue(khatmahsRef, handler);
  return () => off(khatmahsRef, "value", handler);
}

export function subscribeDuas(callback: (duas: DuaRequest[]) => void): () => void {
  const duasRef = ref(db, "duas");
  const handler = (snapshot: DataSnapshot) => {
    const val = snapshot.val();
    if (!val) return callback([]);
    const list = Object.values(val)
      .map(rawToDua)
      .sort((a, b) => (b.timestamp || "").localeCompare(a.timestamp || ""));
    callback(list);
  };
  onValue(duasRef, handler);
  return () => off(duasRef, "value", handler);
}

// --- Khatmah CRUD ---

export async function fetchKhatmahs(): Promise<Khatma[]> {
  const snap = await get(ref(db, "khatmahs"));
  const val = snap.val();
  if (!val) return [];
  return Object.values(val)
    .map(rawToKhatma)
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
}

export async function createKhatmah(name: string, totalParts: number): Promise<Khatma> {
  const id = `khatma_${Date.now()}`;
  const createdAt = new Date().toISOString();
  const parts: Record<number, any> = {};
  const count = Math.max(1, Math.min(30, totalParts || 30));
  for (let i = 1; i <= count; i++) {
    parts[i] = { partNumber: i, status: "available" };
  }
  const data = { id, name: name || "ختمة جماعية", createdAt, totalParts: count, parts };
  await set(ref(db, `khatmahs/${id}`), data);
  return rawToKhatma(data);
}

export async function reservePart(khatmaId: string, partNumber: number): Promise<KhatmaPart> {
  const device = getDeviceProfile();
  await update(ref(db, `khatmahs/${khatmaId}/parts/${partNumber}`), {
    status: "reserved",
    reservedBy: device.name,
    reservedAt: new Date().toISOString(),
  });
  return { id: `${khatmaId}_part_${partNumber}`, khatmaId, partNumber, status: "reserved", reservedBy: device.name };
}

export async function completePart(khatmaId: string, partNumber: number): Promise<KhatmaPart> {
  await update(ref(db, `khatmahs/${khatmaId}/parts/${partNumber}`), {
    status: "completed",
    completedAt: new Date().toISOString(),
  });
  return { id: `${khatmaId}_part_${partNumber}`, khatmaId, partNumber, status: "completed" };
}

// --- Dua Requests ---

export async function fetchDuaRequests(): Promise<DuaRequest[]> {
  const snap = await get(ref(db, "duas"));
  const val = snap.val();
  if (!val) return [];
  return Object.values(val)
    .map(rawToDua)
    .sort((a, b) => (b.timestamp || "").localeCompare(a.timestamp || ""));
}

export async function submitDuaRequest(
  name: string,
  duaText: string,
  category: string,
  anonymous: boolean
): Promise<DuaRequest> {
  const device = getDeviceProfile();
  const id = `dua_${Date.now()}`;
  const dua = {
    id,
    name: anonymous ? "مجهول" : name || "مجهول",
    duaText,
    category: category || "عام",
    timestamp: new Date().toISOString(),
    anonymous,
    deviceFingerprint: device.id,
    prayCount: 0,
  };
  await set(ref(db, `duas/${id}`), dua);
  return rawToDua(dua);
}

export async function prayForDua(duaId: string): Promise<DuaRequest> {
  const duaRef = ref(db, `duas/${duaId}`);
  const snap = await get(duaRef);
  const val = snap.val();
  if (!val) throw new Error("Dua not found");
  const newCount = (val.prayCount || 0) + 1;
  await update(duaRef, { prayCount: newCount });
  return rawToDua({ ...val, prayCount: newCount });
}

// --- Notifications (kept for compatibility) ---

export async function fetchNotifications(): Promise<any[]> {
  const snap = await get(ref(db, "notifications"));
  const val = snap.val();
  return val ? Object.values(val) : [];
}

export async function clearAllCommunityData(): Promise<void> {
  await remove(ref(db, "khatmahs"));
  await remove(ref(db, "duas"));
}

export { getDeviceId };