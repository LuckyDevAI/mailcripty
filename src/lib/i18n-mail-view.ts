import { useI18n } from '@/lib/i18n';
import { getLocale } from '@/lib/i18n/locale-store';

const it = {
  download: 'Scarica immagini', html: 'HTML', text: 'Solo testo', always: 'Scarica sempre immagini da questo mittente',
  once: 'Mostra immagini', block: 'Non scaricare più immagini da questo mittente',
  blocked: 'Immagini esterne bloccate', allowed: 'Immagini consentite per questo mittente',
  saved: 'Scelta salvata', error: 'Scelta non salvata. Riprova.', loading: 'Caricamento HTML…',
  unavailable: 'HTML originale non disponibile', frame: 'Contenuto HTML dell’email',
  privacy: 'Scaricare immagini può comunicare al mittente che hai aperto l’email.',
};
type Dict = Record<keyof typeof it, string>;
const en: Dict = { download: 'Download images', html: 'HTML', text: 'Plain text', always: 'Always download images from this sender', once: 'Show images', block: 'Stop downloading images from this sender', blocked: 'External images blocked', allowed: 'Images allowed for this sender', saved: 'Preference saved', error: 'Preference not saved. Try again.', loading: 'Loading HTML…', unavailable: 'Original HTML unavailable', frame: 'Email HTML content', privacy: 'Downloading images may tell the sender that you opened the email.' };
const dictionaries: Record<string, Dict> = {
  it, en, 'en-US': en,
  es: { download: 'Descargar imágenes', html: 'HTML', text: 'Solo texto', always: 'Descargar siempre imágenes de este remitente', once: 'Mostrar imágenes', block: 'Dejar de descargar imágenes de este remitente', blocked: 'Imágenes externas bloqueadas', allowed: 'Imágenes permitidas para este remitente', saved: 'Preferencia guardada', error: 'Preferencia no guardada. Inténtalo de nuevo.', loading: 'Cargando HTML…', unavailable: 'HTML original no disponible', frame: 'Contenido HTML del email', privacy: 'Descargar imágenes puede indicar al remitente que has abierto el email.' },
  fr: { download: 'Télécharger les images', html: 'HTML', text: 'Texte seul', always: 'Toujours télécharger les images de cet expéditeur', once: 'Afficher les images', block: 'Ne plus télécharger les images de cet expéditeur', blocked: 'Images externes bloquées', allowed: 'Images autorisées pour cet expéditeur', saved: 'Choix enregistré', error: 'Choix non enregistré. Réessayez.', loading: 'Chargement HTML…', unavailable: 'HTML original indisponible', frame: 'Contenu HTML de l’email', privacy: 'Télécharger les images peut indiquer à l’expéditeur que vous avez ouvert l’email.' },
  de: { download: 'Bilder herunterladen', html: 'HTML', text: 'Nur Text', always: 'Bilder dieses Absenders immer herunterladen', once: 'Bilder anzeigen', block: 'Bilder dieses Absenders nicht mehr herunterladen', blocked: 'Externe Bilder blockiert', allowed: 'Bilder für diesen Absender erlaubt', saved: 'Auswahl gespeichert', error: 'Auswahl nicht gespeichert. Erneut versuchen.', loading: 'HTML wird geladen…', unavailable: 'Original-HTML nicht verfügbar', frame: 'HTML-Inhalt der Email', privacy: 'Das Laden von Bildern kann dem Absender zeigen, dass du die Email geöffnet hast.' },
  pt: { download: 'Baixar imagens', html: 'HTML', text: 'Só texto', always: 'Baixar sempre imagens deste remetente', once: 'Mostrar imagens', block: 'Parar de baixar imagens deste remetente', blocked: 'Imagens externas bloqueadas', allowed: 'Imagens permitidas para este remetente', saved: 'Preferência salva', error: 'Preferência não salva. Tente novamente.', loading: 'Carregando HTML…', unavailable: 'HTML original indisponível', frame: 'Conteúdo HTML do email', privacy: 'Baixar imagens pode informar ao remetente que você abriu o email.' },
  ru: { download: 'Загружать изображения', html: 'HTML', text: 'Только текст', always: 'Всегда загружать изображения этого отправителя', once: 'Показать изображения', block: 'Больше не загружать изображения этого отправителя', blocked: 'Внешние изображения заблокированы', allowed: 'Изображения этого отправителя разрешены', saved: 'Выбор сохранён', error: 'Выбор не сохранён. Повторите.', loading: 'Загрузка HTML…', unavailable: 'Исходный HTML недоступен', frame: 'HTML-содержимое письма', privacy: 'Загрузка изображений может сообщить отправителю, что вы открыли письмо.' },
  zh: { download: '下载图片', html: 'HTML', text: '纯文本', always: '始终下载此发件人的图片', once: '显示图片', block: '不再下载此发件人的图片', blocked: '外部图片已阻止', allowed: '已允许此发件人的图片', saved: '选择已保存', error: '选择未保存。请重试。', loading: '正在加载 HTML…', unavailable: '原始 HTML 不可用', frame: '邮件 HTML 内容', privacy: '下载图片可能会让发件人知道你已打开邮件。' },
  hi: { download: 'तस्वीरें डाउनलोड करें', html: 'HTML', text: 'केवल पाठ', always: 'इस प्रेषक की तस्वीरें हमेशा डाउनलोड करें', once: 'तस्वीरें दिखाएँ', block: 'इस प्रेषक की तस्वीरें डाउनलोड करना बंद करें', blocked: 'बाहरी तस्वीरें अवरुद्ध हैं', allowed: 'इस प्रेषक की तस्वीरों की अनुमति है', saved: 'चयन सहेजा गया', error: 'चयन नहीं सहेजा गया। फिर कोशिश करें।', loading: 'HTML लोड हो रहा है…', unavailable: 'मूल HTML उपलब्ध नहीं है', frame: 'ईमेल की HTML सामग्री', privacy: 'तस्वीरें डाउनलोड करने से प्रेषक को पता चल सकता है कि आपने ईमेल खोला है।' },
  bn: { download: 'ছবি ডাউনলোড করুন', html: 'HTML', text: 'শুধু লেখা', always: 'এই প্রেরকের ছবি সবসময় ডাউনলোড করুন', once: 'ছবি দেখান', block: 'এই প্রেরকের ছবি ডাউনলোড বন্ধ করুন', blocked: 'বাইরের ছবি অবরুদ্ধ', allowed: 'এই প্রেরকের ছবি অনুমোদিত', saved: 'পছন্দ সংরক্ষিত', error: 'পছন্দ সংরক্ষিত হয়নি। আবার চেষ্টা করুন।', loading: 'HTML লোড হচ্ছে…', unavailable: 'মূল HTML পাওয়া যাচ্ছে না', frame: 'ইমেলের HTML বিষয়বস্তু', privacy: 'ছবি ডাউনলোড করলে প্রেরক জানতে পারেন যে আপনি ইমেল খুলেছেন।' },
};
export const MAIL_VIEW_BASE = en;
export function useMailViewText(): Dict {
  const { lang } = useI18n();
  const dict = dictionaries[lang];
  if (dict) return dict;
  const locale = getLocale(lang)?.mailView as Partial<Dict> | undefined;
  if (!locale) return en;
  // Le lingue senza la nuova voce usano la loro «Mostra immagini» già tradotta.
  return { ...en, ...locale, download: locale.download ?? locale.once ?? en.download };
}
