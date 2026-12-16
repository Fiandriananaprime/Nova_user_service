import type { Lang, Theme } from "./buyer.js";

export type DateFormat = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';

export interface SellerSettings {
  theme: Theme;
  lang: Lang;
  notifications: SellerNotificationPrefs;
  timezone: string | null;
  dateFormat: DateFormat | null;
  analyticsConsent: boolean;
}

export interface SellerNotificationPrefs {
  newOrder: boolean;
  orderCancelled: boolean;
  lowStock: boolean;
  productApproved: boolean;
  productRejected: boolean;
  newReview: boolean;
  payout: boolean;
  sellerAnnouncements: boolean;
  email: boolean;
  push: boolean;
  webPush: boolean;
  sms: boolean;
  returnRequests: boolean;
  payouts: boolean;
  customerMessages: boolean;
  digestTime: string | null;
  doNotDisturbEnd: string | null;
}

export type SellerSettingsUpdate =
  Partial<Omit<SellerSettings, "notifications">> & {
    notifications?: Partial<SellerNotificationPrefs>;
  };