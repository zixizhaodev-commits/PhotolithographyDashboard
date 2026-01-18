// src/app/api.ts

export type Machine = {
  id: number;
  name: string;
  status: string;            // RUNNING / DOWN / MAINTENANCE
  lastUpdatedUtc: string;    // ISO string
};

export type MachineLog = {
  id: number;
  machineId: number;
  status: string;            // RUNNING / DOWN / MAINTENANCE
  timestampUtc: string;      // ISO string
  machine?: any | null;      // backend may include null; we don't use it
};

export type Metrics = {
  machineId: number;
  windowStartUtc: string;
  windowEndUtc: string;
  uptimeMinutes: number;
  downtimeMinutes: number;
  maintenanceMinutes: number;
  uptimePercent: number;
};

const API_BASE = "http://localhost:5236";

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed: ${res.status}`);
  }

  // some endpoints may return empty responses; safe-guard
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    // @ts-ignore
    return undefined;
  }
  return res.json();
}

// -------------------- Machines --------------------

export async function getMachines(): Promise<Machine[]> {
  return http<Machine[]>("/api/Machines");
}

// 更正规：详情页直接拉单台机器（你后端已经有 GET /api/Machines/{id}）
export async function getMachineById(machineId: number): Promise<Machine> {
  return http<Machine>(`/api/Machines/${machineId}`);
}

// -------------------- Logs --------------------

export async function getLogs(machineId: number, limit = 50): Promise<MachineLog[]> {
  return http<MachineLog[]>(`/api/Machines/${machineId}/logs?limit=${limit}`);
}

export async function addLog(
  machineId: number,
  status: "RUNNING" | "DOWN" | "MAINTENANCE" | string,
  timestampUtc?: string | null
): Promise<MachineLog> {
  return http<MachineLog>(`/api/Machines/${machineId}/logs`, {
    method: "POST",
    body: JSON.stringify({
      status,
      timestampUtc: timestampUtc ?? null,
    }),
  });
}

// -------------------- Metrics --------------------

export async function getMetrics(machineId: number, hours = 24): Promise<Metrics> {
  return http<Metrics>(`/api/Machines/${machineId}/metrics?hours=${hours}`);
}
