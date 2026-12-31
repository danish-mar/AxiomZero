import type { ExtensionCode } from '../config/env';
import { redactString } from '../security/redact';

export type ApiErrorKind =
  | 'offline'
  | 'timeout'
  | 'network'
  | 'aborted'
  | 'http'
  | 'parse'
  | 'validation'
  | 'storage';

export interface ApiErrorOptions {
  kind: ApiErrorKind;
  message: string;
  status?: number;
  requestId?: string;
  extensionDisabled?: boolean;
  extensionCode?: ExtensionCode;
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | undefined;
  readonly requestId: string | undefined;
  readonly extensionDisabled: boolean;
  readonly extensionCode: ExtensionCode | undefined;

  constructor(opts: ApiErrorOptions) {
    super(redactString(opts.message));
    this.name = 'ApiError';
    this.kind = opts.kind;
    this.status = opts.status;
    this.requestId = opts.requestId;
    this.extensionDisabled = Boolean(opts.extensionDisabled);
    this.extensionCode = opts.extensionCode;
  }
}

export function classifyHttpError(
  status: number,
  body: unknown,
  context?: { extensionCode?: ExtensionCode; knownSecrets?: string[] }
): ApiError {
  const obj = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
  const serverMsg = typeof obj.error === 'string' ? obj.error : '';
  const requestId = typeof obj.request_id === 'string' ? obj.request_id : undefined;

  const isDisabledExtension =
    status === 404 &&
    Boolean(context?.extensionCode) &&
    /disabled|not enabled/i.test(serverMsg);

  let fallback = `Request failed (HTTP ${status}).`;
  switch (status) {
    case 400:
      fallback = 'Invalid request. Please check your input.';
      break;
    case 401:
      fallback = 'Authentication required or credentials rejected.';
      break;
    case 403:
      fallback = 'Access denied for this action or ticket.';
      break;
    case 404:
      fallback = isDisabledExtension
        ? `Extension ${context?.extensionCode} is disabled on the backend.`
        : 'Requested resource or route was not found.';
      break;
    case 409:
      fallback = 'Action conflicts with the current ticket state or idempotency key.';
      break;
    case 413:
      fallback = 'Uploaded file exceeds the 10 MB server limit.';
      break;
    case 422:
      fallback = 'Input could not be processed (e.g. unclear or overly long voice note).';
      break;
    case 429:
      fallback = 'Rate limit reached (20 requests / 60s). Please wait and retry.';
      break;
    case 500:
      fallback = 'Server encountered an unexpected error.';
      break;
    case 502:
      fallback = 'Upstream AI or transcription provider failed.';
      break;
    case 503:
      fallback = 'Service is temporarily unavailable or not initialized.';
      break;
    default:
      break;
  }

  const safeMsg = redactString(serverMsg || fallback, context?.knownSecrets ?? []);
  const opts: ApiErrorOptions = {
    kind: 'http',
    status,
    message: safeMsg,
    extensionDisabled: isDisabledExtension,
  };
  if (requestId !== undefined) opts.requestId = requestId;
  if (context?.extensionCode !== undefined) opts.extensionCode = context.extensionCode;
  return new ApiError(opts);
}
