/**
 * Titoli delle sezioni della dashboard (/dashboard).
 *
 * Servono tradotti perché l'elenco delle sezioni viene ordinato
 * alfabeticamente con la collazione della lingua scelta dall'utente
 * (Intl.Collator), quindi l'ordine cambia da lingua a lingua.
 */

type Dict = Record<string, string>;

/** Chiavi presenti, nell'ordine con cui compaiono a codice. */
export const DASH_KEYS = [
  "dash.alias",
  "dash.master",
  "dash.invoices",
  "dash.export",
  "dash.spam",
  "dash.antispam",
  "dash.dsign",
  "dash.signature",
  "dash.address",
  "dash.import",
  "dash.plan",
  "dash.readingPane",
  "dash.autoReply",
  "dash.twoFa",
  "dash.trash",
] as const;

const en: Dict = {
  "dash.trash": "Trash",
  "dash.alias": "Alias @mailcripty.com",
  "dash.master": "Change Master Password",
  "dash.invoices": "Invoices",
  "dash.export": "Export emails",
  "dash.spam": "Spam filter",
  "dash.antispam": "Anti-spam A.I. filter",
  "dash.dsign": "Digital signature",
  "dash.signature": "Personal signature",
  "dash.address": "Main address",
  "dash.import": "Import emails",
  "dash.plan": "Plan and storage",
  "dash.readingPane": "Reading pane",
  "dash.autoReply": "Auto-reply",
  "dash.twoFa": "Two-step verification (2FA)",
  "dash.aliasCount": "{used}/{max} alias · {total}/{totalMax} addresses total",
  "dash.font": "Font",
  "dash.language": "Language",
  "dash.mouseTips": "Mouse Tips",
  "dash.themes": "Themes",

};

const it: Dict = {
  "dash.trash": "Cestino",
  "dash.alias": "Alias @mailcripty.com",
  "dash.master": "Cambia Master Password",
  "dash.invoices": "Fatture",
  "dash.export": "Esporta email",
  "dash.spam": "Filtro antispam",
  "dash.antispam": "FILTRO ANTISPAM AI",
  "dash.dsign": "Firma digitale",
  "dash.signature": "Firma personale",
  "dash.address": "Indirizzo principale",
  "dash.import": "Importa emails",
  "dash.plan": "Piano e spazio",
  "dash.readingPane": "Riquadro di lettura",
  "dash.autoReply": "Risposta automatica",
  "dash.twoFa": "Verifica in due passaggi (2FA)",
  "dash.aliasCount": "{used}/{max} alias · {total}/{totalMax} indirizzi totali",
  "dash.font": "Carattere",
  "dash.language": "Lingua",
  "dash.mouseTips": "Mouse Tips",
  "dash.themes": "Temi",

};

const es: Dict = {
  "dash.trash": "Papelera",
  "dash.alias": "Alias @mailcripty.com",
  "dash.master": "Cambiar Master Password",
  "dash.invoices": "Facturas",
  "dash.export": "Exportar emails",
  "dash.spam": "Filtro antispam",
  "dash.antispam": "Filtro antispam I.A.",
  "dash.dsign": "Firma digital",
  "dash.signature": "Firma personal",
  "dash.address": "Dirección principal",
  "dash.import": "Importar emails",
  "dash.plan": "Plan y espacio",
  "dash.readingPane": "Panel de lectura",
  "dash.autoReply": "Respuesta automática",
  "dash.twoFa": "Verificación en dos pasos (2FA)",
  "dash.aliasCount": "{used}/{max} alias · {total}/{totalMax} direcciones en total",
  "dash.font": "Fuente",
  "dash.language": "Idioma",
  "dash.mouseTips": "Consejos del ratón",
  "dash.themes": "Temas",

};

const fr: Dict = {
  "dash.trash": "Corbeille",
  "dash.alias": "Alias @mailcripty.com",
  "dash.master": "Changer le Master Password",
  "dash.invoices": "Factures",
  "dash.export": "Exporter les emails",
  "dash.spam": "Filtre antispam",
  "dash.antispam": "Filtre antispam I.A.",
  "dash.dsign": "Signature numérique",
  "dash.signature": "Signature personnelle",
  "dash.address": "Adresse principale",
  "dash.import": "Importer des emails",
  "dash.plan": "Forfait et espace",
  "dash.readingPane": "Volet de lecture",
  "dash.autoReply": "Réponse automatique",
  "dash.twoFa": "Vérification en deux étapes (2FA)",
  "dash.aliasCount": "{used}/{max} alias · {total}/{totalMax} adresses au total",
  "dash.font": "Police",
  "dash.language": "Langue",
  "dash.mouseTips": "Infobulles",
  "dash.themes": "Thèmes",

};

const de: Dict = {
  "dash.trash": "Papierkorb",
  "dash.alias": "Alias @mailcripty.com",
  "dash.master": "Master Password ändern",
  "dash.invoices": "Rechnungen",
  "dash.export": "E-Mails exportieren",
  "dash.spam": "Spamfilter",
  "dash.antispam": "Anti-Spam-KI-Filter",
  "dash.dsign": "Digitale Unterschrift",
  "dash.signature": "Persönliche Signatur",
  "dash.address": "Hauptadresse",
  "dash.import": "E-Mails importieren",
  "dash.plan": "Tarif und Speicher",
  "dash.readingPane": "Lesebereich",
  "dash.autoReply": "Automatische Antwort",
  "dash.twoFa": "Zweistufige Verifizierung (2FA)",
  "dash.aliasCount": "{used}/{max} Alias · {total}/{totalMax} Adressen gesamt",
  "dash.font": "Schriftart",
  "dash.language": "Sprache",
  "dash.mouseTips": "Maus-Tipps",
  "dash.themes": "Designs",

};

