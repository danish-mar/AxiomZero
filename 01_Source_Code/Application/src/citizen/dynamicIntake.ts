import type { IntakeFieldDefinition } from '../api/types';

export type SupportedDynamicFieldType = 'text' | 'integer' | 'boolean' | 'enum' | 'unsupported';

export interface ParsedDynamicField {
  fieldId: string;
  prompt: string;
  type: SupportedDynamicFieldType;
  rawType: string;
  min?: number;
  max?: number;
  choices?: string[];
  rawConstraint: string;
}

const INT_RANGE_RE = /^(-?\d+)\.\.(-?\d+)$/;

/**
 * Parse a backend E01 `IntakeFieldDefinition` safely with zero executable rendering
 * and zero hardcoded municipal assumptions.
 */
export function parseDynamicFieldDefinition(def: IntakeFieldDefinition): ParsedDynamicField {
  const fieldId = String(def.field_id ?? '').trim();
  const prompt = String(def.prompt ?? fieldId).trim();
  const rawType = String(def.type ?? def.field_type ?? '').trim().toLowerCase();
  const rawConstraint = String(def.constraint ?? def.constraint_expr ?? '').trim();

  if (rawType === 'text') {
    return { fieldId, prompt, type: 'text', rawType, rawConstraint };
  }

  if (rawType === 'boolean') {
    return { fieldId, prompt, type: 'boolean', rawType, rawConstraint };
  }

  if (rawType === 'integer') {
    const m = INT_RANGE_RE.exec(rawConstraint);
    if (m) {
      const a = Number.parseInt(m[1]!, 10);
      const b = Number.parseInt(m[2]!, 10);
      if (Number.isSafeInteger(a) && Number.isSafeInteger(b) && a <= b) {
        return { fieldId, prompt, type: 'integer', rawType, min: a, max: b, rawConstraint };
      }
      // Malformed reversed range — fail safely to unsupported so user isn't misled.
      return { fieldId, prompt, type: 'unsupported', rawType, rawConstraint };
    }
    if (rawConstraint) {
      // Unrecognized integer constraint format — fail safely.
      return { fieldId, prompt, type: 'unsupported', rawType, rawConstraint };
    }
    return { fieldId, prompt, type: 'integer', rawType, rawConstraint };
  }

  if (rawType === 'enum') {
    const choices = Array.from(
      new Set(
        rawConstraint
          .split('|')
          .map((c) => c.trim())
          .filter(Boolean)
      )
    );
    if (choices.length === 0) {
      return { fieldId, prompt, type: 'unsupported', rawType, rawConstraint };
    }
    return { fieldId, prompt, type: 'enum', rawType, choices, rawConstraint };
  }

  return { fieldId, prompt, type: 'unsupported', rawType: rawType || 'unknown', rawConstraint };
}

export type DynamicDraftValues = Record<string, string | boolean | undefined>;

export interface BuiltSupplementPayload {
  /** Only intentionally entered/changed fields with strict JSON types (`boolean`, `number`, `string`). */
  answers: Record<string, string | number | boolean>;
  /** Local validation errors keyed by `field_id`. */
  errors: Record<string, 'integer_invalid' | 'integer_range' | 'enum_invalid'>;
}

/**
 * Convert UI draft values into a strict JSON payload containing ONLY intentionally entered fields.
 * - `boolean` `false` is preserved as `false` (never dropped as falsy!).
 * - `integer` `0` is preserved as `0` when permitted by range!
 * - Blank/unset fields are OMITTED so existing server answers are NEVER overwritten with empty defaults.
 */
export function buildSupplementAnswers(
  fields: ParsedDynamicField[],
  values: DynamicDraftValues
): BuiltSupplementPayload {
  const answers: Record<string, string | number | boolean> = {};
  const errors: Record<string, 'integer_invalid' | 'integer_range' | 'enum_invalid'> = {};

  for (const f of fields) {
    if (!f.fieldId || f.type === 'unsupported') continue;
    const raw = values[f.fieldId];
    if (raw === undefined) continue;

    if (f.type === 'boolean') {
      if (typeof raw === 'boolean') {
        answers[f.fieldId] = raw;
      }
      continue;
    }

    if (f.type === 'text') {
      const trimmed = typeof raw === 'string' ? raw.trim() : '';
      if (trimmed.length > 0) {
        answers[f.fieldId] = trimmed;
      }
      continue;
    }

    if (f.type === 'integer') {
      const str = typeof raw === 'string' ? raw.trim() : '';
      if (str.length === 0) continue;
      if (!/^-?\d+$/.test(str)) {
        errors[f.fieldId] = 'integer_invalid';
        continue;
      }
      const num = Number.parseInt(str, 10);
      if (!Number.isSafeInteger(num)) {
        errors[f.fieldId] = 'integer_invalid';
        continue;
      }
      if (f.min !== undefined && num < f.min) {
        errors[f.fieldId] = 'integer_range';
        continue;
      }
      if (f.max !== undefined && num > f.max) {
        errors[f.fieldId] = 'integer_range';
        continue;
      }
      answers[f.fieldId] = num;
      continue;
    }

    if (f.type === 'enum') {
      const str = typeof raw === 'string' ? raw.trim() : '';
      if (str.length === 0) continue;
      if (!f.choices || !f.choices.includes(str)) {
        errors[f.fieldId] = 'enum_invalid';
        continue;
      }
      answers[f.fieldId] = str;
    }
  }

  return { answers, errors };
}

export function hasAnyDraftValue(values: DynamicDraftValues): boolean {
  return Object.values(values).some((v) => {
    if (typeof v === 'boolean') return true;
    if (typeof v === 'string') return v.trim().length > 0;
    return false;
  });
}
