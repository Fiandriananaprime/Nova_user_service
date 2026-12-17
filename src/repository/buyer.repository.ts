import { prisma } from "../database/prisma.js";
import type { BuyerPreferences, BuyerProfile, NotificationPrefs } from "../type/buyer.js";

export class BuyerRepository {
    
    async getFavoriteProductIds(userId: string): Promise<string[]> {
        const favorites = await prisma.favoriteProduct.findMany({
            where: { userId },
            select: { productId: true },
            orderBy: { createdAt: "desc" },
        });

        return favorites.map(({ productId }) => productId);
    }

    async favoriteProduct(userId: string, productId: string): Promise<void> {
        await prisma.favoriteProduct.upsert({
            where: {
                userId_productId: { userId, productId },
            },
            update: {},
            create: { userId, productId },
        });
    }

    async unfavoriteProduct(userId: string, productId: string): Promise<void> {
        await prisma.favoriteProduct.deleteMany({
            where: { userId, productId },
        });
    }

    async getBuyerProfile(id: string): Promise<BuyerProfile | null>{
        const user = await prisma.user.findUnique({where:{id}})
        const preference = await prisma.buyerPreferences.findUnique({where: {userId:id}})
        const notificationPreference = await prisma.buyerNotificationPreferences.findUnique({where:{userId:id}})
        const favoriteCategories = await prisma.buyerFavoriteCategory.findMany({where:{userId:id}})
        if(!user || user.role !== "buyer") return null

        return {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            role: user.role,
            status: user.status,
            theme: preference?.theme ?? "light",
            lang: preference?.language?? "fr",
            preferredDeliveryMethod: preference?.preferredDeliveryMethod ?? "standard",
            personalizedRecommendations: preference?.personalizedRecommendations ?? true,
            showRecentlyViewed: preference?.showRecentlyViewed ?? true,
            favoriteCategories:favoriteCategories.map(
                (favorite) => favorite.categoryId
            ),
            ...(notificationPreference
                ? { notifications: {
                    orderCreated: notificationPreference.orderCreated,
                    orderDelivered: notificationPreference.orderDelivered,
                    orderPending: notificationPreference.orderPending,
                    orderCancelled: notificationPreference.orderCancelled,
                    payment: notificationPreference.payment,
                    promotions: notificationPreference.promotions,
                    priceDrops: notificationPreference.priceDrops,
                    backInStock: notificationPreference.backInStock,
                    newProducts: notificationPreference.newProducts,
                    followedStores: notificationPreference.followedStores,
                    reviews: notificationPreference.reviews,
                    recommendations: notificationPreference.recommendations,
                    email: notificationPreference.email,
                    push: notificationPreference.push,
                    sms: notificationPreference.sms,
                    frequency: notificationPreference.frequency,
                } }
                : {}),
        }
    }

    async updatePreferences(userId: string, body: BuyerPreferences): Promise<BuyerPreferences> {
      return prisma.$transaction(async (tx) => {
        const { notifications, favoriteCategories, ...preferences } = body;

        // Settings rows are optional at account creation, so PATCH must create
        // them on first use instead of assuming they already exist.
        const updated = await tx.buyerPreferences.upsert({
          where: { userId },
          create: { userId, ...preferences },
          update: preferences,
        });

        const notificationPreferences = await tx.buyerNotificationPreferences.upsert({
          where: { userId },
          create: { userId, ...(notifications ?? {}) },
          update: notifications ?? {},
        });

        if (favoriteCategories !== undefined) {
          await tx.buyerFavoriteCategory.deleteMany({
            where: { userId },
          });

          if (favoriteCategories.length > 0) {
            await tx.buyerFavoriteCategory.createMany({
              data: favoriteCategories.map((categoryId) => ({
                userId,
                categoryId,
              })),
            });
          }
        }

        const favorites = await tx.buyerFavoriteCategory.findMany({
          where: { userId },
        });

        return {
          ...updated,
          ...notificationPreferences,
          favoriteCategories: favorites.map((favorite) => favorite.categoryId),
        };
      });
    }

    async getBuyerPreferences(userId: string): Promise<BuyerPreferences>{
        const preferences = await prisma.buyerPreferences.findUnique({where: {userId}})
        const notificationPreferences = await prisma.buyerNotificationPreferences.findUnique({where:{userId}})
        const favoriteCategories = await prisma.buyerFavoriteCategory.findMany({where:{userId}})
        return {
            ...preferences,
            ...notificationPreferences,
            favoriteCategories:favoriteCategories.map(
                (favorite) => favorite.categoryId
            ),
        }
    }

    async getBuyerNotificationPreferences(userId: string): Promise<NotificationPrefs> {
        return prisma.buyerNotificationPreferences.upsert({
            where: { userId },
            create: { userId },
            update: {},
        });
    }

    async updateBuyerNotificationPreferences(
        userId: string,
        preferences: Partial<NotificationPrefs>,
    ): Promise<NotificationPrefs> {
        return prisma.buyerNotificationPreferences.upsert({
            where: { userId },
            create: { userId, ...preferences },
            update: preferences,
        });
    }
}