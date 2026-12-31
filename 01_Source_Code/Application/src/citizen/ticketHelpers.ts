import type { CitizenTicket } from '../api/types';
import type { TimelineItem } from '../components/ui/Timeline';
import type { CitizenStrings, InterfaceLanguage } from '../i18n/citizen';
import { formatHumanDate } from '../utils/formatDate';

export type TicketFilterId = 'all' | 'active' | 'confirm' | 'resolved' | 'closed';

export interface CitizenAllowedActions {
  canConfirm: boolean;
  canDispute: boolean;
  hasValidTransitions: boolean;
  isManualReview: boolean;
}

/**
 * Authoritative citizen permission check driven solely by backend
 * `allowed_citizen_transitions` and citizen-safe nullable IDs.
 * Never fabricates permissions when transitions are missing/invalid.
 */
export function getCitizenAllowedActions(ticket: CitizenTicket): CitizenAllowedActions {
  const transitions = ticket.allowed_citizen_transitions;
  const hasValidTransitions =
    Array.isArray(transitions) && transitions.every((t) => typeof t === 'string');
  const set = new Set(hasValidTransitions ? transitions : []);
  const isManualReview =
    !ticket.category_id ||
    !ticket.department_id ||
    !ticket.category ||
    !ticket.department_name;

  return {
    canConfirm: hasValidTransitions && set.has('Closed'),
    canDispute: hasValidTransitions && set.has('In Progress'),
    hasValidTransitions,
    isManualReview,
  };
}

export function sortTicketIdsNewestFirst(ids: string[]): string[] {
  return [...ids].sort((a, b) =>
    b.localeCompare(a, undefined, { numeric: true, sensitivity: 'base' })
  );
}

// Strip only known leading service tags. Never change stored text or citizen input.
export function displayUpdate(value: string, s: CitizenStrings): string {
  const text = value.trim();
  const tags = text.match(/^(?:\[(?:GRV-\d+|AI-Assisted Estimate)\]\s*)+/i)?.[0];
  if (!tags) return text;
  const body = text.slice(tags.length);
  if (!/\[AI-Assisted Estimate\]/i.test(tags)) return body;
  return body ? `${s.aiEstimateLabel} · ${body}` : s.aiEstimateLabel;
}

const RESOLUTION_STATUSES = new Set(['Pending Citizen Confirmation', 'Resolved', 'Closed']);

export function getLatestCitizenUpdate(ticket: CitizenTicket, s: CitizenStrings): string | null {
  const resolution = ticket.resolution_text?.trim();
  // The backend sends no notification for a resolution, so older routing messages must not hide it.
  if (resolution && RESOLUTION_STATUSES.has(ticket.status)) return displayUpdate(resolution, s);
  // Compare dates: the backend returns notifications newest first.
  const latest = (Array.isArray(ticket.notifications) ? ticket.notifications : [])
    .filter((n) => n.message?.trim())
    .reduce<CitizenTicket['notifications'][number] | null>(
      (best, n) => (!best || Date.parse(n.created_at) > Date.parse(best.created_at) ? n : best),
      null
    );
  if (latest) return displayUpdate(latest.message, s);
  return resolution ? displayUpdate(resolution, s) : null;
}

export function filterCitizenTickets(
  tickets: CitizenTicket[],
  searchQuery: string,
  filterId: TicketFilterId
): CitizenTicket[] {
  const q = searchQuery.trim().toLowerCase();
  return tickets.filter((t) => {
    if (filterId === 'active') {
      if (t.status !== 'Submitted' && t.status !== 'In Progress') return false;
    } else if (filterId === 'confirm') {
      if (t.status !== 'Pending Citizen Confirmation') return false;
    } else if (filterId === 'resolved') {
      if (t.status !== 'Resolved') return false;
    } else if (filterId === 'closed') {
      if (t.status !== 'Closed') return false;
    }

    if (!q) return true;
    const haystack = [
      t.grievance_id,
      t.masked_text,
      t.raw_text,
      t.ai_summary,
      t.category,
      t.department_name,
      t.broad_location_locality,
      t.broad_location_taluka,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

/**
 * Build vertical activity timeline strictly from backend-provided record fields.
 * Never fabricates historical events, assignment timestamps, or resolution dates.
 */
export function buildCitizenTimeline(
  ticket: CitizenTicket,
  lang: InterfaceLanguage,
  s: CitizenStrings
): TimelineItem[] {
  const items: TimelineItem[] = [];
  const submitted = ticket.submitted_at || ticket.submission_date;
  if (submitted) {
    items.push({
      id: 'submitted',
      title: s.timelineSubmitted,
      timestamp: formatHumanDate(submitted, lang),
      tone: 'success',
    });
  }

  if (ticket.department_name) {
    items.push({
      id: 'dept',
      title: `${s.timelineAssignedPrefix}: ${ticket.department_name}`,
      ...(ticket.category ? { description: ticket.category } : {}),
      tone: 'active',
    });
  } else {
    items.push({
      id: 'manual-review',
      title: s.manualReviewLabel,
      tone: 'warning',
    });
  }

  if (Array.isArray(ticket.notifications)) {
    ticket.notifications.forEach((n, idx) => {
      if (!n?.message?.trim()) return;
      items.push({
        id: `notif-${n.notification_id ?? idx}`,
        title: s.timelineUpdateTitle,
        description: displayUpdate(n.message, s),
        ...(n.created_at ? { timestamp: formatHumanDate(n.created_at, lang) } : {}),
        tone: 'neutral',
      });
    });
  }

  const resolvedAt = ticket.resolved_at || ticket.resolution_date;
  if (resolvedAt || ticket.resolution_text) {
    items.push({
      id: 'resolution',
      title: s.timelineResolutionRecorded,
      ...(resolvedAt ? { timestamp: formatHumanDate(resolvedAt, lang) } : {}),
      ...(ticket.resolution_text ? { description: displayUpdate(ticket.resolution_text, s) } : {}),
      tone: ticket.status === 'Closed' ? 'success' : 'active',
    });
  }

  if (ticket.disputed && ticket.citizen_feedback?.trim()) {
    items.push({
      id: 'feedback',
      title: s.timelineDisputedTitle,
      description: ticket.citizen_feedback.trim(),
      tone: 'warning',
    });
  }

  return items;
}
