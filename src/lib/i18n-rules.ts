import { useI18n } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/locale-store";

/** Testi della sezione "Filtri e regole" in 10 lingue. */
type K =
  | "title" | "intro" | "new" | "name" | "from" | "to" | "subject" | "body" | "attach" | "action" | "folder"
  | "choose" | "noFolders" | "markRead" | "star" | "neverSpam" | "applyExisting" | "save" | "cancel"
  | "empty" | "needCond" | "needFolder" | "saved" | "appliedN" | "confirmDel" | "toggle" | "edit" | "del"
  | "aArchive" | "aTrash" | "aFolder" | "aNone" | "dFrom" | "dTo" | "dSubject" | "dBody" | "dAttach" | "dFolder";

type D = Record<K, string>;

const it: D = {
  title: "Filtri e regole",
  intro: 'Le email in arrivo che corrispondono a tutte le condizioni vengono spostate subito, in automatico. Più parole separate da virgola valgono come "una qualsiasi".',
  new: "Nuovo filtro", name: "Nome (facoltativo)", from: "Da (mittente contiene)", to: "A (destinatario contiene)",
  subject: "Oggetto contiene", body: "Testo contiene", attach: "Ha allegati", action: "Azione", folder: "Cartella",
  choose: "Scegli…", noFolders: "Crea prima una cartella nella Posta.", markRead: "Segna come letta", star: "Aggiungi stella",
  neverSpam: "Non inviare mai a Spam", applyExisting: "Applica anche alle email già ricevute", save: "Salva filtro", cancel: "Annulla",
  empty: "Nessun filtro creato.", needCond: "Inserisci almeno una condizione.", needFolder: "Scegli la cartella di destinazione.",
  saved: "Filtro salvato.", appliedN: "Applicato a {n} email esistenti.", confirmDel: "Eliminare questo filtro?",
  toggle: "Attiva filtro", edit: "Modifica", del: "Elimina",
  aArchive: "Archivia", aTrash: "Sposta nel Cestino", aFolder: "Sposta in cartella", aNone: "Lascia in Posta in arrivo",
  dFrom: "Da", dTo: "A", dSubject: "Oggetto", dBody: "Testo", dAttach: "con allegati", dFolder: "Cartella",
};
const en: D = {
  title: "Filters and rules",
  intro: 'Incoming emails matching all conditions are moved instantly and automatically. Several words separated by commas mean "any of them".',
  new: "New filter", name: "Name (optional)", from: "From (sender contains)", to: "To (recipient contains)",
  subject: "Subject contains", body: "Text contains", attach: "Has attachments", action: "Action", folder: "Folder",
  choose: "Choose…", noFolders: "Create a folder in Mail first.", markRead: "Mark as read", star: "Add star",
  neverSpam: "Never send to Spam", applyExisting: "Also apply to emails already received", save: "Save filter", cancel: "Cancel",
  empty: "No filters yet.", needCond: "Enter at least one condition.", needFolder: "Choose the destination folder.",
  saved: "Filter saved.", appliedN: "Applied to {n} existing emails.", confirmDel: "Delete this filter?",
  toggle: "Enable filter", edit: "Edit", del: "Delete",
  aArchive: "Archive", aTrash: "Move to Trash", aFolder: "Move to folder", aNone: "Keep in Inbox",
  dFrom: "From", dTo: "To", dSubject: "Subject", dBody: "Text", dAttach: "with attachments", dFolder: "Folder",
};
const es: D = {
  title: "Filtros y reglas",
  intro: 'Los emails entrantes que cumplen todas las condiciones se mueven al instante, automáticamente. Varias palabras separadas por comas significan "cualquiera".',
  new: "Nuevo filtro", name: "Nombre (opcional)", from: "De (remitente contiene)", to: "Para (destinatario contiene)",
  subject: "Asunto contiene", body: "Texto contiene", attach: "Tiene adjuntos", action: "Acción", folder: "Carpeta",
  choose: "Elegir…", noFolders: "Primero crea una carpeta en el Correo.", markRead: "Marcar como leído", star: "Añadir estrella",
  neverSpam: "No enviar nunca a Spam", applyExisting: "Aplicar también a los emails ya recibidos", save: "Guardar filtro", cancel: "Cancelar",
  empty: "Aún no hay filtros.", needCond: "Introduce al menos una condición.", needFolder: "Elige la carpeta de destino.",
  saved: "Filtro guardado.", appliedN: "Aplicado a {n} emails existentes.", confirmDel: "¿Eliminar este filtro?",
  toggle: "Activar filtro", edit: "Editar", del: "Eliminar",
  aArchive: "Archivar", aTrash: "Mover a la Papelera", aFolder: "Mover a carpeta", aNone: "Dejar en Recibidos",
  dFrom: "De", dTo: "Para", dSubject: "Asunto", dBody: "Texto", dAttach: "con adjuntos", dFolder: "Carpeta",
};
const fr: D = {
  title: "Filtres et règles",
  intro: 'Les emails entrants qui remplissent toutes les conditions sont déplacés immédiatement et automatiquement. Plusieurs mots séparés par des virgules signifient « l’un d’eux ».',
  new: "Nouveau filtre", name: "Nom (facultatif)", from: "De (l’expéditeur contient)", to: "À (le destinataire contient)",
  subject: "L’objet contient", body: "Le texte contient", attach: "Contient des pièces jointes", action: "Action", folder: "Dossier",
  choose: "Choisir…", noFolders: "Créez d’abord un dossier dans la Messagerie.", markRead: "Marquer comme lu", star: "Ajouter une étoile",
  neverSpam: "Ne jamais envoyer en Spam", applyExisting: "Appliquer aussi aux emails déjà reçus", save: "Enregistrer le filtre", cancel: "Annuler",
  empty: "Aucun filtre pour l’instant.", needCond: "Saisissez au moins une condition.", needFolder: "Choisissez le dossier de destination.",
  saved: "Filtre enregistré.", appliedN: "Appliqué à {n} emails existants.", confirmDel: "Supprimer ce filtre ?",
  toggle: "Activer le filtre", edit: "Modifier", del: "Supprimer",
  aArchive: "Archiver", aTrash: "Mettre à la Corbeille", aFolder: "Déplacer dans un dossier", aNone: "Laisser dans la boîte de réception",
  dFrom: "De", dTo: "À", dSubject: "Objet", dBody: "Texte", dAttach: "avec pièces jointes", dFolder: "Dossier",
};
const de: D = {
  title: "Filter und Regeln",
  intro: 'Eingehende Emails, die alle Bedingungen erfüllen, werden sofort automatisch verschoben. Mehrere durch Kommas getrennte Wörter bedeuten „eines davon“.',
  new: "Neuer Filter", name: "Name (optional)", from: "Von (Absender enthält)", to: "An (Empfänger enthält)",
  subject: "Betreff enthält", body: "Text enthält", attach: "Hat Anhänge", action: "Aktion", folder: "Ordner",
  choose: "Auswählen…", noFolders: "Erstelle zuerst einen Ordner in der Post.", markRead: "Als gelesen markieren", star: "Stern hinzufügen",
  neverSpam: "Nie als Spam einstufen", applyExisting: "Auch auf bereits empfangene Emails anwenden", save: "Filter speichern", cancel: "Abbrechen",
  empty: "Noch keine Filter.", needCond: "Gib mindestens eine Bedingung ein.", needFolder: "Wähle den Zielordner.",
  saved: "Filter gespeichert.", appliedN: "Auf {n} vorhandene Emails angewendet.", confirmDel: "Diesen Filter löschen?",
  toggle: "Filter aktivieren", edit: "Bearbeiten", del: "Löschen",
  aArchive: "Archivieren", aTrash: "In den Papierkorb", aFolder: "In Ordner verschieben", aNone: "Im Posteingang lassen",
  dFrom: "Von", dTo: "An", dSubject: "Betreff", dBody: "Text", dAttach: "mit Anhängen", dFolder: "Ordner",
};
const pt: D = {
  title: "Filtros e regras",
  intro: 'Os emails recebidos que cumprem todas as condições são movidos de imediato, automaticamente. Várias palavras separadas por vírgulas significam "qualquer uma".',
  new: "Novo filtro", name: "Nome (opcional)", from: "De (remetente contém)", to: "Para (destinatário contém)",
  subject: "Assunto contém", body: "Texto contém", attach: "Tem anexos", action: "Ação", folder: "Pasta",
  choose: "Escolher…", noFolders: "Crie primeiro uma pasta no Correio.", markRead: "Marcar como lido", star: "Adicionar estrela",
  neverSpam: "Nunca enviar para Spam", applyExisting: "Aplicar também aos emails já recebidos", save: "Guardar filtro", cancel: "Cancelar",
  empty: "Ainda não há filtros.", needCond: "Introduza pelo menos uma condição.", needFolder: "Escolha a pasta de destino.",
  saved: "Filtro guardado.", appliedN: "Aplicado a {n} emails existentes.", confirmDel: "Eliminar este filtro?",
  toggle: "Ativar filtro", edit: "Editar", del: "Eliminar",
  aArchive: "Arquivar", aTrash: "Mover para a Lixeira", aFolder: "Mover para pasta", aNone: "Manter na Caixa de entrada",
  dFrom: "De", dTo: "Para", dSubject: "Assunto", dBody: "Texto", dAttach: "com anexos", dFolder: "Pasta",
};
const ru: D = {
  title: "Фильтры и правила",
  intro: "Входящие письма, соответствующие всем условиям, сразу перемещаются автоматически. Несколько слов через запятую означают «любое из них».",
  new: "Новый фильтр", name: "Название (необязательно)", from: "От (отправитель содержит)", to: "Кому (получатель содержит)",
  subject: "Тема содержит", body: "Текст содержит", attach: "Есть вложения", action: "Действие", folder: "Папка",
  choose: "Выбрать…", noFolders: "Сначала создайте папку в Почте.", markRead: "Отметить как прочитанное", star: "Добавить звёздочку",
  neverSpam: "Никогда не отправлять в Спам", applyExisting: "Применить и к уже полученным письмам", save: "Сохранить фильтр", cancel: "Отмена",
  empty: "Фильтров пока нет.", needCond: "Укажите хотя бы одно условие.", needFolder: "Выберите папку назначения.",
  saved: "Фильтр сохранён.", appliedN: "Применено к {n} существующим письмам.", confirmDel: "Удалить этот фильтр?",
  toggle: "Включить фильтр", edit: "Изменить", del: "Удалить",
  aArchive: "Архивировать", aTrash: "Переместить в Корзину", aFolder: "Переместить в папку", aNone: "Оставить во Входящих",
  dFrom: "От", dTo: "Кому", dSubject: "Тема", dBody: "Текст", dAttach: "с вложениями", dFolder: "Папка",
};
const zh: D = {
  title: "过滤器和规则",
  intro: "符合所有条件的来信会被立即自动移动。用逗号分隔的多个词表示“其中任意一个”。",
  new: "新建过滤器", name: "名称（可选）", from: "发件人包含", to: "收件人包含",
  subject: "主题包含", body: "正文包含", attach: "有附件", action: "操作", folder: "文件夹",
  choose: "选择…", noFolders: "请先在邮箱中创建文件夹。", markRead: "标记为已读", star: "添加星标",
  neverSpam: "永不归入垃圾邮件", applyExisting: "同时应用于已收到的邮件", save: "保存过滤器", cancel: "取消",
  empty: "暂无过滤器。", needCond: "请至少填写一个条件。", needFolder: "请选择目标文件夹。",
  saved: "过滤器已保存。", appliedN: "已应用于 {n} 封现有邮件。", confirmDel: "删除此过滤器？",
  toggle: "启用过滤器", edit: "编辑", del: "删除",
  aArchive: "归档", aTrash: "移至回收站", aFolder: "移至文件夹", aNone: "保留在收件箱",
  dFrom: "发件人", dTo: "收件人", dSubject: "主题", dBody: "正文", dAttach: "含附件", dFolder: "文件夹",
};
const hi: D = {
  title: "फ़िल्टर और नियम",
  intro: "सभी शर्तों से मेल खाने वाले आने वाले ईमेल तुरंत अपने आप हटा दिए जाते हैं। अल्पविराम से अलग किए गए कई शब्दों का अर्थ है “इनमें से कोई भी”।",
  new: "नया फ़िल्टर", name: "नाम (वैकल्पिक)", from: "प्रेषक में शामिल है", to: "प्राप्तकर्ता में शामिल है",
  subject: "विषय में शामिल है", body: "पाठ में शामिल है", attach: "अटैचमेंट हैं", action: "कार्रवाई", folder: "फ़ोल्डर",
  choose: "चुनें…", noFolders: "पहले मेल में एक फ़ोल्डर बनाएँ।", markRead: "पढ़ा हुआ चिह्नित करें", star: "तारा जोड़ें",
  neverSpam: "कभी स्पैम में न भेजें", applyExisting: "पहले से प्राप्त ईमेल पर भी लागू करें", save: "फ़िल्टर सहेजें", cancel: "रद्द करें",
  empty: "अभी कोई फ़िल्टर नहीं।", needCond: "कम से कम एक शर्त दर्ज करें।", needFolder: "गंतव्य फ़ोल्डर चुनें।",
  saved: "फ़िल्टर सहेजा गया।", appliedN: "{n} मौजूदा ईमेल पर लागू किया गया।", confirmDel: "यह फ़िल्टर हटाएँ?",
  toggle: "फ़िल्टर चालू करें", edit: "संपादित करें", del: "हटाएँ",
  aArchive: "संग्रहित करें", aTrash: "ट्रैश में भेजें", aFolder: "फ़ोल्डर में भेजें", aNone: "इनबॉक्स में रखें",
  dFrom: "प्रेषक", dTo: "प्राप्तकर्ता", dSubject: "विषय", dBody: "पाठ", dAttach: "अटैचमेंट सहित", dFolder: "फ़ोल्डर",
};
const bn: D = {
  title: "ফিল্টার ও নিয়ম",
  intro: "সব শর্ত মেলে এমন আগত ইমেল সঙ্গে সঙ্গে স্বয়ংক্রিয়ভাবে সরানো হয়। কমা দিয়ে আলাদা করা একাধিক শব্দের অর্থ “যেকোনো একটি”।",
  new: "নতুন ফিল্টার", name: "নাম (ঐচ্ছিক)", from: "প্রেরকে আছে", to: "প্রাপকে আছে",
  subject: "বিষয়ে আছে", body: "লেখায় আছে", attach: "সংযুক্তি আছে", action: "কাজ", folder: "ফোল্ডার",
  choose: "বেছে নিন…", noFolders: "আগে মেইলে একটি ফোল্ডার তৈরি করুন।", markRead: "পড়া হিসেবে চিহ্নিত করুন", star: "তারা যোগ করুন",
  neverSpam: "কখনো স্প্যামে পাঠাবেন না", applyExisting: "আগে পাওয়া ইমেলেও প্রয়োগ করুন", save: "ফিল্টার সংরক্ষণ", cancel: "বাতিল",
  empty: "এখনও কোনো ফিল্টার নেই।", needCond: "অন্তত একটি শর্ত দিন।", needFolder: "গন্তব্য ফোল্ডার বেছে নিন।",
  saved: "ফিল্টার সংরক্ষিত।", appliedN: "{n}টি বিদ্যমান ইমেলে প্রয়োগ হয়েছে।", confirmDel: "এই ফিল্টার মুছবেন?",
  toggle: "ফিল্টার চালু করুন", edit: "সম্পাদনা", del: "মুছুন",
  aArchive: "আর্কাইভ", aTrash: "ট্র্যাশে সরান", aFolder: "ফোল্ডারে সরান", aNone: "ইনবক্সে রাখুন",
  dFrom: "প্রেরক", dTo: "প্রাপক", dSubject: "বিষয়", dBody: "লেখা", dAttach: "সংযুক্তিসহ", dFolder: "ফোল্ডার",
};

const DICTS: Record<string, D> = { it, en, "en-US": en, es, fr, de, pt, ru, zh, hi, bn };

/** Testi inglesi: base per le lingue caricate su richiesta. */
export const RULES_BASE = en;

export function useRulesText() {
  const { lang } = useI18n();
  const d = DICTS[lang] ?? (getLocale(lang)?.rules as D | undefined) ?? en;
  return (key: K, vars?: Record<string, string | number>) =>
    d[key].replace(/\{(\w+)\}/g, (_, v: string) => String(vars?.[v] ?? ""));
}
