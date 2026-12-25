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

const LIMIT = 20;

// Answers like the backend: at most LIMIT boxers per page plus the total count of the class.
function mockClassWith(total: number) {
  vi.mocked(rankings.get).mockImplementation((async (_weightClassId: number, page = 1) => {
    const skip = (page - 1) * LIMIT;
    const data = Array.from({ length: Math.max(0, Math.min(LIMIT, total - skip)) }, (_, i) => ({
      id: skip + i + 1, rank: skip + i + 1, firstName: 'Boksar', lastName: `${skip + i + 1}`,
      currentRating: 1000, status: 'active', club: { id: 1, name: 'BK Test' },
    }));
    return { data: { total, page, limit: LIMIT, data } };
  }) as unknown as typeof rankings.get);
}

const nextButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Naprej →' });

describe('Rankings – pagination', () => {
  beforeEach(() => vi.mocked(rankings.get).mockReset());
  afterEach(() => cleanup());

  it('disables "Naprej" when the class has exactly 20 boxers', async () => {
    mockClassWith(20);
    render(<MemoryRouter><Rankings /></MemoryRouter>);
    expect(await screen.findByText('Boksar 20')).toBeTruthy();
    expect(nextButton().disabled).toBe(true);
  });

  it('enables "Naprej" on a full page with a next page and disables it on the full last page', async () => {
    mockClassWith(40);
    render(<MemoryRouter><Rankings /></MemoryRouter>);
    expect(await screen.findByText('Boksar 20')).toBeTruthy();
    expect(nextButton().disabled).toBe(false);

    fireEvent.click(nextButton());
    expect(await screen.findByText('Boksar 40')).toBeTruthy();
    expect(nextButton().disabled).toBe(true);
  });

  it('disables "Naprej" on a last page that is not full', async () => {
    mockClassWith(21);
    render(<MemoryRouter><Rankings /></MemoryRouter>);
    expect(await screen.findByText('Boksar 20')).toBeTruthy();
    expect(nextButton().disabled).toBe(false);

    fireEvent.click(nextButton());
    expect(await screen.findByText('Boksar 21')).toBeTruthy();
    expect(nextButton().disabled).toBe(true);
  });
});
