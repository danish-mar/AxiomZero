import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AxiomApiClient } from '../api/client';
import { ApiError } from '../api/errors';
import type { CitizenTicket, SupplementResponse } from '../api/types';
import {
  BottomSheet,
  Button,
  ConfirmDialog,
  LoadingSkeleton,
  NotificationBanner,
} from '../components/ui';
import type { CitizenStrings } from '../i18n/citizen';
import {
  buildSupplementAnswers,
  hasAnyDraftValue,
  parseDynamicFieldDefinition,
  type DynamicDraftValues,
  type ParsedDynamicField,
} from './dynamicIntake';
import { DynamicIntakeForm } from './DynamicIntakeForm';

export interface TicketSupplementSheetProps {
  open: boolean;
  ticket: CitizenTicket;
  client: AxiomApiClient;
  connected: boolean;
  strings: CitizenStrings;
  onClose: () => void;
  onSaved: (res: SupplementResponse) => void;
}

type SchemaState = 'idle' | 'loading' | 'ready' | 'empty' | 'disabled' | 'error';

export function TicketSupplementSheet({
  open,
  ticket,
  client,
  connected,
  strings: s,
  onClose,
  onSaved,
}: TicketSupplementSheetProps) {
  const [schemaState, setSchemaState] = useState<SchemaState>('idle');
  const [schemaError, setSchemaError] = useState<string | null>(null);
  const [fields, setFields] = useState<ParsedDynamicField[]>([]);
  const [policyVersion, setPolicyVersion] = useState<string | null>(null);

  const [values, setValues] = useState<DynamicDraftValues>({});
  const [localErrors, setLocalErrors] = useState<
    Record<string, 'integer_invalid' | 'integer_range' | 'enum_invalid'>
  >({});
  const [serverMissing, setServerMissing] = useState<string[]>([]);
  const [serverInvalid, setServerInvalid] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{
    tone: 'success' | 'warning' | 'danger' | 'info';
    message: string;
  } | null>(null);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [dirty, setDirty] = useState(false);

  const inFlightRef = useRef(false);
  const seqRef = useRef(0);

  const loadSchema = useCallback(async () => {
    const cid = (ticket.category_id ?? '').trim();
    if (!cid) {
      setFields([]);
      setSchemaState('empty');
      return;
    }
    if (!connected) {
      setSchemaState('error');
      setSchemaError(s.e01OfflineErr);
      return;
    }
    const seq = ++seqRef.current;
    setSchemaState('loading');
    setSchemaError(null);
    setBanner(null);
    try {
      const res = await client.getIntakeSchema(
        cid,
        (ticket.broad_location_taluka ?? '').trim()
      );
      if (seq !== seqRef.current) return;
      const parsed = (Array.isArray(res.data.fields) ? res.data.fields : [])
        .map(parseDynamicFieldDefinition)
        .filter((f) => f.fieldId.length > 0);
      setPolicyVersion(res.data.policy_version || null);
      setFields(parsed);
      // Retain previously entered values ONLY for field IDs whose type still matches after policy change.
      setValues((prev) => {
        const next: DynamicDraftValues = {};
        for (const f of parsed) {
          const oldVal = prev[f.fieldId];
          if (oldVal === undefined) continue;
          if (f.type === 'boolean' && typeof oldVal === 'boolean') next[f.fieldId] = oldVal;
          else if (f.type !== 'boolean' && typeof oldVal === 'string') next[f.fieldId] = oldVal;
        }
        return next;
      });
      setLocalErrors({});
      setSchemaState(parsed.length > 0 ? 'ready' : 'empty');
    } catch (err) {
      if (seq !== seqRef.current) return;
      if (err instanceof ApiError) {
        if (err.status === 404 || err.status === 503) {
          setSchemaState('disabled');
          setSchemaError(
            err.status === 503 ? s.e01UnavailableErr : s.e01DisabledErr
          );
          return;
        }
        if (err.kind === 'offline') {
          setSchemaState('error');
          setSchemaError(s.e01OfflineErr);
          return;
        }
      }
      setSchemaState('error');
      setSchemaError(s.e01SchemaLoadErr);
    }
  }, [
    client,
    connected,
    s.e01DisabledErr,
    s.e01OfflineErr,
    s.e01SchemaLoadErr,
    s.e01UnavailableErr,
    ticket.broad_location_taluka,
    ticket.category_id,
  ]);

  useEffect(() => {
    if (!open) return;
    setValues({});
    setLocalErrors({});
    setServerMissing([]);
    setServerInvalid([]);
    setBanner(null);
    setDirty(false);
    setDiscardOpen(false);
    void loadSchema();
    return () => {
      seqRef.current += 1;
    };
  }, [open, ticket.grievance_id, loadSchema]);

  const missingSet = useMemo(() => new Set(serverMissing), [serverMissing]);
  const invalidSet = useMemo(() => new Set(serverInvalid), [serverInvalid]);

  const hasVerifiedServerGaps = serverMissing.length > 0 || serverInvalid.length > 0;
  const supportedFields = useMemo(
    () => fields.filter((f) => f.type !== 'unsupported'),
    [fields]
  );

  const attemptClose = () => {
    if (saving) return;
    if (dirty && hasAnyDraftValue(values)) {
      setDiscardOpen(true);
      return;
    }
    onClose();
  };

  const handleSave = async () => {
    if (inFlightRef.current || saving) return;
    if (!connected) {
      setBanner({ tone: 'warning', message: s.e01OfflineErr });
      return;
    }

    const { answers, errors } = buildSupplementAnswers(fields, values);
    setLocalErrors(errors);
    if (Object.keys(errors).length > 0) {
      setBanner({ tone: 'danger', message: s.e01FixErrorsErr });
      return;
    }
    if (Object.keys(answers).length === 0) {
      setBanner({ tone: 'info', message: s.e01EmptySubmitHint });
      return;
    }

    inFlightRef.current = true;
    setSaving(true);
    setBanner(null);
    try {
      const res = await client.submitTicketSupplement(ticket.grievance_id, answers);
      const data = res.data;
      const missing = Array.isArray(data.missing_fields) ? data.missing_fields : [];
      const invalid = Array.isArray(data.invalid_fields) ? data.invalid_fields : [];
      const remaining = Array.isArray(data.remaining_gaps) ? data.remaining_gaps : [];

      setServerMissing(missing);
      setServerInvalid(invalid);
      setDirty(false);

      // Reflect authoritative returned answer values ONLY for known fields (never wipe user's draft on error).
      if (data.answers && typeof data.answers === 'object') {
        setValues((prev) => {
          const next = { ...prev };
          for (const f of fields) {
            if (f.fieldId in data.answers) {
              const av = data.answers[f.fieldId];
              if (f.type === 'boolean' && typeof av === 'boolean') next[f.fieldId] = av;
              else if (f.type === 'integer' && typeof av === 'number') next[f.fieldId] = String(av);
              else if ((f.type === 'text' || f.type === 'enum') && typeof av === 'string') {
                next[f.fieldId] = av;
              }
            }
          }
          return next;
        });
      }

      if (invalid.length > 0 || missing.length > 0 || remaining.length > 0) {
        // HTTP 200 can STILL be incomplete or have invalid fields — never report complete success!
        setBanner({
          tone: 'warning',
          message: invalid.length > 0 ? s.e01PartialInvalidMsg : s.e01PartialMissingMsg,
        });
      } else {
        setBanner({ tone: 'success', message: s.e01SavedCompleteMsg });
      }
      onSaved(data);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.kind === 'offline') {
          setBanner({ tone: 'warning', message: s.e01OfflineErr });
        } else if (err.status === 401 || err.status === 403) {
          setBanner({ tone: 'danger', message: s.e01UnauthorizedErr });
        } else if (err.status === 404) {
          setBanner({
            tone: 'warning',
            message: err.extensionDisabled ? s.e01DisabledErr : s.e01TicketNotFoundErr,
          });
        } else if (err.status === 409) {
          setBanner({ tone: 'warning', message: s.e01ConflictErr });
        } else if (err.status === 503) {
          setBanner({ tone: 'warning', message: s.e01UnavailableErr });
        } else if (err.status === 400) {
          setBanner({ tone: 'danger', message: s.e01ValidationErr });
        } else if (err.kind === 'timeout' || err.kind === 'network') {
          setBanner({ tone: 'warning', message: s.e01InterruptedErr });
        } else {
          setBanner({ tone: 'danger', message: s.e01SaveFailedErr });
        }
      } else {
        setBanner({ tone: 'danger', message: s.e01SaveFailedErr });
      }
    } finally {
      inFlightRef.current = false;
      setSaving(false);
    }
  };

  return (
    <>
      <BottomSheet open={open} title={s.e01SheetTitle} onClose={attemptClose}>
        <div className="space-y-4">
          {schemaState === 'loading' && (
            <LoadingSkeleton variant="line" count={3} label={s.e01LoadingLabel} />
          )}

          {schemaState === 'disabled' && (
            <NotificationBanner
              tone="info"
              message={schemaError ?? s.e01DisabledErr}
            />
          )}

          {schemaState === 'error' && (
            <NotificationBanner
              tone="warning"
              message={schemaError ?? s.e01SchemaLoadErr}
              action={
                <Button variant="outline" onClick={() => void loadSchema()}>
                  {s.retryBtn}
                </Button>
              }
            />
          )}

          {schemaState === 'empty' && (
            <NotificationBanner tone="info" message={s.e01NoFieldsNote} />
          )}

          {schemaState === 'ready' && (
            <>
              <div className="space-y-1">
                <p className="text-[13.5px] text-[#526579] leading-[1.45]">
                  {hasVerifiedServerGaps ? s.e01VerifiedGapsNote : s.e01OptionalDetailsNote}
                </p>
                {policyVersion && (
                  <p className="text-[11.5px] text-[#526579]">
                    {s.e01PolicyLabel}: {policyVersion}
                  </p>
                )}
              </div>

              {banner && <NotificationBanner tone={banner.tone} message={banner.message} />}

              <DynamicIntakeForm
                fields={fields}
                values={values}
                localErrors={localErrors}
                serverInvalidFields={invalidSet}
                serverMissingFields={missingSet}
                disabled={saving}
                strings={s}
                onChange={(fid, next) => {
                  setDirty(true);
                  setValues((prev) => {
                    const copy = { ...prev };
                    if (next === undefined) delete copy[fid];
                    else copy[fid] = next;
                    return copy;
                  });
                  setLocalErrors((prev) => {
                    if (!(fid in prev)) return prev;
                    const copy = { ...prev };
                    delete copy[fid];
                    return copy;
                  });
                  setServerInvalid((prev) => prev.filter((id) => id !== fid));
                  setServerMissing((prev) => prev.filter((id) => id !== fid));
                }}
              />

              {supportedFields.length > 0 && (
                <div className="pt-1 space-y-2">
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    loading={saving}
                    disabled={saving || !connected}
                    onClick={() => void handleSave()}
                  >
                    {saving ? s.e01SavingBtn : s.e01SaveBtn}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </BottomSheet>

      <ConfirmDialog
        open={discardOpen}
        title={s.e01DiscardTitle}
        description={s.e01DiscardDesc}
        cancelLabel={s.continueEditing}
        confirmLabel={s.e01DiscardConfirm}
        tone="danger"
        onCancel={() => setDiscardOpen(false)}
        onConfirm={() => {
          setDiscardOpen(false);
          setDirty(false);
          onClose();
        }}
      />
    </>
  );
}
