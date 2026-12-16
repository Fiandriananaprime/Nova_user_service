import { afterEach, describe, expect, it, vi } from "vitest";

const { getFavoriteProductDetailsMock } = vi.hoisted(() => ({
  getFavoriteProductDetailsMock: vi.fn(),
}));

vi.mock("../src/client/grpc/product.client.js", () => ({
  getFavoriteProductDetails: getFavoriteProductDetailsMock,
}));

import { BuyerService } from "../src/service/buyer.service.js";
import { AccountService } from "../src/service/account.service.js";
import { SellerService } from "../src/service/seller.service.js";
import { UserNotFoundError } from "../src/errorHandler/UserError.js";

afterEach(() => {
  getFavoriteProductDetailsMock.mockReset();
});

const buyerRepository = (overrides: Record<string, unknown> = {}) => ({
  getFavoriteProductIds: vi.fn(async () => ["product-1", "product-2"]),
  favoriteProduct: vi.fn(async () => undefined),
  unfavoriteProduct: vi.fn(async () => undefined),
  getBuyerProfile: vi.fn(async () => ({ userId: "user-1", preferredLanguage: "fr" })),
  getBuyerPreferences: vi.fn(async () => ({ preferredCategories: ["electronics"] })),
  updatePreferences: vi.fn(async (_userId: string, body: unknown) => body),
  getBuyerNotificationPreferences: vi.fn(async () => ({ orderUpdates: true })),
  updateBuyerNotificationPreferences: vi.fn(async (_userId: string, body: unknown) => body),
  ...overrides,
});

describe("BuyerService", () => {
  it("returns an empty favorite list without calling the product gRPC client", async () => {
    const service = new BuyerService(
      buyerRepository({ getFavoriteProductIds: vi.fn(async () => []) }) as any,
    );
    await expect(service.getFavoriteProducts("user-1")).resolves.toEqual([]);
    expect(getFavoriteProductDetailsMock).not.toHaveBeenCalled();
  });

  it("resolves favorite product details for saved product ids", async () => {
    getFavoriteProductDetailsMock.mockResolvedValue([
      { id: "product-1", name: "Phone" },
      { id: "product-2", name: "Case" },
    ]);
    const service = new BuyerService(buyerRepository() as any);

    const result = await service.getFavoriteProducts("user-1");

    expect(getFavoriteProductDetailsMock).toHaveBeenCalledWith(["product-1", "product-2"]);
    expect(result).toHaveLength(2);
  });

  it("adds and removes a product favorite idempotently", async () => {
    const repository = buyerRepository();
    const service = new BuyerService(repository as any);

    await expect(service.favoriteProduct("user-1", "product-1")).resolves.toEqual({
      productId: "product-1",
      isFavorite: true,
    });
    await expect(service.unfavoriteProduct("user-1", "product-1")).resolves.toEqual({
      productId: "product-1",
      isFavorite: false,
    });
    expect(repository.favoriteProduct).toHaveBeenCalledWith("user-1", "product-1");
    expect(repository.unfavoriteProduct).toHaveBeenCalledWith("user-1", "product-1");
  });

  it("throws UserNotFound when the buyer profile or preferences do not exist", async () => {
    const missing = new BuyerService(
      buyerRepository({
        getBuyerProfile: vi.fn(async () => null),
        getBuyerPreferences: vi.fn(async () => null),
      }) as any,
    );
    await expect(missing.getBuyerProfile("missing")).rejects.toBeInstanceOf(UserNotFoundError);
    await expect(missing.getBuyerPreferencies("missing")).rejects.toBeInstanceOf(UserNotFoundError);
  });

  it("returns, updates, and throws for missing buyer preferences", async () => {
    const repository = buyerRepository();
    const service = new BuyerService(repository as any);
    await expect(service.getBuyerPreferencies("user-1")).resolves.toEqual({
      preferredCategories: ["electronics"],
    });
    await expect(
      service.updatePreferences("user-1", { preferredCategories: ["books"] } as any),
    ).resolves.toEqual({ preferredCategories: ["books"] });

    repository.updatePreferences.mockResolvedValue(null);
    await expect(
      service.updatePreferences("missing", { preferredCategories: [] } as any),
    ).rejects.toBeInstanceOf(UserNotFoundError);
  });

  it("reads and updates buyer notification preferences", async () => {
    const repository = buyerRepository();
    const service = new BuyerService(repository as any);
    await expect(service.getBuyerNotificationPreferences("user-1")).resolves.toEqual({
      orderUpdates: true,
    });
    await expect(
      service.updateBuyerNotificationPreferences("user-1", { orderUpdates: false } as any),
    ).resolves.toEqual({ orderUpdates: false });
    expect(repository.updateBuyerNotificationPreferences).toHaveBeenCalledWith("user-1", {
      orderUpdates: false,
    });
  });
});

