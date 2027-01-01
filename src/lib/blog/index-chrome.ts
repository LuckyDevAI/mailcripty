import type { BlogLang } from "../blog-languages";

type IndexChrome = { title: string; description: string; readArticle: string };
const COPY: Record<BlogLang, IndexChrome> = {
  en: { title: "Encrypted email, privacy and data security", description: "Practical guides on encrypted email, privacy and data protection for professionals and companies.", readArticle: "Read the article" },
  it: { title: "Email cifrata, privacy e sicurezza dei dati", description: "Guide pratiche su email cifrata, privacy e protezione dei dati per professionisti e aziende.", readArticle: "Leggi l’articolo" },
  de: { title: "Verschlüsselte E-Mails, Datenschutz und Datensicherheit", description: "Praxisleitfäden zu verschlüsselten E-Mails, Datenschutz und Datensicherheit für Fachleute und Unternehmen.", readArticle: "Artikel lesen" },
  es: { title: "Correo cifrado, privacidad y seguridad de los datos", description: "Guías prácticas sobre correo cifrado, privacidad y protección de datos para profesionales y empresas.", readArticle: "Leer el artículo" },
  fr: { title: "E-mails chiffrés, confidentialité et sécurité des données", description: "Guides pratiques sur les e-mails chiffrés, la confidentialité et la protection des données pour les professionnels et les entreprises.", readArticle: "Lire l’article" },
  pt: { title: "Email encriptado, privacidade e segurança dos dados", description: "Guias práticos sobre email encriptado, privacidade e proteção de dados para profissionais e empresas.", readArticle: "Ler o artigo" },
  nl: { title: "Versleutelde e-mail, privacy en gegevensbeveiliging", description: "Praktische gidsen over versleutelde e-mail, privacy en gegevensbescherming voor professionals en bedrijven.", readArticle: "Lees het artikel" },
  pl: { title: "Szyfrowana poczta, prywatność i bezpieczeństwo danych", description: "Praktyczne poradniki o szyfrowanej poczcie, prywatności i ochronie danych dla specjalistów i firm.", readArticle: "Przeczytaj artykuł" },
  ru: { title: "Зашифрованная почта, конфиденциальность и безопасность данных", description: "Практические руководства по зашифрованной почте, конфиденциальности и защите данных для специалистов и компаний.", readArticle: "Читать статью" },
  uk: { title: "Зашифрована пошта, конфіденційність і безпека даних", description: "Практичні посібники із зашифрованої пошти, конфіденційності та захисту даних для фахівців і компаній.", readArticle: "Читати статтю" },
  tr: { title: "Şifreli e-posta, gizlilik ve veri güvenliği", description: "Profesyoneller ve şirketler için şifreli e-posta, gizlilik ve veri koruma hakkında pratik rehberler.", readArticle: "Makaleyi okuyun" },
  ar: { title: "البريد المشفر والخصوصية وأمن البيانات", description: "أدلة عملية حول البريد المشفر والخصوصية وحماية البيانات للمهنيين والشركات.", readArticle: "اقرأ المقال" },
  hi: { title: "एन्क्रिप्टेड ईमेल, गोपनीयता और डेटा सुरक्षा", description: "पेशेवरों और कंपनियों के लिए एन्क्रिप्टेड ईमेल, गोपनीयता और डेटा सुरक्षा पर व्यावहारिक मार्गदर्शिकाएँ।", readArticle: "लेख पढ़ें" },
  id: { title: "Email terenkripsi, privasi dan keamanan data", description: "Panduan praktis tentang email terenkripsi, privasi dan perlindungan data untuk profesional dan perusahaan.", readArticle: "Baca artikel" },
  ja: { title: "暗号化メール、プライバシー、データセキュリティ", description: "専門家と企業向けの暗号化メール、プライバシー、データ保護に関する実践ガイド。", readArticle: "記事を読む" },
  ko: { title: "암호화 이메일, 개인정보 보호 및 데이터 보안", description: "전문가와 기업을 위한 암호화 이메일, 개인정보 보호 및 데이터 보호 실무 가이드.", readArticle: "기사 읽기" },
  th: { title: "อีเมลที่เข้ารหัส ความเป็นส่วนตัว และความปลอดภัยของข้อมูล", description: "คู่มือปฏิบัติเกี่ยวกับอีเมลที่เข้ารหัส ความเป็นส่วนตัว และการปกป้องข้อมูลสำหรับผู้เชี่ยวชาญและบริษัท", readArticle: "อ่านบทความ" },
  vi: { title: "Email mã hóa, quyền riêng tư và bảo mật dữ liệu", description: "Hướng dẫn thực tiễn về email mã hóa, quyền riêng tư và bảo vệ dữ liệu cho chuyên gia và doanh nghiệp.", readArticle: "Đọc bài viết" },
  "zh-Hans": { title: "加密电子邮件、隐私与数据安全", description: "面向专业人士和企业的加密电子邮件、隐私与数据保护实用指南。", readArticle: "阅读文章" },
  "zh-Hant": { title: "加密電子郵件、隱私與資料安全", description: "面向專業人士和企業的加密電子郵件、隱私與資料保護實用指南。", readArticle: "閱讀文章" },
};
export function blogIndexChrome(lang: BlogLang): IndexChrome { return COPY[lang]; }
