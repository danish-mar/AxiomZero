import { Capacitor, CapacitorHttp, type HttpOptions, type HttpResponse } from '@capacitor/core';
import {
  getConfiguredExtensionFlags,
  isDevBuild,
  validateEndpointUrl,
  type ExtensionCode,
  type ExtensionFlagMap,
} from '../config/env';
import { ApiError, classifyHttpError } from './errors';
import { getCurrentNetworkState } from './network';
import type {
  CategoryItem,
  CitizenTicket,
  DepartmentItem,
  GrievanceReplayResponse,
  GrievanceSubmitRequest,
  GrievanceSubmitResponse,
  IntakeResponse,
  IntakeSchemaResponse,
  ListResponse,
  MetaResponse,
  RecoverAccessResponse,
  SupplementResponse,
  TicketMediaItem,
} from './types';
import { isReplayResponse } from './types';
import {
  getPendingSubmission,
  getTicketToken,
  savePendingSubmission,
  saveTicketToken,
} from '../storage/secureStorage';
import { safeLog } from '../security/redact';

export type AuthRole = 'public' | 'citizen';

export interface MultipartField {
  key: string;
  value: string;
}

export interface MultipartFileField {
  key: string;
  blob: Blob;
  fileName: string;
  contentType: string;
}

export interface RequestOptions {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string;
  auth: AuthRole;
  /** Required when auth === 'citizen' so we never attach an unrelated ticket token. */
  grievanceId?: string;
  /** Explicit token override for verification tests (e.g., invalid-token check). */
  ticketTokenOverride?: string;
  headers?: Record<string, string>;
  query?: Record<string, string | number | undefined>;
  body?: unknown;
  timeoutMs?: number;
  signal?: AbortSignal;
  extensionCode?: ExtensionCode;
}

export interface ApiClientConfig {
  baseUrl: string;
  devMode?: boolean;
  extensionFlags?: ExtensionFlagMap;
  defaultTimeoutMs?: number;
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

async function blobToPureBase64(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function buildUrl(baseUrl: string, path: string, query?: Record<string, string | number | undefined>): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const full = `${baseUrl}${normalizedPath}`;
  if (!query) return full;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== '') {
      params.set(k, String(v));
    }
  }
  const qs = params.toString();
  return qs ? `${full}?${qs}` : full;
}

export class AxiomApiClient {
  private baseUrl: string;
  private readonly devMode: boolean;
  private readonly extensionFlags: ExtensionFlagMap;
  private readonly defaultTimeoutMs: number;

