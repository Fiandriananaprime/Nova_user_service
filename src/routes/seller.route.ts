import type { FastifyInstance } from "fastify"
import type { SellerController } from "../controller/seller.controller.js"
import type { SellerSettings } from "../type/seller.js";

export const sellerRoutes = async  (
    app: FastifyInstance,
    sellerController: SellerController,
    options: { prefix: string },
) => {
    app.register((router) => {
        router.get("/settings",sellerController.getSellerSettings.bind(sellerController));
        router.patch<{Body: Partial<SellerSettings>}>("/settings",sellerController.updateSellerSettings.bind(sellerController));
    }, options);
}