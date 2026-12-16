import type { FastifyReply, FastifyRequest } from "fastify";

import type { CreateUserDTO, ProfileDataUpdate } from "../dto/userDto.js";
import { AccountService } from "../service/account.service.js";
import { UserService } from "../service/user.service.js";
import { prisma } from "../database/prisma.js";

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
        let items: unknown[] = [];
        let nextCursor: string | null = null;

        switch (datasetKey) {
            case "profile": {
                const user = await prisma.user.findUnique({
                    where: { id: userId },
                    select: {
                        id: true, firstName: true, lastName: true, email: true, phone: true,
                        role: true, status: true, avatarUrl: true, createdAt: true, updatedAt: true,
                    },
                });
                items = user ? [user] : [];
                break;
            }
            case "addresses": {
                const rows = await prisma.userAddress.findMany({
                    where: { userId },
                    orderBy: [{ id: "asc" }],
                    take: limit + 1,
                    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
                });
                if (rows.length > limit) {
                    nextCursor = rows[limit - 1]!.id;
                    rows.pop();
                }
                items = rows;
                break;
            }
            case "buyer-preferences": {
                if (role !== "buyer") break;
                const row = await prisma.buyerPreferences.findUnique({ where: { userId } });
                items = row ? [row] : [];
                break;
            }
            case "buyer-notification-preferences": {
                if (role !== "buyer") break;
                const row = await prisma.buyerNotificationPreferences.findUnique({ where: { userId } });
                items = row ? [row] : [];
                break;
            }
            case "privacy-settings": {
                const row = await prisma.privacySettings.findUnique({ where: { userId } });
                items = row ? [row] : [];
                break;
            }
            case "consent-settings": {
                const row = await prisma.consentSettings.findUnique({ where: { userId } });
                items = row ? [row] : [];
                break;
            }
            case "favorite-products": {
                const rows = await prisma.favoriteProduct.findMany({
                    where: { userId },
                    orderBy: [{ productId: "asc" }],
                    take: limit + 1,
                    ...(cursor ? { cursor: { userId_productId: { userId, productId: cursor } }, skip: 1 } : {}),
                });
                if (rows.length > limit) {
                    nextCursor = rows[limit - 1]!.productId;
                    rows.pop();
                }
                items = rows;
                break;
            }
            case "seller-settings": {
                if (role !== "seller") break;
                const row = await prisma.sellerSettings.findUnique({ where: { userId } });
                items = row ? [row] : [];
                break;
            }
            case "seller-notification-preferences": {
                if (role !== "seller") break;
                const row = await prisma.sellerNotificationPreferences.findUnique({ where: { userId } });
                items = row ? [row] : [];
                break;
            }
            default:
                return reply.status(404).send({ error: "Unsupported export dataset" });
        }

        return reply.status(200).send({ items, nextCursor });
    }
}
