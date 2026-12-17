import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: { $transaction: vi.fn() },
}));

vi.mock("../src/database/prisma.js", () => ({ prisma: prismaMock }));

import { BuyerRepository } from "../src/repository/buyer.repository.js";

describe("BuyerRepository.updatePreferences", () => {
  let tx: any;

  beforeEach(() => {
    tx = {
      buyerPreferences: {
        upsert: vi.fn(async ({ create }: any) => ({ ...create, theme: create.theme ?? "system" })),
      },
      buyerNotificationPreferences: {
        upsert: vi.fn(async ({ create }: any) => ({ ...create, orderCreated: true })),
      },
      buyerFavoriteCategory: {
        deleteMany: vi.fn(async () => ({ count: 0 })),
        createMany: vi.fn(async () => ({ count: 0 })),
        findMany: vi.fn(async () => []),
      },
    };
    prismaMock.$transaction.mockImplementation(async (callback: (transaction: any) => unknown) => callback(tx));
  });

  it("creates missing settings rows when the buyer updates preferences for the first time", async () => {
    const repository = new BuyerRepository();

    await repository.updatePreferences("buyer-1", {
      theme: "dark",
      notifications: { orderCreated: false },
    } as any);

    expect(tx.buyerPreferences.upsert).toHaveBeenCalledWith({
      where: { userId: "buyer-1" },
      create: { userId: "buyer-1", theme: "dark" },
      update: { theme: "dark" },
    });
    expect(tx.buyerNotificationPreferences.upsert).toHaveBeenCalledWith({
      where: { userId: "buyer-1" },
      create: { userId: "buyer-1", orderCreated: false },
      update: { orderCreated: false },
    });
  });

  it("initializes the main preferences row when the patch only changes favorites", async () => {
    const repository = new BuyerRepository();

    await repository.updatePreferences("buyer-1", { favoriteCategories: [] } as any);

    expect(tx.buyerPreferences.upsert).toHaveBeenCalledWith({
      where: { userId: "buyer-1" },
      create: { userId: "buyer-1" },
      update: {},
    });
    expect(tx.buyerFavoriteCategory.deleteMany).toHaveBeenCalledWith({
      where: { userId: "buyer-1" },
    });
    expect(tx.buyerFavoriteCategory.createMany).not.toHaveBeenCalled();
  });
});
