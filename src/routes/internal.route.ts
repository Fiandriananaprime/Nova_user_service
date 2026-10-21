import type { FastifyInstance } from "fastify";
import { UserController } from "../controller/user.controller.js";
import { createUserSchema } from "../schema/user.schema.js";
import type { AccountController } from "../controller/account.controller.js";
import { internalProfileUpdate } from "../schema/account.schema.js";
import type { ProfileDataUpdate } from "../dto/userDto.js";

export const internalRoutes = async (
    app: FastifyInstance,
    userController: UserController,
    accountController: AccountController,
    options: { prefix: string },
) => {
    app.register((router) => {
        router.post("/users",{schema:{body:createUserSchema}}, userController.createUser.bind(userController));
        router.delete("/users/:id", userController.deleteUser.bind(userController));
        router.get("/users/:id/addresses",userController.findUserAddresses.bind(userController));
        router.patch<{Params: {id: string}; Body: ProfileDataUpdate}>("/users/:id/profile", {schema: {body: internalProfileUpdate}}, accountController.updateInternalProfile.bind(accountController));
    }, options);
}
