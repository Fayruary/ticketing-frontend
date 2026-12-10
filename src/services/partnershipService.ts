import { apiFetch } from "../lib/api";
import type { CooperationPackage } from "./packageService";

export type PartnershipStatus =
  | "pending"
  | "revision_requested"
  | "approved"
  | "rejected";

export type PartnershipPaymentStatus =
  | "not_required"
  | "unpaid"
  | "paid"
  | "failed"
  | "expired";

export interface TicketCategoryDraft {
  name: string;
  price: number;
  stock: number;
  description?: string;
}

export interface PartnershipLog {
  id: string;
  submission_id: string;
  actor_id: string;
  actor_name?: string;
  actor_role: "user" | "admin";
  action:
    | "submitted"
    | "resubmitted"
    | "revision_requested"
    | "approved"
    | "rejected"
    | "invoiced"
    | "paid"
    | "payment_failed";
  from_status?: string | null;
  to_status: string;
  note?: string | null;
  created_at: string;
}

export interface EventMetrics {
  total_categories: number;
  remaining_stock: number;
  online_tickets_sold: number;
  offline_tickets_sold: number;
  tickets_sold: number;
  gross_revenue: number;
}

export interface PartnershipSubmission {
  id: string;
  submission_code: string;
  user_id: string;
  package_id: number | null;
  package_name: string;
  package_duration?: string | null;
  package_price: number | string;
  includes_banner?: boolean;
  organizer_id?: string | null;
  event_id?: string | null;
  event_status?: "draft" | "published" | "finished" | "cancelled" | null;
  live_event_name?: string | null;
  live_event_poster?: string | null;
  live_event_date?: string | null;
  eo_name: string;
  company_name?: string | null;
  pic_name: string;
  pic_email: string;
  pic_phone: string;
  event_name: string;
  event_genre?: string | null;
  event_city: string;
  event_venue: string;
  estimated_capacity?: number | null;
  event_date: string;
  event_time?: string | null;
  poster_url?: string | null;
  event_description: string;
  ticket_categories_draft: TicketCategoryDraft[];
  eo_notes?: string | null;
  banner_title?: string | null;
  banner_image?: string | null;
  banner_id?: number | null;
  banner_is_active?: boolean | null;
  invoice_code?: string | null;
  payment_status: PartnershipPaymentStatus;
  payment_method?: string | null;
  snap_token?: string | null;
  midtrans_transaction_id?: string | null;
  paid_at?: string | null;
  client_key?: string;
  status: PartnershipStatus;
  admin_note?: string | null;
  revision_count: number;
  reviewed_by?: string | null;
  reviewer_name?: string | null;
  reviewed_at?: string | null;
  account_name?: string;
  account_email?: string;
  created_at: string;
  updated_at: string;
  logs?: PartnershipLog[];
  event_metrics?: EventMetrics | null;
}

export interface PartnershipCounts {
  total: number;
  pending: number;
  revision_requested: number;
  approved: number;
  rejected: number;
  unpaid_approved: number;
  paid_approved: number;
}

export interface AdminPartnershipListResponse {
  submissions: PartnershipSubmission[];
  counts: PartnershipCounts;
}

export interface CreatePartnershipPayload {
  package_id: number;
  eo_name: string;
  company_name?: string;
  pic_name: string;
  pic_email: string;
  pic_phone: string;
  event_name: string;
  event_genre?: string;
  event_city: string;
  event_venue: string;
  estimated_capacity?: number | string | null;
  event_date: string;
  event_time?: string;
  poster_url?: string;
  event_description: string;
  ticket_categories_draft: TicketCategoryDraft[];
  eo_notes?: string;
  banner_title?: string;
  banner_image?: string;
}

export function packageSupportsBanner(
  pkg?: Partial<CooperationPackage> | null
): boolean {
  if (!pkg) return false;
  if (typeof pkg.includes_banner === "boolean") {
    return pkg.includes_banner;
  }
  return /3\s*bulan|6\s*bulan/i.test(`${pkg.name || ""} ${pkg.duration || ""}`);
}