describe("AccountService", () => {
  function makeAccountService(options: { user?: unknown; privacy?: unknown; consent?: unknown } = {}) {
    const userRepository = {
      findById: vi.fn(async () => options.user === undefined ? { id: "user-1" } : options.user),
      updateById: vi.fn(async (_id: string, data: unknown) => data),
    };
    const privacyRepository = {
      updatePrivacy: vi.fn(async (_id: string, data: unknown) => options.privacy ?? data),
      findPrivacyByUserId: vi.fn(async () => options.privacy === undefined ? { profileVisibility: "public" } : options.privacy),
    };
    const consentRepository = {
      findByUserId: vi.fn(async () => options.consent === undefined ? { marketing: true } : options.consent),
      updateByUserId: vi.fn(async (_id: string, data: unknown) => options.consent === undefined ? data : options.consent),
    };
    return {
      service: new AccountService(
        userRepository as any,
        privacyRepository as any,
        consentRepository as any,
      ),
      userRepository,
      privacyRepository,
      consentRepository,
    };
  }

  it("returns the current user's privacy settings", async () => {
    const { service } = makeAccountService();
    await expect(service.findPrivacy("user-1")).resolves.toEqual({ profileVisibility: "public" });
  });

  it("updates privacy settings only for existing users", async () => {
    const { service, privacyRepository } = makeAccountService();
    await expect(
      service.updatePrivacy("user-1", { profileVisibility: "private" } as any),
    ).resolves.toEqual({ profileVisibility: "private" });
    expect(privacyRepository.updatePrivacy).toHaveBeenCalledWith("user-1", {
      profileVisibility: "private",
    });

    const missing = makeAccountService({ user: null });
    await expect(
      missing.service.updatePrivacy("missing", { profileVisibility: "private" } as any),
    ).rejects.toBeInstanceOf(UserNotFoundError);
  });

  it("reads and updates consent settings with not-found handling", async () => {
    const { service } = makeAccountService();
    await expect(service.findAccountConsentById("user-1")).resolves.toEqual({ marketing: true });
    await expect(
      service.updateConsent("user-1", { marketing: false } as any),
    ).resolves.toMatchObject({ marketing: false });

    const missingConsent = makeAccountService({ consent: null });
    await expect(missingConsent.service.findAccountConsentById("user-1")).rejects.toBeInstanceOf(
      UserNotFoundError,
    );
    await expect(
      missingConsent.service.updateConsent("user-1", { marketing: false } as any),
    ).rejects.toBeInstanceOf(UserNotFoundError);
  });

  it("updates a profile through the internal endpoint only for existing users", async () => {
    const { service, userRepository } = makeAccountService();
    await expect(
      service.updateById("user-1", { firstName: "Updated" } as any),
    ).resolves.toEqual({ firstName: "Updated" });

    const missing = makeAccountService({ user: null });
    await expect(missing.service.updateById("missing", { firstName: "X" } as any)).rejects.toBeInstanceOf(
      UserNotFoundError,
    );
    expect(userRepository.updateById).toHaveBeenCalled();
  });
});

describe("SellerService", () => {
  it("returns and updates seller settings", async () => {
    const repository = {
      getSettings: vi.fn(async () => ({ theme: "system", notifications: { newOrder: true } })),
      updateSettings: vi.fn(async (_userId: string, data: unknown) => data),
    };
    const service = new SellerService(repository as any);

    await expect(service.getSellerSettings("seller-1")).resolves.toMatchObject({ theme: "system" });
    await expect(
      service.updateSellerSettings("seller-1", { theme: "dark" } as any),
    ).resolves.toEqual({ theme: "dark" });
    expect(repository.updateSettings).toHaveBeenCalledWith("seller-1", { theme: "dark" });
  });
});
