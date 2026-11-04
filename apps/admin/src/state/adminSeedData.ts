import type {
  AdminAuditLogItem,
  BetaCohortMerchant,
  FeatureFlagItem,
  FeedbackTicket,
  ModerationQueueItem,
  PlatformTenant,
  SubscriptionLedgerEntry,
} from './adminTypes';

// Zero-State: 0 mock tenants (populates as real merchants register)
export const INITIAL_TENANTS: PlatformTenant[] = [];

// System Feature Flags (Preserved platform capabilities)
export const INITIAL_FEATURE_FLAGS: FeatureFlagItem[] = [
  {
    key: 'enable_meta_embedded_signup_v2',
    nameAr: 'ربط واتساب المدمج Meta Embedded Signup v2',
    nameEn: 'Meta Embedded Signup v2 Flow',
    descriptionAr: 'تفعيل نافذة ربط حسابات WABA المباشرة للتجار بدون تدخل يدوي',
    descriptionEn: 'Self-serve Meta WABA onboarding popup for merchants',
    enabled: true,
    rolloutPercent: 100,
    targetTiers: ['free_trial', 'starter', 'growth', 'pro'],
  },
  {
    key: 'enable_bosta_smart_rto_prediction',
    nameAr: 'مؤشر تنبؤ مخاطر مرتجعات الدفع عند الاستلام (COD RTO)',
    nameEn: 'COD Return-to-Origin Risk Badge',
    descriptionAr: 'تنبيه التاجر عند ارتفاع احتمالية عدم استلام شحنة COD قبل الشحن',
    descriptionEn: 'Displays COD delivery risk warning in order detail drawer',
    enabled: true,
    rolloutPercent: 100,
    targetTiers: ['starter', 'growth', 'pro'],
  },
  {
    key: 'enable_instapay_receipt_ocr_assist',
    nameAr: 'قراءة رقم مرجع إيصال إنستاباي تلقائياً (OCR)',
    nameEn: 'InstaPay Receipt Reference OCR Assist',
    descriptionAr: 'استخراج رقم IPN Reference تلقائياً من صورة إيصال العميل لتسريع المراجعة',
    descriptionEn: 'Extracts IPN reference number from uploaded receipt screenshots',
    enabled: true,
    rolloutPercent: 100,
    targetTiers: ['growth', 'pro'],
  },
  {
    key: 'freeze_new_trial_signups',
    nameAr: 'إيقاف التسجيلات الجديدة مؤقتاً (طوارئ الصيانة)',
    nameEn: 'Emergency Freeze New Signups',
    descriptionAr: 'يستخدم فقط أثناء صيانة قواعد البيانات الكبرى',
    descriptionEn: 'Blocks new tenant provisioning during scheduled DB maintenance',
    enabled: false,
    rolloutPercent: 0,
    targetTiers: [],
  },
];

// Zero-State: 0 moderation queue items
export const INITIAL_MODERATION_QUEUE: ModerationQueueItem[] = [];

// Zero-State: 0 past subscription ledgers
export const INITIAL_SUBSCRIPTION_LEDGER: SubscriptionLedgerEntry[] = [];

// Zero-State: Initial system audit log entry
export const INITIAL_ADMIN_AUDIT_LOG: AdminAuditLogItem[] = [
  {
    id: 'aud-001',
    timestamp: new Date().toISOString(),
    adminEmail: 'admin@matjary.com',
    adminRole: 'super_admin',
    actionAr: 'تهيئة نظام متجري وتجهيزه لاستقبال التجار والعملاء الفعليين',
    actionEn: 'Initialized Matjary platform for live production merchants',
    entityType: 'platform_config',
    entityId: 'sys-init',
    ipAddress: '127.0.0.1',
  },
];

// Zero-State: 0 beta cohort records
export const INITIAL_BETA_COHORT: BetaCohortMerchant[] = [];

// Zero-State: 0 feedback tickets
export const INITIAL_FEEDBACK_TICKETS: FeedbackTicket[] = [];
