import { useId } from 'react';
import { CloseIcon, UploadIcon } from './icons';

export interface SelectedFileMeta {
  name: string;
  sizeBytes: number;
  mimeType: string;
  previewUrl?: string;
}

export interface FileUploadControlProps {
  label: string;
  accept: string;
  chooseLabel?: string;
  helperText?: string;
  error?: string;
  selectedFile?: SelectedFileMeta | null;
  maxBytes?: number;
  disabled?: boolean;
  onFileSelect?: (file: File | null) => void;
  onClear?: () => void;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function FileUploadControl({
  label,
  accept,
  chooseLabel = 'Choose file',
  helperText,
  error,
  selectedFile = null,
  maxBytes,
  disabled = false,
  onFileSelect,
  onClear,
}: FileUploadControlProps) {
  const inputId = useId();
  const displayHelper =
    helperText ??
    (maxBytes ? `Maximum size: ${formatSize(maxBytes)}.` : 'Choose a file from this device.');

  return (
    <div className="space-y-1.5">
      <span className="block text-[14px] font-semibold text-[#0f1f30] leading-[1.45]">
        {label}
      </span>

      {selectedFile ? (
        <div className="rounded-[12px] bg-[#f4f7fa] border border-[#dce5ee] p-3 flex items-center gap-3">
          {selectedFile.previewUrl && (
            <img
              src={selectedFile.previewUrl}
              alt={selectedFile.name}
              className="w-12 h-12 rounded-[8px] object-cover border border-[#dce5ee] shrink-0"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold text-[#0f1f30] truncate">{selectedFile.name}</p>
            <p className="tabular text-[12px] text-[#526579]">
              {formatSize(selectedFile.sizeBytes)} · {selectedFile.mimeType || 'file'}
            </p>
          </div>
          {onClear && (
            <button
              type="button"
              onClick={onClear}
              aria-label={`Remove ${selectedFile.name}`}
              className="ax-focus min-w-[44px] min-h-[44px] rounded-[10px] flex items-center justify-center text-[#526579] hover:bg-[#dce5ee]/60 cursor-pointer shrink-0"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <label
          htmlFor={inputId}
          className={[
            'min-h-[56px] rounded-[12px] border border-dashed px-4 py-3 flex items-center gap-3 transition-colors',
            disabled
              ? 'bg-[#f4f7fa] border-[#dce5ee] text-[#526579] cursor-not-allowed'
              : 'bg-white/65 border-[#c1cedc] hover:border-[#1f6b56] text-[#0f1f30] cursor-pointer',
            error ? 'border-[#b42318]' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <span className="w-10 h-10 rounded-full bg-[#eef3f7] text-[#1f6b56] flex items-center justify-center shrink-0">
            <UploadIcon className="w-5 h-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-semibold leading-[1.4]">{chooseLabel}</span>
            <span className="block text-[12.5px] text-[#526579] leading-[1.4]">
              {displayHelper}
            </span>
          </span>
          <input
            id={inputId}
            type="file"
            accept={accept}
            disabled={disabled}
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              onFileSelect?.(file);
            }}
            className="sr-only"
          />
        </label>
      )}

      {error && (
        <p role="alert" className="text-[13px] font-medium text-[#b42318] leading-[1.45]">
          {error}
        </p>
      )}
    </div>
  );
}
