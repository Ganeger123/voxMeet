import i18next from 'i18next';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load translation files
const localesPath = path.join(__dirname, '../locales');

const loadTranslations = (lang) => {
    const filePath = path.join(localesPath, lang, 'translation.json');
    if (fs.existsSync(filePath)) {
        return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }
    return {};
};

// Initialize i18next
i18next.init({
    lng: 'ht', // Default language: Haitian Creole
    fallbackLng: 'en',
    supportedLngs: ['ht', 'en', 'fr', 'es'],
    resources: {
        ht: { translation: loadTranslations('ht') },
        en: { translation: loadTranslations('en') },
        fr: { translation: loadTranslations('fr') },
        es: { translation: loadTranslations('es') },
    },
    interpolation: {
        escapeValue: false,
    },
});

// Middleware to detect language from Accept-Language header
export const detectLanguage = (req, res, next) => {
    const acceptLanguage = req.headers['accept-language'];
    let lang = 'ht'; // Default to Haitian Creole

    if (acceptLanguage) {
        // Parse Accept-Language header (e.g., "en-US,en;q=0.9,fr;q=0.8")
        const languages = acceptLanguage.split(',').map(l => l.split(';')[0].trim().substring(0, 2));
        const supportedLang = languages.find(l => ['ht', 'en', 'fr', 'es'].includes(l));
        if (supportedLang) {
            lang = supportedLang;
        }
    }

    req.language = lang;
    req.t = (key, options) => i18next.t(key, { ...options, lng: lang });
    next();
};

export default i18next;
