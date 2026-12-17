import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/database/prisma.js", () => ({
  prisma: {
    $transaction: vi.fn(async (callback: (tx: object) => unknown) => callback({})),
  },
}));

vi.mock("../src/client/grpc/user-details.client.js", () => ({
  getBuyerDetails: vi.fn(async () => ({ orderCount: 3 })),
  getSellerDetails: vi.fn(async () => ({
    stores: [
      {
        id: "store-1",
        name: "Shop",
        createdAt: "2026-01-02T00:00:00.000Z",
      },
    ],
  })),
  getDeliveryDetails: vi.fn(async () => ({ available: true })),
}));

import { UserService } from "../src/service/user.service.js";
import { AppError } from "../src/errorHandler/AppError.js";
import { AddressNotFound, UserAlreadyExists, UserNotFoundError } from "../src/errorHandler/UserError.js";

const userRecord = (overrides: Record<string, unknown> = {}) => ({
  id: "user-1",
  firstName: "Jane",
  lastName: "Doe",
  email: "jane@example.com",
  phone: "+261340000001",
  role: "buyer",
  adminRole: null,
  status: "active",
  avatarUrl: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  ...overrides,
});

function makeService(options: { user?: Record<string, unknown> | null; repositoryOverrides?: Record<string, unknown> } = {}) {
  const user = options.user === undefined ? userRecord() : options.user;
  const repository = {
    findByEmail: vi.fn(async () => null),
    findByPhone: vi.fn(async () => null),
    createUser: vi.fn(async (_tx: unknown, data: any) => ({ ...userRecord(), ...data })),
    findById: vi.fn(async () => user),
    getAllUsers: vi.fn(async () => [userRecord()]),
    deletedByAdmin: vi.fn(async () => undefined),
    deleteById: vi.fn(async () => undefined),
    getAddresses: vi.fn(async () => ({ address: [] })),
    addUserAddress: vi.fn(async () => ({
      id: "address-1",
      label: "Home",
      recipientName: "Jane",
      phone: "+261340000001",
      street: "1 Main St",
      district: "Centre",
      city: "Antananarivo",
      region: "Analamanga",
      postalCode: "101",
      latitude: null,
      longitude: null,
      instructions: null,
      isDefault: false,
    })),
    updateAddress: vi.fn(async () => ({ id: "address-1" })),
    deleteAddress: vi.fn(async () => ({ count: 1 })),
    getAdminSettings: vi.fn(async () => ({ theme: "system" })),
    updateAdminSettings: vi.fn(async (_id: string, data: unknown) => data),
    getAdminNotificationPreferences: vi.fn(async () => ({ systemAlerts: true })),
    updateAdminNotificationPreferences: vi.fn(async (_id: string, data: unknown) => data),
    ...options.repositoryOverrides,
  };
  const privacyRepository = { create: vi.fn(async () => undefined) };
  const consentRepository = { create: vi.fn(async () => undefined) };
  return {
    service: new UserService(repository as any, privacyRepository as any, consentRepository as any),
    repository,
    privacyRepository,
    consentRepository,
  };
}

describe("UserService user provisioning", () => {
  it("creates a user with privacy and consent defaults inside a transaction", async () => {
    const { service, repository, privacyRepository, consentRepository } = makeService();

    const result = await service.createUser({
      firstName: "Jane",
      lastName: "Doe",
      email: "jane@example.com",
      phone: "",
    } as any);

    expect(repository.findByEmail).toHaveBeenCalledWith("jane@example.com");
    expect(repository.createUser).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ phone: null, email: "jane@example.com" }),
    );
    expect(privacyRepository.create).toHaveBeenCalledWith(expect.anything(), "user-1");
    expect(consentRepository.create).toHaveBeenCalledWith(expect.anything(), "user-1");
    expect(result).toEqual({
      id: "user-1",
      firstName: "Jane",
      lastName: "Doe",
      email: "jane@example.com",
      phone: null,
      role: "buyer",
      status: "active",
    });
  });

  it("rejects duplicate emails and duplicate phone numbers", async () => {
    const duplicateEmail = makeService({
      repositoryOverrides: { findByEmail: vi.fn(async () => userRecord()) },
    });
    await expect(
      duplicateEmail.service.createUser({ firstName: "A", lastName: "B", email: "jane@example.com" } as any),
    ).rejects.toBeInstanceOf(UserAlreadyExists);
    expect(duplicateEmail.repository.createUser).not.toHaveBeenCalled();

    const duplicatePhone = makeService({
      repositoryOverrides: { findByPhone: vi.fn(async () => userRecord()) },
    });
    await expect(
      duplicatePhone.service.createUser({ firstName: "A", lastName: "B", phone: "+261340000001" } as any),
    ).rejects.toBeInstanceOf(UserAlreadyExists);
  });

  it("rejects a user without an email or phone", async () => {
    const { service } = makeService();
    await expect(
      service.createUser({ firstName: "A", lastName: "B", phone: "" } as any),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      statusCode: 400,
    });
  });
});

