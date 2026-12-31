import { useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react';

interface BaseFieldProps {
  label: string;
  helperText?: string;
  error?: string;
  requiredMark?: boolean;
}

export interface InputProps extends BaseFieldProps, InputHTMLAttributes<HTMLInputElement> {}

export function Input({
  label,
  helperText,
  error,
  requiredMark = false,
  id,
  className = '',
  ...rest
}: InputProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const descId = `${fieldId}-desc`;
  const hasDesc = Boolean(error || helperText);

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={fieldId}
        className="block text-[14px] font-semibold text-[#0f1f30] leading-[1.45]"
      >
        {label}
        {requiredMark && (
          <span className="text-[#b42318] ml-0.5" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <input
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={hasDesc ? descId : undefined}
        className={[
          'ax-focus w-full min-h-[48px] rounded-[12px] bg-white/65 px-3.5 py-2.5 text-[16px] leading-[1.5] text-[#0f1f30]',
          'placeholder:text-[#526579] border',
          error ? 'border-[#b42318]' : 'border-[#c1cedc] focus:border-[#1f6b56]',
          'disabled:bg-[#f4f7fa] disabled:text-[#526579]',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      />
      {hasDesc && (
        <p
          id={descId}
          role={error ? 'alert' : undefined}
          className={`text-[13px] leading-[1.45] ${error ? 'text-[#b42318] font-medium' : 'text-[#526579]'}`}
        >
          {error ?? helperText}
        </p>
      )}
    </div>
  );
}

export interface TextAreaProps extends BaseFieldProps, TextareaHTMLAttributes<HTMLTextAreaElement> {
  showCount?: boolean;
}

export function TextArea({
  label,
  helperText,
  error,
  requiredMark = false,
  showCount = false,
  maxLength,
  value,
  id,
  rows = 4,
  className = '',
  ...rest
}: TextAreaProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const descId = `${fieldId}-desc`;
  const hasDesc = Boolean(error || helperText);
  const currentLen = typeof value === 'string' ? value.length : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={fieldId}
          className="block text-[14px] font-semibold text-[#0f1f30] leading-[1.45]"
        >
          {label}
          {requiredMark && (
            <span className="text-[#b42318] ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {showCount && (
          <span className="tabular text-[12px] text-[#526579]">
            {currentLen}
            {maxLength !== undefined ? ` / ${maxLength}` : ''}
          </span>
        )}
      </div>
      <textarea
        id={fieldId}
        rows={rows}
        maxLength={maxLength}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={hasDesc ? descId : undefined}
        className={[
          'ax-focus w-full rounded-[12px] bg-white/65 px-3.5 py-3 text-[16px] leading-[1.55] text-[#0f1f30]',
          'placeholder:text-[#526579] border resize-none',
          error ? 'border-[#b42318]' : 'border-[#c1cedc] focus:border-[#1f6b56]',
          'disabled:bg-[#f4f7fa] disabled:text-[#526579]',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      />
      {hasDesc && (
        <p
          id={descId}
          role={error ? 'alert' : undefined}
          className={`text-[13px] leading-[1.45] ${error ? 'text-[#b42318] font-medium' : 'text-[#526579]'}`}
        >
          {error ?? helperText}
        </p>
      )}
    </div>
  );
}
