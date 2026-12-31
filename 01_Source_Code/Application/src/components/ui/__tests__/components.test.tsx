import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  __clearOverlaysForTests,
  dismissTopOverlay,
} from '../../../navigation/overlayStack';
import {
  BottomNav,
  BottomSheet,
  Button,
  CitizenComplaintCard,
  ConfirmDialog,
  FileUploadControl,
  FilterChips,
  HomeIcon,
  Input,
  OfficerComplaintCard,
  PlusCircleIcon,
  SearchBar,
  StatusBadge,
  TextArea,
  VoiceRecorder,
} from '../index';

describe('M2 design system components', () => {
  beforeEach(() => {
    __clearOverlaysForTests();
  });

  it('handles Button loading and disabled states', () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Save
      </Button>
    );
    const btn = screen.getByRole('button', { name: 'Save' });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('associates Input error with alert role and tracks TextArea character count', () => {
    render(<Input label="Locality" error="Locality is required" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Locality is required');

    render(
      <TextArea
        label="Description"
        value="पाणी"
        maxLength={2000}
        showCount
        onChange={() => undefined}
      />
    );
    expect(screen.getByText('4 / 2000')).toBeInTheDocument();
  });

  it('distinguishes backend lifecycle StatusBadge from derived state badges', () => {
    render(
      <>
        <StatusBadge kind="lifecycle" status="Pending Citizen Confirmation" audience="citizen" />
        <StatusBadge kind="derived" state="overdue" />
      </>
    );
    expect(screen.getByText('Awaiting your confirmation')).toHaveAttribute(
      'data-badge-kind',
      'lifecycle'
    );
    expect(screen.getByText('Overdue')).toHaveAttribute('data-badge-kind', 'derived');
  });

  it('renders plain citizen wording for null category in CitizenComplaintCard', () => {
    render(
      <CitizenComplaintCard
        grievanceId="GRV-00805"
        summary="Test report"
        status="In Progress"
        categoryLabel={null}
        departmentLabel={null}
        derivedState="triage-hold"
      />
    );
    expect(screen.getByText('An officer will review your complaint')).toBeInTheDocument();
    expect(screen.getByText('Officer review')).toBeInTheDocument();
  });

  it('renders OfficerComplaintCard with priority and derived states', () => {
    render(
      <OfficerComplaintCard
        grievanceId="GRV-00806"
        summary="Drainage issue"
        status="In Progress"
        priority="HIGH"
        categoryLabel="Blocked drainage"
        departmentLabel="Sanitation"
        derivedStates={['overdue', 'duplicate']}
      />
    );
    expect(screen.getByText('HIGH')).toBeInTheDocument();
    expect(screen.getByText('Overdue')).toBeInTheDocument();
    expect(screen.getByText('Grouped')).toBeInTheDocument();
  });

  it('supports VoiceRecorder idle, recording, and recorded controls', () => {
    const onStart = vi.fn();
    const { rerender } = render(
      <VoiceRecorder state="idle" durationSeconds={0} onStartRecord={onStart} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    expect(onStart).toHaveBeenCalledTimes(1);

    const onStop = vi.fn();
    rerender(<VoiceRecorder state="recording" durationSeconds={12} onStopRecord={onStop} />);
    expect(screen.getByText('00:12')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(onStop).toHaveBeenCalledTimes(1);

    const onDelete = vi.fn();
    const onToggle = vi.fn();
    rerender(
      <VoiceRecorder
        state="recorded"
        durationSeconds={12}
        onTogglePlayback={onToggle}
        onDelete={onDelete}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Play recording' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete recording' }));
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('supports FileUploadControl display and clear', () => {
    const onClear = vi.fn();
    render(
      <FileUploadControl
        label="Photo"
        accept="image/png"
        selectedFile={{ name: 'road.png', sizeBytes: 2048, mimeType: 'image/png' }}
        onClear={onClear}
      />
    );
    expect(screen.getByText('road.png')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remove road.png' }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('dismisses topmost overlay via Android Back stack and Escape key', () => {
    const onCloseSheet = vi.fn();
    const onCancelDialog = vi.fn();
    render(
      <>
        <BottomSheet open title="Filters" onClose={onCloseSheet}>
          <p>Sheet content</p>
        </BottomSheet>
        <ConfirmDialog
          open
          title="Discard?"
          description="Unsaved text"
          onConfirm={() => undefined}
          onCancel={onCancelDialog}
        />
      </>
    );

    // Topmost overlay (ConfirmDialog) dismissed first
    expect(dismissTopOverlay()).toBe(true);
    expect(onCancelDialog).toHaveBeenCalledTimes(1);
    expect(onCloseSheet).not.toHaveBeenCalled();

    // Next overlay (BottomSheet) dismissed second
    expect(dismissTopOverlay()).toBe(true);
    expect(onCloseSheet).toHaveBeenCalledTimes(1);

    // Stack empty
    expect(dismissTopOverlay()).toBe(false);
  });

  it('handles SearchBar, FilterChips, and BottomNav selection', () => {
    const onSearch = vi.fn();
    const onFilter = vi.fn();
    const onNav = vi.fn();
    render(
      <>
        <SearchBar value="GRV" onChange={onSearch} />
        <FilterChips
          options={[
            { id: 'all', label: 'All', count: 5 },
            { id: 'overdue', label: 'Overdue', count: 2 },
          ]}
          selectedId="all"
          onSelect={onFilter}
        />
        <BottomNav
          fixed={false}
          items={[
            { id: 'home', label: 'Home', icon: <HomeIcon /> },
            { id: 'new', label: 'New Complaint', icon: <PlusCircleIcon />, prominent: true },
          ]}
          activeId="home"
          onSelect={onNav}
        />
      </>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(onSearch).toHaveBeenCalledWith('');

    fireEvent.click(screen.getByRole('tab', { name: /Overdue/i }));
    expect(onFilter).toHaveBeenCalledWith('overdue');

    fireEvent.click(screen.getByRole('button', { name: 'New Complaint' }));
    expect(onNav).toHaveBeenCalledWith('new');
  });
});
