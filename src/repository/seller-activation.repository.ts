import { prisma } from "../database/prisma.js";

export class SellerActivationRepository {
    async activateSeller(userId: string) {
        return prisma.$transaction(async (tx) => {
            const user = await tx.user.findUnique({
                where: { id: userId },
                select: { id: true, role: true, status: true },
            });
            if (!user) return { kind: "not_found" as const };
            if (user.status !== "active" || user.role === "admin") {
                return { kind: "not_eligible" as const };
            }

            const updated = user.role === "seller"
                ? user
                : await tx.user.update({
                    where: { id: userId },
                    data: { role: "seller" },
                    select: { id: true, role: true, status: true },
                });
            return { kind: "activated" as const, user: updated };
        });
    }
}
