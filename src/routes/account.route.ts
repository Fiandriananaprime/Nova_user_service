import type { FastifyInstance } from "fastify";
import { AccountController } from "../controller/account.controller.js";
import { accountPrivacy } from "../schema/account.schema.js";


export const accountRoutes = async (
    app: FastifyInstance,
    accountController: AccountController,
    options: { prefix: string },
) => {
    app.register((router) => {
        router.get("/account/privacy", accountController.getPrivacy.bind(accountController))
        router.put("/account/privacy",{schema:{body:accountPrivacy}}, accountController.updatePrivacy.bind(accountController))
        router.get("/account/consents",accountController.findAccountConsent.bind(accountController))
        router.patch("/account/consents",accountController.updateConsent.bind(accountController))
    }, options);
}
