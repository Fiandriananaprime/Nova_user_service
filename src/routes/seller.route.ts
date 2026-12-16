import type { FastifyInstance } from "fastify"
import type { SellerController } from "../controller/seller.controller.js"
import type { SellerSettings, SellerSettingsUpdate } from "../type/seller.js";
import { updateSellerNotificationPreferences } from "../schema/seller.schema.js";

export const sellerRoutes = async  (
    app: FastifyInstance,
    sellerController: SellerController,
    options: { prefix: string },
) => {
    app.register((router) => {
        router.get("/settings",sellerController.getSellerSettings.bind(sellerController));
        router.patch<{Body: SellerSettingsUpdate}>("/settings",sellerController.updateSellerSettings.bind(sellerController));
        router.get("/notifications/preferences",sellerController.getNotificationPreferences.bind(sellerController));
        router.patch<{Body: Partial<SellerSettings["notifications"]>}>(
            "/notifications/preferences",
            { schema: { body: updateSellerNotificationPreferences } },
            sellerController.updateNotificationPreferences.bind(sellerController),
        );
    }, options);
}