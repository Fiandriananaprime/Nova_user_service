import { describe, expect, it, vi } from "vitest";
import { DataExportDatasetService, UnsupportedExportDatasetError } from "../src/service/data-export-dataset.service.js";

describe("user-service data-export datasets", () => {
    it("keeps the existing profile projection scoped to the requested user", async () => {
        const findUnique = vi.fn().mockResolvedValue({ id: "user-1", email: "buyer@example.test" });
        const database = {
            user: { findUnique },
        };
        const service = new DataExportDatasetService(database as never);

        await expect(service.getDatasetPage("buyer", "user-1", "profile", 100)).resolves.toEqual({
            items: [{ id: "user-1", email: "buyer@example.test" }],
            nextCursor: null,
        });
        expect(findUnique).toHaveBeenCalledWith({
            where: { id: "user-1" },
            select: {
                id: true, firstName: true, lastName: true, email: true, phone: true,
                role: true, status: true, avatarUrl: true, createdAt: true, updatedAt: true,
            },
        });
    });

    it("returns a not-found condition for unsupported keys and role-specific datasets", async () => {
        const service = new DataExportDatasetService({} as never);

        await expect(service.getDatasetPage("buyer", "user-1", "not-a-dataset", 100))
            .rejects.toBeInstanceOf(UnsupportedExportDatasetError);
        await expect(service.getDatasetPage("seller", "user-1", "buyer-preferences", 100))
            .rejects.toBeInstanceOf(UnsupportedExportDatasetError);
    });
});
