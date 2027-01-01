const labels: Record<string, [string, string]> = {
  it: ['Traduci immagini', 'Più tempo'], en: ['Translate images', 'More time'],
  de: ['Bilder übersetzen', 'Mehr Zeit'], es: ['Traducir imágenes', 'Más tiempo'],
  fr: ['Traduire les images', 'Plus de temps'], pt: ['Traduzir imagens', 'Mais tempo'],
  nl: ['Afbeeldingen vertalen', 'Meer tijd'], pl: ['Tłumacz obrazy', 'Więcej czasu'],
  ru: ['Перевести изображения', 'Больше времени'], uk: ['Перекласти зображення', 'Більше часу'],
  tr: ['Görselleri çevir', 'Daha fazla zaman'], ar: ['ترجمة الصور', 'وقت أطول'],
  hi: ['चित्रों का अनुवाद करें', 'अधिक समय'], id: ['Terjemahkan gambar', 'Lebih lama'],
  ja: ['画像を翻訳', '時間がかかります'], ko: ['이미지 번역', '시간 추가'],
  th: ['แปลรูปภาพ', 'ใช้เวลามากขึ้น'], vi: ['Dịch hình ảnh', 'Mất thêm thời gian'],
  'zh-Hans': ['翻译图片', '需要更多时间'], 'zh-Hant': ['翻譯圖片', '需要更多時間'],
};
export function mailOcrCopy(lang: string) {
  const [label, more] = labels[lang] ?? labels['en']!;
  return lang === 'it' ? {
    label, more, heading: 'Testo nelle immagini', empty: 'Nessun testo riconoscibile.',
    unavailable: 'Immagine non leggibile: bloccata dal sito, non disponibile o troppo grande.',
    unsupported: 'Traduzione locale non disponibile per questa coppia di lingue.',
    none: 'Nessuna immagine leggibile disponibile. Le immagini esterne richiedono «Scarica immagini».',
    privacy: 'OCR locale. Primo download del motore e dei modelli; nessuna immagine inviata all’esterno. Premi Traduci per avviare.',
    reading: 'Leggo e traduco il testo nelle immagini…', error: 'Lettura delle immagini non riuscita. Riprova.',
    original: 'Testo riconosciuto', note: 'Riconoscimento automatico: verifica il testo con l’immagine originale. Massimo 10 immagini e 8 megapixel ciascuna; allegati fino a 3 MB. Valgono le lingue supportate dal traduttore locale.',
  } : {
    label, more, heading: 'Text in images', empty: 'No readable text found.',
    unavailable: 'Image unreadable: blocked by its site, unavailable or too large.',
    unsupported: 'Local translation is unavailable for this language pair.',
    none: 'No readable images available. External images require “Download images”.',
    privacy: 'Local OCR. Initial engine and model download; no images sent to external services. Press Translate to start.',
    reading: 'Reading and translating text in images…', error: 'Could not read images. Try again.',
    original: 'Recognized text', note: 'Automatic recognition: check against the original image. Up to 10 images and 8 megapixels each; attachments up to 3 MB. Local translator language support applies.',
  };
}