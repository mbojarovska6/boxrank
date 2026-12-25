import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { rankings } from '../src/api';
import Rankings from '../src/pages/Rankings';

vi.mock('../src/api', async (orig) => ({
  ...(await orig<typeof import('../src/api')>()),
  weightClasses: {
    getAll: vi.fn().mockResolvedValue({ data: [{ id: 1, name: 'Srednja', minWeight: 70, maxWeight: 75 }] }),
  },
  rankings: { get: vi.fn() },
}));

const API_LIMIT = 20;

// Answers like the backend: at most API_LIMIT boxers per page plus the total count of the class.
function mockClassWith(total: number) {
  vi.mocked(rankings.get).mockImplementation((async (_weightClassId: number, page = 1) => {
    const skip = (page - 1) * API_LIMIT;
    const data = Array.from({ length: Math.max(0, Math.min(API_LIMIT, total - skip)) }, (_, i) => ({
      id: skip + i + 1, rank: skip + i + 1, firstName: 'Boksar', lastName: `${skip + i + 1}`,
      currentRating: 1000, status: 'active', club: { id: 1, name: 'BK Test' },
    }));
    return { data: { total, page, limit: API_LIMIT, data } };
  }) as unknown as typeof rankings.get);
}

const nextButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Naprej →' });
const shownRanks = () => screen.getAllByRole('row').slice(1).map(row => Number(row.querySelector('td')?.textContent));
const ranks = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe('Rankings – pagination', () => {
  beforeEach(() => vi.mocked(rankings.get).mockReset());
  afterEach(() => cleanup());

  it('shows 25 boxers on the first page', async () => {
    mockClassWith(60);
    render(<MemoryRouter><Rankings /></MemoryRouter>);
    expect(await screen.findByText('Boksar 25')).toBeTruthy();
    expect(shownRanks()).toEqual(ranks(1, 25));
  });

  it('continues without gaps or repeats on the following pages', async () => {
    mockClassWith(130);
    render(<MemoryRouter><Rankings /></MemoryRouter>);
    expect(await screen.findByText('Boksar 25')).toBeTruthy();

    for (const last of [50, 75, 100, 125]) {
      fireEvent.click(nextButton());
      expect(await screen.findByText(`Boksar ${last}`)).toBeTruthy();
      expect(shownRanks()).toEqual(ranks(last - 24, last));
    }

    fireEvent.click(nextButton());
    expect(await screen.findByText('Boksar 130')).toBeTruthy();
    expect(shownRanks()).toEqual(ranks(126, 130));
    expect(nextButton().disabled).toBe(true);
  });

  it('disables "Naprej" when the class has exactly 25 boxers', async () => {
    mockClassWith(25);
    render(<MemoryRouter><Rankings /></MemoryRouter>);
    expect(await screen.findByText('Boksar 25')).toBeTruthy();
    expect(nextButton().disabled).toBe(true);
  });

  it('enables "Naprej" on a full page with a next page and disables it on the full last page', async () => {
    mockClassWith(50);
    render(<MemoryRouter><Rankings /></MemoryRouter>);
    expect(await screen.findByText('Boksar 25')).toBeTruthy();
    expect(nextButton().disabled).toBe(false);

    fireEvent.click(nextButton());
    expect(await screen.findByText('Boksar 50')).toBeTruthy();
    expect(nextButton().disabled).toBe(true);
  });

  it('disables "Naprej" on a last page that is not full', async () => {
    mockClassWith(26);
    render(<MemoryRouter><Rankings /></MemoryRouter>);
    expect(await screen.findByText('Boksar 25')).toBeTruthy();
    expect(nextButton().disabled).toBe(false);

    fireEvent.click(nextButton());
    expect(await screen.findByText('Boksar 26')).toBeTruthy();
    expect(nextButton().disabled).toBe(true);
  });
});
