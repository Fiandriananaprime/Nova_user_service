
import { prisma } from "../database/prisma.js";
import type { CreateUserDTO } from "../dto/userDto.js";
import { AddressNotFound, UserAlreadyExists, UserNotFoundError } from "../errorHandler/UserError.js";
import { AppError } from "../errorHandler/AppError.js";

import { UserRepository } from "../repository/user.repository.js";
import type { ConsentRepository } from "../repository/consent.repository.js";
import type { PrivacyRepository } from "../repository/privacy.repository.js";
import type { AdminNotificationPreferencesUpdate, AdminRole, AdminSettingsUpdate, BuyerDetail, CreateAddress, DeliveryDetail, SellerDetail, UpdateAddress, userAddress, UserRole, UserSummary } from "../type/user.js";
import { getBuyerDetails, getDeliveryDetails, getSellerDetails } from "../client/grpc/user-details.client.js";

export class UserService {
    constructor ( 
        private readonly UserRepository: UserRepository,
        private readonly PrivacyRepository: PrivacyRepository,
        private readonly ConsentRepository: ConsentRepository
    ) {}

    async createUser(data:CreateUserDTO){
        const normalizedData = {
            ...data,
            phone: data.phone === "" ? null : data.phone,
        };

        const existingUser = normalizedData.email
            ? await this.UserRepository.findByEmail(normalizedData.email)
            : normalizedData.phone
                ? await this.UserRepository.findByPhone(normalizedData.phone)
                : null;

        if(existingUser){
            throw new UserAlreadyExists;
        }

        if (!normalizedData.email && !normalizedData.phone) {
            throw new AppError(
                "VALIDATION_ERROR",
                400,
                "An email address or phone number is required",
            );
        }

        return prisma.$transaction(async (tx) =>{
            const user = await this.UserRepository.createUser(tx,normalizedData);

            await this.PrivacyRepository.create(tx,user.id);
            await this.ConsentRepository.create(tx,user.id);

            return {
                id : user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phone: user.phone,
                role: user.role,
                status: user.status
            }
        })
    }

    async getAllUsers({ search, page = 1, limit = 10, role, status }: { search: string | undefined; page: number | undefined; limit: number | undefined; role: UserRole | AdminRole | undefined; status?: "active" | "suspended" | undefined }): Promise<UserSummary[]> {
        const users = await this.UserRepository.getAllUsers({ search, page, limit, role, status });
        return users;
    }

    async getUserById(id: string): Promise<UserSummary | BuyerDetail | SellerDetail | DeliveryDetail> {
        const user = await this.UserRepository.findById(id);
        if(!user) throw new UserNotFoundError();

        const summary: UserSummary = {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone,
            role: user.role,
            adminRole: user.adminRole,
            status: user.status,
            avatarUrl: user.avatarUrl,
            createdAt: user.createdAt,
        };

        if (user.role === "buyer") {
            return { ...summary, ...(await getBuyerDetails(id)), role: "buyer" };
        }

        if (user.role === "seller") {
            const details = await getSellerDetails(id);
            return {
                ...summary,
                role: "seller",
                stores: details.stores.map((store) => ({
                    ...store,
                    createdAt: new Date(store.createdAt),
                })),
            };
        }

        if (user.adminRole === "delivery") {
            return { ...summary, ...(await getDeliveryDetails(id)) };
        }

        return summary;
    }

    async deleteUserByAdmin(id: string, reason: string): Promise<void> {
        const user = await this.UserRepository.findById(id);
        if(!user) throw new UserNotFoundError();
        await this.UserRepository.deletedByAdmin(id, reason);
    }

    async deleteUser(id: string) {
        await this.UserRepository.deleteById(id);
    }

    async findAddressesByUserId(userId: string){
        const user = await this.UserRepository.findById(userId);
        if(!user) throw new UserNotFoundError();

        const addresses = await this.UserRepository.getAddresses(userId);
        return addresses
    }

    async addUserAddress(userId: string,address: CreateAddress): Promise<userAddress>{
        const userExist = await this.UserRepository.findById(userId)
        if(!userExist) throw new UserNotFoundError()
        
        const createdAddress = this.UserRepository.addUserAddress(userId,address);
        
        return createdAddress
    }

    async updateUserAddress(id: string,userId: string, body:UpdateAddress):Promise<userAddress>{
        const address = await this.UserRepository.updateAddress(id,userId,body);
        if(!address) throw new AddressNotFound()
        return address
    }

    async deleteAddress(id:string, userId:string){
        const result = await this.UserRepository.deleteAddress(id,userId)

        if(result.count === 0) throw new AddressNotFound()
    }

    async getAdminSettings(userId: string) {
        return this.UserRepository.getAdminSettings(userId);
    }

    async updateAdminSettings(userId: string, data: AdminSettingsUpdate) {
        return this.UserRepository.updateAdminSettings(userId, data);
    }

    async getAdminNotificationPreferences(userId: string) {
        return this.UserRepository.getAdminNotificationPreferences(userId);
    }

    async updateAdminNotificationPreferences(userId: string, data: AdminNotificationPreferencesUpdate) {
        return this.UserRepository.updateAdminNotificationPreferences(userId, data);
    }

}