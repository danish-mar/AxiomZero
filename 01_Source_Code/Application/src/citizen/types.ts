/** Exact verified backend limit from `src/demo_zero/web.py` (`MAX_TEXT_CHARS = 2000`). */
export const MAX_COMPLAINT_CHARS = 2000;

export type CitizenTab = 'home' | 'compose' | 'tickets' | 'more';
export type CitizenInputMode = 'voice' | 'text';

export interface CitizenDraftForm {
  inputMode: CitizenInputMode;
  text: string;
  areaLandmark: string;
}

export const INITIAL_CITIZEN_DRAFT: CitizenDraftForm = {
  inputMode: 'text',
  text: '',
  areaLandmark: '',
};

export function hasUnsentDraft(draft: CitizenDraftForm): boolean {
  return draft.text.trim().length > 0 || draft.areaLandmark.trim().length > 0;
}

export function validateComplaintText(text: string): 'ok' | 'empty' | 'too_long' {
  const trimmed = text.trim();
  if (trimmed.length === 0) return 'empty';
  if (trimmed.length > MAX_COMPLAINT_CHARS) return 'too_long';
  return 'ok';
}
