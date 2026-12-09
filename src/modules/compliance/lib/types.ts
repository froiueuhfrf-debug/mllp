export type Role = 'client' | 'vendor' | 'admin';
export type VendorStatus = 'draft' | 'pending' | 'approved' | 'rejected';
export type FirmStatus = 'draft' | 'submitted' | 'allotted' | 'active' | 'declined';
export type AssignStatus = 'submitted' | 'in_progress' | 'qc' | 'review' | 'completed';
export type RenewalPeriod = 'monthly' | 'quarterly' | 'annual';

export interface Profile { id: string; email: string; full_name: string; phone?: string | null | undefined; role: Role; created_at?: string | undefined }

export interface FormField { key: string; label: string; type: 'text' | 'number' | 'textarea' | 'date' | 'select' | 'file'; required?: boolean | undefined; options?: string[] | undefined }
export interface PortalSection { section: string; fields: { label: string; src: string }[] }
export interface Service {
  id: string; category: string; name: string; description: string; base_fee: number; sla_days: number;
  checklist: string[]; form_fields: FormField[]; steps: string[]; portal: PortalSection[];
  renewable: RenewalPeriod | null; active?: boolean | undefined;
}

export interface Vendor {
  id: string; user_id: string; firm_name: string; owner_name: string; membership_no?: string | null | undefined;
  pan?: string | null | undefined; gstin?: string | null | undefined; city?: string | null | undefined; state?: string | null | undefined;
  service_areas: string[]; categories: string[]; bio?: string | null | undefined; experience_years: number;
  status: VendorStatus; rating: number; active_tasks: number; completed_tasks: number;
  bank_account_last4?: string | null | undefined; bank_ifsc?: string | null | undefined; listing_valid_until: string; created_at?: string | undefined;
}

export interface Firm {
  id: string; client_id: string; company_name: string; logo_path?: string | null | undefined; founder_name?: string | null | undefined;
  ceo_name?: string | null | undefined; director_name?: string | null | undefined; company_type?: string | null | undefined; industry?: string | null | undefined;
  description?: string | null | undefined; offerings?: string | null | undefined; expectations?: string | null | undefined; requested_service?: string | null | undefined;
  address?: string | null | undefined; city?: string | null | undefined; state?: string | null | undefined; pincode?: string | null | undefined;
  pan?: string | null | undefined; gstin?: string | null | undefined; cin?: string | null | undefined;
  status: FirmStatus; vendor_id?: string | null | undefined; allot_note?: string | null | undefined;
  submitted_at?: string | null | undefined; allotted_at?: string | null | undefined; accepted_at?: string | null | undefined; created_at: string;
}
export interface FirmContact { id?: string | undefined; firm_id: string; phone?: string | null | undefined; email?: string | null | undefined }

export interface ChecklistItem { label: string; done: boolean; done_at?: string | null | undefined }
export interface ExtractField { label: string; value: string; source: string; status: 'found' | 'check' | 'hidden' }
export interface ExtractResult {
  generated_at: string; mode: 'demo' | 'ai'; summary: string; missing: string[];
  sections: { section: string; fields: ExtractField[] }[];
}
export interface Assignment {
  id: string; ref: string; firm_id: string; client_id: string; vendor_id?: string | null | undefined; service_id: string; title: string;
  answers: Record<string, string>; status: AssignStatus; checklist: ChecklistItem[]; ai: ExtractResult | null;
  quote_amount?: number | null | undefined; due_date?: string | null | undefined; created_at: string; updated_at?: string | undefined; completed_at?: string | null | undefined;
}
export interface DocumentRow {
  id: string; firm_id: string; assignment_id?: string | null | undefined; category: string; name: string; path?: string | null | undefined;
  data?: string | null | undefined; kind: 'client' | 'deliverable'; uploaded_by?: string | null | undefined; created_at: string;
}
export interface Invoice {
  id: string; assignment_id: string; amount: number; gst_amount: number; total: number; commission_pct: number;
  status: 'sent' | 'paid'; payment_ref?: string | null | undefined; paid_at?: string | null | undefined; created_at: string;
}
export interface Payout {
  id: string; vendor_id: string; assignment_id: string; amount: number; commission: number;
  status: 'held' | 'released' | 'paid'; created_at: string; released_at?: string | null | undefined;
}
export interface Message { id: string; assignment_id: string; sender_id?: string | null | undefined; sender_role: Role; body: string; created_at: string }
export interface EventRow { id: string; assignment_id: string; actor_name: string; kind: string; note: string; created_at: string }
export interface Renewal {
  id: string; vendor_id: string; firm_id?: string | null | undefined; assignment_id?: string | null | undefined; firm_name: string;
  contact_name?: string | null | undefined; contact_phone?: string | null | undefined; contact_email?: string | null | undefined; type: string; due_date: string;
  period: RenewalPeriod; fee: number; status: 'active' | 'paused' | 'closed'; alert_days: number[];
  last_renewed?: string | null | undefined; notes: string; created_at?: string | undefined;
}
export interface Notification {
  id: string; user_id: string; title: string; body: string; kind: string; link?: string | null | undefined;
  read: boolean; dedupe_key?: string | null | undefined; created_at: string;
}
export interface MatchSuggestion {
  vendor_id: string; firm_name: string; city?: string | null | undefined; rating: number; active_tasks: number;
  completed_tasks: number; score: number; reasons: string[];
}
export interface AgentFlags { extract: boolean; allotment: boolean; qc: boolean; renewals: boolean; privacy: boolean }
