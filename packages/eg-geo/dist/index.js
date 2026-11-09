"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UAE_EMIRATES = exports.SAUDI_REGIONS = exports.EGYPTIAN_GOVERNORATES = void 0;
exports.getGovernorateById = getGovernorateById;
exports.getCityById = getCityById;
exports.getAllGovernorates = getAllGovernorates;
exports.normalizeEgyptianPhone = normalizeEgyptianPhone;
exports.isValidEgyptianPhone = isValidEgyptianPhone;
exports.normalizeArabicText = normalizeArabicText;
exports.levenshteinDistance = levenshteinDistance;
exports.fuzzyArabicMatch = fuzzyArabicMatch;
exports.normalizeSaudiPhone = normalizeSaudiPhone;
exports.normalizeUaePhone = normalizeUaePhone;
exports.EGYPTIAN_GOVERNORATES = [
    {
        id: 'eg-cai',
        code: 'CAI',
        nameAr: 'القاهرة',
        nameEn: 'Cairo',
        zone: 'cairo_giza',
        bostaZoneCode: 'EG-01',
        defaultDeliveryDays: '1-2 أيام عمل',
        cities: [
            { id: 'cai-nasr-city', nameAr: 'مدينة نصر', nameEn: 'Nasr City' },
            { id: 'cai-heliopolis', nameAr: 'مصر الجديدة', nameEn: 'Heliopolis' },
            { id: 'cai-maadi', nameAr: 'المعادي', nameEn: 'Maadi' },
            { id: 'cai-tagamoa', nameAr: 'التجمع الخامس / القاهرة الجديدة', nameEn: 'New Cairo / 5th Settlement' },
            { id: 'cai-shorouk', nameAr: 'الشروق', nameEn: 'El Shorouk' },
            { id: 'cai-madinaty', nameAr: 'مدينتي', nameEn: 'Madinaty' },
            { id: 'cai-downtown', nameAr: 'وسط البلد', nameEn: 'Downtown' },
            { id: 'cai-shubra', nameAr: 'شبرا', nameEn: 'Shubra' },
            { id: 'cai-zamalek', nameAr: 'الزمالك', nameEn: 'Zamalek' },
            { id: 'cai-mokattam', nameAr: 'المقطم', nameEn: 'Mokattam' },
            { id: 'cai-helwan', nameAr: 'حلوان', nameEn: 'Helwan' },
        ],
    },
    {
        id: 'eg-giz',
        code: 'GIZ',
        nameAr: 'الجيزة',
        nameEn: 'Giza',
        zone: 'cairo_giza',
        bostaZoneCode: 'EG-02',
        defaultDeliveryDays: '1-2 أيام عمل',
        cities: [
            { id: 'giz-dokki', nameAr: 'الدقي', nameEn: 'Dokki' },
            { id: 'giz-mohandessin', nameAr: 'المهندسين', nameEn: 'Mohandessin' },
            { id: 'giz-october', nameAr: 'مدينة 6 أكتوبر', nameEn: '6th of October City' },
            { id: 'giz-zayed', nameAr: 'الشيخ زايد', nameEn: 'Sheikh Zayed' },
            { id: 'giz-haram', nameAr: 'الهرم', nameEn: 'Haram' },
            { id: 'giz-faisal', nameAr: 'فيصل', nameEn: 'Faisal' },
            { id: 'giz-agouza', nameAr: 'العجوزة', nameEn: 'Agouza' },
        ],
    },
    {
        id: 'eg-alx',
        code: 'ALX',
        nameAr: 'الإسكندرية',
        nameEn: 'Alexandria',
        zone: 'alexandria',
        bostaZoneCode: 'EG-03',
        defaultDeliveryDays: '2-3 أيام عمل',
        cities: [
            { id: 'alx-smouha', nameAr: 'سموحة', nameEn: 'Smouha' },
            { id: 'alx-sidi-gaber', nameAr: 'سيدي جابر', nameEn: 'Sidi Gaber' },
            { id: 'alx-miami', nameAr: 'ميامي', nameEn: 'Miami' },
            { id: 'alx-montazah', nameAr: 'المنتزه', nameEn: 'Montazah' },
            { id: 'alx-agami', nameAr: 'العجمي', nameEn: 'Agami' },
            { id: 'alx-borg-el-arab', nameAr: 'برج العرب', nameEn: 'Borg El Arab' },
        ],
    },
    {
        id: 'eg-qal',
        code: 'QAL',
        nameAr: 'القليوبية',
        nameEn: 'Qalyubia',
        zone: 'delta',
        bostaZoneCode: 'EG-04',
        defaultDeliveryDays: '2-3 أيام عمل',
        cities: [
            { id: 'qal-banha', nameAr: 'بنها', nameEn: 'Banha' },
            { id: 'qal-shubra-kheima', nameAr: 'شبرا الخيمة', nameEn: 'Shubra El Kheima' },
            { id: 'qal-obour', nameAr: 'مدينة العبور', nameEn: 'El Obour' },
        ],
    },
    {
        id: 'eg-shg',
        code: 'SHG',
        nameAr: 'الشرقية',
        nameEn: 'Sharqia',
        zone: 'delta',
        bostaZoneCode: 'EG-05',
        defaultDeliveryDays: '2-3 أيام عمل',
        cities: [
            { id: 'shg-zagazig', nameAr: 'الزقازيق', nameEn: 'Zagazig' },
            { id: 'shg-tenth-ramadan', nameAr: 'العاشر من رمضان', nameEn: '10th of Ramadan' },
        ],
    },
    {
        id: 'eg-dak',
        code: 'DAK',
        nameAr: 'الدقهلية',
        nameEn: 'Dakahlia',
        zone: 'delta',
        bostaZoneCode: 'EG-06',
        defaultDeliveryDays: '2-3 أيام عمل',
        cities: [
            { id: 'dak-mansoura', nameAr: 'المنصورة', nameEn: 'Mansoura' },
            { id: 'dak-mit-ghamr', nameAr: 'ميت غمر', nameEn: 'Mit Ghamr' },
        ],
    },
    {
        id: 'eg-gha',
        code: 'GHA',
        nameAr: 'الغربية',
        nameEn: 'Gharbia',
        zone: 'delta',
        bostaZoneCode: 'EG-07',
        defaultDeliveryDays: '2-3 أيام عمل',
        cities: [
            { id: 'gha-tanta', nameAr: 'طنطا', nameEn: 'Tanta' },
            { id: 'gha-mahalla', nameAr: 'المحلة الكبرى', nameEn: 'El Mahalla El Kubra' },
        ],
    },
    {
        id: 'eg-mnf',
        code: 'MNF',
        nameAr: 'المنوفية',
        nameEn: 'Monufia',
        zone: 'delta',
        bostaZoneCode: 'EG-08',
        defaultDeliveryDays: '2-3 أيام عمل',
        cities: [
            { id: 'mnf-shibin', nameAr: 'شبين الكوم', nameEn: 'Shibin El Kom' },
            { id: 'mnf-sadat', nameAr: 'مدينة السادات', nameEn: 'Sadat City' },
        ],
    },
    {
        id: 'eg-beh',
        code: 'BEH',
        nameAr: 'البحيرة',
        nameEn: 'Beheira',
        zone: 'delta',
        bostaZoneCode: 'EG-09',
        defaultDeliveryDays: '2-4 أيام عمل',
        cities: [{ id: 'beh-damanhour', nameAr: 'دمنهور', nameEn: 'Damanhour' }],
    },
    {
        id: 'eg-kfs',
        code: 'KFS',
        nameAr: 'كفر الشيخ',
        nameEn: 'Kafr El Sheikh',
        zone: 'delta',
        bostaZoneCode: 'EG-10',
        defaultDeliveryDays: '2-4 أيام عمل',
        cities: [{ id: 'kfs-city', nameAr: 'كفر الشيخ', nameEn: 'Kafr El Sheikh City' }],
    },
    {
        id: 'eg-dam',
        code: 'DAM',
        nameAr: 'دمياط',
        nameEn: 'Damietta',
        zone: 'delta',
        bostaZoneCode: 'EG-11',
        defaultDeliveryDays: '2-4 أيام عمل',
        cities: [
            { id: 'dam-city', nameAr: 'دمياط', nameEn: 'Damietta City' },
            { id: 'dam-new', nameAr: 'دمياط الجديدة', nameEn: 'New Damietta' },
        ],
    },
    {
        id: 'eg-pts',
        code: 'PTS',
        nameAr: 'بورسعيد',
        nameEn: 'Port Said',
        zone: 'canal',
        bostaZoneCode: 'EG-12',
        defaultDeliveryDays: '2-3 أيام عمل',
        cities: [{ id: 'pts-city', nameAr: 'بورسعيد', nameEn: 'Port Said City' }],
    },
    {
        id: 'eg-ism',
        code: 'ISM',
        nameAr: 'الإسماعيلية',
        nameEn: 'Ismailia',
        zone: 'canal',
        bostaZoneCode: 'EG-13',
        defaultDeliveryDays: '2-3 أيام عمل',
        cities: [{ id: 'ism-city', nameAr: 'الإسماعيلية', nameEn: 'Ismailia City' }],
    },
    {
        id: 'eg-suz',
        code: 'SUZ',
        nameAr: 'السويس',
        nameEn: 'Suez',
        zone: 'canal',
        bostaZoneCode: 'EG-14',
        defaultDeliveryDays: '2-3 أيام عمل',
        cities: [{ id: 'suz-city', nameAr: 'السويس', nameEn: 'Suez City' }],
    },
    {
        id: 'eg-sin',
        code: 'SIN',
        nameAr: 'شمال سيناء',
        nameEn: 'North Sinai',
        zone: 'frontier',
        bostaZoneCode: 'EG-15',
        defaultDeliveryDays: '4-6 أيام عمل',
        cities: [{ id: 'sin-arish', nameAr: 'العريش', nameEn: 'El Arish' }],
    },
    {
        id: 'eg-sis',
        code: 'SIS',
        nameAr: 'جنوب سيناء',
        nameEn: 'South Sinai',
        zone: 'frontier',
        bostaZoneCode: 'EG-16',
        defaultDeliveryDays: '4-5 أيام عمل',
        cities: [
            { id: 'sis-sharm', nameAr: 'شرم الشيخ', nameEn: 'Sharm El Sheikh' },
            { id: 'sis-dahab', nameAr: 'دهب', nameEn: 'Dahab' },
        ],
    },
    {
        id: 'eg-fay',
        code: 'FAY',
        nameAr: 'الفيوم',
        nameEn: 'Faiyum',
        zone: 'upper_egypt',
        bostaZoneCode: 'EG-17',
        defaultDeliveryDays: '3-4 أيام عمل',
        cities: [{ id: 'fay-city', nameAr: 'الفيوم', nameEn: 'Faiyum City' }],
    },
    {
        id: 'eg-bns',
        code: 'BNS',
        nameAr: 'بني سويف',
        nameEn: 'Beni Suef',
        zone: 'upper_egypt',
        bostaZoneCode: 'EG-18',
        defaultDeliveryDays: '3-4 أيام عمل',
        cities: [{ id: 'bns-city', nameAr: 'بني سويف', nameEn: 'Beni Suef City' }],
    },
    {
        id: 'eg-min',
        code: 'MIN',
        nameAr: 'المنيا',
        nameEn: 'Minya',
        zone: 'upper_egypt',
        bostaZoneCode: 'EG-19',
        defaultDeliveryDays: '3-4 أيام عمل',
        cities: [{ id: 'min-city', nameAr: 'المنيا', nameEn: 'Minya City' }],
    },
    {
        id: 'eg-asy',
        code: 'ASY',
        nameAr: 'أسيوط',
        nameEn: 'Asyut',
        zone: 'upper_egypt',
        bostaZoneCode: 'EG-20',
        defaultDeliveryDays: '3-5 أيام عمل',
        cities: [{ id: 'asy-city', nameAr: 'أسيوط', nameEn: 'Asyut City' }],
    },
    {
        id: 'eg-soh',
        code: 'SOH',
        nameAr: 'سوهاج',
        nameEn: 'Sohag',
        zone: 'upper_egypt',
        bostaZoneCode: 'EG-21',
        defaultDeliveryDays: '3-5 أيام عمل',
        cities: [{ id: 'soh-city', nameAr: 'سوهاج', nameEn: 'Sohag City' }],
    },
    {
        id: 'eg-qen',
        code: 'QEN',
        nameAr: 'قنا',
        nameEn: 'Qena',
        zone: 'upper_egypt',
        bostaZoneCode: 'EG-22',
        defaultDeliveryDays: '4-5 أيام عمل',
        cities: [{ id: 'qen-city', nameAr: 'قنا', nameEn: 'Qena City' }],
    },
    {
        id: 'eg-lux',
        code: 'LUX',
        nameAr: 'الأقصر',
        nameEn: 'Luxor',
        zone: 'upper_egypt',
        bostaZoneCode: 'EG-23',
        defaultDeliveryDays: '4-5 أيام عمل',
        cities: [{ id: 'lux-city', nameAr: 'الأقصر', nameEn: 'Luxor City' }],
    },
    {
        id: 'eg-asw',
        code: 'ASW',
        nameAr: 'أسوان',
        nameEn: 'Aswan',
        zone: 'upper_egypt',
        bostaZoneCode: 'EG-24',
        defaultDeliveryDays: '4-6 أيام عمل',
        cities: [{ id: 'asw-city', nameAr: 'أسوان', nameEn: 'Aswan City' }],
    },
    {
        id: 'eg-red',
        code: 'RED',
        nameAr: 'البحر الأحمر',
        nameEn: 'Red Sea',
        zone: 'frontier',
        bostaZoneCode: 'EG-25',
        defaultDeliveryDays: '3-5 أيام عمل',
        cities: [
            { id: 'red-hurghada', nameAr: 'الغردقة', nameEn: 'Hurghada' },
            { id: 'red-gouna', nameAr: 'الجونة', nameEn: 'El Gouna' },
        ],
    },
    {
        id: 'eg-wvd',
        code: 'WVD',
        nameAr: 'الوادي الجديد',
        nameEn: 'New Valley',
        zone: 'frontier',
        bostaZoneCode: 'EG-26',
        defaultDeliveryDays: '5-7 أيام عمل',
        cities: [{ id: 'wvd-kharga', nameAr: 'الخارجة', nameEn: 'El Kharga' }],
    },
    {
        id: 'eg-mat',
        code: 'MAT',
        nameAr: 'مطروح',
        nameEn: 'Matrouh',
        zone: 'frontier',
        bostaZoneCode: 'EG-27',
        defaultDeliveryDays: '3-5 أيام عمل',
        cities: [
            { id: 'mat-marsa', nameAr: 'مرسى مطروح', nameEn: 'Marsa Matrouh' },
            { id: 'mat-north-coast', nameAr: 'الساحل الشمالي', nameEn: 'North Coast' },
        ],
    },
];
function getGovernorateById(id) {
    if (!id || typeof id !== 'string')
        return undefined;
    const target = id.trim().toLowerCase();
    return exports.EGYPTIAN_GOVERNORATES.find((g) => (g?.id || '').toLowerCase() === target || (g?.code || '').toLowerCase() === target);
}
function getCityById(governorateId, cityId) {
    if (!governorateId || !cityId)
        return undefined;
    const gov = getGovernorateById(governorateId);
    return gov?.cities.find((c) => c.id === cityId);
}
function getAllGovernorates() {
    return exports.EGYPTIAN_GOVERNORATES;
}
/**
 * Normalizes an Egyptian mobile phone number (010, 011, 012, 015) to E.164 (+201XXXXXXXXX).
 * Supports Eastern Arabic digits (٠١٠...) as well as Western digits (SRS DR-004, CON-7).
 */
