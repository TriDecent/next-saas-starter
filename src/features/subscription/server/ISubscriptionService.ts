import type { User } from '@/generated/prisma/client';
import type {
  CreateBillingPortalInput,
  CreateBillingPortalResult,
  GetSubscriptionOverviewResult,
  ListActiveSubscriptionsInput,
  ListActiveSubscriptionsResult,
  SubscriptionPlanDetails,
  UpgradeSubscriptionInput,
  UpgradeSubscriptionResult,
} from './subscription-dtos';

export interface ISubscriptionService {
  readonly actor: User;

  getSubscriptionPlans(): Promise<SubscriptionPlanDetails[]>;
  upgradeSubscription(
    params: UpgradeSubscriptionInput
  ): Promise<UpgradeSubscriptionResult>;
  listActiveSubscriptions(
    params?: ListActiveSubscriptionsInput
  ): Promise<ListActiveSubscriptionsResult>;
  createBillingPortal(
    params: CreateBillingPortalInput
  ): Promise<CreateBillingPortalResult>;
  getSubscriptionOverview(
    activeSubscriptionQuery?: ListActiveSubscriptionsInput
  ): Promise<GetSubscriptionOverviewResult>;
}
