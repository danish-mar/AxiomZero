import { useMemo, useState } from 'react';
import type { CitizenTicket } from '../api/types';
import {
  BottomSheet,
  Button,
  CitizenComplaintCard,
  EmptyState,
  FilterChips,
  Input,
  LoadingSkeleton,
  NotificationBanner,
  SearchBar,
  TicketIcon,
  type LifecycleStatus,
} from '../components/ui';
import {
  localizeLifecycleStatus,
  type CitizenStrings,
  type InterfaceLanguage,
} from '../i18n/citizen';
import { formatHumanDate } from '../utils/formatDate';
import {
  filterCitizenTickets,
  getCitizenAllowedActions,
  getLatestCitizenUpdate,
  type TicketFilterId,
} from './ticketHelpers';

const VALID_STATUSES: ReadonlySet<string> = new Set([
  'Pending Citizen Confirmation',
  'In Progress',
  'Resolved',
  'Closed',
]);

function toLifecycleStatus(raw: string): LifecycleStatus {
  if (VALID_STATUSES.has(raw)) return raw as LifecycleStatus;
  return 'In Progress';
}

export interface MyTicketsScreenProps {
  tickets: CitizenTicket[];
  loading: boolean;
  error: string | null;
  partialWarning: string | null;
  connected: boolean;
  interfaceLang: InterfaceLanguage;
  strings: CitizenStrings;
  hiddenOlderCount?: number;
  pendingBanner?: { count: number; onOpen: () => void };
  onLoadOlder?: () => void;
  onRefresh: () => void;
  onSelectTicket: (ticket: CitizenTicket) => void;
  onNewComplaint: () => void;
  onManualLookup: (
    grievanceId: string,
    accessToken: string
  ) => Promise<{ ok: true; ticket: CitizenTicket } | { ok: false; message: string }>;
}

