import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isDeskEditRecordKind,
  isDeskEditRequestStatus,
  type DeskEditProposal,
  type DeskEditRecordKind,
  type DeskEditRequestStatus,
  type DeskRecordEditRequest,
} from "@/lib/desk-edit-requests";
import {
  expenseRecordToEditProposal,
  laundryRecordToEditProposal,
  tripSaleToEditProposal,
} from "@/lib/desk-edit-snapshots";
import {
  getDeskExpense,
  getDeskLaundry,
  getDeskTourSale,
} from "@/lib/desk-ops-data";
import {
  isDeskLocalMock,
  mockClearPendingDeskEditRequest,
  mockGetDeskEditRequest,
  mockListPendingDeskEditRequests,
  mockResolveDeskEditRequest,
  mockUpsertDeskEditRequest,
} from "@/lib/desk-local-mock";
import { DESK_PROPERTY_ID } from "@/lib/desk-property";
import {
  createStaffSupabaseClient,
  hasStaffSupabaseConfig,
} from "@/lib/supabase";

type EditRequestRow = {
  id: string;
  property_id: string;
  record_kind: string;
  record_id: string;
  record_label: string;
  previous: DeskEditProposal | null;
  proposed: DeskEditProposal;
  requested_by: string;
  status: DeskEditRequestStatus;
  created_at: string;
  updated_at: string;
};

type Table<Row> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: [];
};

type EditRequestDatabase = {
  public: {
    Tables: {
      desk_record_edit_requests: Table<EditRequestRow>;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

function client(): SupabaseClient<EditRequestDatabase> {
  return createStaffSupabaseClient() as unknown as SupabaseClient<EditRequestDatabase>;
}

function throwIfError(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

function mapRow(row: EditRequestRow): DeskRecordEditRequest | null {
  if (!isDeskEditRecordKind(row.record_kind)) return null;
  if (!isDeskEditRequestStatus(row.status)) return null;
  return {
    id: row.id,
    recordKind: row.record_kind,
    recordId: row.record_id,
    recordLabel: row.record_label,
    previous: row.previous ?? null,
    proposed: row.proposed,
    requestedBy: row.requested_by,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function livePreviousForRequest(
  request: DeskRecordEditRequest,
): Promise<DeskEditProposal | null> {
  if (request.recordKind === "laundry") {
    const record = await getDeskLaundry(request.recordId);
    return record ? laundryRecordToEditProposal(record) : null;
  }
  if (request.recordKind === "trip") {
    const sale = await getDeskTourSale(request.recordId);
    return sale ? tripSaleToEditProposal(sale) : null;
  }
  const expense = await getDeskExpense(request.recordId);
  return expense ? expenseRecordToEditProposal(expense) : null;
}

async function withPrevious(
  request: DeskRecordEditRequest,
): Promise<DeskRecordEditRequest> {
  if (request.previous) return request;
  return { ...request, previous: await livePreviousForRequest(request) };
}

export async function listPendingDeskEditRequests(): Promise<
  DeskRecordEditRequest[]
> {
  if (isDeskLocalMock()) {
    return Promise.all(mockListPendingDeskEditRequests().map(withPrevious));
  }
  if (!hasStaffSupabaseConfig()) return [];
  const { data, error } = await client()
    .from("desk_record_edit_requests")
    .select("*")
    .eq("property_id", DESK_PROPERTY_ID)
    .eq("status", "pending")
    .order("updated_at", { ascending: false });
  throwIfError(error);
  const mapped = (data ?? [])
    .map(mapRow)
    .filter((row): row is DeskRecordEditRequest => Boolean(row));
  return Promise.all(mapped.map(withPrevious));
}

export async function upsertDeskEditRequest(input: {
  recordKind: DeskEditRecordKind;
  recordId: string;
  recordLabel: string;
  previous: DeskEditProposal | null;
  proposed: DeskEditProposal;
  requestedBy: string;
}): Promise<DeskRecordEditRequest> {
  if (isDeskLocalMock()) return mockUpsertDeskEditRequest(input);
  const stamp = new Date().toISOString();
  const existing = await client()
    .from("desk_record_edit_requests")
    .select("*")
    .eq("property_id", DESK_PROPERTY_ID)
    .eq("record_kind", input.recordKind)
    .eq("record_id", input.recordId)
    .eq("status", "pending")
    .maybeSingle();
  throwIfError(existing.error);
  if (existing.data) {
    const { data, error } = await client()
      .from("desk_record_edit_requests")
      .update({
        record_label: input.recordLabel,
        previous: input.previous,
        proposed: input.proposed,
        requested_by: input.requestedBy,
        updated_at: stamp,
      })
      .eq("property_id", DESK_PROPERTY_ID)
      .eq("id", existing.data.id)
      .select("*")
      .single();
    throwIfError(error);
    const mapped = data ? mapRow(data) : null;
    if (!mapped) throw new Error("Edit request was not saved.");
    return mapped;
  }
  const { data, error } = await client()
    .from("desk_record_edit_requests")
    .insert({
      property_id: DESK_PROPERTY_ID,
      record_kind: input.recordKind,
      record_id: input.recordId,
      record_label: input.recordLabel,
      previous: input.previous,
      proposed: input.proposed,
      requested_by: input.requestedBy,
      status: "pending",
    })
    .select("*")
    .single();
  throwIfError(error);
  const mapped = data ? mapRow(data) : null;
  if (!mapped) throw new Error("Edit request was not saved.");
  return mapped;
}

export async function getDeskEditRequest(id: string) {
  if (isDeskLocalMock()) {
    const request = mockGetDeskEditRequest(id);
    return request ? withPrevious(request) : null;
  }
  if (!hasStaffSupabaseConfig() || !id) return null;
  const { data, error } = await client()
    .from("desk_record_edit_requests")
    .select("*")
    .eq("property_id", DESK_PROPERTY_ID)
    .eq("id", id)
    .maybeSingle();
  throwIfError(error);
  const mapped = data ? mapRow(data) : null;
  return mapped ? withPrevious(mapped) : null;
}

export async function resolveDeskEditRequest(
  id: string,
  status: "confirmed" | "rejected" | "cancelled",
) {
  if (isDeskLocalMock()) return mockResolveDeskEditRequest(id, status);
  const current = await getDeskEditRequest(id);
  if (!current || current.status !== "pending") {
    throw new Error("That edit request is no longer waiting.");
  }
  const { error } = await client()
    .from("desk_record_edit_requests")
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("property_id", DESK_PROPERTY_ID)
    .eq("id", id)
    .eq("status", "pending");
  throwIfError(error);
  return { ...current, status };
}

export async function clearPendingDeskEditRequest(
  kind: DeskEditRecordKind,
  recordId: string,
) {
  if (isDeskLocalMock()) {
    mockClearPendingDeskEditRequest(kind, recordId);
    return;
  }
  if (!hasStaffSupabaseConfig()) return;
  const { error } = await client()
    .from("desk_record_edit_requests")
    .update({
      status: "confirmed",
      updated_at: new Date().toISOString(),
    })
    .eq("property_id", DESK_PROPERTY_ID)
    .eq("record_kind", kind)
    .eq("record_id", recordId)
    .eq("status", "pending");
  throwIfError(error);
}
