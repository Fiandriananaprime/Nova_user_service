import { describe, expect, it, vi } from "vitest";
import { SellerActivationService } from "../src/service/seller-activation.service.js";

describe("user-service seller role activation", () => {
    it("allows an active buyer to be promoted idempotently", async () => {
        const repository = {
            activateSeller: vi.fn().mockResolvedValue({
                kind: "activated",
                user: { id: "user-id", role: "seller", status: "active" },
            }),
        };
        const service = new SellerActivationService(repository as any);

        await expect(service.activateSeller("user-id")).resolves.toEqual({
            id: "user-id",
            role: "seller",
            status: "active",
        });
        expect(repository.activateSeller).toHaveBeenCalledWith("user-id");
    });

    it("rejects accounts that are not eligible for seller activation", async () => {
        const repository = {
            activateSeller: vi.fn().mockResolvedValue({ kind: "not_eligible" }),
        };
        const service = new SellerActivationService(repository as any);

        await expect(service.activateSeller("user-id")).rejects.toMatchObject({
            code: "SELLER_ACTIVATION_NOT_ALLOWED",
            statusCode: 409,
        });
    });
});