const pt: Dict = {
  "dash.trash": "Lixeira",
  "dash.alias": "Alias @mailcripty.com",
  "dash.master": "Alterar Master Password",
  "dash.invoices": "Faturas",
  "dash.export": "Exportar emails",
  "dash.spam": "Filtro antispam",
  "dash.antispam": "Filtro antispam I.A.",
  "dash.dsign": "Assinatura digital",
  "dash.signature": "Assinatura pessoal",
  "dash.address": "Endereço principal",
  "dash.import": "Importar emails",
  "dash.plan": "Plano e espaço",
  "dash.readingPane": "Painel de leitura",
  "dash.autoReply": "Resposta automática",
  "dash.twoFa": "Verificação em duas etapas (2FA)",
  "dash.aliasCount": "{used}/{max} alias · {total}/{totalMax} endereços no total",
  "dash.font": "Fonte",
  "dash.language": "Idioma",
  "dash.mouseTips": "Dicas do mouse",
  "dash.themes": "Temas",

};

const ru: Dict = {
  "dash.trash": "Корзина",
  "dash.alias": "Псевдонимы @mailcripty.com",
  "dash.master": "Изменить Master Password",
  "dash.invoices": "Счета",
  "dash.export": "Экспорт писем",
  "dash.spam": "Антиспам-фильтр",
  "dash.antispam": "Антиспам-фильтр ИИ",
  "dash.dsign": "Цифровая подпись",
  "dash.signature": "Личная подпись",
  "dash.address": "Основной адрес",
  "dash.import": "Импорт писем",
  "dash.plan": "Тариф и место",
  "dash.readingPane": "Панель чтения",
  "dash.autoReply": "Автоответ",
  "dash.twoFa": "Двухэтапная проверка (2FA)",
  "dash.aliasCount": "{used}/{max} псевдонимов · {total}/{totalMax} адресов всего",
  "dash.font": "Шрифт",
  "dash.language": "Язык",
  "dash.mouseTips": "Подсказки",
  "dash.themes": "Темы",

};

const zh: Dict = {
  "dash.trash": "回收站",
  "dash.alias": "别名 @mailcripty.com",
  "dash.master": "更改主密码",
  "dash.invoices": "发票",
  "dash.export": "导出邮件",
  "dash.spam": "反垃圾邮件过滤器",
  "dash.antispam": "反垃圾过滤 A.I.",
  "dash.dsign": "数字签名",
  "dash.signature": "个人签名",
  "dash.address": "主地址",
  "dash.import": "导入邮件",
  "dash.plan": "套餐与空间",
  "dash.readingPane": "阅读窗格",
  "dash.autoReply": "自动回复",
  "dash.twoFa": "两步验证 (2FA)",
  "dash.aliasCount": "{used}/{max} 个别名 · 共 {total}/{totalMax} 个地址",
  "dash.font": "字体",
  "dash.language": "语言",
  "dash.mouseTips": "鼠标提示",
  "dash.themes": "主题",

};

const hi: Dict = {
  "dash.trash": "ट्रैश",
  "dash.alias": "एलिय़स @mailcripty.com",
  "dash.master": "मاس্টर पासवर्ड बदलें",
  "dash.invoices": "बिल",
  "dash.export": "ईमेल निर्यात करें",
  "dash.spam": "स्पैम फ़िल्टर",
  "dash.antispam": "एआई एंटी-स्पैम फ़िल्टर",
  "dash.dsign": "डिजिटल हस्ताक्षर",
  "dash.signature": "व्यक्तिगत हस्ताक्षर",
  "dash.address": "मुख्य पता",
  "dash.import": "ईमेल आयात करें",
  "dash.plan": "प्लान और स्थान",
  "dash.readingPane": "पठन पैनल",
  "dash.autoReply": "स्वतः उत्तर",
  "dash.twoFa": "दो चरणों का सत्यापन (2FA)",
  "dash.aliasCount": "{used}/{max} एलिय़स · कुल {total}/{totalMax} पतें",
  "dash.font": "फ़ॉन्ट",
  "dash.language": "भाषा",
  "dash.mouseTips": "माउस सुझाव",
  "dash.themes": "थीम",

};

const bn: Dict = {
  "dash.trash": "ট্র্যাশ",
  "dash.alias": "এলিয়াস @mailcripty.com",
  "dash.master": "মাস্টার পাসওয়ার্ড পরিবর্তন",
  "dash.invoices": "ইনভয়েস",
  "dash.export": "ইমেল এক্সপোর্ট",
  "dash.spam": "স্প্যাম ফিল্টার",
  "dash.antispam": "এআই অ্যান্টিস্প্যাম ফিল্টার",
  "dash.dsign": "ডিজিটাল স্বাক্ষর",
  "dash.signature": "ব্যক্তিগত স্বাক্ষর",
  "dash.address": "প্রধান ঠিকানা",
  "dash.import": "ইমেল ইমপোর্ট",
  "dash.plan": "প্ল্যান ও জায়গা",
  "dash.readingPane": "পড়া প্যানেল",
  "dash.autoReply": "স্বয়ংক্রিয় উত্তর",
  "dash.twoFa": "দুই ধাপের যাচাই (2FA)",
  "dash.aliasCount": "{used}/{max} এলিয়াস · মোট {total}/{totalMax} ঠিকানা",
  "dash.font": "ফন্ট",
  "dash.language": "ভাষা",
  "dash.mouseTips": "মাউস টিপস",
  "dash.themes": "থিম",

};

export const DASH_DICTS: Record<string, Dict> = {
  en,
  "en-US": en,
  it,
  es,
  fr,
  de,
  pt,
  ru,
  zh,
  hi,
  bn,
};
