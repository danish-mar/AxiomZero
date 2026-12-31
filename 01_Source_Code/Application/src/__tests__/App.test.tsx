import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../App';

describe('App M3.1 citizen shell', () => {
  it('renders AXIOM ZERO citizen home with approved navigation', async () => {
    render(<App />);
    expect(screen.getByText('AXIOM ZERO')).toBeInTheDocument();
    expect(await screen.findByText(/Your Voice\./i)).toBeInTheDocument();
    const nav = within(screen.getByRole('navigation'));
    expect(nav.getByRole('button', { name: 'Home' })).toBeInTheDocument();
    expect(nav.getByRole('button', { name: 'New Complaint' })).toBeInTheDocument();
    expect(nav.getByRole('button', { name: 'My Tickets' })).toBeInTheDocument();
    expect(nav.getByRole('button', { name: 'More' })).toBeInTheDocument();
  });
});
