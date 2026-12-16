import type { SellerRepository } from "../repository/seller.repository.js";
import type { SellerSettingsUpdate } from "../type/seller.js";

export class SellerService{
    private readonly sellerRepository: SellerRepository;

    constructor(sellerRepository: SellerRepository){
        this.sellerRepository = sellerRepository;
    }

    async getSellerSettings(userId: string){
        return await this.sellerRepository.getSettings(userId);
    }

    async updateSellerSettings(userId: string, data: SellerSettingsUpdate){
        return await this.sellerRepository.updateSettings(userId, data);
    }
}