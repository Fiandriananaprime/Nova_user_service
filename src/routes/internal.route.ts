import type { FastifyInstance } from "fastify";
import { InternalController } from "../controller/internal.controller.js";
import { createUserSchema } from "../schema/user.schema.js";
import { internalProfileUpdate } from "../schema/account.schema.js";
import type { ProfileDataUpdate } from "../dto/userDto.js";

export const internalRoutes = async (
    app: FastifyInstance,
    internalController: InternalController,
    options: { prefix: string },
) => {
    app.register((router) => {
        router.post("/users",{schema:{body:createUserSchema}}, internalController.createUser.bind(internalController));
        router.delete("/users/:id", internalController.deleteUser.bind(internalController));
        router.get("/users/:id/addresses",internalController.findUserAddresses.bind(internalController));
        router.patch<{Params: {id: string}; Body: ProfileDataUpdate}>("/users/:id/profile", {schema: {body: internalProfileUpdate}}, internalController.updateInternalProfile.bind(internalController));
    }, options);
}
