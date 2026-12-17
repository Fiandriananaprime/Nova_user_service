
export type {
     Address as userAddress,
     BuyerPreferences,
     UserRole as role
} from "@Fiandriananaprime/nova_api_type"

export interface CreateAddress {
  label: string;
  recipientName: string;
  phone: string;
  street: string;
  district: string;
  city: string;
  region: string;
  postalCode: string;
  latitude?: number;
  longitude?: number;
  instructions: string;
  isDefault?: boolean;
}

export interface UpdateAddress {
  label?: string;
  recipientName?: string;
  phone?: string;
  street?: string;
  district?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  instructions?: string;
  isDefault?: boolean;
}

export type UserRole = "buyer" | "seller" | "admin" ;
export type AdminRole = "super_admin" | "admin" | "moderator" | "delivery"
export type UserStatus = "active" | "suspended";

export type AdminSettingsUpdate = {
  theme?: "light" | "dark" | "system";
  language?: "mg" | "fr" | "en";
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  securityAlerts?: boolean;
};

export type AdminNotificationPreferencesUpdate = {
  sellerApplications?: boolean;
  productModeration?: boolean;
  paymentFailures?: boolean;
  fraudAlerts?: boolean;
  systemAlerts?: boolean;
  userReports?: boolean;
};

export interface UserSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  adminRole: AdminRole | null;
  status: UserStatus;
  avatarUrl: string | null;
  createdAt: Date;
}

export interface BuyerDetail extends UserSummary {
  role: "buyer";
  orderCount: number;
  totalSpent: number;
  preferedCategories: string[];
}

export interface SellerDetail extends UserSummary {
  role: "seller";
  stores: SellerStoreDetail[];
}

export interface SellerStoreDetail {
  storeName: string;
  storeDescription: string;
  productCount: number;
  totalSales: number;
  rating: number;
  totalReviews: number;
  createdAt: Date;
}

export interface DeliveryDetail extends UserSummary {
  deliveryZone: string;
  totalDeliveries: number;
  successfulDeliveries: number;
  failedDeliveries: number;
  rating: number;
  totalReviews: number;
}