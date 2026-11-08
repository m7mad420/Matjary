import type { ApiRequest } from '../core/types.js';
import { OnboardingService } from './onboarding.service.js';
export declare class OnboardingController {
    private readonly onboarding;
    constructor(onboarding: OnboardingService);
    signUpMobile(body: unknown): Promise<{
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
    signUpEmail(body: unknown): Promise<{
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
    googleSignIn(body: unknown): {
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
    login(body: unknown): {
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
    logout(req: ApiRequest): {
        loggedOut: boolean;
    };
    sendOtp(body: {
        phone: string;
    }): Promise<{
        sent: boolean;
        phone: string;
        providerUsed: string;
        messageId: string;
        expiresInSeconds: number;
    }>;
    verifyOtp(body: unknown): {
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
    sendEmailVerification(req: ApiRequest): Promise<{
        sent: boolean;
        messageId: string;
        spfDkimDmarcSigned: boolean;
        verificationToken: string;
    }>;
    verifyEmail(token: string): {
        verified: boolean;
        email: string | undefined;
    };
    requestPasswordReset(body: unknown): Promise<{
        dispatched: boolean;
        channel?: undefined;
    } | {
        dispatched: boolean;
        channel: "sms";
    } | {
        dispatched: boolean;
        channel: "email";
    }>;
    confirmPasswordReset(body: unknown): {
        reset: boolean;
    };
    checkSubdomain(subdomain: string): {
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
    completeWizard(req: ApiRequest, body: unknown): {
        storeId: string;
        store: import("@matjary/database").DbStore;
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
    getChecklist(req: ApiRequest): {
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
    launchStore(req: ApiRequest): {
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
    setMaintenanceMode(req: ApiRequest, body: unknown): {
        storeId: string;
        maintenanceMode: boolean;
        passwordProtected: boolean;
    };
    requestClosure(req: ApiRequest, body: unknown): {
        storeId: string;
        status: "closed";
        closureRequestedAt: string;
        permanentDeleteAt: string;
        gracePeriodDays: number;
    };
    enable2FA(req: ApiRequest, body?: {
        type?: 'authenticator' | 'otp';
    }): {
        secret: string;
        type: "authenticator" | "otp";
        otpAuthUri: string;
    };
    verify2FA(req: ApiRequest, body: {
        code: string;
    }): {
        enabled: boolean;
        userId: string;
    };
    disable2FA(req: ApiRequest, body: {
        code: string;
    }): {
        enabled: boolean;
        userId: string;
    };
    submitVerification(req: ApiRequest, body: any): {
        status: "unverified" | "pending" | "verified" | "rejected";
        commercialRegistrationUrl?: string;
        taxCardUrl?: string;
        nationalIdUrl?: string;
        verifiedAt?: string;
        rejectionReason?: string;
    };
    getVerification(req: ApiRequest): {
        status: "unverified" | "pending" | "verified" | "rejected";
        commercialRegistrationUrl?: string;
        taxCardUrl?: string;
        nationalIdUrl?: string;
        verifiedAt?: string;
        rejectionReason?: string;
    };
    transferOwnership(req: ApiRequest, body: {
        targetEmailOrPhone: string;
    }): {
        transferred: boolean;
        previousOwnerId: string;
        newOwnerId: string;
        newOwnerName: string;
    };
    updateCheckoutSettings(req: ApiRequest, body: any): {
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
    getCheckoutSettings(req: ApiRequest): {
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
}
//# sourceMappingURL=onboarding.controller.d.ts.map