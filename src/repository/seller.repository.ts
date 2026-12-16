import { prisma } from "../database/prisma.js";
import type { SellerSettings, SellerSettingsUpdate } from "../type/seller.js";

export class SellerRepository {
    async getSettings(userId: string): Promise<SellerSettings | null> {
        const settings = await prisma.sellerSettings.findUnique({
            where: { userId },
            include: { notifications: true },
        });

        if (!settings) return null;

        return {
            theme: settings.theme,
            lang: settings.language,
            timezone: settings.timezone,
            dateFormat: settings.dateFormat as SellerSettings["dateFormat"],
            analyticsConsent: settings.analyticsConsent,
            notifications: {
                newOrder: settings.notifications?.newOrder ?? true,
                orderCancelled: settings.notifications?.orderCancelled ?? true,
                lowStock: settings.notifications?.lowStock ?? true,
                productApproved: settings.notifications?.productApproved ?? true,
                productRejected: settings.notifications?.productRejected ?? true,
                newReview: settings.notifications?.newReview ?? true,
                payout: settings.notifications?.payout ?? true,
                sellerAnnouncements: settings.notifications?.sellerAnnouncements ?? true,
                email: settings.notifications?.email ?? true,
                push: settings.notifications?.push ?? true,
                webPush: settings.notifications?.webPush ?? true,
                sms: settings.notifications?.sms ?? false,
                returnRequests: settings.notifications?.returnRequests ?? true,
                payouts: settings.notifications?.payouts ?? true,
                customerMessages: settings.notifications?.customerMessages ?? true,
                digestTime: settings.notifications?.digestTime ?? null,
                doNotDisturbEnd: settings.notifications?.doNotDisturbEnd ?? null,
            }
                
        };
        }

        async updateSettings(userId: string,data: SellerSettingsUpdate): Promise<SellerSettings> {
            const { notifications, lang, dateFormat, ...settingsData } = data;

            await prisma.$transaction(async (tx) => {
                await tx.sellerSettings.upsert({
                where: { userId },
                create: {
                    userId,
                    theme: settingsData.theme ?? "system",
                    language: lang ?? "fr",
                    timezone: settingsData.timezone ?? null,
                    dateFormat: dateFormat ?? null,
                    analyticsConsent: settingsData.analyticsConsent ?? false,
                },
                update: {
                    ...(settingsData.theme !== undefined && { theme: settingsData.theme }),
                    ...(lang !== undefined && { language: lang }),
                    ...(settingsData.timezone !== undefined && { timezone: settingsData.timezone }),
                    ...(dateFormat !== undefined && { dateFormat }),
                    ...(settingsData.analyticsConsent !== undefined && {
                    analyticsConsent: settingsData.analyticsConsent,
                    }),
                },
                });

                if (notifications !== undefined) {
                await tx.sellerNotificationPreferences.upsert({
                    where: { userId },
                    create: {
                    userId,
                    ...notifications,
                    newOrder: notifications.newOrder ?? true,
                    orderCancelled: notifications.orderCancelled ?? true,
                    lowStock: notifications.lowStock ?? true,
                    productApproved: notifications.productApproved ?? true,
                    productRejected: notifications.productRejected ?? true,
                    newReview: notifications.newReview ?? true,
                    payout: notifications.payout ?? true,
                    sellerAnnouncements: notifications.sellerAnnouncements ?? true,
                    email: notifications.email ?? true,
                    push: notifications.push ?? true,
                    webPush: notifications.webPush ?? true,
                    sms: notifications.sms ?? false,
                    returnRequests: notifications.returnRequests ?? true,
                    payouts: notifications.payouts ?? true,
                    customerMessages: notifications.customerMessages ?? true,
                    digestTime: notifications.digestTime ?? null,
                    doNotDisturbEnd: notifications.doNotDisturbEnd ?? null,
                    },
                    update: {
                    ...notifications,
                    },
                });
                }
            });

            const result = await this.getSettings(userId);

            if (!result) {
                throw new Error("Failed to retrieve seller settings after update");
            }

            return result;
        }    
}