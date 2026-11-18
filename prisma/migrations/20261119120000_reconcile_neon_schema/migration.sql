-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('canceled', 'unpaid', 'active', 'incomplete', 'incomplete_expired', 'past_due', 'paused', 'trialing');

-- AlterTable
ALTER TABLE "subscriptions" DROP COLUMN "status",
ADD COLUMN     "status" "SubscriptionStatus" NOT NULL DEFAULT 'incomplete';
