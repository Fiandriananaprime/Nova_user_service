import { describe, expect, it, vi } from "vitest";
import {
  DataExportDatasetService,
  UnsupportedExportDatasetError,
} from "../src/service/data-export-dataset.service.js";

describe("user-service data-export pagination and projections", () => {
  it("keeps addresses scoped to the requested user and returns a deterministic cursor", async () => {
    const findMany = vi.fn(async () => [{ id: "address-1" }, { id: "address-2" }]);
    const service = new DataExportDatasetService({
      userAddress: { findMany },
    } as never);

    const page = await service.getDatasetPage("buyer", "user-1", "addresses", 1);

    expect(findMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      orderBy: [{ id: "asc" }],
      take: 2,
    });
    expect(page).toEqual({ items: [{ id: "address-1" }], nextCursor: "address-1" });
  });

  it("applies the cursor to address pages", async () => {
    const findMany = vi.fn(async () => [{ id: "address-3" }]);
    const service = new DataExportDatasetService({ userAddress: { findMany } } as never);

    await service.getDatasetPage("buyer", "user-1", "addresses", 10, "address-2");

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        cursor: { id: "address-2" },
        skip: 1,
      }),
    );
  });

  it("returns an empty page for supported datasets without records", async () => {
    const service = new DataExportDatasetService({
      user: { findUnique: vi.fn(async () => null) },
      buyerPreferences: { findUnique: vi.fn(async () => null) },
      privacySettings: { findUnique: vi.fn(async () => null) },
    } as never);

    await expect(service.getDatasetPage("buyer", "missing", "profile", 100)).resolves.toEqual({
      items: [],
      nextCursor: null,
    });
    await expect(
      service.getDatasetPage("buyer", "missing", "buyer-preferences", 100),
    ).resolves.toEqual({ items: [], nextCursor: null });
    await expect(
      service.getDatasetPage("buyer", "missing", "privacy-settings", 100),
    ).resolves.toEqual({ items: [], nextCursor: null });
  });

  it("scopes buyer-only and seller-only datasets to the requested role", async () => {
    const service = new DataExportDatasetService({} as never);

    await expect(
      service.getDatasetPage("buyer", "user-1", "seller-settings", 100),
    ).rejects.toBeInstanceOf(UnsupportedExportDatasetError);
    await expect(
      service.getDatasetPage("buyer", "user-1", "seller-notification-preferences", 100),
    ).rejects.toBeInstanceOf(UnsupportedExportDatasetError);
    await expect(
      service.getDatasetPage("seller", "user-1", "buyer-notification-preferences", 100),
    ).rejects.toBeInstanceOf(UnsupportedExportDatasetError);
    await expect(
      service.getDatasetPage("buyer", "user-1", "consent-settings", 100),
    ).rejects.toThrow();
  });

  it("creates a product cursor for composite favorite rows", async () => {
    const findMany = vi.fn(async () => [{ productId: "product-1" }, { productId: "product-2" }]);
    const service = new DataExportDatasetService({ favoriteProduct: { findMany } } as never);

    const page = await service.getDatasetPage("buyer", "user-1", "favorite-products", 1, "product-0");

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1" },
        cursor: { userId_productId: { userId: "user-1", productId: "product-0" } },
        skip: 1,
      }),
    );
    expect(page).toEqual({ items: [{ productId: "product-1" }], nextCursor: "product-1" });
  });

  it("loads seller datasets only for the seller role", async () => {
    const service = new DataExportDatasetService({
      sellerSettings: { findUnique: vi.fn(async () => ({ userId: "seller-1", theme: "dark" })) },
      sellerNotificationPreferences: {
        findUnique: vi.fn(async () => ({ userId: "seller-1", newOrder: true })),
      },
    } as never);

    await expect(
      service.getDatasetPage("seller", "seller-1", "seller-settings", 100),
    ).resolves.toEqual({
      items: [{ userId: "seller-1", theme: "dark" }],
      nextCursor: null,
    });
    await expect(
      service.getDatasetPage("seller", "seller-1", "seller-notification-preferences", 100),
    ).resolves.toEqual({
      items: [{ userId: "seller-1", newOrder: true }],
      nextCursor: null,
    });
  });
});
