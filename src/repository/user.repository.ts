import { prisma } from "../database/prisma.js";
import { Prisma } from "../generated/prisma/index.js";

import type { CreateUserDTO, ProfileDataUpdate } from "../dto/userDto.js";
import type {
    AdminRole,
    CreateAddress,
    UpdateAddress,
    userAddress,
    UserRole,
    UserSummary,
    AdminSettingsUpdate,
    AdminNotificationPreferencesUpdate,
} from "../type/user.js";

export class UserRepository {

    async findById(id:string){
        return prisma.user.findUnique({
            where:{id}
        })
    }
    async findByEmail(email: string){
        return prisma.user.findUnique({
            where:{email}
        })
    }

    async findByPhone(phone: string) {
        return prisma.user.findUnique({
            where: { phone },
        });
    }

    async getAllUsers({
        search,
        page = 1,
        limit = 10,
        role,
        status,
    }: {
        search?: string | undefined;
        page?: number;
        limit?: number;
        role?: UserRole | AdminRole | undefined;
        status?: "active" | "suspended" | undefined;
    }): Promise<UserSummary[]> {
        const normalizedSearch = search?.trim();
        const where: Prisma.UserWhereInput = {
            ...(role
                ? role === "buyer" || role === "seller"
                    ? { role }
                    : { adminRole: role }
                : {}),
            ...(status ? { status } : {}),
            ...(normalizedSearch
                ? {
                      OR: [
                          { firstName: { contains: normalizedSearch, mode: "insensitive" } },
                          { lastName: { contains: normalizedSearch, mode: "insensitive" } },
                          { email: { contains: normalizedSearch, mode: "insensitive" } },
                          { phone: { contains: normalizedSearch, mode: "insensitive" } },
                      ],
                  }
                : {}),
        };

        return prisma.user.findMany({
            where,
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
                role: true,
                adminRole: true,
                status: true,
                avatarUrl: true,
                createdAt: true,
            },
            orderBy: {
                createdAt: "desc",
            },
            skip: (page - 1) * limit,
            take: limit,
        });
    }

    async deleteById(id: string) {
        return prisma.user.delete({
            where: { id },
        });
    }

    async deletedByAdmin(id: string, reason: string) {
        return prisma.user.update({
            where: { id },
            data: {
                status: "suspended",
                suspendedAt: new Date(),
                suspendedReason: reason,
            }
        })
    }

    async createUser(
        tx: Prisma.TransactionClient,
        data: CreateUserDTO
    ) {
        const { firstName, lastName, email, phone, role, adminRole } = data;

        return tx.user.create({
            data: {
                firstName,
                lastName,
                email,
                phone,
                ...(role ? { role } : {}),
                ...(adminRole ? { adminRole } : {}),
            },
        });
    }

    async updateById(id:string,data:ProfileDataUpdate){
        return prisma.user.update({
            where:{ id },
            data
        })
    }

    async getAddresses(userId: string): Promise<{ address: userAddress[] }> {
        const addresses = await prisma.userAddress.findMany({
          where: { userId },
        });

      return {
        address: addresses.map((address) => ({
            id: address.id,
            label: address.label,
            recipientName: address.recipientName,
            phone: address.phone,
            street: address.street,
            district: address.district,
            city: address.city,
            region: address.region,
            postalCode: address.postalCode,
            latitude: address.latitude,
            longitude: address.longitude,
            instructions: address.instructions,
            isDefault: address.isDefault,
        })),
      };
    }

    async addUserAddress(userId: string,body:CreateAddress): Promise<userAddress>{
        const address = await prisma.userAddress.create({
            data: {
                userId,
                label: body.label,
                recipientName: body.recipientName,
                phone: body.phone,
                street: body.street,
                district: body.district,
                city: body.city,
                region: body.region,
                postalCode: body.postalCode,
                latitude: body.latitude ?? null,
                longitude: body.longitude ?? null,
                instructions: body.instructions,
                isDefault: body.isDefault ?? false,
            },
            });

        return address

    }
    async updateAddress(id: string, userId: string, body: UpdateAddress):Promise<userAddress | null>{
        return prisma.$transaction(async (tx) => {
            const address = await tx.userAddress.findFirst({ where: { id, userId } });
            if (!address) return null;

            if (body.isDefault) {
                await tx.userAddress.updateMany({
                    where: { userId, id: { not: id } },
                    data: { isDefault: false },
                });
            }

            return tx.userAddress.update({ where: { id }, data: body });
        });
    }

    async deleteAddress(id:string, userId: string){
        return prisma.userAddress.deleteMany({where:{id,userId}})
    }

    async getAdminSettings(userId: string) {
        return prisma.adminSettings.upsert({
            where: { userId },
            create: { userId },
            update: {},
        });
    }

    async updateAdminSettings(userId: string, data: AdminSettingsUpdate) {
        return prisma.adminSettings.upsert({
            where: { userId },
            create: { userId, ...data },
            update: data,
        });
    }

    async getAdminNotificationPreferences(userId: string) {
        return prisma.adminNotificationPreferences.upsert({
            where: { userId },
            create: { userId },
            update: {},
        });
    }

    async updateAdminNotificationPreferences(
        userId: string,
        data: AdminNotificationPreferencesUpdate,
    ) {
        return prisma.adminNotificationPreferences.upsert({
            where: { userId },
            create: { userId, ...data },
            update: data,
        });
    }
}