describe("UserService profile and admin operations", () => {
  it("returns role-specific user details for buyers, sellers, delivery agents, and admins", async () => {
    const buyer = makeService({ user: userRecord({ role: "buyer" }) });
    await expect(buyer.service.getUserById("user-1")).resolves.toMatchObject({
      role: "buyer",
      orderCount: 3,
    });

    const seller = makeService({ user: userRecord({ role: "seller" }) });
    const sellerResult = await seller.service.getUserById("user-1");
    expect(sellerResult).toMatchObject({ role: "seller" });
    expect((sellerResult as any).stores[0].createdAt).toBeInstanceOf(Date);

    const delivery = makeService({ user: userRecord({ role: "admin", adminRole: "delivery" }) });
    await expect(delivery.service.getUserById("user-1")).resolves.toMatchObject({
      role: "admin",
      available: true,
    });

    const admin = makeService({ user: userRecord({ role: "admin", adminRole: "admin" }) });
    const adminResult = await admin.service.getUserById("user-1");
    expect(adminResult).not.toHaveProperty("orderCount");
  });

  it("rejects unknown users for detail and admin suspension operations", async () => {
    const { service } = makeService({ user: null });
    await expect(service.getUserById("missing")).rejects.toBeInstanceOf(UserNotFoundError);
    await expect(service.deleteUserByAdmin("missing", "fraud")).rejects.toBeInstanceOf(UserNotFoundError);
  });

  it("suspends an existing user with the admin reason", async () => {
    const { service, repository } = makeService();
    await service.deleteUserByAdmin("user-1", "fraud");
    expect(repository.deletedByAdmin).toHaveBeenCalledWith("user-1", "fraud");
  });

  it("lists users with the provided filters", async () => {
    const { service, repository } = makeService();
    const users = await service.getAllUsers({
      search: "jane",
      page: 2,
      limit: 5,
      role: "seller",
      status: "active",
    });
    expect(users).toHaveLength(1);
    expect(repository.getAllUsers).toHaveBeenCalledWith({
      search: "jane",
      page: 2,
      limit: 5,
      role: "seller",
      status: "active",
    });
  });

  it("delegates admin settings and notification preference operations", async () => {
    const { service, repository } = makeService();
    await expect(service.getAdminSettings("admin-1")).resolves.toEqual({ theme: "system" });
    await expect(
      service.updateAdminSettings("admin-1", { theme: "dark" } as any),
    ).resolves.toEqual({ theme: "dark" });
    await expect(service.getAdminNotificationPreferences("admin-1")).resolves.toEqual({
      systemAlerts: true,
    });
    await expect(
      service.updateAdminNotificationPreferences("admin-1", { fraudAlerts: false } as any),
    ).resolves.toEqual({ fraudAlerts: false });
    expect(repository.updateAdminSettings).toHaveBeenCalledWith("admin-1", { theme: "dark" });
  });
});

describe("UserService address ownership", () => {
  it("lists addresses only for an existing user", async () => {
    const { service, repository } = makeService();
    await expect(service.findAddressesByUserId("user-1")).resolves.toEqual({ address: [] });
    expect(repository.getAddresses).toHaveBeenCalledWith("user-1");

    const missing = makeService({ user: null });
    await expect(missing.service.findAddressesByUserId("missing")).rejects.toBeInstanceOf(
      UserNotFoundError,
    );
  });

  it("rejects adding an address for an unknown user", async () => {
    const { service, repository } = makeService({ user: null });
    await expect(
      service.addUserAddress("missing", { label: "Home" } as any),
    ).rejects.toBeInstanceOf(UserNotFoundError);
    expect(repository.addUserAddress).not.toHaveBeenCalled();
  });

  it("creates an address for the authenticated user", async () => {
    const { service, repository } = makeService();
    const result = await service.addUserAddress("user-1", { label: "Home" } as any);
    expect(repository.addUserAddress).toHaveBeenCalledWith("user-1", { label: "Home" });
    expect(result.id).toBe("address-1");
  });

  it("throws AddressNotFound when updates or deletes touch another user's address", async () => {
    const { service, repository } = makeService({
      repositoryOverrides: { updateAddress: vi.fn(async () => null) },
    });
    await expect(
      service.updateUserAddress("address-foreign", "user-1", { label: "Mine" } as any),
    ).rejects.toBeInstanceOf(AddressNotFound);

    repository.deleteAddress.mockResolvedValue({ count: 0 });
    await expect(service.deleteAddress("address-foreign", "user-1")).rejects.toBeInstanceOf(
      AddressNotFound,
    );
  });

  it("updates and deletes an owned address", async () => {
    const { service, repository } = makeService();
    await expect(
      service.updateUserAddress("address-1", "user-1", { label: "Work" } as any),
    ).resolves.toEqual({ id: "address-1" });
    await expect(service.deleteAddress("address-1", "user-1")).resolves.toBeUndefined();
    expect(repository.deleteAddress).toHaveBeenCalledWith("address-1", "user-1");
  });
});
