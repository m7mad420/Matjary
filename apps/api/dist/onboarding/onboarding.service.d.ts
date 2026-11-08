import type { DbSession, DbStore } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';
export declare class OnboardingService {
    private readonly database;
    constructor(database: DatabaseService);
    signUpMobile(rawInput: unknown): Promise<{
        user: {
            id: string;
            name: string;
            fullName: string;
            phone: string;
            email: string | undefined;
            isPhoneVerified: boolean;
            isEmailVerified: boolean;
            twoFactorEnabled: boolean;
            createdAt: string;
        };
        sessionToken: string;
        expiresAt: number;
        otpDispatched: {
            sent: boolean;
            phone: string;
            providerUsed: string;
            messageId: string;
            expiresInSeconds: number;
        };
    }>;
    signUpEmail(rawInput: unknown): Promise<{
        user: {
            id: string;
            name: string;
            fullName: string;
            phone: string;
            email: string | undefined;
            isPhoneVerified: boolean;
            isEmailVerified: boolean;
            twoFactorEnabled: boolean;
            createdAt: string;
        };
        sessionToken: string;
        expiresAt: number;
        otpDispatched: {
            sent: boolean;
            phone: string;
            providerUsed: string;
            messageId: string;
            expiresInSeconds: number;
        };
        emailVerificationToken: string | undefined;
    }>;
    googleSignIn(rawInput: unknown): {
        user: {
            id: string;
            name: string;
            fullName: string;
            phone: string;
            email: string | undefined;
            isPhoneVerified: boolean;
            isEmailVerified: boolean;
            twoFactorEnabled: boolean;
            createdAt: string;
        };
        sessionToken: string;
        storeId: string | undefined;
        expiresAt: number;
    };
    login(rawInput: unknown): {
        user: {
            id: string;
            name: string;
            fullName: string;
            phone: string;
            email: string | undefined;
            isPhoneVerified: boolean;
            isEmailVerified: boolean;
            twoFactorEnabled: boolean;
            createdAt: string;
        };
        sessionToken: string;
        storeId: string | undefined;
        expiresAt: number;
    };
    logout(token: string): {
        loggedOut: boolean;
    };
    /**
     * Generates & sends 6-digit SMS OTP with strict 5-attempts / 15-min rate limiting (FR-ONB-002, NFR-SEC-008).
     */
    sendMobileOtp(rawPhone: string, nowMs?: number): Promise<{
        sent: boolean;
        phone: string;
        providerUsed: string;
        messageId: string;
        expiresInSeconds: number;
    }>;
    verifyMobileOtp(rawInput: unknown, nowMs?: number): {
        verified: boolean;
        phone: string;
        user: {
            id: string;
            name: string;
            fullName: string;
            phone: string;
            email: string | undefined;
            isPhoneVerified: boolean;
            isEmailVerified: boolean;
            twoFactorEnabled: boolean;
            createdAt: string;
        } | undefined;
    };
    sendEmailVerification(userId: string): Promise<{
        sent: boolean;
        messageId: string;
        spfDkimDmarcSigned: boolean;
        verificationToken: string;
    }>;
    verifyEmailToken(token: string): {
        verified: boolean;
        email: string | undefined;
    };
    requestPasswordReset(rawInput: unknown): Promise<{
        dispatched: boolean;
        channel?: undefined;
    } | {
        dispatched: boolean;
        channel: "sms";
    } | {
        dispatched: boolean;
        channel: "email";
    }>;
    confirmPasswordReset(rawInput: unknown): {
        reset: boolean;
    };
    /**
     * Real-time subdomain availability + reserved-words check (FR-ONB-005).
     */
    checkSubdomainAvailability(rawSubdomain: string): {
        available: boolean;
        subdomain: string;
        reason: string;
        suggestions: string[];
        message?: undefined;
        fullDomain?: undefined;
    } | {
        available: boolean;
        subdomain: string;
        reason: string;
        message: string;
        suggestions: never[];
        fullDomain?: undefined;
    } | {
        available: boolean;
        subdomain: string;
        fullDomain: string;
        suggestions: never[];
        reason?: undefined;
        message?: undefined;
    };
    /**
     * Store Setup Wizard auto-provisioning default theme ('theme-rawnaq'), legal pages,
     * default shipping zones, 14-day Free Trial subscription, and COD enabled (FR-ONB-004, FR-ONB-006).
     */
    completeStoreWizard(userId: string, rawInput: unknown): {
        storeId: string;
        store: DbStore;
        subscription: {
            id: `${string}-${string}-${string}-${string}-${string}`;
            storeId: `${string}-${string}-${string}-${string}-${string}`;
            planCode: "free_trial";
            billingCycle: "monthly";
            status: "trialing";
            trialEndsAt: string;
            currentPeriodStart: string;
            currentPeriodEnd: string;
            creditsPiasters: number;
        };
        storefrontUrl: string;
    };
    /**
     * Returns 6-step onboarding checklist & completion progress (FR-ONB-007).
     */
    getChecklist(storeId: string): {
        storeId: string;
        checklist: {
            firstProductAdded: boolean;
            shippingConfigured: boolean;
            paymentConfigured: boolean;
            themeCustomized: boolean;
            whatsappConnected: boolean;
            storeLaunched: boolean;
        };
        completedCount: number;
        totalSteps: number;
        progressPercent: number;
    };
    launchStore(storeId: string, actorId: string): {
        storeId: string;
        checklist: {
            firstProductAdded: boolean;
            shippingConfigured: boolean;
            paymentConfigured: boolean;
            themeCustomized: boolean;
            whatsappConnected: boolean;
            storeLaunched: boolean;
        };
        completedCount: number;
        totalSteps: number;
        progressPercent: number;
    };
    /**
     * Maintenance / password-protected mode (FR-ONB-014).
     */
    setMaintenanceMode(storeId: string, actorId: string, rawInput: unknown): {
        storeId: string;
        maintenanceMode: boolean;
        passwordProtected: boolean;
    };
    /**
     * Store closure request with 30-day permanent deletion grace period (FR-ONB-013).
     */
    requestStoreClosure(storeId: string, actorId: string, rawInput: unknown): {
        storeId: string;
        status: "closed";
        closureRequestedAt: string;
        permanentDeleteAt: string;
        gracePeriodDays: number;
    };
    private createSession;
    private findUserByPhone;
    private findUserByEmail;
    private findPrimaryStoreForUser;
    private sanitizeUser;
    enable2FA(userId: string, type?: 'authenticator' | 'otp'): {
        secret: string;
        type: "authenticator" | "otp";
        otpAuthUri: string;
    };
    verifyAndActivate2FA(userId: string, code: string): {
        enabled: boolean;
        userId: string;
    };
    disable2FA(userId: string, code: string): {
        enabled: boolean;
        userId: string;
    };
    submitBusinessVerification(storeId: string, actorId: string, input: {
        commercialRegistrationUrl?: string;
        taxCardUrl?: string;
        nationalIdUrl?: string;
    }): {
        status: "unverified" | "pending" | "verified" | "rejected";
        commercialRegistrationUrl?: string;
        taxCardUrl?: string;
        nationalIdUrl?: string;
        verifiedAt?: string;
        rejectionReason?: string;
    };
    getBusinessVerification(storeId: string): {
        status: "unverified" | "pending" | "verified" | "rejected";
        commercialRegistrationUrl?: string;
        taxCardUrl?: string;
        nationalIdUrl?: string;
        verifiedAt?: string;
        rejectionReason?: string;
    };
    transferStoreOwnership(storeId: string, currentOwnerUserId: string, targetEmailOrPhone: string): {
        transferred: boolean;
        previousOwnerId: string;
        newOwnerId: string;
        newOwnerName: string;
    };
    updateCheckoutSettings(storeId: string, actorId: string, settings: NonNullable<DbStore['checkoutSettings']>): {
        orderNumberPrefix?: string;
        fields?: {
            email?: "required" | "optional" | "hidden";
            lastName?: "required" | "optional" | "hidden";
            addressLine2?: "required" | "optional" | "hidden";
            postalCode?: "required" | "optional" | "hidden";
            notes?: "required" | "optional" | "hidden";
        };
        numerals?: "western" | "eastern";
    };
    getCheckoutSettings(storeId: string): {
        orderNumberPrefix?: string;
        fields?: {
            email?: "required" | "optional" | "hidden";
            lastName?: "required" | "optional" | "hidden";
            addressLine2?: "required" | "optional" | "hidden";
            postalCode?: "required" | "optional" | "hidden";
            notes?: "required" | "optional" | "hidden";
        };
        numerals?: "western" | "eastern";
    };
    createAdditionalStoreForMerchant(userId: string, rawInput: unknown): {
        storeId: string;
        store: DbStore;
        subscription: {
            id: `${string}-${string}-${string}-${string}-${string}`;
            storeId: `${string}-${string}-${string}-${string}-${string}`;
            planCode: "free_trial";
            billingCycle: "monthly";
            status: "trialing";
            trialEndsAt: string;
            currentPeriodStart: string;
            currentPeriodEnd: string;
            creditsPiasters: number;
        };
        storefrontUrl: string;
    };
    listMerchantStores(userId: string): Array<{
        store: DbStore;
        role: string;
        planId: string;
    }>;
    switchActiveStore(userId: string, targetStoreId: string): {
        session: DbSession;
        store: DbStore;
    };
}
//# sourceMappingURL=onboarding.service.d.ts.map