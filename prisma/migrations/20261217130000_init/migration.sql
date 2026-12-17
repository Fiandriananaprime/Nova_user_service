-- Initial migration generated from the existing Prisma schema.
-- Existing databases must be schema-checked and baselined before deployment.

CREATE TYPE "admin_role" AS ENUM ('super_admin', 'admin', 'moderator', 'delivery');
CREATE TYPE "delivery_method" AS ENUM ('standard', 'express', 'pickup');
CREATE TYPE "language" AS ENUM ('mg', 'fr', 'en');
CREATE TYPE "profile_visibility" AS ENUM ('private', 'public');
CREATE TYPE "theme" AS ENUM ('light', 'dark', 'system');
CREATE TYPE "user_role" AS ENUM ('buyer', 'seller', 'admin');
CREATE TYPE "user_status" AS ENUM ('active', 'suspended');
CREATE TYPE "NotificationFrequency" AS ENUM ('monthly', 'daily', 'weekly');

CREATE TABLE "users" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "first_name" VARCHAR(100) NOT NULL,
  "last_name" VARCHAR(100) NOT NULL,
  "email" VARCHAR(255),
  "phone" VARCHAR(30),
  "role" "user_role" NOT NULL DEFAULT 'buyer',
  "status" "user_status" NOT NULL DEFAULT 'active',
  "admin_role" "admin_role",
  "avatar_url" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "suspended_at" TIMESTAMPTZ(6),
  "suspended_reason" VARCHAR(255),
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "admin_notification_preferences" (
  "user_id" UUID NOT NULL,
  "seller_applications" BOOLEAN NOT NULL DEFAULT TRUE,
  "product_moderation" BOOLEAN NOT NULL DEFAULT TRUE,
  "payment_failures" BOOLEAN NOT NULL DEFAULT TRUE,
  "fraud_alerts" BOOLEAN NOT NULL DEFAULT TRUE,
  "system_alerts" BOOLEAN NOT NULL DEFAULT TRUE,
  "user_reports" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "admin_notification_preferences_pkey" PRIMARY KEY ("user_id")
);

CREATE TABLE "admin_settings" (
  "user_id" UUID NOT NULL,
  "theme" "theme" NOT NULL DEFAULT 'system',
  "language" "language" NOT NULL DEFAULT 'fr',
  "email_notifications" BOOLEAN NOT NULL DEFAULT TRUE,
  "push_notifications" BOOLEAN NOT NULL DEFAULT TRUE,
  "security_alerts" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "admin_settings_pkey" PRIMARY KEY ("user_id")
);

CREATE TABLE "buyer_favorite_categories" (
  "user_id" UUID NOT NULL,
  "category_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "buyer_favorite_categories_pkey" PRIMARY KEY ("user_id", "category_id")
);

CREATE TABLE "buyer_notification_preferences" (
  "user_id" UUID NOT NULL,
  "order_created" BOOLEAN NOT NULL DEFAULT TRUE,
  "order_delivered" BOOLEAN NOT NULL DEFAULT TRUE,
  "order_pending" BOOLEAN NOT NULL DEFAULT TRUE,
  "order_cancelled" BOOLEAN NOT NULL DEFAULT TRUE,
  "payment" BOOLEAN NOT NULL DEFAULT TRUE,
  "promotions" BOOLEAN NOT NULL DEFAULT TRUE,
  "price_drops" BOOLEAN NOT NULL DEFAULT TRUE,
  "back_in_stock" BOOLEAN NOT NULL DEFAULT TRUE,
  "new_products" BOOLEAN NOT NULL DEFAULT FALSE,
  "followed_stores" BOOLEAN NOT NULL DEFAULT FALSE,
  "reviews" BOOLEAN NOT NULL DEFAULT TRUE,
  "recommendations" BOOLEAN NOT NULL DEFAULT TRUE,
  "email" BOOLEAN NOT NULL DEFAULT FALSE,
  "push" BOOLEAN NOT NULL DEFAULT TRUE,
  "sms" BOOLEAN NOT NULL DEFAULT FALSE,
  "frequency" "NotificationFrequency" NOT NULL DEFAULT 'monthly',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "buyer_notification_preferences_pkey" PRIMARY KEY ("user_id")
);

CREATE TABLE "buyer_preferences" (
  "user_id" UUID NOT NULL,
  "theme" "theme" NOT NULL DEFAULT 'system',
  "language" "language" NOT NULL DEFAULT 'fr',
  "preferred_delivery_method" "delivery_method" NOT NULL DEFAULT 'standard',
  "personalized_recommendations" BOOLEAN NOT NULL DEFAULT TRUE,
  "show_recently_viewed" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "buyer_preferences_pkey" PRIMARY KEY ("user_id")
);

CREATE TABLE "consent_settings" (
  "user_id" UUID NOT NULL,
  "marketing" BOOLEAN NOT NULL DEFAULT FALSE,
  "analytics" BOOLEAN NOT NULL DEFAULT FALSE,
  "personalization" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "consent_settings_pkey" PRIMARY KEY ("user_id")
);

