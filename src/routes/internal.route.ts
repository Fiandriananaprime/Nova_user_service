import type { FastifyInstance } from "fastify";
import { InternalController } from "../controller/internal.controller.js";
import { createUserSchema } from "../schema/user.schema.js";
import { internalProfileUpdate } from "../schema/account.schema.js";
import type { ProfileDataUpdate } from "../dto/userDto.js";
import { requireInternalServiceAuth } from "../middleware/internalServiceAuth.js";

export const internalRoutes = async (
    app: FastifyInstance,
    internalController: InternalController,
    options: { prefix: string },
) => {
    app.register((router) => {
        router.addHook("preHandler", requireInternalServiceAuth);
        router.post("/users",{schema:{body:createUserSchema}}, internalController.createUser.bind(internalController));
        router.delete("/users/:id", internalController.deleteUser.bind(internalController));
        router.get("/users/:id/addresses",internalController.findUserAddresses.bind(internalController));
        router.patch<{Params: {id: string}; Body: ProfileDataUpdate}>("/users/:id/profile", {schema: {body: internalProfileUpdate}}, internalController.updateInternalProfile.bind(internalController));
        router.get<{ Params: { role: "buyer" | "seller"; userId: string; datasetKey: string }; Querystring: { limit?: string; cursor?: string } }>(
            "/data-export/v1/:role/:userId/:datasetKey",
            internalController.exportDataset.bind(internalController),
        );
    }, options);
}
