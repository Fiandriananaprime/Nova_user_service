import type { FastifyInstance } from "fastify";
import type { SellerActivationController } from "../controller/seller-activation.controller.js";
import { requireInternalServiceAuth } from "../middleware/internalServiceAuth.js";

export const sellerActivationRoute = (
    app: FastifyInstance,
    controller: SellerActivationController,
    options: { prefix: string },
) => {
    app.register((router) => {
        router.patch<{ Params: { id: string } }>(
            "/users/:id/role",
            { preHandler: requireInternalServiceAuth },
            controller.activateSeller.bind(controller),
        );
    }, options);
};
