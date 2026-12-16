export interface CreateUserDTO {
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
    role?: "buyer" | "seller" | "admin";
    adminRole?: "super_admin" | "admin" | "moderator" | "delivery";
}
export type ProfileDataUpdate = {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    avatarUrl?: string;
};
export type { User, ProfileUpdateRequest as updateRequest } from "@Fiandriananaprime/nova_api_type";
