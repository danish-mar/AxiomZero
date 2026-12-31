import { Input, NotificationBanner } from '../components/ui';
import type { CitizenStrings } from '../i18n/citizen';
import type { DynamicDraftValues, ParsedDynamicField } from './dynamicIntake';

export interface DynamicIntakeFormProps {
  fields: ParsedDynamicField[];
  values: DynamicDraftValues;
  localErrors: Record<string, 'integer_invalid' | 'integer_range' | 'enum_invalid'>;
  serverInvalidFields: ReadonlySet<string>;
  serverMissingFields: ReadonlySet<string>;
  disabled?: boolean;
  strings: CitizenStrings;
  onChange: (fieldId: string, nextValue: string | boolean | undefined) => void;
}

/**
 * Pure dynamic E01 question renderer built strictly on M2 design tokens and inputs.
 * Never renders executable HTML/scripts from backend definitions.
 * Preserves boolean `false` and integer `0` as legitimate answers.
 */
export function DynamicIntakeForm({
  fields,
  values,
  localErrors,
  serverInvalidFields,
  serverMissingFields,
  disabled = false,
  strings: s,
  onChange,
}: DynamicIntakeFormProps) {
  return (
    <div className="space-y-4">
      {fields.map((field) => {
        const localErr = localErrors[field.fieldId];
        const serverInvalid = serverInvalidFields.has(field.fieldId);
        const serverMissing = serverMissingFields.has(field.fieldId);
        const errMessage =
          localErr === 'integer_range' && field.min !== undefined && field.max !== undefined
            ? s.e01RangeErr
                .replace('{min}', String(field.min))
                .replace('{max}', String(field.max))
            : localErr === 'integer_invalid'
              ? s.e01IntegerErr
              : localErr === 'enum_invalid'
                ? s.e01EnumErr
                : serverInvalid
                  ? s.e01ServerInvalidFieldErr
                  : serverMissing
                    ? s.e01ServerMissingFieldErr
                    : undefined;

        if (field.type === 'unsupported') {
          return (
            <div
              key={field.fieldId}
              className="rounded-[12px] border border-[#dce5ee] bg-[#f4f7fa] px-3.5 py-3 space-y-1"
            >
              <p className="text-[14px] font-semibold text-[#0f1f30]">{field.prompt}</p>
              <p className="text-[12.5px] text-[#526579] leading-[1.4]">
                {s.e01UnsupportedFieldNote}
              </p>
            </div>
          );
        }

        if (field.type === 'boolean') {
          const val = values[field.fieldId];
          return (
            <div key={field.fieldId} className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[14px] font-semibold text-[#0f1f30] leading-[1.4]">
                  {field.prompt}
                </span>
                {typeof val === 'boolean' && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onChange(field.fieldId, undefined)}
                    className="ax-focus text-[12px] font-semibold text-[#526579] underline shrink-0 cursor-pointer"
                  >
                    {s.e01ClearAnswerBtn}
                  </button>
                )}
              </div>
              <div
                role="radiogroup"
                aria-label={field.prompt}
                className="grid grid-cols-2 gap-2"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={val === true}
                  disabled={disabled}
                  onClick={() => onChange(field.fieldId, true)}
                  className={[
                    'ax-focus ax-press min-h-[48px] rounded-[12px] border text-[14.5px] cursor-pointer',
                    val === true
                      ? 'bg-[#e6f4ee] border-[#1f6b56] text-[#175242] font-bold'
                      : 'bg-white/65 border-[#c1cedc] text-[#0f1f30] font-medium',
                  ].join(' ')}
                >
                  {s.e01YesLabel}
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={val === false}
                  disabled={disabled}
                  onClick={() => onChange(field.fieldId, false)}
                  className={[
                    'ax-focus ax-press min-h-[48px] rounded-[12px] border text-[14.5px] cursor-pointer',
                    val === false
                      ? 'bg-[#e6f4ee] border-[#1f6b56] text-[#175242] font-bold'
                      : 'bg-white/65 border-[#c1cedc] text-[#0f1f30] font-medium',
                  ].join(' ')}
                >
                  {s.e01NoLabel}
                </button>
              </div>
              {errMessage && <NotificationBanner tone="danger" message={errMessage} />}
            </div>
          );
        }

        if (field.type === 'enum') {
          const val = typeof values[field.fieldId] === 'string' ? (values[field.fieldId] as string) : '';
          return (
            <div key={field.fieldId} className="space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <label
                  htmlFor={`e01-${field.fieldId}`}
                  className="text-[14px] font-semibold text-[#0f1f30] leading-[1.4]"
                >
                  {field.prompt}
                </label>
                {val && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onChange(field.fieldId, undefined)}
                    className="ax-focus text-[12px] font-semibold text-[#526579] underline shrink-0 cursor-pointer"
                  >
                    {s.e01ClearAnswerBtn}
                  </button>
                )}
              </div>
              <select
                id={`e01-${field.fieldId}`}
                value={val}
                disabled={disabled}
                onChange={(e) =>
                  onChange(field.fieldId, e.target.value ? e.target.value : undefined)
                }
                className="ax-focus w-full min-h-[48px] rounded-[12px] border border-[#c1cedc] bg-white/65 px-3.5 text-[15px] text-[#0f1f30] disabled:opacity-60"
              >
                <option value="">{s.e01SelectPlaceholder}</option>
                {(field.choices ?? []).map((choice) => (
                  <option key={choice} value={choice}>
                    {choice}
                  </option>
                ))}
              </select>
              {errMessage && <NotificationBanner tone="danger" message={errMessage} />}
            </div>
          );
        }

        if (field.type === 'integer') {
          const strVal =
            typeof values[field.fieldId] === 'string' ? (values[field.fieldId] as string) : '';
          const helper =
            field.min !== undefined && field.max !== undefined
              ? `${s.e01RangeHint.replace('{min}', String(field.min)).replace('{max}', String(field.max))}`
              : s.e01IntegerHint;
          return (
            <Input
              key={field.fieldId}
              id={`e01-${field.fieldId}`}
              label={field.prompt}
              type="text"
              inputMode="numeric"
              value={strVal}
              disabled={disabled}
              helperText={helper}
              onChange={(e) => {
                const v = e.target.value;
                onChange(field.fieldId, v.length > 0 ? v : undefined);
              }}
              {...(errMessage ? { error: errMessage } : {})}
            />
          );
        }

        // Default supported type: text
        const textVal =
          typeof values[field.fieldId] === 'string' ? (values[field.fieldId] as string) : '';
        return (
          <Input
            key={field.fieldId}
            id={`e01-${field.fieldId}`}
            label={field.prompt}
            type="text"
            value={textVal}
            disabled={disabled}
            onChange={(e) => {
              const v = e.target.value;
              onChange(field.fieldId, v.length > 0 ? v : undefined);
            }}
            {...(errMessage ? { error: errMessage } : {})}
          />
        );
      })}
    </div>
  );
}
