import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { getLocaleDirection, type SupportedLocale } from '@matjary/i18n';
import { DEFAULT_PLANS, type PlanDefinition } from '@matjary/schemas';
import type {
  AdminAuditLogItem,
  AdminRole,
  AdminTabId,
  BetaCohortMerchant,
  FeatureFlagItem,
  FeedbackTicket,
  ModerationQueueItem,
  PlatformTenant,
  SubscriptionLedgerEntry,
} from './adminTypes';
import {
  INITIAL_ADMIN_AUDIT_LOG,
  INITIAL_BETA_COHORT,
  INITIAL_FEATURE_FLAGS,
  INITIAL_FEEDBACK_TICKETS,
  INITIAL_MODERATION_QUEUE,
  INITIAL_SUBSCRIPTION_LEDGER,
  INITIAL_TENANTS,
} from './adminSeedData';
import { adminApiClient, type AdminOperatorSession } from '../services/adminApiClient';

interface AdminPermissions {
  canSuspendOrModerate: boolean;
  canExtendTrialOrChangePlan: boolean;
  canCreditOrRefund: boolean;
  canEditGlobalPlansAndFlags: boolean;
}

interface AdminContextValue {
  isAuthenticated: boolean;
  connectionMode: 'live_api' | 'local_sandbox' | 'unauthenticated';
  operatorEmail: string;
  signInOperator: (token: string, twoFactorCode: string, allowOfflineFallback?: boolean) => Promise<void>;
  signOutOperator: () => void;
  refreshLiveSnapshot: () => Promise<void>;
  locale: SupportedLocale;
  setLocale: (loc: SupportedLocale) => void;
  tr: (ar: string, en: string) => string;
  adminRole: AdminRole;
  setAdminRole: (role: AdminRole) => void;
  permissions: AdminPermissions;
  activeTab: AdminTabId;
  setActiveTab: (tab: AdminTabId) => void;
  toast: string | null;
  showToast: (ar: string, en: string) => void;
  tenants: PlatformTenant[];
  setTenants: Dispatch<SetStateAction<PlatformTenant[]>>;
  plans: PlanDefinition[];
  setPlans: Dispatch<SetStateAction<PlanDefinition[]>>;
  featureFlags: FeatureFlagItem[];
  setFeatureFlags: Dispatch<SetStateAction<FeatureFlagItem[]>>;
  moderationQueue: ModerationQueueItem[];
  setModerationQueue: Dispatch<SetStateAction<ModerationQueueItem[]>>;
  subscriptionLedger: SubscriptionLedgerEntry[];
  setSubscriptionLedger: Dispatch<SetStateAction<SubscriptionLedgerEntry[]>>;
  auditLog: AdminAuditLogItem[];
  recordAdminAudit: (params: {
    actionType: string;
    targetLabel: string;
    summaryAr: string;
    summaryEn: string;
    reason: string;
  }) => void;
  auditModalOpen: boolean;
  setAuditModalOpen: (open: boolean) => void;
  betaMerchants: BetaCohortMerchant[];
  setBetaMerchants: Dispatch<SetStateAction<BetaCohortMerchant[]>>;
  feedbackTickets: FeedbackTicket[];
  setFeedbackTickets: Dispatch<SetStateAction<FeedbackTicket[]>>;
  isPublicSignupActive: boolean;
  setIsPublicSignupActive: Dispatch<SetStateAction<boolean>>;
  convertBetaCohort: () => void;
  triageTicket: (id: string, status: 'triaged' | 'resolved', notes?: string) => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

const ROLE_EMAILS: Record<AdminRole, string> = {
  'Super Admin': 'superadmin@matjary.com',
  Support: 'support.tier2@matjary.com',
  Finance: 'finance.ops@matjary.com',
  Compliance: 'trust.safety@matjary.com',
};

export function AdminProvider({ children }: { children: ReactNode }) {
  const [operatorSession, setOperatorSession] = useState<AdminOperatorSession | null>(() =>
    adminApiClient.getSession(),
  );
  const [locale, setLocale] = useState<SupportedLocale>('ar');
  const [adminRole, setAdminRole] = useState<AdminRole>(
    () => adminApiClient.getSession()?.role ?? 'Super Admin',
  );
  const [activeTab, setActiveTab] = useState<AdminTabId>('metrics');
  const [toast, setToast] = useState<string | null>(null);
  const [auditModalOpen, setAuditModalOpen] = useState(false);

  const [tenants, setTenants] = useState<PlatformTenant[]>(INITIAL_TENANTS);
  const [plans, setPlans] = useState<PlanDefinition[]>(() =>
    DEFAULT_PLANS.map((p) => ({
      ...p,
      limits: { ...p.limits },
      features: { ...p.features },
    })),
  );
  const [featureFlags, setFeatureFlags] = useState<FeatureFlagItem[]>(INITIAL_FEATURE_FLAGS);
  const [moderationQueue, setModerationQueue] =
    useState<ModerationQueueItem[]>(INITIAL_MODERATION_QUEUE);
  const [subscriptionLedger, setSubscriptionLedger] =
    useState<SubscriptionLedgerEntry[]>(INITIAL_SUBSCRIPTION_LEDGER);
  const [auditLog, setAuditLog] = useState<AdminAuditLogItem[]>(INITIAL_ADMIN_AUDIT_LOG);
  const [betaMerchants, setBetaMerchants] = useState<BetaCohortMerchant[]>(INITIAL_BETA_COHORT);
  const [feedbackTickets, setFeedbackTickets] = useState<FeedbackTicket[]>(INITIAL_FEEDBACK_TICKETS);
  const [isPublicSignupActive, setIsPublicSignupActive] = useState<boolean>(true);

  const refreshLiveSnapshot = useCallback(async () => {
    const active = adminApiClient.getSession();
    if (!active || active.mode !== 'live_api') return;
    const snap = await adminApiClient.fetchSnapshot();
    if (snap.tenants.length > 0) setTenants(snap.tenants);
    if (snap.invoices.length > 0) setSubscriptionLedger(snap.invoices);
    if (snap.moderationQueue.length > 0) setModerationQueue(snap.moderationQueue);
    if (snap.auditLogs.length > 0) setAuditLog(snap.auditLogs);
  }, []);

  useEffect(() => {
    if (operatorSession?.mode === 'live_api') {
      void refreshLiveSnapshot();
    }
  }, [operatorSession, refreshLiveSnapshot]);

  const signInOperator = useCallback(
    async (token: string, twoFactorCode: string, allowOfflineFallback = false) => {
      try {
        const session = await adminApiClient.signInLive(token, twoFactorCode);
        setOperatorSession(session);
        setAdminRole(session.role);
        const snap = await adminApiClient.fetchSnapshot();
        if (snap.tenants.length > 0) setTenants(snap.tenants);
        if (snap.invoices.length > 0) setSubscriptionLedger(snap.invoices);
        if (snap.moderationQueue.length > 0) setModerationQueue(snap.moderationQueue);
        if (snap.auditLogs.length > 0) setAuditLog(snap.auditLogs);
      } catch (liveErr) {
        if (allowOfflineFallback) {
          const sandboxSession = adminApiClient.signInOfflineSandbox(token, twoFactorCode);
          setOperatorSession(sandboxSession);
          setAdminRole(sandboxSession.role);
          return;
        }
        throw liveErr;
      }
    },
    [],
  );

  const signOutOperator = useCallback(() => {
    adminApiClient.clearSession();
    setOperatorSession(null);
  }, []);

  useEffect(() => {
    const dir = getLocaleDirection(locale);
    document.documentElement.setAttribute('dir', dir);
    document.documentElement.setAttribute('lang', locale);
  }, [locale]);

  const tr = useCallback((ar: string, en: string) => (locale === 'ar' ? ar : en), [locale]);

  const showToast = useCallback(
    (ar: string, en: string) => {
      const msg = locale === 'ar' ? ar : en;
      setToast(msg);
      window.setTimeout(() => {
        setToast((prev) => (prev === msg ? null : prev));
      }, 3600);
    },
    [locale],
  );

  // Enforce Admin RBAC Matrix per SRS FR-ADM-010
  const permissions = useMemo<AdminPermissions>(() => {
    return {
      canSuspendOrModerate: adminRole === 'Super Admin' || adminRole === 'Compliance',
      canExtendTrialOrChangePlan: adminRole === 'Super Admin' || adminRole === 'Support',
      canCreditOrRefund: adminRole === 'Super Admin' || adminRole === 'Finance',
      canEditGlobalPlansAndFlags: adminRole === 'Super Admin',
    };
  }, [adminRole]);

  const recordAdminAudit = useCallback(
    (params: {
      actionType: string;
      targetLabel: string;
      summaryAr: string;
      summaryEn: string;
      reason: string;
    }) => {
      const entry: AdminAuditLogItem = {
        id: `adm-aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        adminRole,
        adminEmail: ROLE_EMAILS[adminRole],
        ipAddress: '197.55.142.18',
        ...params,
      };
      setAuditLog((prev) => [entry, ...prev]);
    },
    [adminRole],
  );

  const convertBetaCohort = useCallback(() => {
    setBetaMerchants((prev) => prev.map((m) => ({ ...m, status: 'graduated_to_launch' })));
    recordAdminAudit({
      actionType: 'BETA_COHORT_GRADUATE',
      targetLabel: 'All Beta Merchants',
      summaryAr: 'تطبيق كود خصم الإطلاق BETA_LAUNCH_OFFER (٤٠٪ خصم للسنة الأولى) على جميع تجار البيتا',
      summaryEn: 'Applied BETA_LAUNCH_OFFER 40% launch promo to all beta merchants',
      reason: 'Public launch milestone M6 transition',
    });
    showToast(
      'تم تحويل جميع تجار البيتا إلى عرض الإطلاق الرسمي وتفعيل كود الخصم السنوي بنجاح!',
      'All beta merchants successfully converted to launch offer with 40% annual discount!',
    );
  }, [recordAdminAudit, showToast]);

  const triageTicket = useCallback(
    (id: string, status: 'triaged' | 'resolved', notes?: string) => {
      setFeedbackTickets((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status, resolutionNotes: notes ?? t.resolutionNotes } : t)),
      );
      recordAdminAudit({
        actionType: 'FEEDBACK_TRIAGE',
        targetLabel: id,
        summaryAr: `تحديث حالة تذكرة ملاحظات البيتا ${id} إلى ${status}`,
        summaryEn: `Updated beta feedback ticket ${id} status to ${status}`,
        reason: notes || 'Triage desk processing',
      });
      showToast(
        `تم تحديث حالة الملاحظة ${id} بنجاح`,
        `Feedback ticket ${id} updated to ${status}`,
      );
    },
    [recordAdminAudit, showToast],
  );

  const isAuthenticated = Boolean(operatorSession);
  const connectionMode = operatorSession?.mode ?? 'unauthenticated';
  const operatorEmail = operatorSession?.email ?? ROLE_EMAILS[adminRole];

  const value = useMemo<AdminContextValue>(
    () => ({
      isAuthenticated,
      connectionMode,
      operatorEmail,
      signInOperator,
      signOutOperator,
      refreshLiveSnapshot,
      locale,
      setLocale,
      tr,
      adminRole,
      setAdminRole,
      permissions,
      activeTab,
      setActiveTab,
      toast,
      showToast,
      tenants,
      setTenants,
      plans,
      setPlans,
      featureFlags,
      setFeatureFlags,
      moderationQueue,
      setModerationQueue,
      subscriptionLedger,
      setSubscriptionLedger,
      auditLog,
      recordAdminAudit,
      auditModalOpen,
      setAuditModalOpen,
      betaMerchants,
      setBetaMerchants,
      feedbackTickets,
      setFeedbackTickets,
      isPublicSignupActive,
      setIsPublicSignupActive,
      convertBetaCohort,
      triageTicket,
    }),
    [
      activeTab,
      adminRole,
      auditLog,
      auditModalOpen,
      betaMerchants,
      connectionMode,
      convertBetaCohort,
      featureFlags,
      feedbackTickets,
      isAuthenticated,
      isPublicSignupActive,
      locale,
      moderationQueue,
      operatorEmail,
      permissions,
      plans,
      recordAdminAudit,
      refreshLiveSnapshot,
      showToast,
      signInOperator,
      signOutOperator,
      subscriptionLedger,
      tenants,
      toast,
      tr,
      triageTicket,
    ],
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error('useAdmin must be used within AdminProvider');
  }
  return ctx;
}
