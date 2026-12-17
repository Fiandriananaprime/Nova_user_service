import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { accountRoutes } from "../src/routes/account.route.js";
import { buyerRoutes } from "../src/routes/buyer.route.js";
import { sellerRoutes } from "../src/routes/seller.route.js";
import { adminRoutes } from "../src/routes/admin.route.js";
import { internalRoutes } from "../src/routes/internal.route.js";
import { sellerActivationRoute } from "../src/routes/seller-activation.route.js";
import { userContext } from "../src/middleware/userContext.js";
import { UserController } from "../src/controller/user.controller.js";
import { AccountController } from "../src/controller/account.controller.js";
import { BuyerController } from "../src/controller/buyer.controller.js";
import { SellerController } from "../src/controller/seller.controller.js";
import { Forbidden, UnauthorizedError } from "../src/errorHandler/CredentialError.js";
import { AppError } from "../src/errorHandler/AppError.js";

const INTERNAL_TOKEN = "test-internal-service-token-with-more-than-32-bytes";

const makeReply = () => {
  const state: { statusCode?: number; body?: unknown } = {};
  const reply = {
    state,
    status(code: number) {
      state.statusCode = code;
      return {
        send(body?: unknown) {
          state.body = body;
          return reply;
        },
      };
    },
  };
  return reply as any;
};

function registerErrorHandler(app: ReturnType<typeof Fastify>) {
  app.setErrorHandler((error: any, _request, reply) => {
    if (error.validation) {
      return reply.code(400).send({ error: { code: "VALIDATION_ERROR" } });
    }
    if (error instanceof AppError) {
      return reply.code(error.statusCode).send({ error: { code: error.code, message: error.message } });
    }
    return reply.code(500).send({ error: { code: "INTERNAL_SERVER_ERROR" } });
  });
}

async function buildRouteApp() {
  const app = Fastify();
  registerErrorHandler(app);
  app.addHook("preHandler", userContext);
  const calls: string[] = [];
  const stub = new Proxy(
    {},
    {
      get: (_target, property) => {
        const handler = String(property);
        return async (_request: unknown, reply: any) => {
          calls.push(handler);
          return reply.status(200).send({ ok: true, handler });
        };
      },
    },
  );
  accountRoutes(app, stub as any, { prefix: "/api" });
  buyerRoutes(app, stub as any, stub as any, { prefix: "/api/buyer" });
  sellerRoutes(app, stub as any, { prefix: "/api/seller" });
  adminRoutes(app, stub as any, { prefix: "/api/admin" });
  internalRoutes(app, stub as any, { prefix: "/internal" });
  sellerActivationRoute(app, stub as any, { prefix: "/internal" });
  await app.ready();
  return { app, calls };
}

