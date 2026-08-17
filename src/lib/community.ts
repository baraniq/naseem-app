import { Khatma, KhatmaPart, DuaRequest } from "../types";

const API_BASE: string = (import.meta as any).env?.VITE_API_URL?.replace(/\/$/, "") || "/api";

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

export async function fetchKhatmahs(): Promise<Khatma[]> {
  const res = await fetch(`${API_BASE}/khatmahs`);
  if (!res.ok) throw new Error("Failed to fetch khatmahs");
  return res.json();
}

export async function createKhatmah(name: string, totalParts: number): Promise<Khatma> {
  const res = await fetch(`${API_BASE}/khatmahs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, totalParts }),
  });
  if (!res.ok) throw new Error("Failed to create khatmah");
  return res.json();
}

export async function reservePart(khatmaId: string, partNumber: number): Promise<KhatmaPart> {
  const device = getDeviceProfile();
  const res = await fetch(`${API_BASE}/khatmahs/${khatmaId}/parts/${partNumber}/reserve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ deviceId: device.id, deviceName: device.name }),
  });
  if (!res.ok) throw new Error("Failed to reserve part");
  return res.json();
}

export async function completePart(khatmaId: string, partNumber: number): Promise<KhatmaPart> {
  const device = getDeviceProfile();
  const res = await fetch(`${API_BASE}/khatmahs/${khatmaId}/parts/${partNumber}/complete`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ deviceId: device.id }),
  });
  if (!res.ok) throw new Error("Failed to complete part");
  return res.json();
}

export async function fetchDuaRequests(): Promise<DuaRequest[]> {
  const res = await fetch(`${API_BASE}/duas`);
  if (!res.ok) throw new Error("Failed to fetch duas");
  return res.json();
}

export async function submitDuaRequest(
  name: string,
  duaText: string,
  category: string,
  anonymous: boolean
): Promise<DuaRequest> {
  const device = getDeviceProfile();
  const res = await fetch(`${API_BASE}/duas`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, duaText, category, anonymous, deviceFingerprint: device.id }),
  });
  if (!res.ok) throw new Error("Failed to submit dua");
  return res.json();
}

export async function prayForDua(duaId: string): Promise<DuaRequest> {
  const res = await fetch(`${API_BASE}/duas/${duaId}/pray`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("Failed to pray for dua");
  return res.json();
}
