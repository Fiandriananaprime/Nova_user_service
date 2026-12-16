import type { FastifyReply, FastifyRequest } from "fastify";
import type { SellerActivationService } from "../service/seller-activation.service.js";

export class SellerActivationController {
    constructor(private readonly service: SellerActivationService) {}

    async activateSeller(
        request: FastifyRequest<{ Params: { id: string } }>,
        reply: FastifyReply,
    ) {
        const user = await this.service.activateSeller(request.params.id);
        return reply.status(200).send(user);
    }
}
