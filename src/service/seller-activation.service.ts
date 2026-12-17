import { AppError } from "../errorHandler/AppError.js";
import type { SellerActivationRepository } from "../repository/seller-activation.repository.js";

export class SellerActivationService {
    constructor(private readonly repository: SellerActivationRepository) {}

    async activateSeller(userId: string) {
        const result = await this.repository.activateSeller(userId);
        if (result.kind === "not_found") {
            throw new AppError("USER_NOT_FOUND", 404, "User not found");
        }
        if (result.kind === "not_eligible") {
            throw new AppError("SELLER_ACTIVATION_NOT_ALLOWED", 409, "This account cannot be activated as a seller");
        }
        return result.user;
    }
}