  constructor(config: ApiClientConfig) {
    this.devMode = config.devMode ?? isDevBuild();
    this.baseUrl = validateEndpointUrl(config.baseUrl, this.devMode);
    this.extensionFlags = config.extensionFlags ?? getConfiguredExtensionFlags();
    this.defaultTimeoutMs = config.defaultTimeoutMs ?? 15000;
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  setBaseUrl(nextUrl: string): void {
    this.baseUrl = validateEndpointUrl(nextUrl, this.devMode);
  }

  getExtensionFlags(): ExtensionFlagMap {
    return { ...this.extensionFlags };
  }

  private async buildAuthHeaders(opts: {
    auth: AuthRole;
    grievanceId?: string;
    ticketTokenOverride?: string;
  }): Promise<{ headers: Record<string, string>; knownSecrets: string[] }> {
    const headers: Record<string, string> = {};
    const knownSecrets: string[] = [];

    if (opts.auth === 'public') {
      // Strictly never attach ticket credentials to public routes.
      return { headers, knownSecrets };
    }

    // Citizen route (mobile app is citizen-only; never sends officer headers).
    const token =
      opts.ticketTokenOverride !== undefined
        ? opts.ticketTokenOverride
        : opts.grievanceId
          ? await getTicketToken(this.baseUrl, opts.grievanceId)
          : null;
    if (token) {
      headers['X-Ticket-Token'] = token;
      knownSecrets.push(token);
    }
    return { headers, knownSecrets };
  }

  private async ensureOnline(): Promise<void> {
    const state = await getCurrentNetworkState();
    if (!state.connected) {
      throw new ApiError({
        kind: 'offline',
        message: 'No network connection detected.',
      });
    }
  }

  private async runNativeRequest(
    url: string,
    opts: HttpOptions,
    signal?: AbortSignal
  ): Promise<HttpResponse> {
    if (signal?.aborted) {
      throw new ApiError({ kind: 'aborted', message: 'Request cancelled.' });
    }
    try {
      const requestPromise = CapacitorHttp.request({ ...opts, url });
      if (!signal) {
        return await requestPromise;
      }
      return await new Promise<HttpResponse>((resolve, reject) => {
        const onAbort = () => reject(new ApiError({ kind: 'aborted', message: 'Request cancelled.' }));
        signal.addEventListener('abort', onAbort, { once: true });
        requestPromise.then(
          (res) => {
            signal.removeEventListener('abort', onAbort);
            resolve(res);
          },
          (err) => {
            signal.removeEventListener('abort', onAbort);
            reject(err);
          }
        );
      });
    } catch (err) {
      if (err instanceof ApiError) throw err;
      const msg = err instanceof Error ? err.message : String(err);
      if (/timeout|timed out|SocketTimeout/i.test(msg)) {
        throw new ApiError({ kind: 'timeout', message: 'Server request timed out.' });
      }
      throw new ApiError({ kind: 'network', message: 'Unable to reach the backend server.' });
    }
  }

  private async runWebFetch(
    url: string,
    init: RequestInit,
    timeoutMs: number,
    externalSignal?: AbortSignal
  ): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort('timeout'), timeoutMs);
    const onExternalAbort = () => controller.abort('cancelled');
    if (externalSignal) {
      if (externalSignal.aborted) {
        clearTimeout(timer);
        throw new ApiError({ kind: 'aborted', message: 'Request cancelled.' });
      }
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } catch (err) {
      if (controller.signal.aborted) {
        if (controller.signal.reason === 'timeout') {
          throw new ApiError({ kind: 'timeout', message: 'Server request timed out.' });
        }
        throw new ApiError({ kind: 'aborted', message: 'Request cancelled.' });
      }
      safeLog('warn', 'http', { event: 'fetch_network_error', errType: err instanceof Error ? err.name : 'unknown' });
      throw new ApiError({ kind: 'network', message: 'Unable to reach the backend server.' });
    } finally {
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    }
  }

  async request<T>(opts: RequestOptions): Promise<{ status: number; data: T; headers: Record<string, string> }> {
    await this.ensureOnline();

    const authOpts: Parameters<AxiomApiClient['buildAuthHeaders']>[0] = { auth: opts.auth };
    if (opts.grievanceId !== undefined) authOpts.grievanceId = opts.grievanceId;
    if (opts.ticketTokenOverride !== undefined) authOpts.ticketTokenOverride = opts.ticketTokenOverride;

    const { headers: authHeaders, knownSecrets } = await this.buildAuthHeaders(authOpts);
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...authHeaders,
      ...(opts.headers ?? {}),
    };

    const hasJsonBody = opts.body !== undefined;
    if (hasJsonBody && !Object.keys(headers).some((k) => k.toLowerCase() === 'content-type')) {
      headers['Content-Type'] = 'application/json';
    }

    const url = buildUrl(this.baseUrl, opts.path, opts.query);
    const timeoutMs = opts.timeoutMs ?? this.defaultTimeoutMs;

    if (Capacitor.isNativePlatform()) {
      const httpOpts: HttpOptions = {
        url,
        method: opts.method,
        headers,
        connectTimeout: timeoutMs,
        readTimeout: timeoutMs,
        responseType: 'json',
      };
      if (hasJsonBody) {
        httpOpts.data = opts.body;
      }
      const res = await this.runNativeRequest(url, httpOpts, opts.signal);
      if (res.status < 200 || res.status >= 300) {
        const errCtx: Parameters<typeof classifyHttpError>[2] = { knownSecrets };
        if (opts.extensionCode !== undefined) errCtx.extensionCode = opts.extensionCode;
        throw classifyHttpError(res.status, res.data, errCtx);
      }
      return {
        status: res.status,
        data: res.data as T,
        headers: res.headers ?? {},
      };
    }

    const init: RequestInit = { method: opts.method, headers };
    if (hasJsonBody) {
      init.body = JSON.stringify(opts.body);
    }
    const res = await this.runWebFetch(url, init, timeoutMs, opts.signal);
    const text = await res.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = { raw: text };
      }
    }
    if (!res.ok) {
      const errCtx: Parameters<typeof classifyHttpError>[2] = { knownSecrets };
      if (opts.extensionCode !== undefined) errCtx.extensionCode = opts.extensionCode;
      throw classifyHttpError(res.status, parsed, errCtx);
    }
    const respHeaders: Record<string, string> = {};
    res.headers.forEach((v, k) => {
      respHeaders[k] = v;
    });
    return { status: res.status, data: parsed as T, headers: respHeaders };
  }

  /**
   * Multipart upload supporting Capacitor 9 Android native HTTP (`dataType: 'formData'`)
   * and standard browser FormData when running on web dev proxy.
   */
  async uploadMultipart<T>(opts: {
    path: string;
    auth: AuthRole;
    grievanceId?: string;
    ticketTokenOverride?: string;
    fields?: MultipartField[];
    files: MultipartFileField[];
    timeoutMs?: number;
    signal?: AbortSignal;
    extensionCode?: ExtensionCode;
  }): Promise<{ status: number; data: T }> {
    await this.ensureOnline();

    const authOpts: Parameters<AxiomApiClient['buildAuthHeaders']>[0] = { auth: opts.auth };
    if (opts.grievanceId !== undefined) authOpts.grievanceId = opts.grievanceId;
    if (opts.ticketTokenOverride !== undefined) authOpts.ticketTokenOverride = opts.ticketTokenOverride;

    const { headers: authHeaders, knownSecrets } = await this.buildAuthHeaders(authOpts);
    const url = buildUrl(this.baseUrl, opts.path);
    const timeoutMs = opts.timeoutMs ?? 30000;

    if (Capacitor.isNativePlatform()) {
      const entries: Array<Record<string, string>> = [];
      for (const f of opts.fields ?? []) {
        entries.push({ type: 'string', key: f.key, value: f.value });
      }
      for (const file of opts.files) {
        const b64 = await blobToPureBase64(file.blob);
        entries.push({
          type: 'base64File',
          key: file.key,
          value: b64,
          fileName: file.fileName,
          contentType: file.contentType,
        });
      }

      const res = await this.runNativeRequest(
        url,
        {
          url,
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'multipart/form-data',
            ...authHeaders,
          },
          data: entries,
          dataType: 'formData',
          connectTimeout: timeoutMs,
          readTimeout: timeoutMs,
          responseType: 'json',
        },
        opts.signal
      );

      if (res.status < 200 || res.status >= 300) {
        const errCtx: Parameters<typeof classifyHttpError>[2] = { knownSecrets };
        if (opts.extensionCode !== undefined) errCtx.extensionCode = opts.extensionCode;
        throw classifyHttpError(res.status, res.data, errCtx);
      }
      return { status: res.status, data: res.data as T };
    }

    const formData = new FormData();
    for (const f of opts.fields ?? []) {
      formData.append(f.key, f.value);
    }
    for (const file of opts.files) {
      formData.append(file.key, file.blob, file.fileName);
    }

    const res = await this.runWebFetch(
      url,
      {
        method: 'POST',
        headers: { Accept: 'application/json', ...authHeaders },
        body: formData,
      },
      timeoutMs,
      opts.signal
    );

    const text = await res.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = { raw: text };
      }
    }
    if (!res.ok) {
      const errCtx: Parameters<typeof classifyHttpError>[2] = { knownSecrets };
      if (opts.extensionCode !== undefined) errCtx.extensionCode = opts.extensionCode;
      throw classifyHttpError(res.status, parsed, errCtx);
    }
    return { status: res.status, data: parsed as T };
  }

  // --- Typed convenience endpoints (citizen & public only) ---

  getMeta(): Promise<{ status: number; data: MetaResponse; headers: Record<string, string> }> {
    return this.request<MetaResponse>({ method: 'GET', path: '/api/meta', auth: 'public' });
  }

  getCategories(): Promise<{ status: number; data: ListResponse<CategoryItem>; headers: Record<string, string> }> {
    return this.request<ListResponse<CategoryItem>>({
      method: 'GET',
      path: '/api/categories',
      auth: 'public',
    });
  }

  getDepartments(): Promise<{ status: number; data: ListResponse<DepartmentItem>; headers: Record<string, string> }> {
    return this.request<ListResponse<DepartmentItem>>({
      method: 'GET',
      path: '/api/departments',
      auth: 'public',
    });
  }

  /**
   * Submit grievance safely:
   * - Persists original payload, idempotency_key, and recovery_nonce securely BEFORE sending.
   * - Never blindly auto-retries on uncertain failures.
   * - Handles HTTP 200 idempotent replay (which omits `access_token`) separately from HTTP 201 creation.
   */
  async submitGrievanceSafe(
    payload: GrievanceSubmitRequest,
    options?: {
      idempotencyKey?: string;
      recoveryNonce?: string;
      createdAt?: string;
      retry?: boolean;
      e05Enabled?: boolean;
      originalAttemptProtected?: boolean;
      timeoutMs?: number;
      signal?: AbortSignal;
    }
  ): Promise<{
    status: number;
    outcome: 'CREATED' | 'REPLAYED';
    data: GrievanceSubmitResponse | GrievanceReplayResponse;
    idempotencyKey: string;
    recoveryNonce: string;
    storageSaved: boolean;
  }> {
    const idempotencyKey = options?.idempotencyKey ?? payload.idempotency_key ?? generateId('idem');
    const recoveryNonce = options?.recoveryNonce ?? payload.recovery_nonce ?? generateId('nonce');
    const e05Enabled = options?.e05Enabled ?? this.extensionFlags.E05;

    if (options?.retry && !e05Enabled) {
      throw new ApiError({
        kind: 'validation',
        message: 'Automatic/manual retry with idempotency is blocked because E05 is not enabled on this endpoint.',
      });
    }

    const requestBody: GrievanceSubmitRequest = e05Enabled
      ? {
          ...payload,
          idempotency_key: idempotencyKey,
          recovery_nonce: recoveryNonce,
        }
      : { ...payload };

    const nowIso = new Date().toISOString();
    let createdAt = options?.createdAt ?? nowIso;
    let protectedOrigin = options?.originalAttemptProtected;

    // Persist submission credentials BEFORE sending when E05 is enabled so lost replies can be recovered.
    if (e05Enabled) {
      const existing = await getPendingSubmission(this.baseUrl, idempotencyKey).catch(() => null);
      if (existing?.createdAt) {
        createdAt = existing.createdAt;
      }
      if (protectedOrigin === undefined && existing?.originalAttemptProtected !== undefined) {
        protectedOrigin = existing.originalAttemptProtected;
      }
      await savePendingSubmission(this.baseUrl, {
        idempotencyKey,
        recoveryNonce,
        payload: requestBody,
        origin: this.baseUrl,
        createdAt,
        updatedAt: nowIso,
        lastAttemptAt: nowIso,
        status: 'IN_FLIGHT',
        ...(protectedOrigin !== undefined ? { originalAttemptProtected: protectedOrigin } : {}),
        ...(existing?.grievanceId ? { grievanceId: existing.grievanceId } : {}),
      });
    }

    try {
      const reqOpts: RequestOptions = {
        method: 'POST',
        path: '/api/grievances',
        auth: 'public',
        headers: e05Enabled ? { 'Idempotency-Key': idempotencyKey } : {},
        body: requestBody,
      };
      if (options?.timeoutMs !== undefined) reqOpts.timeoutMs = options.timeoutMs;
      if (options?.signal !== undefined) reqOpts.signal = options.signal;

      const res = await this.request<GrievanceSubmitResponse | GrievanceReplayResponse>(reqOpts);

      if (isReplayResponse(res.data)) {
        let storageSaved = true;
        if (e05Enabled) {
          try {
            const existingToken = await getTicketToken(this.baseUrl, res.data.grievance_id);
            await savePendingSubmission(this.baseUrl, {
              idempotencyKey,
              recoveryNonce,
              payload: requestBody,
              origin: this.baseUrl,
              createdAt,
              updatedAt: new Date().toISOString(),
              lastAttemptAt: nowIso,
              status: existingToken ? 'CONFIRMED' : 'NEEDS_RECOVERY',
              grievanceId: res.data.grievance_id,
              lastErrorKind: '',
              ...(protectedOrigin !== undefined ? { originalAttemptProtected: protectedOrigin } : {}),
            });
          } catch {
            storageSaved = false;
          }
        }
        return {
          status: res.status,
          outcome: 'REPLAYED',
          data: res.data,
          idempotencyKey,
          recoveryNonce,
          storageSaved,
        };
      }

      // Server ALREADY created the ticket — never fail/trigger resubmit if local secure storage throws.
      let storageSaved = true;
      try {
        if (res.data.access_token) {
          await saveTicketToken(this.baseUrl, res.data.grievance_id, res.data.access_token);
        } else {
          storageSaved = false;
        }
      } catch {
        storageSaved = false;
        safeLog('warn', 'storage', { event: 'post_create_token_persist_failed' });
      }
      if (e05Enabled) {
        try {
          await savePendingSubmission(this.baseUrl, {
            idempotencyKey,
            recoveryNonce,
            payload: requestBody,
            origin: this.baseUrl,
            createdAt,
            updatedAt: new Date().toISOString(),
            lastAttemptAt: nowIso,
            status: storageSaved ? 'CONFIRMED' : 'NEEDS_RECOVERY',
            grievanceId: res.data.grievance_id,
            ...(!storageSaved ? { lastErrorKind: 'storage_failed' } : {}),
            ...(protectedOrigin !== undefined ? { originalAttemptProtected: protectedOrigin } : {}),
          });
        } catch {
          storageSaved = false;
          safeLog('warn', 'storage', { event: 'post_create_pending_update_failed' });
        }
      }
      return {
        status: res.status,
        outcome: 'CREATED',
        data: res.data,
        idempotencyKey,
        recoveryNonce,
        storageSaved,
      };
    } catch (err) {
      if (e05Enabled) {
        try {
          const updatedAt = new Date().toISOString();
          if (err instanceof ApiError && err.status === 409) {
            await savePendingSubmission(this.baseUrl, {
              idempotencyKey,
              recoveryNonce,
              payload: requestBody,
              origin: this.baseUrl,
              createdAt,
              updatedAt,
              lastAttemptAt: nowIso,
              status: 'CONFLICT',
              lastErrorKind: 'conflict',
              ...(protectedOrigin !== undefined ? { originalAttemptProtected: protectedOrigin } : {}),
            });
          } else if (err instanceof ApiError && err.kind === 'offline') {
            await savePendingSubmission(this.baseUrl, {
              idempotencyKey,
              recoveryNonce,
              payload: requestBody,
              origin: this.baseUrl,
              createdAt,
              updatedAt,
              lastAttemptAt: nowIso,
              status: options?.retry ? 'UNCERTAIN' : 'WAITING_CONNECTIVITY',
              lastErrorKind: 'offline',
              ...(protectedOrigin !== undefined ? { originalAttemptProtected: protectedOrigin } : {}),
            });
          } else {
            // Uncertain outcome (network drop / timeout / 5xx) — preserve key & nonce honestly.
            await savePendingSubmission(this.baseUrl, {
              idempotencyKey,
              recoveryNonce,
              payload: requestBody,
              origin: this.baseUrl,
              createdAt,
              updatedAt,
              lastAttemptAt: nowIso,
              status: 'UNCERTAIN',
              lastErrorKind: err instanceof ApiError ? err.kind : 'unknown',
              ...(protectedOrigin !== undefined ? { originalAttemptProtected: protectedOrigin } : {}),
            });
          }
        } catch {
          // Do not mask original HTTP/network error
        }
      }
      throw err;
    }
  }

  async recoverTicketAccess(
    idempotencyKey: string,
    recoveryNonce: string,
    options?: { persist?: boolean; timeoutMs?: number }
  ): Promise<RecoverAccessResponse> {
    const req: RequestOptions = {
      method: 'POST',
      path: '/api/governance/recover',
      auth: 'public',
      extensionCode: 'E05',
      body: {
        idempotency_key: idempotencyKey,
        recovery_nonce: recoveryNonce,
      },
    };
    if (options?.timeoutMs !== undefined) req.timeoutMs = options.timeoutMs;
    const res = await this.request<RecoverAccessResponse>(req);
    const shouldPersist = options?.persist ?? true;
    if (shouldPersist && res.data.access_token && res.data.grievance_id) {
      await saveTicketToken(this.baseUrl, res.data.grievance_id, res.data.access_token);
    }
    return res.data;
  }

  getCitizenTicket(grievanceId: string, ticketTokenOverride?: string) {
    const opts: RequestOptions = {
      method: 'GET',
      path: `/api/grievances/${encodeURIComponent(grievanceId.trim().toUpperCase())}`,
      auth: 'citizen',
      grievanceId,
    };
    if (ticketTokenOverride !== undefined) opts.ticketTokenOverride = ticketTokenOverride;
    return this.request<CitizenTicket>(opts);
  }

  confirmCitizenTicket(
    grievanceId: string,
    options?: { ticketTokenOverride?: string; timeoutMs?: number }
  ) {
    const opts: RequestOptions = {
      method: 'POST',
      path: `/api/grievances/${encodeURIComponent(grievanceId.trim().toUpperCase())}/confirm`,
      auth: 'citizen',
      grievanceId,
    };
    if (options?.ticketTokenOverride !== undefined) {
      opts.ticketTokenOverride = options.ticketTokenOverride;
    }
    if (options?.timeoutMs !== undefined) opts.timeoutMs = options.timeoutMs;
    return this.request<CitizenTicket>(opts);
  }

  disputeCitizenTicket(
    grievanceId: string,
    reason: string,
    options?: { ticketTokenOverride?: string; timeoutMs?: number }
  ) {
    const opts: RequestOptions = {
      method: 'POST',
      path: `/api/grievances/${encodeURIComponent(grievanceId.trim().toUpperCase())}/dispute`,
      auth: 'citizen',
      grievanceId,
      body: { reason: reason.trim() },
    };
    if (options?.ticketTokenOverride !== undefined) {
      opts.ticketTokenOverride = options.ticketTokenOverride;
    }
    if (options?.timeoutMs !== undefined) opts.timeoutMs = options.timeoutMs;
    return this.request<CitizenTicket>(opts);
  }

  parseIntakeText(
    text: string,
    options?: { useIntake?: boolean; signal?: AbortSignal; timeoutMs?: number }
  ) {
    const req: RequestOptions = {
      method: 'POST',
      path: '/api/intake/draft',
      auth: 'public',
      body: {
        text,
        use_intake: options?.useIntake ?? true,
      },
      timeoutMs: options?.timeoutMs ?? 20000,
    };
    if (options?.signal !== undefined) req.signal = options.signal;
    return this.request<IntakeResponse>(req);
  }

  uploadIntakeAudio(
    audioBlob: Blob,
    fileName: string,
    contentType: string,
    options?: { signal?: AbortSignal; timeoutMs?: number }
  ) {
    const req: Parameters<AxiomApiClient['uploadMultipart']>[0] = {
      path: '/api/intake',
      auth: 'public',
      files: [{ key: 'audio', blob: audioBlob, fileName, contentType }],
      timeoutMs: options?.timeoutMs ?? 40000,
    };
    if (options?.signal !== undefined) req.signal = options.signal;
    return this.uploadMultipart<IntakeResponse>(req);
  }

  /** Citizen photo/video evidence. The backend route is named `videos` but also stores photos. */
  uploadTicketMedia(
    grievanceId: string,
    file: { blob: Blob; fileName: string; mimeType: string },
    options?: { signal?: AbortSignal; timeoutMs?: number }
  ) {
    const req: Parameters<AxiomApiClient['uploadMultipart']>[0] = {
      path: `/api/grievances/${encodeURIComponent(grievanceId.trim().toUpperCase())}/videos`,
      auth: 'citizen',
      grievanceId,
      files: [{ key: 'file', blob: file.blob, fileName: file.fileName, contentType: file.mimeType }],
      timeoutMs: options?.timeoutMs ?? 120000,
    };
    if (options?.signal !== undefined) req.signal = options.signal;
    return this.uploadMultipart<TicketMediaItem>(req);
  }

  listTicketMedia(grievanceId: string) {
    return this.request<{ grievance_id: string; items: TicketMediaItem[] }>({
      method: 'GET',
      path: `/api/grievances/${encodeURIComponent(grievanceId.trim().toUpperCase())}/videos`,
      auth: 'citizen',
      grievanceId,
    });
  }

  deleteTicketMedia(item: TicketMediaItem) {
    return this.request<{ deleted: boolean }>({
      method: 'DELETE',
      path: `/api/grievances/${encodeURIComponent(item.grievance_id)}/videos/${encodeURIComponent(item.video_id)}`,
      auth: 'citizen',
      grievanceId: item.grievance_id,
    });
  }

  /** Whether this backend can start a live Vaani call. Older versions have no such route. */
  async isLiveCallAvailable(): Promise<boolean> {
    try {
      const res = await this.request<{ configured?: boolean }>({ method: 'GET', path: '/api/call/status', auth: 'public' });
      return res.data?.configured === true;
    } catch {
      return false;
    }
  }

  /** Start a live call session. `authToken` is a short-lived secret: keep it in memory only and never log it. */
  async createCallSession(): Promise<{ interactionId: string; authToken: string }> {
    const res = await this.request<{ interactionId?: string; authToken?: string }>({
      method: 'POST',
      path: '/api/call/session',
      auth: 'public',
      timeoutMs: 20000,
    });
    const { interactionId, authToken } = res.data ?? {};
    if (!interactionId || !authToken) {
      throw new ApiError({ kind: 'http', message: 'The call could not be started.' });
    }
    return { interactionId, authToken };
  }

  /** Download one saved photo or video. It needs the ticket token header, so a plain `<img src>` cannot load it. */
  async getTicketMediaFile(item: TicketMediaItem): Promise<Blob> {
    await this.ensureOnline();
    const { headers: authHeaders, knownSecrets } = await this.buildAuthHeaders({
      auth: 'citizen',
      grievanceId: item.grievance_id,
    });
    const url = buildUrl(
      this.baseUrl,
      `/api/grievances/${encodeURIComponent(item.grievance_id)}/videos/${encodeURIComponent(item.video_id)}`
    );
    const headers = { Accept: item.mime_type, ...authHeaders };
    const timeoutMs = 60000;

    if (Capacitor.isNativePlatform()) {
      const res = await this.runNativeRequest(url, {
        url,
        method: 'GET',
        headers,
        connectTimeout: timeoutMs,
        readTimeout: timeoutMs,
        responseType: 'blob', // Capacitor returns the body as base64 text.
      });
      if (res.status < 200 || res.status >= 300) {
        throw classifyHttpError(res.status, null, { knownSecrets });
      }
      const binary = atob(String(res.data).replace(/\s/g, ''));
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      return new Blob([bytes], { type: item.mime_type });
    }

    const res = await this.runWebFetch(url, { method: 'GET', headers }, timeoutMs);
    if (!res.ok) throw classifyHttpError(res.status, null, { knownSecrets });
    return new Blob([await res.arrayBuffer()], { type: item.mime_type });
  }

  /**
   * E01 public dynamic intake schema lookup.
   * Zero hardcoded category/department/field assumptions.
   * Returns 404 (extensionDisabled=true) when E01 is disabled on backend, 503 if uninitialized.
   */
  getIntakeSchema(
    categoryId: string,
    taluka = '',
    options?: { signal?: AbortSignal; timeoutMs?: number }
  ) {
    const req: RequestOptions = {
      method: 'GET',
      path: '/api/governance/intake/schema',
      auth: 'public',
      extensionCode: 'E01',
      query: {
        category_id: categoryId.trim(),
        ...(taluka.trim() ? { taluka: taluka.trim() } : {}),
      },
      timeoutMs: options?.timeoutMs ?? 15000,
    };
    if (options?.signal !== undefined) req.signal = options.signal;
    return this.request<IntakeSchemaResponse>(req);
  }

  /**
   * E01 citizen post-submission supplement answers.
   * Authenticated strictly via X-Ticket-Token. Never reuses E05 grievance creation idempotency keys.
   * NOTE: HTTP 200 may still include `missing_fields`, `invalid_fields`, or `remaining_gaps`.
   */
  submitTicketSupplement(
    grievanceId: string,
    answers: Record<string, string | number | boolean>,
    options?: { ticketTokenOverride?: string; signal?: AbortSignal; timeoutMs?: number }
  ) {
    const req: RequestOptions = {
      method: 'POST',
      path: `/api/governance/grievances/${encodeURIComponent(grievanceId.trim().toUpperCase())}/supplement`,
      auth: 'citizen',
      grievanceId,
      extensionCode: 'E01',
      body: { answers },
      timeoutMs: options?.timeoutMs ?? 20000,
    };
    if (options?.ticketTokenOverride !== undefined) {
      req.ticketTokenOverride = options.ticketTokenOverride;
    }
    if (options?.signal !== undefined) req.signal = options.signal;
    return this.request<SupplementResponse>(req);
  }
}
