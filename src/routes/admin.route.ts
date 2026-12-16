import type { FastifyInstance } from "fastify";
import type { UserController } from "../controller/user.controller.js";
import type { AdminNotificationPreferencesUpdate, AdminSettingsUpdate, role } from "../type/user.js";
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
        router.get("/settings", userController.getAdminSettings.bind(userController));
        router.patch<{Body: AdminSettingsUpdate}>(
            "/settings",
            { schema: { body: {
                type: "object",
                properties: {
                    theme: { type: "string", enum: ["light", "dark", "system"] },
                    language: { type: "string", enum: ["mg", "fr", "en"] },
                    emailNotifications: { type: "boolean" },
                    pushNotifications: { type: "boolean" },
                    securityAlerts: { type: "boolean" },
                },
                additionalProperties: false,
            } } },
            userController.updateAdminSettings.bind(userController),
        );
        router.get("/notifications/preferences", userController.getAdminNotificationPreferences.bind(userController));
        router.patch<{Body: AdminNotificationPreferencesUpdate}>(
            "/notifications/preferences",
            { schema: { body: {
                type: "object",
                properties: {
                    sellerApplications: { type: "boolean" },
                    productModeration: { type: "boolean" },
                    paymentFailures: { type: "boolean" },
                    fraudAlerts: { type: "boolean" },
                    systemAlerts: { type: "boolean" },
                    userReports: { type: "boolean" },
                },
                additionalProperties: false,
            } } },
            userController.updateAdminNotificationPreferences.bind(userController),
        );
    }, options);
}