CREATE TABLE "favorite_products" (
  "user_id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "favorite_products_pkey" PRIMARY KEY ("user_id", "product_id")
);

CREATE TABLE "privacy_settings" (
  "user_id" UUID NOT NULL,
  "profile_visibility" "profile_visibility" NOT NULL DEFAULT 'private',
  "activity_personalization" BOOLEAN NOT NULL DEFAULT TRUE,
  "analytics_consent" BOOLEAN NOT NULL DEFAULT FALSE,
  "marketing_consent" BOOLEAN NOT NULL DEFAULT FALSE,
  "data_sharing" BOOLEAN NOT NULL DEFAULT FALSE,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "privacy_settings_pkey" PRIMARY KEY ("user_id")
);

CREATE TABLE "seller_settings" (
  "user_id" UUID NOT NULL,
  "theme" "theme" NOT NULL DEFAULT 'system',
  "language" "language" NOT NULL DEFAULT 'fr',
  "timezone" TEXT,
  "date_format" VARCHAR(10),
  "analytics_consent" BOOLEAN NOT NULL DEFAULT FALSE,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "seller_settings_pkey" PRIMARY KEY ("user_id")
);

CREATE TABLE "seller_notification_preferences" (
  "user_id" UUID NOT NULL,
  "new_order" BOOLEAN NOT NULL DEFAULT TRUE,
  "order_cancelled" BOOLEAN NOT NULL DEFAULT TRUE,
  "low_stock" BOOLEAN NOT NULL DEFAULT TRUE,
  "product_approved" BOOLEAN NOT NULL DEFAULT TRUE,
  "product_rejected" BOOLEAN NOT NULL DEFAULT TRUE,
  "new_review" BOOLEAN NOT NULL DEFAULT TRUE,
  "payout" BOOLEAN NOT NULL DEFAULT TRUE,
  "seller_announcements" BOOLEAN NOT NULL DEFAULT TRUE,
  "email" BOOLEAN NOT NULL DEFAULT TRUE,
  "push" BOOLEAN NOT NULL DEFAULT TRUE,
  "web_push" BOOLEAN NOT NULL DEFAULT TRUE,
  "sms" BOOLEAN NOT NULL DEFAULT FALSE,
  "return_requests" BOOLEAN NOT NULL DEFAULT TRUE,
  "payouts" BOOLEAN NOT NULL DEFAULT TRUE,
  "customer_messages" BOOLEAN NOT NULL DEFAULT TRUE,
  "digest_time" VARCHAR(5),
  "do_not_disturb_end" VARCHAR(5),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "seller_notification_preferences_pkey" PRIMARY KEY ("user_id")
);

CREATE TABLE "user_addresses" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "label" VARCHAR(100) NOT NULL,
  "recipient_name" VARCHAR(200) NOT NULL,
  "phone" VARCHAR(30) NOT NULL,
  "street" TEXT NOT NULL,
  "district" VARCHAR(150) NOT NULL,
  "city" VARCHAR(150) NOT NULL,
  "region" VARCHAR(150) NOT NULL,
  "postal_code" VARCHAR(20) NOT NULL,
  "latitude" DOUBLE PRECISION,
  "longitude" DOUBLE PRECISION,
  "instructions" TEXT NOT NULL,
  "is_default" BOOLEAN NOT NULL DEFAULT FALSE,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "user_addresses_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "admin_notification_preferences" ADD CONSTRAINT "admin_notification_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "admin_settings" ADD CONSTRAINT "admin_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "buyer_favorite_categories" ADD CONSTRAINT "buyer_favorite_categories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "buyer_notification_preferences" ADD CONSTRAINT "buyer_notification_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "buyer_preferences" ADD CONSTRAINT "buyer_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "consent_settings" ADD CONSTRAINT "consent_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "favorite_products" ADD CONSTRAINT "favorite_products_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "privacy_settings" ADD CONSTRAINT "privacy_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "seller_settings" ADD CONSTRAINT "seller_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "seller_notification_preferences" ADD CONSTRAINT "seller_notification_preferences_settings_fkey" FOREIGN KEY ("user_id") REFERENCES "seller_settings" ("user_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "seller_notification_preferences" ADD CONSTRAINT "seller_notification_preferences_user_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_addresses" ADD CONSTRAINT "user_addresses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "users_email_key" ON "users" ("email");
CREATE UNIQUE INDEX "users_phone_key" ON "users" ("phone");
CREATE INDEX "idx_users_role" ON "users" ("role");
CREATE INDEX "idx_users_status" ON "users" ("status");
CREATE INDEX "idx_buyer_favorite_categories_category" ON "buyer_favorite_categories" ("category_id");
CREATE INDEX "idx_favorite_products_product" ON "favorite_products" ("product_id");
CREATE INDEX "idx_favorite_products_user" ON "favorite_products" ("user_id");
CREATE INDEX "idx_user_addresses_user_default" ON "user_addresses" ("user_id", "is_default");
CREATE INDEX "idx_user_addresses_user_id" ON "user_addresses" ("user_id");
