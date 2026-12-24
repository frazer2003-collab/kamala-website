import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getTodayIso } from "@/lib/calendar";
import type { DiscountCodeRow } from "@/lib/discount-codes";

const MOCK_DIR = path.join(process.cwd(), ".data");
const MOCK_PATH = path.join(MOCK_DIR, "discount-codes-mock.json");

function shiftIsoDate(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function seedRows(todayIso: string): DiscountCodeRow[] {
  const created = `${todayIso}T08:00:00.000Z`;
  return [
    {
      id: "mock-live-welcome",
      code: "WELCOME10",
      percent_off: 10,
      room_id: null,
      valid_until: null,
      max_uses: null,
      uses_count: 2,
      label: "Welcome back",
      active: true,
      created_at: created,
    },
    {
      id: "mock-live-soon",
      code: "GARDEN15",
      percent_off: 15,
      room_id: "garden",
      valid_until: shiftIsoDate(todayIso, 3),
      max_uses: 8,
      uses_count: 3,
      label: null,
      active: true,
      created_at: created,
    },
    {
      id: "mock-expired",
      code: "OLDCODE",
      percent_off: 20,
      room_id: null,
      valid_until: shiftIsoDate(todayIso, -1),
      max_uses: null,
      uses_count: 4,
      label: "Last month",
      active: true,
      created_at: created,
    },
    {
      id: "mock-disabled",
      code: "STAFFOFF",
      percent_off: 12,
      room_id: null,
      valid_until: shiftIsoDate(todayIso, 20),
      max_uses: null,
      uses_count: 1,
      label: null,
      active: false,
      created_at: created,
    },
    {
      id: "mock-exhausted",
      code: "USEDUP5",
      percent_off: 5,
      room_id: null,
      valid_until: null,
      max_uses: 5,
      uses_count: 5,
      label: null,
      active: true,
      created_at: created,
    },
  ];
}

async function readRows(): Promise<DiscountCodeRow[]> {
  try {
    const raw = await readFile(MOCK_PATH, "utf8");
    const parsed = JSON.parse(raw) as DiscountCodeRow[];
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Seed on first local run.
  }

  const seeded = seedRows(getTodayIso());
  await writeRows(seeded);
  return seeded;
}

async function writeRows(rows: DiscountCodeRow[]) {
  await mkdir(MOCK_DIR, { recursive: true });
  await writeFile(MOCK_PATH, `${JSON.stringify(rows, null, 2)}\n`, "utf8");
}

export async function listDiscountCodeRows() {
  const rows = await readRows();
  return [...rows].sort((left, right) => right.created_at.localeCompare(left.created_at));
}

export async function findDiscountCodeRowByNormalizedCode(normalizedCode: string) {
  const rows = await readRows();
  return (
    rows.find((row) => row.code.trim().toUpperCase() === normalizedCode) ?? null
  );
}

export async function deleteExpiredDiscountCodeRows(todayIso: string) {
  const rows = await readRows();
  const kept = rows.filter(
    (row) => !(row.valid_until && row.valid_until < todayIso),
  );
  const deleted = rows.length - kept.length;
  if (deleted > 0) {
    await writeRows(kept);
  }
  return deleted;
}

export async function insertDiscountCodeRow(row: {
  code: string;
  percent_off: number;
  room_id: string | null;
  valid_until: string | null;
  max_uses: number | null;
  label: string | null;
}) {
  const rows = await readRows();
  const exists = rows.some(
    (existing) => existing.code.trim().toLowerCase() === row.code.trim().toLowerCase(),
  );
  if (exists) {
    return { code: "23505" };
  }

  rows.push({
    id: `mock-${Date.now()}`,
    code: row.code,
    percent_off: row.percent_off,
    room_id: row.room_id,
    valid_until: row.valid_until,
    max_uses: row.max_uses,
    uses_count: 0,
    label: row.label,
    active: true,
    created_at: new Date().toISOString(),
  });
  await writeRows(rows);
  return null;
}

export async function deactivateDiscountCodeRow(codeId: string) {
  const rows = await readRows();
  await writeRows(
    rows.map((row) => (row.id === codeId ? { ...row, active: false } : row)),
  );
}

export async function deleteDiscountCodeRow(codeId: string) {
  const rows = await readRows();
  await writeRows(rows.filter((row) => row.id !== codeId));
}

export async function getDiscountCodeUsesCount(codeId: string) {
  const rows = await readRows();
  return rows.find((row) => row.id === codeId)?.uses_count ?? null;
}

export async function setDiscountCodeUsesCount(codeId: string, usesCount: number) {
  const rows = await readRows();
  await writeRows(
    rows.map((row) => (row.id === codeId ? { ...row, uses_count: usesCount } : row)),
  );
}

export function getLocalDiscountCodeMockPath() {
  return MOCK_PATH;
}