describe("User service endpoint contract", () => {
  it("registers every documented user, buyer, seller, admin, and internal endpoint", async () => {
    const { app } = await buildRouteApp();
    const expected: Array<[string, string]> = [
      ["GET", "/api/account/privacy"],
      ["PUT", "/api/account/privacy"],
      ["GET", "/api/account/consents"],
      ["PATCH", "/api/account/consents"],
      ["GET", "/api/buyer/profile"],
      ["GET", "/api/buyer/favorites/products"],
      ["POST", "/api/buyer/favorites/products/:productId"],
      ["DELETE", "/api/buyer/favorites/products/:productId"],
      ["GET", "/api/buyer/addresses"],
      ["POST", "/api/buyer/addresses"],
      ["PATCH", "/api/buyer/addresses/:id"],
      ["DELETE", "/api/buyer/addresses/:id"],
      ["GET", "/api/buyer/preferences"],
      ["PATCH", "/api/buyer/preferences"],
      ["GET", "/api/buyer/notifications/preferences"],
      ["PATCH", "/api/buyer/notifications/preferences"],
      ["GET", "/api/seller/settings"],
      ["PATCH", "/api/seller/settings"],
      ["GET", "/api/seller/notifications/preferences"],
      ["PATCH", "/api/seller/notifications/preferences"],
      ["GET", "/api/admin/users"],
      ["GET", "/api/admin/users/:id"],
      ["DELETE", "/api/admin/users/:id"],
      ["GET", "/api/admin/settings"],
      ["PATCH", "/api/admin/settings"],
      ["GET", "/api/admin/notifications/preferences"],
      ["PATCH", "/api/admin/notifications/preferences"],
      ["POST", "/internal/users"],
      ["DELETE", "/internal/users/:id"],
      ["GET", "/internal/users/:id/addresses"],
      ["PATCH", "/internal/users/:id/profile"],
      ["GET", "/internal/data-export/v1/:role/:userId/:datasetKey"],
      ["PATCH", "/internal/users/:id/role"],
    ];
    for (const [method, url] of expected) {
      expect(app.hasRoute({ method: method as any, url }), `${method} ${url}`).toBe(true);
    }
    await app.close();
  });

  it("validates buyer route parameters and payloads", async () => {
    const { app, calls } = await buildRouteApp();

    const invalidFavorite = await app.inject({
      method: "POST",
      url: "/api/buyer/favorites/products/not-a-uuid",
      headers: { "x-user-id": "user-1" },
    });
    expect(invalidFavorite.statusCode).toBe(400);

    const validFavorite = await app.inject({
      method: "POST",
      url: "/api/buyer/favorites/products/11111111-1111-4111-8111-111111111111",
      headers: { "x-user-id": "user-1" },
    });
    expect(validFavorite.statusCode).toBe(200);
    expect(calls).toContain("favoriteProduct");

    const invalidAddress = await app.inject({
      method: "POST",
      url: "/api/buyer/addresses",
      headers: { "x-user-id": "user-1" },
      payload: {},
    });
    expect(invalidAddress.statusCode).toBe(400);

    const invalidPreferences = await app.inject({
      method: "PATCH",
      url: "/api/buyer/preferences",
      headers: { "x-user-id": "user-1" },
      payload: { theme: "neon" },
    });
    expect(invalidPreferences.statusCode).toBe(400);
    await app.close();
  });

  it("protects internal routes with the shared internal service token", async () => {
    process.env["INTERNAL_SERVICE_TOKEN"] = INTERNAL_TOKEN;
    const { app, calls } = await buildRouteApp();

    for (const request of [
      { method: "POST" as const, url: "/internal/users", payload: { firstName: "A", lastName: "B", email: "a@example.com", phone: null } },
      { method: "DELETE" as const, url: "/internal/users/user-1" },
      { method: "GET" as const, url: "/internal/users/user-1/addresses" },
      { method: "PATCH" as const, url: "/internal/users/user-1/profile", payload: { firstName: "X" } },
      { method: "GET" as const, url: "/internal/data-export/v1/buyer/user-1/profile" },
      { method: "PATCH" as const, url: "/internal/users/user-1/role" },
    ]) {
      const response = await app.inject(request as any);
      expect(response.statusCode, `${request.method} ${request.url}`).toBe(401);
    }

    const valid = await app.inject({
      method: "PATCH",
      url: "/internal/users/user-1/role",
      headers: { "x-internal-service-token": INTERNAL_TOKEN },
    });
    expect(valid.statusCode).toBe(200);
    expect(calls).toContain("activateSeller");

    const invalidCreate = await app.inject({
      method: "POST",
      url: "/internal/users",
      headers: { "x-internal-service-token": INTERNAL_TOKEN },
      payload: {},
    });
    expect(invalidCreate.statusCode).toBe(400);
    await app.close();
  });

  it("enforces that client-supplied x-user-id is the only identity used by controllers", async () => {
    const userService = {
      addUserAddress: vi.fn(async () => ({ id: "address-1" })),
    };
    const controller = new UserController(userService as any);
    const reply = makeReply();
    const request = {
      userId: "trusted-user",
      body: { userId: "attacker", label: "Home" },
    } as any;

    await controller.addUserAddress(request, reply);

    expect(userService.addUserAddress).toHaveBeenCalledWith(
      "trusted-user",
      expect.objectContaining({ label: "Home" }),
    );
    expect(reply.state.statusCode).toBe(201);

    const anonymousReply = makeReply();
    await expect(
      controller.addUserAddress({ userId: null, body: {} } as any, anonymousReply),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("rejects non-admin roles on admin operations and admin settings endpoints", async () => {
    const userService = {
      getAllUsers: vi.fn(async () => []),
      getAdminSettings: vi.fn(async () => ({})),
    };
    const controller = new UserController(userService as any);

    await expect(
      controller.getAllUsers({ role: "buyer", query: {} } as any, makeReply()),
    ).rejects.toBeInstanceOf(Forbidden);
    await expect(
      controller.getAdminSettings({ role: "seller", userId: "user-1" } as any, makeReply()),
    ).rejects.toBeInstanceOf(Forbidden);
    await expect(
      controller.getAdminSettings({ role: "admin", userId: null } as any, makeReply()),
    ).rejects.toBeInstanceOf(UnauthorizedError);

    const reply = makeReply();
    await controller.getAdminSettings(
      { role: "super_admin", userId: "admin-1" } as any,
      reply,
    );
    expect(userService.getAdminSettings).toHaveBeenCalledWith("admin-1");
    expect(reply.state.statusCode).toBe(200);
  });

  it("requires an authenticated buyer or seller identity in account controllers", async () => {
    const accountService = {
      findPrivacy: vi.fn(),
      findAccountConsentById: vi.fn(),
    };
    const accountController = new AccountController(accountService as any);
    await expect(
      accountController.getPrivacy({ userId: null } as any, makeReply()),
    ).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(
      accountController.findAccountConsent({ userId: null } as any, makeReply()),
    ).rejects.toBeInstanceOf(UnauthorizedError);

    const buyerService = {
      getFavoriteProducts: vi.fn(),
      getBuyerProfile: vi.fn(),
      getBuyerPreferencies: vi.fn(),
      updatePreferences: vi.fn(),
      getBuyerNotificationPreferences: vi.fn(),
      updateBuyerNotificationPreferences: vi.fn(),
    };
    const buyerController = new BuyerController(buyerService as any);
    await expect(buyerController.getFavoriteProducts({ userId: null } as any, makeReply())).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
    await expect(buyerController.getBuyerProfile({ userId: null } as any, makeReply())).rejects.toBeInstanceOf(
      UnauthorizedError,
    );

    const sellerService = {
      getSellerSettings: vi.fn(async () => null),
      updateSellerSettings: vi.fn(async () => ({ notifications: { newOrder: true } })),
    };
    const sellerController = new SellerController(sellerService as any);
    const reply = makeReply();
    await sellerController.getNotificationPreferences({ userId: "seller-1" } as any, reply);
    expect(sellerService.updateSellerSettings).toHaveBeenCalledWith("seller-1", {});
    expect(reply.state.body).toEqual({ newOrder: true });
    await expect(
      sellerController.getSellerSettings({ userId: null } as any, makeReply()),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });
});
