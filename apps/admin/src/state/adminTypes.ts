import type { PlanDefinition } from '@matjary/schemas';

export type AdminRole = 'Super Admin' | 'Support' | 'Finance' | 'Compliance';

export type AdminTabId =
  | 'metrics'
  | 'tenants'
  | 'plans_flags'
  | 'moderation'
  | 'global_config'
  | 'payments_refunds'
  | 'beta_launch';

export type TenantStatus = 'trial' | 'active' | 'suspended' | 'closed';

export type TenantCategory =
  | 'fashion'
  | 'beauty'
  | 'grocery'
  | 'electronics'
  | 'handmade'
  | 'other';

export interface PlatformTenant {
  id: string;
  storeNameAr: string;
  storeNameEn: string;
  subdomain: string;
  customDomain?: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  planCode: PlanDefinition['code'];
  status: TenantStatus;
  governorateId: string;
  category: TenantCategory;
  productsCount: number;
  ordersCount30d: number;
  gmv30dPiasters: number;
  whatsappSentMonth: number;
  accountCreditPiasters: number;
  trialEndsAt?: string;
  createdAt: string;
  suspensionReason?: string;
}

export interface FeatureFlagItem {
  key: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  enabled: boolean;
  rolloutPercent: number;
  targetTiers: Array<PlanDefinition['code']>;
}

export interface ModerationQueueItem {
  id: string;
  tenantId: string;
  storeNameAr: string;
  subdomain: string;
  flaggedEntityType: 'product' | 'storefront';
  flaggedTitleAr: string;
  flaggedTitleEn: string;
  policyClauseAr: string;
  policyClauseEn: string;
  reporterSource: 'Automated Keyword Scanner' | 'Compliance Review' | 'Buyer Report';
  severity: 'high' | 'medium';
  status: 'pending_review' | 'approved' | 'taken_down';
  reportedAt: string;
  resolutionReason?: string;
}

export interface SubscriptionLedgerEntry {
  id: string;
  invoiceNumber: string;
  tenantId: string;
  storeNameAr: string;
  subdomain: string;
  planCode: PlanDefinition['code'];
  billingCycle: 'monthly' | 'annual';
  netPiasters: number;
  vatPiasters: number;
  grossPiasters: number;
  paymentMethod: 'Credit / Debit Card' | 'Paymob Card' | 'Meeza' | 'Vodafone Cash' | 'Fawry Ref';
  paymobTxnId: string;
  status: 'paid' | 'failed_grace' | 'refunded';
  graceDaysRemaining?: number;
  failureReason?: string;
  refundedPiasters?: number;
  refundReason?: string;
  createdAt: string;
}

export interface AdminAuditLogItem {
  id: string;
  timestamp: string;
  adminRole: AdminRole;
  adminEmail: string;
  ipAddress: string;
  actionType: string;
  targetLabel: string;
  summaryAr: string;
  summaryEn: string;
  reason: string;
}

export interface BetaCohortMerchant {
  id: string;
  storeName: string;
  subdomain: string;
  ownerName: string;
  ownerPhone: string;
  governorate: string;
  category: string;
  wave: 1 | 2 | 3;
  status: 'invited' | 'active' | 'graduated_to_launch';
  liveStore: boolean;
  setupMinutes: number;
  ordersCount: number;
  conversionRate: number;
  whatsappCod: boolean;
  csat: number;
}

export interface FeedbackTicket {
  id: string;
  storeName: string;
  category: 'bug' | 'feature_request' | 'ux_issue' | 'payment_shipping' | 'general';
  rating: number;
  message: string;
  screen: string;
  viewport: string;
  status: 'new' | 'triaged' | 'resolved';
  resolutionNotes?: string;
  createdAt: string;
}

