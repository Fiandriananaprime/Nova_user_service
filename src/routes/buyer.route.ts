import type { FastifyInstance } from "fastify";
import type { BuyerController } from "../controller/buyer.controller.js";
import type { UserController } from "../controller/user.controller.js";
import { createAddress,updateAddress } from "../schema/user.schema.js";
import { updateBuyerNotificationPreferences, updateBuyerPreferences } from "../schema/buyer.schema.js";

export const buyerRoutes = async (
    app: FastifyInstance,
    buyerController: BuyerController,
    userController: UserController,
    options: { prefix: string },
) => {
    app.register((router) => {
        router.get("/profile", buyerController.getBuyerProfile.bind(buyerController));
        router.get("/favorites/products", buyerController.getFavoriteProducts.bind(buyerController));
        router.post<{Params: {productId: string}}>("/favorites/products/:productId", {
            schema: {
                params: {
                    type: "object",
                    required: ["productId"],
                    properties: { productId: { type: "string", format: "uuid" } },
                },
            },
        }, buyerController.favoriteProduct.bind(buyerController));
        router.delete<{Params: {productId: string}}>("/favorites/products/:productId", {
            schema: {
                params: {
                    type: "object",
                    required: ["productId"],
                    properties: { productId: { type: "string", format: "uuid" } },
                },
            },
        }, buyerController.unfavoriteProduct.bind(buyerController));
        router.get("/addresses", userController.findCurrentUserAddresses.bind(userController))
        router.post("/addresses",{schema: {body: createAddress}}, userController.addUserAddress.bind(userController))
        router.patch("/addresses/:id",{schema: {body: updateAddress}}, userController.updateUserAddress.bind(userController))
        router.delete<{Params:{id:string}}>("/addresses/:id",userController.deleteAddress.bind(userController))
        router.get("/preferences", buyerController.getPreferences.bind(buyerController))
        router.patch("/preferences",{schema:{body: updateBuyerPreferences}},buyerController.updatePreferences.bind(buyerController))
        router.get("/notifications/preferences", buyerController.getNotificationPreferences.bind(buyerController))
        router.patch("/notifications/preferences",{schema:{body: updateBuyerNotificationPreferences}},buyerController.updateNotificationPreferences.bind(buyerController))
    }, options);
}