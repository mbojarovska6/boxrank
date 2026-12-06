import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { fights } from '../src/api';
import PromoterDashboard from '../src/pages/PromoterDashboard';

vi.mock('../src/api', async (orig) => ({
  ...(await orig<typeof import('../src/api')>()),
  weightClasses: { getAll: vi.fn().mockResolvedValue({ data: [] }) },
  events: { getAll: vi.fn().mockResolvedValue({ data: [] }) },
  clubs: {
    getMy: vi.fn().mockResolvedValue({ data: { id: 1, name: 'BK Test', location: 'Ljubljana' } }),
    getBoxers: vi.fn().mockResolvedValue({ data: [] }),
  },
  rankings: { getSuggestions: vi.fn().mockResolvedValue({ data: [] }) },
  fights: { getMine: vi.fn() },
}));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const getMine = fights.getMine as any;

const boxer = (id: number, firstName: string, lastName: string) => ({ id, firstName, lastName });
const event = { id: 5, name: 'Ljubljanski večer boksa', date: '2026-11-01T18:00:00.000Z' };

const sampleFights = [
  {
    id: 1, date: '2026-11-01T19:00:00.000Z', result: 'KO', status: 'pending',
    boxer1: boxer(1, 'Ana', 'Novak'), boxer2: boxer(2, 'Maja', 'Kranjc'), winner: boxer(1, 'Ana', 'Novak'), event,
  },
  {
    id: 2, date: '2026-11-01T20:00:00.000Z', result: 'decision', status: 'confirmed',
    boxer1: boxer(3, 'Luka', 'Zupan'), boxer2: boxer(4, 'Jan', 'Horvat'), winner: boxer(4, 'Jan', 'Horvat'), event,
  },
  {
    id: 3, date: '2026-11-01T21:00:00.000Z', result: 'TKO', status: 'rejected', rejectReason: 'Napačen zmagovalec.',
    boxer1: boxer(5, 'Tim', 'Kos'), boxer2: boxer(6, 'Nik', 'Bizjak'), winner: boxer(5, 'Tim', 'Kos'), event,
  },
  {
    id: 4, date: '2026-11-01T22:00:00.000Z', result: 'draw', status: 'confirmed',
    boxer1: boxer(7, 'Eva', 'Mlakar'), boxer2: boxer(8, 'Zala', 'Vidmar'), event,
  },
];

function openMyFights() {
  render(<MemoryRouter><PromoterDashboard /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Moji dvoboji' }));
}

describe('PromoterDashboard – Moji dvoboji', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getMine.mockResolvedValue({ data: sampleFights });
  });
  afterEach(() => cleanup());

  it('shows the "Moji dvoboji" tab and loads fights when it is opened', async () => {
    render(<MemoryRouter><PromoterDashboard /></MemoryRouter>);
    expect(getMine).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Moji dvoboji' }));
    expect(await screen.findByText('Luka Zupan')).toBeTruthy();
    expect(getMine).toHaveBeenCalledOnce();
  });

  it('shows a message when the promoter has no fights', async () => {
    getMine.mockResolvedValue({ data: [] });
    openMyFights();
    expect(await screen.findByText('Niste še vnesli nobenega dvoboja.')).toBeTruthy();
  });

  it('shows an error when the fights cannot be loaded', async () => {
    getMine.mockRejectedValue(new Error('Network Error'));
    openMyFights();
    expect(await screen.findByText('Dvobojev ni bilo mogoče naložiti.')).toBeTruthy();
  });

  it('shows the status labels of all fights', async () => {
    openMyFights();
    expect(await screen.findByText('V potrjevanju')).toBeTruthy();
    expect(screen.getAllByText('Potrjen')).toHaveLength(2);
    expect(screen.getByText('Zavrnjen')).toBeTruthy();
  });

  it('shows the rejection reason only for rejected fights', async () => {
    openMyFights();
    expect(await screen.findByText('Razlog: Napačen zmagovalec.')).toBeTruthy();
    expect(screen.getAllByText(/Razlog:/)).toHaveLength(1);
  });

  it('shows "neodločeno" instead of a winner for a draw', async () => {
    openMyFights();
    expect(await screen.findByText('neodločeno')).toBeTruthy();
    expect(screen.getByText('Neodločeno')).toBeTruthy();
  });

  it('shows the boxers, the event and the result of each fight', async () => {
    openMyFights();
    expect(await screen.findByText('Luka Zupan')).toBeTruthy();
    expect(screen.getAllByText('Jan Horvat')).toHaveLength(2);
    expect(screen.getAllByText('Ljubljanski večer boksa')).toHaveLength(4);
    expect(screen.getByText('Odločitev sodnikov', { selector: 'td' })).toBeTruthy();
  });
});
