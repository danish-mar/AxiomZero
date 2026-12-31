import { useState, type ReactNode } from 'react';
import {
  Button,
  Input,
  NotificationBanner,
  TextArea,
} from '../components/ui';
import type { CitizenStrings } from '../i18n/citizen';
import {
  MAX_LOCATION_CHARS,
  computeDraftEditFlags,
  type IntakeSnapshot,
  type ReviewEditState,
} from './draftReview';
import { MAX_COMPLAINT_CHARS } from './types';

export interface DraftReviewScreenProps {
  snapshot: IntakeSnapshot;
  edits: ReviewEditState;
  strings: CitizenStrings;
  connected: boolean;
  e05Enabled?: boolean;
  submitting: boolean;
  submitError: {
    message: string;
    isAmbiguous: boolean;
    canSafeRetry: boolean;
  } | null;
  intakeWarning: string | null;
  /** Photo & video attachments, editable until the complaint is sent. */
  mediaSlot?: ReactNode;
  onChangeEdits: (next: ReviewEditState) => void;
  onBackToEdit: () => void;
  onSubmit: (retrySameKey?: boolean) => void;
}

export function DraftReviewScreen({
  snapshot,
  edits,
  strings: s,
  connected,
  e05Enabled = false,
  submitting,
  submitError,
  intakeWarning,
  mediaSlot,
  onChangeEdits,
  onBackToEdit,
  onSubmit,
}: DraftReviewScreenProps) {
  const [touched, setTouched] = useState(false);

  const editFlags = computeDraftEditFlags(snapshot, edits);
  const normalize = (value: string) => value.normalize('NFC').trim().replace(/\s+/g, ' ');
  const distinctSummary = snapshot.aiSummary &&
    normalize(snapshot.aiSummary) !== normalize(edits.normalizedText);
  const trimmedNorm = edits.normalizedText.trim();
  const isEmpty = trimmedNorm.length === 0;
  const isTooLong = trimmedNorm.length > MAX_COMPLAINT_CHARS;
  const locked = submitting || Boolean(submitError?.isAmbiguous);
  const isValid = !isEmpty && !isTooLong;

  const missingMessages = snapshot.missingDetails.map((d) => {
    const k = d.trim().toLowerCase();
    if (k === 'location') return s.reviewMissingLocation;
    if (k === 'translation') return s.reviewMissingTranslation;
    return s.reviewMissingGeneric;
  });
  const uniqueMissing = Array.from(new Set(missingMessages));
  const showOriginalSeparately =
    snapshot.rawText.trim().length > 0 &&
    snapshot.rawText.trim() !== trimmedNorm;

  return (
    <div className="space-y-4 pb-2">
      {intakeWarning && (
        <NotificationBanner tone="info" message={intakeWarning} />
      )}

      {uniqueMissing.length > 0 && !editFlags.locationChanged && (
        <NotificationBanner
          tone="info"
          title={s.reviewMissingTitle}
          message={uniqueMissing.join(' ')}
        />
      )}

      {/* Original / accepted complaint reference when normalized text differs */}
      {showOriginalSeparately && (
        <section className="ax-glass rounded-[16px] border border-[#dce5ee] p-4 space-y-2">
          <h2 className="text-[14px] font-bold text-[#0f1f30]">{s.reviewOriginalLabel}</h2>
          <p className="text-[14px] text-[#526579] leading-[1.5] whitespace-pre-wrap wrap-anywhere">
            {snapshot.rawText}
          </p>
        </section>
      )}

      {/* Editable complaint text to submit */}
      <section className="space-y-3">
        <TextArea
          label={s.reviewNormalizedLabel}
          value={edits.normalizedText}
          onChange={(e) =>
            onChangeEdits({ ...edits, normalizedText: e.target.value })
          }
          onBlur={() => setTouched(true)}
          rows={5}
          maxLength={MAX_COMPLAINT_CHARS}
          showCount
          disabled={locked}
          helperText={s.reviewNormalizedHint}
          {...(touched && isEmpty
            ? { error: s.descriptionEmptyError }
            : isTooLong
              ? { error: s.descriptionTooLongError }
              : {})}
        />

        {/* Summary: never show stale AI summary after edits */}
        {!snapshot.isDirectFallback && snapshot.aiSummary && (editFlags.draftEdited || distinctSummary) && (
          <div className="rounded-[12px] bg-[#f4f7fa] border border-[#dce5ee] p-3 space-y-1">
            <p className="text-[12px] font-semibold text-[#526579]">
              {s.reviewSummaryLabel}
            </p>
            {editFlags.draftEdited ? (
              <p className="text-[13px] text-[#526579] leading-[1.45]">
                {s.reviewSummaryEditedNote}
              </p>
            ) : (
              <p className="text-[13.5px] text-[#0f1f30] leading-[1.45]">
                {snapshot.aiSummary}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Editable optional location fields (never silently overwritten by AI) */}
      <section className="space-y-3">
        <Input
          label={s.reviewTalukaLabel}
          value={edits.taluka}
          onChange={(e) =>
            onChangeEdits({ ...edits, taluka: e.target.value })
          }
          maxLength={MAX_LOCATION_CHARS}
          disabled={locked}
          placeholder={s.reviewTalukaPlaceholder}
        />
        <Input
          label={s.reviewLocalityLabel}
          value={edits.locality}
          onChange={(e) =>
            onChangeEdits({ ...edits, locality: e.target.value })
          }
          maxLength={MAX_LOCATION_CHARS}
          disabled={locked}
          placeholder={s.reviewLocalityPlaceholder}
        />
      </section>

      {mediaSlot}

      {submitError && (
        <NotificationBanner
          tone={submitError.isAmbiguous ? 'warning' : 'danger'}
          message={submitError.message}
          {...(submitError.canSafeRetry
            ? {
                action: (
                  <Button
                    variant="outline"
                    disabled={submitting || !connected}
                    onClick={() => onSubmit(true)}
                  >
                    {s.reviewSubmitRetrySameBtn}
                  </Button>
                ),
              }
            : {})}
        />
      )}

      <div className="space-y-2.5 pt-1 pb-2">
        {!submitError?.isAmbiguous && (
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={submitting}
            disabled={!isValid || submitting}
            onClick={() => {
              setTouched(true);
              if (!isValid) return;
              onSubmit(false);
            }}
          >
            {submitting
              ? s.reviewSubmittingBtn
              : !connected && e05Enabled
                ? s.reviewQueuedOfflineBtn
                : s.reviewSubmitBtn}
          </Button>
        )}

        <Button
          variant="outline"
          fullWidth
          disabled={submitting}
          onClick={onBackToEdit}
        >
          {s.reviewEditComplaintBtn}
        </Button>
      </div>
    </div>
  );
}
