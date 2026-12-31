export interface MetaResponse {
  seeded: {
    cached?: number;
    categories: number;
    departments: number;
    history: number;
  };
  intake_model: string;
  decision_backend: string;
  has_xkiro: boolean;
  has_gemini: boolean;
  has_langfuse: boolean;
  embedding_backend: string;
  embedding_error: string | null;
  officer_auth_required: boolean;
  top_breaches: unknown[];
}

export interface CategoryItem {
  category_id: string;
  category: string;
  subcategory: string;
  responsible_department_id: string;
  sla_days: number;
  sensitive?: number | boolean;
  identity_hiding?: number | boolean;
}

export interface DepartmentItem {
  department_id: string;
  department_name: string;
  service_scope?: string;
}

export interface ListResponse<T> {
  items: T[];
}

export interface IntakeResponse {
  raw_text: string;
  normalized_english: string;
  language: string;
  broad_location_taluka: string;
  broad_location_locality: string;
  ai_summary: string;
  missing_details: string[];
  model: string;
  latency_ms: number;
}

export interface GrievanceSubmitRequest {
  raw_text: string;
  normalized_english: string;
  original_normalized_english?: string;
  language?: string;
  broad_location_taluka?: string;
  original_broad_location_taluka?: string;
  broad_location_locality?: string;
  original_broad_location_locality?: string;
  ai_summary?: string;
  intake_model?: string;
  intake_ms?: number;
  draft_edited?: boolean;
  answers?: Record<string, unknown>;
  idempotency_key?: string;
  recovery_nonce?: string;
}

export interface GrievanceSubmitResponse {
  grievance_id: string;
  access_token?: string | null;
  status: string;
  decision: string;
  triage_pending: boolean;
  category: {
    category_id: string;
    category: string;
    subcategory: string;
    sla_days: number;
  } | null;
  department: {
    department_id: string;
    department_name: string;
  } | null;
  priority: string | null;
  due_date: string | null;
  sla: { due_date: string | null };
  duplicate_detected: boolean;
  grounding_count: number;
  masked_text: string;
  ai_summary: string;
  resolution_text: string | null;
  allowed_citizen_transitions: string[];
  timings: Record<string, number | string>;
}

/**
 * Exact source-verified replay contract from backend `extensions/governance/idempotency.py`.
 * NOTE: Replays return HTTP 200 and DO NOT contain `access_token`.
 */
export interface GrievanceReplayResponse {
  grievance_id: string;
  status: string | null;
  review_queue: string | null;
  department_id: string | null;
  due_date: string | null;
  idempotency_key: string;
  replayed: true;
}

export function isReplayResponse(
  res: GrievanceSubmitResponse | GrievanceReplayResponse
): res is GrievanceReplayResponse {
  return 'replayed' in res && res.replayed === true;
}

export interface RecoverAccessResponse {
  grievance_id: string;
  access_token: string;
}

export interface IntakeFieldDefinition {
  field_id: string;
  prompt: string;
  type: string;
  constraint?: string;
  field_type?: string;
  constraint_expr?: string;
}

export interface IntakeSchemaResponse {
  policy_version: string;
  category_id?: string;
  taluka?: string;
  required_fields: string[];
  fields: IntakeFieldDefinition[];
  evidence_mode?: string;
  escalation_hours?: number[];
}

export interface SupplementRequest {
  answers: Record<string, string | number | boolean>;
}

export interface SupplementResponse {
  grievance_id: string;
  answers: Record<string, unknown>;
  missing_fields: string[];
  invalid_fields: string[];
  remaining_gaps: string[];
}

export interface CitizenNotification {
  notification_id: string | number;
  channel: string;
  message: string;
  created_at: string;
}

export interface CitizenTicket {
  grievance_id: string;
  status: string;
  priority: string | null;
  category_id: string | null;
  category: string | null;
  subcategory: string | null;
  department_id: string | null;
  department_name: string | null;
  broad_location_taluka: string | null;
  broad_location_locality: string | null;
  raw_text: string | null;
  normalized_text: string | null;
  masked_text: string | null;
  ai_summary: string | null;
  resolution_text: string | null;
  citizen_feedback: string | null;
  disputed: number;
  sla_days: number | null;
  due_date: string | null;
  submission_date: string | null;
  submitted_at: string | null;
  resolution_date: string | null;
  resolved_at: string | null;
  notifications: CitizenNotification[];
  allowed_citizen_transitions: string[];
}

/** One citizen photo or video stored against a ticket. */
export interface TicketMediaItem {
  video_id: string;
  grievance_id: string;
  original_filename: string;
  mime_type: string;
  format: string;
  size_bytes: number;
  created_at: string;
}
