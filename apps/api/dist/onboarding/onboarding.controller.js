"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OnboardingController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const auth_decorators_js_1 = require("../core/auth.decorators.js");
const guards_js_1 = require("../core/guards.js");
const onboarding_service_js_1 = require("./onboarding.service.js");
let OnboardingController = class OnboardingController {
    onboarding;
    constructor(onboarding) {
        this.onboarding = onboarding;
    }
    signUpMobile(body) {
        return this.onboarding.signUpMobile(body);
    }
    signUpEmail(body) {
        return this.onboarding.signUpEmail(body);
    }
    googleSignIn(body) {
        return this.onboarding.googleSignIn(body);
    }
    login(body) {
        return this.onboarding.login(body);
    }
    logout(req) {
        if (!req.session)
            throw new common_1.UnauthorizedException();
        return this.onboarding.logout(req.session.token);
    }
    sendOtp(body) {
        return this.onboarding.sendMobileOtp(body?.phone ?? '');
    }
    verifyOtp(body) {
        return this.onboarding.verifyMobileOtp(body);
    }
    sendEmailVerification(req) {
        return this.onboarding.sendEmailVerification(req.user.id);
    }
    verifyEmail(token) {
        return this.onboarding.verifyEmailToken(token ?? '');
    }
    requestPasswordReset(body) {
        return this.onboarding.requestPasswordReset(body);
    }
    confirmPasswordReset(body) {
        return this.onboarding.confirmPasswordReset(body);
    }
    checkSubdomain(subdomain) {
        return this.onboarding.checkSubdomainAvailability(subdomain ?? '');
    }
    completeWizard(req, body) {
        return this.onboarding.completeStoreWizard(req.user.id, body);
    }
    getChecklist(req) {
        return this.onboarding.getChecklist(req.storeId);
    }
    launchStore(req) {
        return this.onboarding.launchStore(req.storeId, req.user.id);
    }
    setMaintenanceMode(req, body) {
        return this.onboarding.setMaintenanceMode(req.storeId, req.user.id, body);
    }
    requestClosure(req, body) {
        return this.onboarding.requestStoreClosure(req.storeId, req.user.id, body);
    }
};
exports.OnboardingController = OnboardingController;
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('signup/mobile'),
    (0, swagger_1.ApiOperation)({ summary: 'Merchant sign-up via Egyptian mobile number + OTP' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OnboardingController.prototype, "signUpMobile", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('signup/email'),
    (0, swagger_1.ApiOperation)({ summary: 'Merchant sign-up via email + password + mobile' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OnboardingController.prototype, "signUpEmail", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('auth/google'),
    (0, swagger_1.ApiOperation)({ summary: 'Merchant sign-in / sign-up via Google ID Token' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OnboardingController.prototype, "googleSignIn", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('auth/login'),
    (0, swagger_1.ApiOperation)({ summary: 'Login with mobile or email and password' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OnboardingController.prototype, "login", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('auth/logout'),
    (0, swagger_1.ApiOperation)({ summary: 'Revoke current session token' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OnboardingController.prototype, "logout", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('otp/send'),
    (0, swagger_1.ApiOperation)({ summary: 'Send SMS OTP with 5-attempt/15-min rate limiting and provider failover' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OnboardingController.prototype, "sendOtp", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('otp/verify'),
    (0, swagger_1.ApiOperation)({ summary: 'Verify 6-digit SMS OTP' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OnboardingController.prototype, "verifyOtp", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('email/send-verification'),
    (0, swagger_1.ApiOperation)({ summary: 'Send email verification link via Amazon SES' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OnboardingController.prototype, "sendEmailVerification", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Get)('email/verify'),
    (0, swagger_1.ApiOperation)({ summary: 'Verify email verification token' }),
    __param(0, (0, common_1.Query)('token')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], OnboardingController.prototype, "verifyEmail", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('password-reset/request'),
    (0, swagger_1.ApiOperation)({ summary: 'Request password reset via email link or SMS OTP' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OnboardingController.prototype, "requestPasswordReset", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('password-reset/confirm'),
    (0, swagger_1.ApiOperation)({ summary: 'Confirm password reset and update scrypt password hash' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OnboardingController.prototype, "confirmPasswordReset", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Get)('subdomain/check'),
    (0, swagger_1.ApiOperation)({ summary: 'Real-time subdomain uniqueness and reserved-words validation' }),
    __param(0, (0, common_1.Query)('subdomain')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], OnboardingController.prototype, "checkSubdomain", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('wizard/complete'),
    (0, swagger_1.ApiOperation)({ summary: 'Complete Store Setup Wizard and auto-provision store, theme, legal pages, trial, COD' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], OnboardingController.prototype, "completeWizard", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('checklist'),
    (0, swagger_1.ApiOperation)({ summary: 'Get 6-step onboarding checklist progress' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OnboardingController.prototype, "getChecklist", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, common_1.Post)('launch'),
    (0, swagger_1.ApiOperation)({ summary: 'Launch store (disables maintenance lock once owner phone verified)' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OnboardingController.prototype, "launchStore", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, common_1.Put)('maintenance'),
    (0, swagger_1.ApiOperation)({ summary: 'Toggle password-protected maintenance mode' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], OnboardingController.prototype, "setMaintenanceMode", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, common_1.Post)('close-store'),
    (0, swagger_1.ApiOperation)({ summary: 'Request store closure with 30-day permanent deletion grace period' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], OnboardingController.prototype, "requestClosure", null);
exports.OnboardingController = OnboardingController = __decorate([
    (0, swagger_1.ApiTags)('Onboarding & Auth'),
    (0, common_1.Controller)('onboarding'),
    (0, common_1.UseGuards)(guards_js_1.AuthGuard, guards_js_1.RbacGuard),
    __metadata("design:paramtypes", [onboarding_service_js_1.OnboardingService])
], OnboardingController);
//# sourceMappingURL=onboarding.controller.js.map