export function MyTicketsScreen({
  tickets,
  loading,
  error,
  partialWarning,
  connected,
  interfaceLang,
  strings: s,
  hiddenOlderCount = 0,
  pendingBanner,
  onLoadOlder,
  onRefresh,
  onSelectTicket,
  onNewComplaint,
  onManualLookup,
}: MyTicketsScreenProps) {
  const [search, setSearch] = useState('');
  const [filterId, setFilterId] = useState<TicketFilterId>('all');
  const [lookupOpen, setLookupOpen] = useState(false);
  const [lookupId, setLookupId] = useState('');
  const [lookupToken, setLookupToken] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const counts = useMemo(() => {
    let active = 0;
    let confirm = 0;
    let resolved = 0;
    let closed = 0;
    for (const t of tickets) {
      if (t.status === 'Submitted' || t.status === 'In Progress') active += 1;
      else if (t.status === 'Pending Citizen Confirmation') confirm += 1;
      else if (t.status === 'Resolved') resolved += 1;
      else if (t.status === 'Closed') closed += 1;
    }
    return { all: tickets.length, active, confirm, resolved, closed };
  }, [tickets]);

  const filtered = useMemo(
    () => filterCitizenTickets(tickets, search, filterId),
    [tickets, search, filterId]
  );

  const chipOptions = [
    { id: 'all', label: s.ticketsFilterAll, count: counts.all },
    { id: 'active', label: s.ticketsFilterActive, count: counts.active },
    { id: 'confirm', label: s.ticketsFilterConfirm, count: counts.confirm },
    { id: 'resolved', label: s.ticketsFilterResolved, count: counts.resolved },
    { id: 'closed', label: s.ticketsFilterClosed, count: counts.closed },
  ];

  const handleLookupSubmit = async () => {
    const gid = lookupId.trim().toUpperCase();
    const tok = lookupToken.trim();
    if (!gid || !tok) {
      setLookupError(s.lookupInvalidInputErr);
      return;
    }
    if (!connected) {
      setLookupError(s.offlineMessage);
      return;
    }
    setLookupBusy(true);
    setLookupError(null);
    try {
      const res = await onManualLookup(gid, tok);
      if (res.ok) {
        setLookupId('');
        setLookupToken('');
        setLookupOpen(false);
        onSelectTicket(res.ticket);
      } else {
        setLookupError(res.message);
      }
    } finally {
      setLookupBusy(false);
    }
  };

  return (
    <div className="space-y-4 pb-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13.5px] text-[#526579] leading-[1.4]">{s.ticketsInfoNote}</p>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            disabled={loading}
            onClick={onRefresh}
          >
            {s.ticketsRefreshBtn}
          </Button>
        </div>
      </div>

      <Button
        variant="outline"
        fullWidth
        leftIcon={<TicketIcon className="w-4 h-4" />}
        onClick={() => {
          setLookupError(null);
          setLookupOpen(true);
        }}
      >
        {s.lookupOpenBtn}
      </Button>

      {tickets.length > 0 && (
        <div className="space-y-3">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder={s.ticketsSearchPlaceholder}
            ariaLabel={s.ticketsSearchPlaceholder}
          />
          <FilterChips
            ariaLabel={s.ticketsTitle}
            options={chipOptions}
            selectedId={filterId}
            onSelect={(id) => setFilterId(id as TicketFilterId)}
          />
        </div>
      )}

      {pendingBanner && pendingBanner.count > 0 && (
        <NotificationBanner
          tone="warning"
          title={`${s.pendingBannerTitle} (${pendingBanner.count})`}
          message={s.pendingBannerDesc}
          action={
            <Button variant="outline" onClick={pendingBanner.onOpen}>
              {s.pendingBannerOpenBtn}
            </Button>
          }
        />
      )}

      {(error || partialWarning) && (
        <NotificationBanner
          tone="warning"
          message={partialWarning ?? error ?? s.ticketLoadErrorMsg}
          action={
            <Button variant="outline" onClick={onRefresh}>
              {s.retryBtn}
            </Button>
          }
        />
      )}

      {loading && tickets.length === 0 ? (
        <LoadingSkeleton variant="card" count={2} label={s.loadingTickets} />
      ) : tickets.length === 0 ? (
        !error && (
          <EmptyState
            icon={<TicketIcon className="w-6 h-6" />}
            title={s.emptyTicketsTitle}
            description={s.emptyTicketsDesc}
            actionLabel={s.emptyTicketsAction}
            onAction={onNewComplaint}
          />
        )
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<TicketIcon className="w-6 h-6" />}
          title={s.ticketsNoMatchesTitle}
          description={s.ticketsNoMatchesDesc}
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((t) => {
            const actions = getCitizenAllowedActions(t);
            const latest = getLatestCitizenUpdate(t, s);
            return (
              <CitizenComplaintCard
                key={t.grievance_id}
                {...(latest ? { latestUpdate: { label: s.ticketsLastUpdatePrefix, text: latest } } : {})}
                grievanceId={t.grievance_id}
                summary={t.masked_text || t.raw_text || t.grievance_id}
                status={toLifecycleStatus(t.status)}
                statusLabel={localizeLifecycleStatus(t.status, s)}
                categoryLabel={actions.isManualReview ? null : t.category}
                departmentLabel={actions.isManualReview ? null : t.department_name}
                manualReviewLabel={s.manualReviewLabel}
                expectedResolutionPrefix={s.expectedResolutionPrefix}
                {...(t.due_date
                  ? { expectedResolutionDate: formatHumanDate(t.due_date, interfaceLang) }
                  : {})}
                {...(actions.isManualReview
                  ? { derivedState: 'triage-hold' as const, derivedLabel: s.badgeManualReview }
                  : {})}
                onPress={() => onSelectTicket(t)}
              />
            );
          })}
          {hiddenOlderCount > 0 && onLoadOlder && (
            <Button
              variant="outline"
              fullWidth
              disabled={loading}
              onClick={onLoadOlder}
            >
              {`${s.ticketsLoadOlderBtn} (${hiddenOlderCount})`}
            </Button>
          )}
        </div>
      )}

      <BottomSheet
        open={lookupOpen}
        title={s.lookupTitle}
        onClose={() => {
          if (!lookupBusy) setLookupOpen(false);
        }}
      >
        <div className="space-y-3">
          <p className="text-[13.5px] text-[#526579] leading-[1.45]">{s.lookupDesc}</p>
          <Input
            label={s.lookupIdLabel}
            value={lookupId}
            onChange={(e) => {
              setLookupId(e.target.value);
              setLookupError(null);
            }}
            placeholder={s.lookupIdPlaceholder}
            autoCapitalize="characters"
            disabled={lookupBusy}
          />
          <Input
            label={s.lookupTokenLabel}
            type="password"
            value={lookupToken}
            onChange={(e) => {
              setLookupToken(e.target.value);
              setLookupError(null);
            }}
            placeholder={s.lookupTokenPlaceholder}
            autoComplete="off"
            disabled={lookupBusy}
          />
          {lookupError && (
            <NotificationBanner tone="danger" message={lookupError} />
          )}
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={lookupBusy}
            disabled={lookupBusy || !lookupId.trim() || !lookupToken.trim()}
            onClick={() => void handleLookupSubmit()}
          >
            {s.lookupSubmitBtn}
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
