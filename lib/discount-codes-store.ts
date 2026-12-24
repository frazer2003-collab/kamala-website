import { getTodayIso } from "@/lib/calendar";
import {
  isDiscountCodeExpired,
  mapDiscountCodeRow,
  type DiscountCode,
  type DiscountCodeRow,
} from "@/lib/discount-codes";

export function usesLocalDiscountCodeMock() {
  return (
    (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) &&
    process.env.KAMALA_LOCAL_DISCOUNT_MOCK === "1"
  );
}

async function loadDiscountCodeStore() {
  if (usesLocalDiscountCodeMock()) {
    return import("@/lib/discount-codes-local-mock");
  }

  const { createStaffSupabaseClient, hasStaffSupabaseConfig } = await import(
    "@/lib/supabase"
  );
  if (!hasStaffSupabaseConfig()) {
    return null;
  }

  return {
    listDiscountCodeRows: async () => {
      const supabase = createStaffSupabaseClient();
      const { data, error } = await supabase
        .from("discount_codes")
        .select("*")
        .order("created_at", { ascending: false });
      if (error || !data) {
        return [] as DiscountCodeRow[];
      }
      return data as DiscountCodeRow[];
    },
    findDiscountCodeRowByNormalizedCode: async (normalizedCode: string) => {
      const supabase = createStaffSupabaseClient();
      const { data, error } = await supabase
        .from("discount_codes")
        .select("*")
        .ilike("code", normalizedCode)
        .maybeSingle();
      if (error || !data) {
        return null;
      }
      return data as DiscountCodeRow;
    },
    deleteExpiredDiscountCodeRows: async (todayIso: string) => {
      const supabase = createStaffSupabaseClient();
      const { data, error } = await supabase
        .from("discount_codes")
        .delete()
        .not("valid_until", "is", null)
        .lt("valid_until", todayIso)
        .select("id");
      if (error || !data) {
        return 0;
      }
      return data.length;
    },
    insertDiscountCodeRow: async (row: {
      code: string;
      percent_off: number;
      room_id: string | null;
      valid_until: string | null;
      max_uses: number | null;
      label: string | null;
    }) => {
      const supabase = createStaffSupabaseClient();
      const { error } = await supabase.from("discount_codes").insert(row);
      return error;
    },
    deactivateDiscountCodeRow: async (codeId: string) => {
      const supabase = createStaffSupabaseClient();
      await supabase.from("discount_codes").update({ active: false }).eq("id", codeId);
    },
    deleteDiscountCodeRow: async (codeId: string) => {
      const supabase = createStaffSupabaseClient();
      await supabase.from("discount_codes").delete().eq("id", codeId);
    },
    getDiscountCodeUsesCount: async (codeId: string) => {
      const supabase = createStaffSupabaseClient();
      const { data: row } = await supabase
        .from("discount_codes")
        .select("uses_count")
        .eq("id", codeId)
        .maybeSingle();
      return row?.uses_count ?? null;
    },
    setDiscountCodeUsesCount: async (codeId: string, usesCount: number) => {
      const supabase = createStaffSupabaseClient();
      await supabase
        .from("discount_codes")
        .update({ uses_count: usesCount })
        .eq("id", codeId);
    },
  };
}

/** Permanently delete codes whose last valid day is before today. */
export async function deleteExpiredDiscountCodes(
  todayIso: string = getTodayIso(),
): Promise<number> {
  const store = await loadDiscountCodeStore();
  if (!store) {
    return 0;
  }

  return store.deleteExpiredDiscountCodeRows(todayIso);
}

export async function getStaffDiscountCodes(): Promise<DiscountCode[]> {
  const store = await loadDiscountCodeStore();
  if (!store) {
    return [];
  }

  const todayIso = getTodayIso();
  await store.deleteExpiredDiscountCodeRows(todayIso);
  const rows = await store.listDiscountCodeRows();
  return rows
    .map(mapDiscountCodeRow)
    .filter((code) => !isDiscountCodeExpired(code.validUntil, todayIso));
}

export async function getDiscountCodeByNormalizedCode(
  normalizedCode: string,
): Promise<DiscountCode | null> {
  if (!normalizedCode) {
    return null;
  }

  const store = await loadDiscountCodeStore();
  if (!store) {
    return null;
  }

  const todayIso = getTodayIso();
  const row = await store.findDiscountCodeRowByNormalizedCode(normalizedCode);
  await store.deleteExpiredDiscountCodeRows(todayIso);

  if (!row) {
    return null;
  }

  return mapDiscountCodeRow(row);
}

export async function insertDiscountCode(input: {
  code: string;
  percentOff: number;
  roomId: string | null;
  validUntil: string | null;
  maxUses: number | null;
  label: string | null;
}): Promise<{ error: { code?: string } | null }> {
  const store = await loadDiscountCodeStore();
  if (!store) {
    return { error: { code: "not_configured" } };
  }

  await store.deleteExpiredDiscountCodeRows(getTodayIso());
  const error = await store.insertDiscountCodeRow({
    code: input.code,
    percent_off: input.percentOff,
    room_id: input.roomId,
    valid_until: input.validUntil,
    max_uses: input.maxUses,
    label: input.label,
  });

  return { error };
}

export async function deactivateDiscountCodeById(codeId: string) {
  const store = await loadDiscountCodeStore();
  if (!store || !codeId) {
    return;
  }

  await store.deleteExpiredDiscountCodeRows(getTodayIso());
  await store.deactivateDiscountCodeRow(codeId);
}

export async function deleteDiscountCodeById(codeId: string) {
  const store = await loadDiscountCodeStore();
  if (!store || !codeId) {
    return;
  }

  await store.deleteExpiredDiscountCodeRows(getTodayIso());
  await store.deleteDiscountCodeRow(codeId);
}

export async function releaseDiscountCodeUse(codeId: string) {
  const store = await loadDiscountCodeStore();
  if (!store || !codeId) {
    return;
  }

  const usesCount = await store.getDiscountCodeUsesCount(codeId);
  if (usesCount === null || usesCount <= 0) {
    return;
  }

  await store.setDiscountCodeUsesCount(codeId, usesCount - 1);
}
