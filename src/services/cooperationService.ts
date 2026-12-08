import { apiFetch } from "../lib/api";
import type { Event } from "./eventService";
import type { Organizer } from "./organizerService";
import type { TicketCategory } from "./ticketService";

export interface CooperationTicketCategoryInput {
  name: string;
  price: number;
  stock: number;
}

export interface CooperationSubmitPayload {
  organizer_name: string;
  company_name?: string;
  organizer_email: string;
  organizer_phone: string;
  organizer_address?: string;

  package_id?: number | string;
  package_name: string;
  package_duration: string;
  package_price: number;

  name: string;
  city: string;
  venue: string;
  capacity?: number | string;
  event_date: string;
  event_time?: string;
  genre?: string;
  poster?: string;
  description?: string;

  ticket_categories: CooperationTicketCategoryInput[];
}

export interface CooperationSubmitResult {
  event: Event;
  organizer: Organizer;
  ticket_categories: TicketCategory[];
  invoice_code: string;
  snap_token: string;
  redirect_url?: string;
  client_key?: string;
}

export interface CooperationStatusResult {
  event: Event;
  ticket_categories: TicketCategory[];
}

export async function submitCooperation(
  payload: CooperationSubmitPayload
): Promise<CooperationSubmitResult> {
  return apiFetch<CooperationSubmitResult>("/cooperation/submit", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getCooperationStatus(
  idOrInvoice: string
): Promise<CooperationStatusResult> {
  return apiFetch<CooperationStatusResult>(
    `/cooperation/${encodeURIComponent(idOrInvoice)}/status`
  );
}

export async function simulateCooperationPayment(
  idOrInvoice: string
): Promise<CooperationStatusResult> {
  return apiFetch<CooperationStatusResult>(
    `/cooperation/${encodeURIComponent(idOrInvoice)}/simulate-payment`,
    {
      method: "POST",
    }
  );
}