export async function uploadPartnershipPoster(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("poster", file);
  const res = await apiFetch<{ url: string }>("/partnerships/upload-poster", {
    method: "POST",
    body: formData,
  });
  return res.url;
}

export async function uploadPartnershipBanner(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("image", file);
  const res = await apiFetch<{ url: string }>("/partnerships/upload-banner", {
    method: "POST",
    body: formData,
  });
  return res.url;
}

export async function createPartnershipSubmission(
  payload: CreatePartnershipPayload
): Promise<PartnershipSubmission> {
  return apiFetch<PartnershipSubmission>("/partnerships", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getMyPartnerships(
  status?: string
): Promise<PartnershipSubmission[]> {
  const qs = status && status !== "all" ? `?status=${encodeURIComponent(status)}` : "";
  const res = await apiFetch<PartnershipSubmission[]>(`/partnerships/my${qs}`);
  return Array.isArray(res) ? res : [];
}

export async function getAllPartnerships(params?: {
  status?: string;
  payment_status?: string;
  search?: string;
}): Promise<AdminPartnershipListResponse> {
  const sp = new URLSearchParams();
  if (params?.status && params.status !== "all") sp.set("status", params.status);
  if (params?.payment_status && params.payment_status !== "all") {
    sp.set("payment_status", params.payment_status);
  }
  if (params?.search?.trim()) sp.set("search", params.search.trim());
  const qs = sp.toString();
  const res = await apiFetch<AdminPartnershipListResponse>(
    `/partnerships${qs ? `?${qs}` : ""}`
  );
  return {
    submissions: Array.isArray(res?.submissions) ? res.submissions : [],
    counts: res?.counts || {
      total: 0,
      pending: 0,
      revision_requested: 0,
      approved: 0,
      rejected: 0,
      unpaid_approved: 0,
      paid_approved: 0,
    },
  };
}

export async function getPartnershipById(
  id: string
): Promise<PartnershipSubmission> {
  return apiFetch<PartnershipSubmission>(`/partnerships/${id}`);
}

export async function resubmitPartnership(
  id: string,
  payload: CreatePartnershipPayload
): Promise<PartnershipSubmission> {
  return apiFetch<PartnershipSubmission>(`/partnerships/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function approvePartnership(
  id: string,
  adminNote?: string
): Promise<PartnershipSubmission> {
  return apiFetch<PartnershipSubmission>(`/partnerships/${id}/approve`, {
    method: "POST",
    body: JSON.stringify({ admin_note: adminNote || "" }),
  });
}

export async function requestPartnershipRevision(
  id: string,
  adminNote: string
): Promise<PartnershipSubmission> {
  return apiFetch<PartnershipSubmission>(`/partnerships/${id}/request-revision`, {
    method: "POST",
    body: JSON.stringify({ admin_note: adminNote }),
  });
}

export async function rejectPartnership(
  id: string,
  adminNote: string
): Promise<PartnershipSubmission> {
  return apiFetch<PartnershipSubmission>(`/partnerships/${id}/reject`, {
    method: "POST",
    body: JSON.stringify({ admin_note: adminNote }),
  });
}

export async function getPartnershipPaymentStatus(
  id: string
): Promise<PartnershipSubmission> {
  return apiFetch<PartnershipSubmission>(`/partnerships/${id}/payment-status`);
}

export async function recreatePartnershipPayment(
  id: string
): Promise<PartnershipSubmission> {
  return apiFetch<PartnershipSubmission>(`/partnerships/${id}/recreate-payment`, {
    method: "POST",
  });
}

export async function simulatePartnershipPayment(
  id: string
): Promise<PartnershipSubmission> {
  return apiFetch<PartnershipSubmission>(`/partnerships/${id}/simulate-payment`, {
    method: "POST",
  });
}
