import type { GrievanceSubmitRequest, IntakeResponse } from '../api/types';

/** Exact verified backend limits from `src/demo_zero/web.py` (`[:80]`, `MAX_TEXT_CHARS = 2000`). */
export const MAX_LOCATION_CHARS = 80;
export const MAX_SUMMARY_CHARS = 300;

/**
 * Immutable snapshot of the initial intake response (D-08 protection).
 * Never mutated when the citizen edits the review form.
 */
export interface IntakeSnapshot {
  sourceText: string;
  rawText: string;
  language: string;
  originalNormalizedEnglish: string;
  originalTaluka: string;
  originalLocality: string;
  aiSummary: string;
  missingDetails: string[];
  model: string;
  latencyMs: number;
  /** True if produced locally without a backend AI intake reply. */
  isDirectFallback: boolean;
}

export interface ReviewEditState {
  normalizedText: string;
  taluka: string;
  locality: string;
}

export function snapshotFromIntake(
  sourceText: string,
  res: IntakeResponse
): IntakeSnapshot {
  const norm = (res.normalized_english || res.raw_text || sourceText).trim();
  return {
    sourceText: sourceText.trim(),
    rawText: (res.raw_text || sourceText).trim(),
    language: (res.language || 'unknown').trim(),
    originalNormalizedEnglish: norm,
    originalTaluka: (res.broad_location_taluka || '').trim(),
    originalLocality: (res.broad_location_locality || '').trim(),
    aiSummary: (res.ai_summary || norm).trim(),
    missingDetails: Array.isArray(res.missing_details) ? [...res.missing_details] : [],
    model: (res.model || 'intake').trim(),
    latencyMs: Number.isFinite(res.latency_ms) ? res.latency_ms : 0,
    isDirectFallback: false,
  };
}

export function createDirectFallbackSnapshot(
  sourceText: string,
  language: string,
  userLocality: string
): IntakeSnapshot {
  const clean = sourceText.trim();
  return {
    sourceText: clean,
    rawText: clean,
    language: language || 'unknown',
    originalNormalizedEnglish: clean,
    originalTaluka: '',
    originalLocality: userLocality.trim(),
    aiSummary: '',
    missingDetails: userLocality.trim() ? [] : ['location'],
    model: 'direct-skip',
    latencyMs: 0,
    isDirectFallback: true,
  };
}

export function isSnapshotFresh(
  snapshot: IntakeSnapshot | null,
  currentSourceText: string
): boolean {
  if (!snapshot) return false;
  return snapshot.sourceText.trim() === currentSourceText.trim();
}

/**
 * AI-extracted location MUST never silently overwrite a citizen's manually entered location.
 */
export function mergeInitialReviewLocation(params: {
  userTaluka: string;
  userLocality: string;
  aiTaluka: string;
  aiLocality: string;
}): { taluka: string; locality: string } {
  return {
    taluka: params.userTaluka.trim() || params.aiTaluka.trim(),
    locality: params.userLocality.trim() || params.aiLocality.trim(),
  };
}

export function computeDraftEditFlags(
  snapshot: IntakeSnapshot,
  edits: ReviewEditState
): {
  textChanged: boolean;
  locationChanged: boolean;
  draftEdited: boolean;
} {
  const textChanged =
    edits.normalizedText.trim() !== snapshot.originalNormalizedEnglish.trim();
  const locationChanged =
    edits.taluka.trim() !== snapshot.originalTaluka.trim() ||
    edits.locality.trim() !== snapshot.originalLocality.trim();
  return {
    textChanged,
    locationChanged,
    draftEdited: textChanged || locationChanged,
  };
}

/**
 * Build the exact verified `POST /api/grievances` payload preserving D-08
 * original fields and replacing any stale AI summary when the draft is edited.
 */
export function buildDraftSubmitPayload(
  snapshot: IntakeSnapshot,
  edits: ReviewEditState
): GrievanceSubmitRequest {
  const rawText = snapshot.rawText.trim();
  const normalized = (edits.normalizedText.trim() || rawText);
  const taluka = edits.taluka.trim();
  const locality = edits.locality.trim();

  const { textChanged, locationChanged, draftEdited } = computeDraftEditFlags(snapshot, {
    normalizedText: normalized,
    taluka,
    locality,
  });

  // Never allow an outdated AI summary to override citizen text/location corrections.
  let aiSummary: string;
  if (draftEdited && (textChanged || locationChanged || !snapshot.aiSummary)) {
    const areaBits = [locality, taluka].filter(
      (part) => part && !normalized.toLowerCase().includes(part.toLowerCase())
    );
    const composed = areaBits.length > 0 ? `${normalized} (${areaBits.join(', ')})` : normalized;
    aiSummary = composed.slice(0, MAX_SUMMARY_CHARS);
  } else {
    aiSummary = (snapshot.aiSummary || normalized).slice(0, MAX_SUMMARY_CHARS);
  }

  return {
    raw_text: rawText,
    normalized_english: normalized,
    original_normalized_english: snapshot.originalNormalizedEnglish,
    language: snapshot.language,
    broad_location_taluka: taluka,
    original_broad_location_taluka: snapshot.originalTaluka,
    broad_location_locality: locality,
    original_broad_location_locality: snapshot.originalLocality,
    draft_edited: draftEdited,
    ai_summary: aiSummary,
    intake_model: snapshot.model,
    intake_ms: snapshot.latencyMs,
  };
}
