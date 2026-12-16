import type { FastifyReply, FastifyRequest } from "fastify";
import type { SellerService } from "../service/seller.service.js";
import { UnauthorizedError } from "../errorHandler/CredentialError.js";
import type { SellerSettingsUpdate, SellerNotificationPrefs } from "../type/seller.js";

export class SellerController {
    private readonly sellerService: SellerService;

    constructor(sellerService: SellerService){
        this.sellerService = sellerService;
    }

    async getSellerSettings(request: FastifyRequest, reply: FastifyReply) {
        const userId = request.userId;
        if(!userId) throw new UnauthorizedError();

        const settings = await this.sellerService.getSellerSettings(userId);
        return reply.status(200).send(settings);
    }

    async updateSellerSettings(request: FastifyRequest<{Body: SellerSettingsUpdate}>, reply: FastifyReply) {
        const userId = request.userId;
        if(!userId) throw new UnauthorizedError();
        const updatedSettings = await this.sellerService.updateSellerSettings(userId, request.body);
        return reply.status(200).send(updatedSettings);
    }

    async getNotificationPreferences(request: FastifyRequest, reply: FastifyReply) {
        const userId = request.userId;
        if (!userId) throw new UnauthorizedError();
        const settings = await this.sellerService.getSellerSettings(userId)
            ?? await this.sellerService.updateSellerSettings(userId, {});
        return reply.status(200).send(settings.notifications);
    }

    async updateNotificationPreferences(
        request: FastifyRequest<{Body: Partial<SellerNotificationPrefs>}>,
        reply: FastifyReply,
    ) {
        const userId = request.userId;
        if (!userId) throw new UnauthorizedError();
        const settings = await this.sellerService.updateSellerSettings(userId, {
            notifications: request.body,
        });
        return reply.status(200).send(settings.notifications);
    }
}