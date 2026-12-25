import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AdminDashboard from '../src/pages/AdminDashboard';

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
});
