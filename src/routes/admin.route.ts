import type { FastifyInstance } from "fastify";
import type { UserController } from "../controller/user.controller.js";
import type { role } from "../type/user.js";
import { roleContext } from "../middleware/roleContext.js";

export const adminRoutes = async (
    app: FastifyInstance,
    userController: UserController,
    options: { prefix: string },
) => {
    app.register((router) => {
        router.addHook("preHandler", roleContext);

        router.get<{
            Querystring: {search?: string; page?: number; limit?: number,role?: role, status?: "active" | "suspended"}}>(
                "/users", userController.getAllUsers.bind(userController));
        router.get("/users/:id", userController.getUserById.bind(userController));
        router.delete<{Params:{id:string}, Body: { reason: string }}>("/users/:id", userController.deleteUserByAdmin.bind(userController));
    }, options);
}