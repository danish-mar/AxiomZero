import type { AxiomApiClient } from '../api/client';
import { ApiError } from '../api/errors';
import { MAX_COMPLAINT_CHARS } from '../citizen/types';
import { generateSafeId, probeBackendE05Support, verifyExistingTicketAccess } from '../citizen/pendingQueue';
import { removePendingSubmission } from '../storage/secureStorage';
import type { ToolHandler, ToolResult } from './vaaniCall';

export type CallFilingNotice =
  | { kind: 'filed'; grievanceId: string }
  /** The complaint may or may not have reached the server; only the pending list can settle it. */
  | { kind: 'uncertain' }
  /** Created on the server, but this phone still has to recover its access. */
  | { kind: 'needs_recovery'; grievanceId: string };

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/**
 * `file_grievance` during a call. Same rules as the normal submit: probe E05 first, persist before sending,
 * and never send again after an unclear failure, even if the model asks to.
 */
export function createFileGrievanceTool(
  client: AxiomApiClient,
  onNotice: (notice: CallFilingNotice) => void
): ToolHandler {
  const origin = client.getBaseUrl();
  const filed = new Map<string, ToolResult>();
  let busy = false;
  let uncertain = false;

  return async (args) => {
    const english = text(args.complaint, MAX_COMPLAINT_CHARS);
    const raw = text(args.raw_text, MAX_COMPLAINT_CHARS) || english;
    if (!raw) return { ok: false, error: 'Missing complaint text.' };
    const fingerprint = (english || raw).toLowerCase().replace(/\s+/g, ' ');
    const previous = filed.get(fingerprint);
    if (previous) return previous;
    if (uncertain) {
      return {
        ok: false,
        error:
          'It is unclear whether the earlier complaint reached the server. Do not file again. Ask the caller to end the call and open Pending submissions under More.',
      };
    }
    if (busy) return { ok: false, error: 'A complaint is already being filed. Wait for its result.' };
    busy = true;
    const e05Enabled = Boolean(client.getExtensionFlags().E05);
    let idempotencyKey: string | undefined;

    try {
      const options: Parameters<AxiomApiClient['submitGrievanceSafe']>[1] = { e05Enabled, timeoutMs: 25000 };
      if (e05Enabled) {
        const capability = await probeBackendE05Support(client);
        if (capability === 'unknown') {
          return { ok: false, error: 'The server could not be reached, so nothing was sent. It is safe to try again.' };
        }
        idempotencyKey = generateSafeId('idem');
        options.idempotencyKey = idempotencyKey;
        options.recoveryNonce = generateSafeId('nonce');
        options.originalAttemptProtected = capability === 'supported';
      }

      const res = await client.submitGrievanceSafe(
        {
          raw_text: raw,
          normalized_english: english || raw,
          language: text(args.language, 20) || 'unknown',
          broad_location_taluka: text(args.taluka, 80),
          broad_location_locality: text(args.locality, 80),
        },
        options
      );

      const id = res.data.grievance_id;
      let hasAccess = res.storageSaved;
      if (res.outcome === 'REPLAYED') {
        hasAccess = (await verifyExistingTicketAccess(client, id)).state === 'valid';
      }
      if (hasAccess && e05Enabled) await removePendingSubmission(origin, res.idempotencyKey).catch(() => {});
      onNotice(hasAccess ? { kind: 'filed', grievanceId: id } : { kind: 'needs_recovery', grievanceId: id });

      const department = 'department' in res.data ? res.data.department?.department_name : undefined;
      const result: ToolResult = {
        ok: true,
        // Never include the access token: the model must not see it.
        result: { grievance_id: id, status: res.data.status, department: department ?? 'Pending officer review' },
      };
      filed.set(fingerprint, result);
      return result;
    } catch (err) {
      const status = err instanceof ApiError ? err.status : undefined;
      // With E05 on, an offline attempt is kept in the pending list, so filing again would duplicate it.
      const rejected =
        (err instanceof ApiError && err.kind === 'offline' && !e05Enabled) ||
        (status !== undefined && status >= 400 && status < 500 && status !== 408 && status !== 409);
      if (rejected) {
        // The server refused it, so there is nothing to retry or recover.
        if (idempotencyKey) await removePendingSubmission(origin, idempotencyKey).catch(() => {});
        return {
          ok: false,
          error:
            status === 429
              ? 'Too many requests right now. Nothing was filed. Try again in a minute.'
              : 'The server did not accept this complaint. Nothing was filed.',
        };
      }
      uncertain = true;
      onNotice({ kind: 'uncertain' });
      return {
        ok: false,
        error:
          'No reply arrived, so it is unclear whether the complaint was filed. Do not file it again. Tell the caller to check Pending submissions under More.',
      };
    } finally {
      busy = false;
    }
  };
}

/** `check_ticket_status` for tickets saved on this phone. Any spoken token is ignored. */
export function createTicketStatusTool(client: AxiomApiClient, isSaved: (id: string) => boolean): ToolHandler {
  return async (args) => {
    const digits = text(args.grievance_id, 40).replace(/\D/g, '');
    const id = `GRV-${digits.padStart(5, '0')}`;
    if (!digits || !isSaved(id)) {
      return {
        ok: false,
        error:
          'That complaint is not saved on this phone. The caller can look it up in My Tickets with its number and private key. Never ask for the key.',
      };
    }
    try {
      const { data } = await client.getCitizenTicket(id);
      return {
        ok: true,
        result: {
          grievance_id: data.grievance_id,
          status: data.status,
          department: data.department_name ?? 'Pending officer review',
          due_date: data.due_date ?? null,
          resolution_text: data.resolution_text ?? null,
        },
      };
    } catch {
      return { ok: false, error: 'The status could not be loaded right now.' };
    }
  };
}
