import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../src/prisma', () => ({
  default: {
    boxer: { findUnique: vi.fn() },
    club: { findUnique: vi.fn() },
    event: { findUnique: vi.fn() },
    fight: { create: vi.fn(), findMany: vi.fn() },
  },
}));

import prisma from '../src/prisma';
import { create, getMine } from '../src/services/fight.service';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any;

const boxer = (id: number, clubId: number, weightClassId = 1, status = 'active') =>
  ({ id, clubId, weightClassId, status });

const input = {
  boxer1Id: 1, boxer2Id: 2, eventId: 5, date: new Date('2026-01-10'),
  result: 'KO' as const, winnerId: 1, submittedById: 10, promoterId: 10,
};

function mockBoxers(b1: unknown, b2: unknown) {
  db.boxer.findUnique.mockImplementation(({ where }: { where: { id: number } }) =>
    Promise.resolve(where.id === 1 ? b1 : b2));
}

describe('fight.service create', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    db.club.findUnique.mockResolvedValue({ id: 100 });
    db.event.findUnique.mockResolvedValue({ id: 5 });
    db.fight.create.mockResolvedValue({ id: 99, status: 'pending' });
  });

  it('creates a pending fight when all rules are met', async () => {
    mockBoxers(boxer(1, 100), boxer(2, 200));
    await expect(create(input)).resolves.toEqual({ id: 99, status: 'pending' });
    expect(db.fight.create).toHaveBeenCalledOnce();
  });

  it('returns 400 when both boxers are the same, before any database lookup', async () => {
    mockBoxers(boxer(1, 100), boxer(2, 200));
    await expect(create({ ...input, boxer2Id: 1 })).rejects.toMatchObject({
      status: 400, message: 'Boksar ne more nastopiti proti samemu sebi.',
    });
    expect(db.boxer.findUnique).not.toHaveBeenCalled();
    expect(db.fight.create).not.toHaveBeenCalled();
  });

  describe('fight date', () => {
    const now = new Date('2026-06-15T12:00:00Z');

    beforeEach(() => {
      vi.useFakeTimers({ now, toFake: ['Date'] });
      mockBoxers(boxer(1, 100), boxer(2, 200));
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it.each([
      ['next year', new Date('2027-06-15T12:00:00Z')],
      ['later today', new Date('2026-06-15T12:00:01Z')],
    ])('returns 400 when the date is in the future (%s)', async (_label, date) => {
      await expect(create({ ...input, date })).rejects.toMatchObject({
        status: 400, message: 'Datum dvoboja ne sme biti v prihodnosti.',
      });
      expect(db.fight.create).not.toHaveBeenCalled();
    });

    it.each([
      ['earlier today', new Date('2026-06-15T08:00:00Z')],
      ['the current time', now],
    ])('creates a fight dated today (%s)', async (_label, date) => {
      await expect(create({ ...input, date })).resolves.toEqual({ id: 99, status: 'pending' });
      expect(db.fight.create).toHaveBeenCalledWith(expect.objectContaining({
        data: expect.objectContaining({ date }),
      }));
    });
  });

  it('returns 404 when a boxer does not exist', async () => {
    mockBoxers(boxer(1, 100), null);
    await expect(create(input)).rejects.toMatchObject({ status: 404 });
  });

  it('returns 403 when no boxer is from the promoter\'s club', async () => {
    mockBoxers(boxer(1, 300), boxer(2, 200));
    await expect(create(input)).rejects.toMatchObject({ status: 403 });
  });

  it('returns 422 when the boxers are in different weight classes', async () => {
    mockBoxers(boxer(1, 100, 1), boxer(2, 200, 2));
    await expect(create(input)).rejects.toMatchObject({ status: 422 });
  });

  it('returns 422 when a boxer is suspended', async () => {
    mockBoxers(boxer(1, 100), boxer(2, 200, 1, 'suspended'));
    await expect(create(input)).rejects.toMatchObject({ status: 422 });
  });

  it('returns 400 when a draw has a winner', async () => {
    mockBoxers(boxer(1, 100), boxer(2, 200));
    await expect(create({ ...input, result: 'draw' as never })).rejects.toMatchObject({ status: 400 });
  });

  it('returns 400 when a KO has no winner', async () => {
    mockBoxers(boxer(1, 100), boxer(2, 200));
    await expect(create({ ...input, winnerId: undefined })).rejects.toMatchObject({ status: 400 });
    expect(db.fight.create).not.toHaveBeenCalled();
  });

  it('returns 400 when the winner is not one of the two boxers', async () => {
    mockBoxers(boxer(1, 100), boxer(2, 200));
    await expect(create({ ...input, winnerId: 3 })).rejects.toMatchObject({
      status: 400, message: 'Zmagovalec mora biti eden od obeh boksarjev.',
    });
    expect(db.fight.create).not.toHaveBeenCalled();
  });

  it('creates a fight won by the second boxer', async () => {
    mockBoxers(boxer(1, 100), boxer(2, 200));
    await expect(create({ ...input, winnerId: 2 })).resolves.toEqual({ id: 99, status: 'pending' });
  });
});

describe('fight.service getMine', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns the fights submitted by the promoter', async () => {
    const fights = [{ id: 7, status: 'rejected', rejectReason: 'Napačen izid.' }];
    db.fight.findMany.mockResolvedValue(fights);
    await expect(getMine(10)).resolves.toEqual(fights);
    expect(db.fight.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { submittedById: 10 },
      include: expect.objectContaining({
        boxer1: expect.anything(), boxer2: expect.anything(),
        winner: expect.anything(), event: expect.anything(),
      }),
    }));
  });

  it('orders fights from the newest entry', async () => {
    db.fight.findMany.mockResolvedValue([]);
    await getMine(10);
    expect(db.fight.findMany).toHaveBeenCalledWith(expect.objectContaining({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    }));
  });

  it('returns an empty list when the promoter has no fights', async () => {
    db.fight.findMany.mockResolvedValue([]);
    await expect(getMine(10)).resolves.toEqual([]);
  });
});
