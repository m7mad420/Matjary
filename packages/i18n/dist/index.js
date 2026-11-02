"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.messages = exports.LOCALES = void 0;
exports.isRTL = isRTL;
exports.getLocaleDirection = getLocaleDirection;
exports.toEasternArabicNumerals = toEasternArabicNumerals;
exports.formatCairoDateTime = formatCairoDateTime;
exports.t = t;
const ar_json_1 = __importDefault(require("./locales/ar.json"));
const en_json_1 = __importDefault(require("./locales/en.json"));
exports.LOCALES = {
    ar: {
        code: 'ar',
        name: 'Arabic',
        nativeName: 'العربية',
        dir: 'rtl',
        fontFamily: 'Cairo, sans-serif',
    },
    en: {
        code: 'en',
        name: 'English',
        nativeName: 'English',
        dir: 'ltr',
        fontFamily: 'Inter, sans-serif',
    },
};
exports.messages = {
    ar: ar_json_1.default,
    en: en_json_1.default,
};
function isRTL(locale) {
    return exports.LOCALES[locale]?.dir === 'rtl';
}
function getLocaleDirection(locale) {
    return exports.LOCALES[locale]?.dir ?? 'rtl';
}
const EASTERN_ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
function toEasternArabicNumerals(input) {
    return String(input).replace(/\d/g, (d) => EASTERN_ARABIC_DIGITS[Number(d)] ?? d);
}
function formatCairoDateTime(date, locale = 'ar') {
    const d = typeof date === 'object' ? date : new Date(date);
    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', {
        timeZone: 'Africa/Cairo',
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    }).format(d);
}
function t(locale, keyPath) {
    const parts = keyPath.split('.');
    let current = exports.messages[locale] ?? exports.messages.ar;
    for (const part of parts) {
        if (current && typeof current === 'object' && part in current) {
            current = current[part];
        }
        else {
            return keyPath;
        }
    }
    return typeof current === 'string' ? current : keyPath;
}
//# sourceMappingURL=index.js.map