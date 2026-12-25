import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../src/prisma', () => ({
  default: {
    weightClass: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    boxer: { count: vi.fn() },
  },
}));

import prisma from '../src/prisma';
import { create, update, remove } from '../src/services/weightClass.service';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any;

const light = { id: 1, name: 'Lahka', minWeight: 57, maxWeight: 63 };

beforeEach(() => {
  vi.clearAllMocks();
  db.weightClass.findUnique.mockResolvedValue(null);
  db.weightClass.findMany.mockResolvedValue([]);
});

describe('weightClass.service create', () => {
  it('creates a class when the name and the range are free', async () => {
    db.weightClass.create.mockResolvedValue(light);
    await expect(create('Lahka', 57, 63)).resolves.toEqual(light);
  });

  it('returns 409 when the name is already used', async () => {
    db.weightClass.findUnique.mockResolvedValue(light);
    await expect(create('Lahka', 70, 75)).rejects.toMatchObject({
      status: 409, message: 'Kategorija s tem imenom že obstaja.',
    });
    expect(db.weightClass.create).not.toHaveBeenCalled();
  });

  it('returns 409 when the range overlaps another class', async () => {
    db.weightClass.findMany.mockResolvedValue([light]);
    await expect(create('Srednja', 60, 70)).rejects.toMatchObject({
      status: 409, message: 'Razpon teže se prekriva z obstoječo kategorijo.',
    });
    expect(db.weightClass.create).not.toHaveBeenCalled();
  });
});

describe('weightClass.service update', () => {
  it('allows a class to keep its own name', async () => {
    db.weightClass.findUnique.mockResolvedValue(light);
    db.weightClass.update.mockResolvedValue({ ...light, maxWeight: 64 });
    await expect(update(1, 'Lahka', 57, 64)).resolves.toMatchObject({ maxWeight: 64 });
  });

  it('returns 409 when another class has the name', async () => {
    db.weightClass.findUnique.mockResolvedValue(light);
    await expect(update(2, 'Lahka', 70, 75)).rejects.toMatchObject({ status: 409 });
    expect(db.weightClass.update).not.toHaveBeenCalled();
  });
});

describe('weightClass.service remove', () => {
  it('deletes a class without boxers', async () => {
    db.boxer.count.mockResolvedValue(0);
    await remove(1);
    expect(db.weightClass.delete).toHaveBeenCalledWith({ where: { id: 1 } });
  });

  it('returns 409 when the class still has boxers', async () => {
    db.boxer.count.mockResolvedValue(3);
    await expect(remove(1)).rejects.toMatchObject({ status: 409 });
    expect(db.weightClass.delete).not.toHaveBeenCalled();
  });
});
