import { prisma } from "../database/prisma.js";

export type ExportRole = "buyer" | "seller";

export interface DatasetPage {
    items: unknown[];
    nextCursor: string | null;
}

export class UnsupportedExportDatasetError extends Error {
    constructor() {
        super("Unsupported export dataset");
        this.name = "UnsupportedExportDatasetError";
    }
}

export class DataExportDatasetService {
    constructor(private readonly database: typeof prisma = prisma) {}

    async getDatasetPage(
        role: ExportRole,
        userId: string,
        datasetKey: string,
        limit: number,
        cursor?: string,
    ): Promise<DatasetPage> {
        let items: unknown[] = [];
        let nextCursor: string | null = null;

        switch (datasetKey) {
            case "profile": {
                const user = await this.database.user.findUnique({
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
                const rows = await this.database.userAddress.findMany({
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
                if (role !== "buyer") throw new UnsupportedExportDatasetError();
                const row = await this.database.buyerPreferences.findUnique({ where: { userId } });
                items = row ? [row] : [];
                break;
            }
            case "buyer-notification-preferences": {
                if (role !== "buyer") throw new UnsupportedExportDatasetError();
                const row = await this.database.buyerNotificationPreferences.findUnique({ where: { userId } });
                items = row ? [row] : [];
                break;
            }
            case "privacy-settings": {
                const row = await this.database.privacySettings.findUnique({ where: { userId } });
                items = row ? [row] : [];
                break;
            }
            case "consent-settings": {
                const row = await this.database.consentSettings.findUnique({ where: { userId } });
                items = row ? [row] : [];
                break;
            }
            case "favorite-products": {
                const rows = await this.database.favoriteProduct.findMany({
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
                if (role !== "seller") throw new UnsupportedExportDatasetError();
                const row = await this.database.sellerSettings.findUnique({ where: { userId } });
                items = row ? [row] : [];
                break;
            }
            case "seller-notification-preferences": {
                if (role !== "seller") throw new UnsupportedExportDatasetError();
                const row = await this.database.sellerNotificationPreferences.findUnique({ where: { userId } });
                items = row ? [row] : [];
                break;
            }
            default:
                throw new UnsupportedExportDatasetError();
        }

        return { items, nextCursor };
    }
}

export const dataExportDatasetService = new DataExportDatasetService();
