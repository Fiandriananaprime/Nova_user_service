import type { FastifyReply, FastifyRequest } from "fastify";

import type { CreateUserDTO, ProfileDataUpdate } from "../dto/userDto.js";
import { AccountService } from "../service/account.service.js";
import { UserService } from "../service/user.service.js";

export class InternalController {
    constructor(
        private readonly userService: UserService,
        private readonly accountService: AccountService,
    ) {}

    async createUser(
        request: FastifyRequest<{ Body: CreateUserDTO }>,
        reply: FastifyReply,
    ) {
        const user = await this.userService.createUser(request.body);

        return reply.status(201).send(user);
    }

    async deleteUser(
        request: FastifyRequest<{ Params: { id: string } }>,
        reply: FastifyReply,
    ) {
        await this.userService.deleteUser(request.params.id);
        return reply.status(204).send();
    }

    async findUserAddresses(
        request: FastifyRequest<{ Params: { id: string } }>,
        reply: FastifyReply,
    ) {
        const addresses = await this.userService.findAddressesByUserId(request.params.id);

        return reply.status(200).send(addresses);
    }

    async updateInternalProfile(
        request: FastifyRequest<{ Params: { id: string }; Body: ProfileDataUpdate }>,
        reply: FastifyReply,
    ) {
        const profile = await this.accountService.updateById(request.params.id, request.body);
        return reply.status(200).send(profile);
    }
}
