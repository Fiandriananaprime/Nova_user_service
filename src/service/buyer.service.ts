import { UserNotFoundError } from "../errorHandler/UserError.js";
import type { BuyerRepository } from "../repository/buyer.repository.js";
import type { BuyerPreferences, NotificationPrefs } from "../type/buyer.js";
import { getFavoriteProductDetails } from "../client/grpc/product.client.js";

export class BuyerService {
    constructor( 
        private readonly buyerRepository: BuyerRepository
    ){}

    async getFavoriteProducts(userId: string) {
        const productIds = await this.buyerRepository.getFavoriteProductIds(userId);
        if (productIds.length === 0) return [];

        return getFavoriteProductDetails(productIds);
    }

    async favoriteProduct(userId: string, productId: string) {
        await this.buyerRepository.favoriteProduct(userId, productId);
        return { productId, isFavorite: true };
    }

    async unfavoriteProduct(userId: string, productId: string) {
        await this.buyerRepository.unfavoriteProduct(userId, productId);
        return { productId, isFavorite: false };
    }

    async getBuyerProfile(userId: string) {
        const buyerProfile = await this.buyerRepository.getBuyerProfile(userId);

        if (!buyerProfile)  throw new UserNotFoundError()
        return buyerProfile;
    }

    async getBuyerPreferencies(userId: string): Promise<BuyerPreferences>{
        const preferences = await this.buyerRepository.getBuyerPreferences(userId);
        if(!preferences) throw new UserNotFoundError();

        return preferences
    }

    async updatePreferences(userId: string, body: BuyerPreferences): Promise<BuyerPreferences>{
        const preferences = await this.buyerRepository.updatePreferences(userId,body);
        if(!preferences) throw new UserNotFoundError();

        return preferences
    }

    async getBuyerNotificationPreferences(userId: string): Promise<NotificationPrefs> {
        return this.buyerRepository.getBuyerNotificationPreferences(userId);
    }

    async updateBuyerNotificationPreferences(
        userId: string,
        preferences: Partial<NotificationPrefs>,
    ): Promise<NotificationPrefs> {
        return this.buyerRepository.updateBuyerNotificationPreferences(userId, preferences);
    }
}