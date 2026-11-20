/*
  Warnings:

  - You are about to drop the column `pageUrl` on the `feedbacks` table. All the data in the column will be lost.
  - The `status` column on the `subscriptions` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - Added the required column `page_url` to the `feedbacks` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "subscription_status" AS ENUM ('canceled', 'unpaid', 'active', 'incomplete', 'incomplete_expired', 'past_due', 'paused', 'trialing');

-- AlterTable
ALTER TABLE "feedbacks" DROP COLUMN "pageUrl",
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "page_url" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "subscriptions" DROP COLUMN "status",
ADD COLUMN     "status" "subscription_status" NOT NULL DEFAULT 'incomplete';

-- DropEnum
DROP TYPE IF EXISTS "SubscriptionStatus";

-- CreateTable
CREATE TABLE "feedback_images" (
    "feedback_id" TEXT NOT NULL,
    "image_id" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "feedback_images_pkey" PRIMARY KEY ("feedback_id","image_id")
);

-- CreateTable
CREATE TABLE "images" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "images_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "feedback_images_image_id_key" ON "feedback_images"("image_id");

-- CreateIndex
CREATE UNIQUE INDEX "images_key_key" ON "images"("key");

-- AddForeignKey
ALTER TABLE "feedback_images" ADD CONSTRAINT "feedback_images_feedback_id_fkey" FOREIGN KEY ("feedback_id") REFERENCES "feedbacks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback_images" ADD CONSTRAINT "feedback_images_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "images"("id") ON DELETE CASCADE ON UPDATE CASCADE;
