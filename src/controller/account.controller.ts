import type { FastifyRequest, FastifyReply } from "fastify";
import { AccountService } from "../service/account.service.js";
import type { ProfileDataUpdate } from "../dto/userDto.js";
import type { privacyDto, consentDto } from "../dto/settingDto.js";
import { UnauthorizedError } from "../errorHandler/CredentialError.js";

export class AccountController {
    constructor (private readonly AccountService:AccountService){}

    async updateInternalProfile(
        request: FastifyRequest<{ Params: { id: string }; Body: ProfileDataUpdate }>,
        reply: FastifyReply,
    ) {
        const profile = await this.AccountService.updateById(request.params.id, request.body);
        return reply.status(200).send(profile);
    }

    async getPrivacy(request:FastifyRequest,reply:FastifyReply){
            if (!request.userId) throw new UnauthorizedError();
            const privacy = await this.AccountService.findPrivacy(request.userId);
            return reply.status(200).send(privacy);
    }

    async updatePrivacy(request:FastifyRequest<{Body:privacyDto}>,reply:FastifyReply){
            if (!request.userId) throw new UnauthorizedError();
            const account = await this.AccountService.updatePrivacy(request.userId,request.body);
            return reply.status(200).send(account);
    }
    
    async findAccountConsent(request:FastifyRequest, reply:FastifyReply) {
                if (!request.userId) throw new UnauthorizedError();
                const consent = await this.AccountService.findAccountConsentById(request.userId);

        return reply.status(200).send(consent);
    }


    async updateConsent(request:FastifyRequest<{Body:consentDto}>, reply:FastifyReply){
        if (!request.userId) throw new UnauthorizedError();
        const consent = await this.AccountService.updateConsent(request.userId,request.body);

        return reply.status(200).send(consent)
    }
}
