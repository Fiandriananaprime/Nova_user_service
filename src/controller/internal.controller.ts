import type { FastifyReply, FastifyRequest } from "fastify";

import type { CreateUserDTO, ProfileDataUpdate } from "../dto/userDto.js";
import { AccountService } from "../service/account.service.js";
import { UserService } from "../service/user.service.js";
import {
    dataExportDatasetService,
    UnsupportedExportDatasetError,
} from "../service/data-export-dataset.service.js";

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

    async exportDataset(
        request: FastifyRequest<{
            Params: { role: "buyer" | "seller"; userId: string; datasetKey: string };
            Querystring: { limit?: string; cursor?: string };
        }>,
        reply: FastifyReply,
    ) {
        const { role, userId, datasetKey } = request.params;
        if (role !== "buyer" && role !== "seller") {
            return reply.status(404).send({ error: "Unsupported export role" });
        }
        const limit = Math.min(500, Math.max(1, Number(request.query.limit ?? 100) || 100));
        const cursor = request.query.cursor;
        try {
            const page = await dataExportDatasetService.getDatasetPage(role, userId, datasetKey, limit, cursor);
            return reply.status(200).send(page);
        } catch (error) {
            if (error instanceof UnsupportedExportDatasetError) {
                return reply.status(404).send({ error: error.message });
            }
            throw error;
        }
    }
}
