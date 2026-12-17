import type {FastifyReply,FastifyRequest} from "fastify";

import { UserService } from "../service/user.service.js";
import { Forbidden, UnauthorizedError } from "../errorHandler/CredentialError.js";
import type { AdminNotificationPreferencesUpdate, AdminRole, AdminSettingsUpdate, CreateAddress,UpdateAddress, UserRole } from "../type/user.js";

export class UserController {
    constructor ( private readonly UserService: UserService){}

    private requireAdmin(request: FastifyRequest): string {
        if (request.role !== "admin" && request.role !== "super_admin") {
            throw new Forbidden("Administrator access is required");
        }
        if (!request.userId) throw new UnauthorizedError();
        return request.userId;
    }

    async getAllUsers(request: FastifyRequest<{Querystring: {search?: string; page?: number; limit?: number,role?: UserRole | AdminRole, status?: "active" | "suspended"}}>, reply: FastifyReply){
        const userRole = request.role;
        if(userRole !== "super_admin" && userRole !== "admin") {
            throw new Forbidden("You do not have permission to delete users");
        }
        const { search, page, limit, role, status } = request.query;
        const users = await this.UserService.getAllUsers({ search, page, limit, role, status });
        return reply.status(200).send(users)
    }

    async getUserById(request: FastifyRequest<{ Params: { id: string }}>, reply: FastifyReply) {
        const role = request.role;
        if(role !== "super_admin" && role !== "admin") {
            throw new Forbidden("You do not have permission to delete users");
        }
        const user = await this.UserService.getUserById(request.params.id);
        return reply.status(200).send(user);
    }

    async  deleteUserByAdmin(request: FastifyRequest<{ Params: { id: string }, Body: { reason: string } }>, reply: FastifyReply) {
        const reason = request.body.reason;
        const role = request.role;
        if(role !== "super_admin" && role !== "admin") {
            throw new Forbidden("You do not have permission to delete users");
        }
        await this.UserService.deleteUserByAdmin(request.params.id, reason);
        return reply.status(204).send();
    }

    async findCurrentUserAddresses(request: FastifyRequest, reply: FastifyReply){
        const userId = request.userId
        if(!userId) throw new UnauthorizedError()

        const addresses = await this.UserService.findAddressesByUserId(userId)
        return reply.status(200).send(addresses)
    }

    async addUserAddress(request: FastifyRequest<{Body: CreateAddress}>,reply: FastifyReply){
        const userId = request.userId
        const address = request.body;
        if (!userId) throw new UnauthorizedError();

        const createadAddress = await this.UserService.addUserAddress(userId,address);

        return reply.status(201).send(createadAddress)
    }

    async updateUserAddress(request: FastifyRequest<{Body: UpdateAddress,Params:{id:string}}>,reply: FastifyReply){
        const body = request.body
        const addressId = request.params.id
        const userId = request.userId
        if(!userId) throw new UnauthorizedError()

        const updatedAddress = await this.UserService.updateUserAddress(addressId,userId,body)

        return reply.status(200).send(updatedAddress)
    }

    async deleteAddress(request:FastifyRequest<{Params:{id: string}}>,reply: FastifyReply){
        const userId = request.userId;
        if(!userId) throw new UnauthorizedError()
        await this.UserService.deleteAddress(request.params.id,userId);

        return reply.status(204)
    }

    async getAdminSettings(request: FastifyRequest, reply: FastifyReply) {
        const settings = await this.UserService.getAdminSettings(this.requireAdmin(request));
        return reply.status(200).send(settings);
    }

    async updateAdminSettings(
        request: FastifyRequest<{Body: AdminSettingsUpdate}>,
        reply: FastifyReply,
    ) {
        const settings = await this.UserService.updateAdminSettings(
            this.requireAdmin(request),
            request.body,
        );
        return reply.status(200).send(settings);
    }

    async getAdminNotificationPreferences(request: FastifyRequest, reply: FastifyReply) {
        const preferences = await this.UserService.getAdminNotificationPreferences(
            this.requireAdmin(request),
        );
        return reply.status(200).send(preferences);
    }

    async updateAdminNotificationPreferences(
        request: FastifyRequest<{Body: AdminNotificationPreferencesUpdate}>,
        reply: FastifyReply,
    ) {
        const preferences = await this.UserService.updateAdminNotificationPreferences(
            this.requireAdmin(request),
            request.body,
        );
        return reply.status(200).send(preferences);
    }

}
