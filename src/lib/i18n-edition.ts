import { startupText } from "@/lib/i18n-startup";

export const EDITION_DICTS: Record<string, Record<string, string>> = {
  it: { "edition.european": "Edizione europea", "edition.international": "Edizione internazionale", "edition.madeInEU": "Made in UE" },
  en: { "edition.european": "European edition", "edition.international": "International edition", "edition.madeInEU": "Made in EU" },
  "en-US": { "edition.european": "European edition", "edition.international": "International edition", "edition.madeInEU": "Made in EU" },
  de: { "edition.european": "Europäische Ausgabe", "edition.international": "Internationale Ausgabe", "edition.madeInEU": "Made in EU" },
  fr: { "edition.european": "Édition européenne", "edition.international": "Édition internationale", "edition.madeInEU": "Made in EU" },
  es: { "edition.european": "Edición europea", "edition.international": "Edición internacional", "edition.madeInEU": "Made in EU" },
  pt: { "edition.european": "Edição europeia", "edition.international": "Edição internacional", "edition.madeInEU": "Made in EU" },
  ru: { "edition.european": "Европейская версия", "edition.international": "Международная версия", "edition.madeInEU": "Made in EU" },
  zh: { "edition.european": "欧洲版", "edition.international": "国际版", "edition.madeInEU": "Made in EU" },
  hi: { "edition.european": "यूरोपीय संस्करण", "edition.international": "अंतरराष्ट्रीय संस्करण", "edition.madeInEU": "Made in EU" },
  bn: { "edition.european": "ইউরোপীয় সংস্করণ", "edition.international": "আন্তর্জাতিক সংস্করণ", "edition.madeInEU": "Made in EU" },
};
for (const [lang, dict] of Object.entries(EDITION_DICTS)) dict["dash.edition"] = startupText(lang, "edition");