function normalizeEgyptianPhone(rawPhone) {
    if (!rawPhone || typeof rawPhone !== 'string')
        return null;
    const westernized = rawPhone
        .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
        .replace(/[\s\-().]/g, '');
    const match = /^(?:\+20|0020|20|0)?(1[0125]\d{8})$/.exec(westernized);
    if (!match) {
        return null;
    }
    return `+20${match[1]}`;
}
function isValidEgyptianPhone(rawPhone) {
    return normalizeEgyptianPhone(rawPhone) !== null;
}
/**
 * Normalizes Arabic & Latin text for typo-tolerant search indexing & querying (SRS FR-STF-003).
 * Unifies Alef/Hamza variants, Taa Marbuta/Haa, Alef Maqsura/Yaa, strips tashkeel & tatweel.
 */
function normalizeArabicText(input) {
    if (!input || typeof input !== 'string')
        return '';
    return input
        .toLowerCase()
        .replace(/[\u064B-\u065F\u0670]/g, '') // Strip Arabic diacritics (tashkeel)
        .replace(/\u0640/g, '') // Strip tatweel (kashida)
        .replace(/[أإآٱ]/g, 'ا') // Normalize Alef forms
        .replace(/ة/g, 'ه') // Normalize Taa Marbuta -> Haa
        .replace(/ى/g, 'ي') // Normalize Alef Maqsura -> Yaa
        .replace(/ؤ/g, 'و') // Normalize Waw with Hamza
        .replace(/ئ/g, 'ي') // Normalize Yaa with Hamza
        .replace(/\s+/g, ' ')
        .trim();
}
function levenshteinDistance(a, b) {
    const strA = typeof a === 'string' ? a : '';
    const strB = typeof b === 'string' ? b : '';
    if (strA === strB)
        return 0;
    if (strA.length === 0)
        return strB.length;
    if (strB.length === 0)
        return strA.length;
    const prev = Array.from({ length: strB.length + 1 }, (_, i) => i);
    const curr = new Array(strB.length + 1);
    for (let i = 1; i <= strA.length; i++) {
        curr[0] = i;
        for (let j = 1; j <= strB.length; j++) {
            const cost = strA[i - 1] === strB[j - 1] ? 0 : 1;
            curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
        }
        for (let j = 0; j <= strB.length; j++) {
            prev[j] = curr[j];
        }
    }
    return prev[strB.length];
}
function fuzzyArabicMatch(text, query, maxTypos = 1) {
    const normText = normalizeArabicText(text);
    const normQuery = normalizeArabicText(query);
    if (!normQuery)
        return true;
    if (normText.includes(normQuery))
        return true;
    const queryTokens = normQuery.split(' ').filter(Boolean);
    const textTokens = normText.split(' ').filter(Boolean);
    return queryTokens.every((qt) => {
        if (normText.includes(qt))
            return true;
        const allowedTypos = qt.length >= 4 ? maxTypos : 0;
        if (allowedTypos === 0)
            return false;
        return textTokens.some((tt) => levenshteinDistance(tt, qt) <= allowedTypos);
    });
}
exports.SAUDI_REGIONS = [
    {
        id: 'sa-riyadh',
        countryCode: 'SA',
        code: 'RUH',
        nameAr: 'منطقة الرياض',
        nameEn: 'Riyadh Region',
        cities: [
            { id: 'sa-c-riyadh', nameAr: 'الرياض', nameEn: 'Riyadh' },
            { id: 'sa-c-kharj', nameAr: 'الخرج', nameEn: 'Al Kharj' },
            { id: 'sa-c-diriyah', nameAr: 'الدرعية', nameEn: 'Diriyah' },
        ],
    },
    {
        id: 'sa-makkah',
        countryCode: 'SA',
        code: 'MAK',
        nameAr: 'منطقة مكة المكرمة',
        nameEn: 'Makkah Region',
        cities: [
            { id: 'sa-c-makkah', nameAr: 'مكة المكرمة', nameEn: 'Makkah' },
            { id: 'sa-c-jeddah', nameAr: 'جدة', nameEn: 'Jeddah' },
            { id: 'sa-c-taif', nameAr: 'الطائف', nameEn: 'Taif' },
        ],
    },
    {
        id: 'sa-eastern',
        countryCode: 'SA',
        code: 'EAS',
        nameAr: 'المنطقة الشرقية',
        nameEn: 'Eastern Province',
        cities: [
            { id: 'sa-c-dammam', nameAr: 'الدمام', nameEn: 'Dammam' },
            { id: 'sa-c-khobar', nameAr: 'الخبر', nameEn: 'Al Khobar' },
            { id: 'sa-c-jubail', nameAr: 'الجبيل', nameEn: 'Al Jubail' },
        ],
    },
    {
        id: 'sa-madinah',
        countryCode: 'SA',
        code: 'MED',
        nameAr: 'منطقة المدينة المنورة',
        nameEn: 'Madinah Region',
        cities: [
            { id: 'sa-c-madinah', nameAr: 'المدينة المنورة', nameEn: 'Madinah' },
            { id: 'sa-c-yanbu', nameAr: 'ينبع', nameEn: 'Yanbu' },
        ],
    },
];
exports.UAE_EMIRATES = [
    {
        id: 'ae-dubai',
        countryCode: 'AE',
        code: 'DXB',
        nameAr: 'إمارة دبي',
        nameEn: 'Dubai',
        cities: [
            { id: 'ae-c-dubai', nameAr: 'دبي', nameEn: 'Dubai' },
            { id: 'ae-c-deira', nameAr: 'ديرة', nameEn: 'Deira' },
            { id: 'ae-c-jumeirah', nameAr: 'جميرا', nameEn: 'Jumeirah' },
        ],
    },
    {
        id: 'ae-abu-dhabi',
        countryCode: 'AE',
        code: 'AUH',
        nameAr: 'إمارة أبوظبي',
        nameEn: 'Abu Dhabi',
        cities: [
            { id: 'ae-c-auh', nameAr: 'أبوظبي', nameEn: 'Abu Dhabi' },
            { id: 'ae-c-alain', nameAr: 'العين', nameEn: 'Al Ain' },
        ],
    },
    {
        id: 'ae-sharjah',
        countryCode: 'AE',
        code: 'SHJ',
        nameAr: 'إمارة الشارقة',
        nameEn: 'Sharjah',
        cities: [{ id: 'ae-c-shj', nameAr: 'الشارقة', nameEn: 'Sharjah' }],
    },
];
function normalizeSaudiPhone(raw) {
    if (!raw)
        return null;
    const digits = raw.replace(/\D/g, '');
    if (digits.startsWith('9665') && digits.length === 12) {
        return `+${digits}`;
    }
    if (digits.startsWith('05') && digits.length === 10) {
        return `+966${digits.slice(1)}`;
    }
    if (digits.startsWith('5') && digits.length === 9) {
        return `+966${digits}`;
    }
    return null;
}
function normalizeUaePhone(raw) {
    if (!raw)
        return null;
    const digits = raw.replace(/\D/g, '');
    if (digits.startsWith('9715') && digits.length === 12) {
        return `+${digits}`;
    }
    if (digits.startsWith('05') && digits.length === 10) {
        return `+971${digits.slice(1)}`;
    }
    if (digits.startsWith('5') && digits.length === 9) {
        return `+971${digits}`;
    }
    return null;
}
//# sourceMappingURL=index.js.map