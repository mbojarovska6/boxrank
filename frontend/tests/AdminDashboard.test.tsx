import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AdminDashboard from '../src/pages/AdminDashboard';
import { fights } from '../src/api';

vi.mock('../src/api', async (orig) => ({
  ...(await orig<typeof import('../src/api')>()),
  fights: {
    getPending: vi.fn().mockResolvedValue({
      data: [{
        id: 1, date: '2026-11-01T19:00:00.000Z', result: 'KO', status: 'pending',
        boxer1: { id: 1, firstName: 'Ana', lastName: 'Novak' },
        boxer2: { id: 2, firstName: 'Maja', lastName: 'Kranjc' },
        event: { id: 5, name: 'Ljubljanski večer boksa', date: '2026-11-01T18:00:00.000Z' },
      }],
    }),
    confirm: vi.fn().mockResolvedValue({ data: {} }),
    reject: vi.fn().mockResolvedValue({ data: {} }),
  },
}));

describe('AdminDashboard', () => {
  afterEach(() => cleanup());

  it('shows the column headings of the pending fights table in Slovenian', async () => {
    render(<MemoryRouter><AdminDashboard /></MemoryRouter>);
    const headings = await screen.findAllByRole('columnheader');
    expect(headings.map(h => h.textContent)).toEqual([
      'Boksar 1', 'Boksar 2', 'Dogodek', 'Datum', 'Izid', 'Akcija',
    ]);
  });

  it('shows an English message after a fight is confirmed', async () => {
    render(<MemoryRouter><AdminDashboard /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Potrdi' }));
    expect(await screen.findByText('Fight confirmed!')).toBeTruthy();
    expect(fights.confirm).toHaveBeenCalledWith(1);
  });

  it('shows an English message after a fight is rejected', async () => {
    render(<MemoryRouter><AdminDashboard /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Zavrni' }));
    const reason = screen.getByPlaceholderText('Vnesi razlog...');
    fireEvent.change(reason, { target: { value: 'Napačen izid' } });
    fireEvent.click(within(reason.parentElement!).getByRole('button', { name: 'Zavrni' }));
    expect(await screen.findByText('Fight rejected.')).toBeTruthy();
    expect(fights.reject).toHaveBeenCalledWith(1, 'Napačen izid');
  });
});
