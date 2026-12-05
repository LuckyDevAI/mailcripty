import { getLocale } from "@/lib/i18n/locale-store";
// Testi della pagina /professionisti (studi legali, medici, professionisti) in 10 lingue.
export type ProText = {
  eyebrow: string;
  title: string;
  intro: string;
  badges: [string, string, string];
  homeLink: [string, string];
  footer: string;
  gdprT: string;
  otpT: string;
  otp: string[];
  pecT: string;
  pecIntro: string;
  pecHead: [string, string, string];
  pecRows: [string, string, string][];
  pecNote: string;
  domT: string;
  domD: string[];
  ctaT: string;
  ctaD: string;
  ctaPlans: string;
  ctaContact: string;
};

const it: ProText = {
  eyebrow: "Studi Professionali e Società",
  title: "Email cifrata e conforme GDPR per chi tratta dati sensibili",
  intro:
    "Avvocati, notai, medici, psicologi, commercialisti e consulenti del lavoro trattano ogni giorno dati particolari e giudiziari. MailCripty cifra messaggi e allegati sul tuo dispositivo: nessun server, nemmeno il nostro, può leggerli.",
  badges: ["Made in UE", "Server UE", "Cifratura end-to-end"],
  homeLink: ["Sei un Professionista o una Società?", "Scopri come restare conforme"],
  footer: "Studi Professionali e Società",
  gdprT: "Avviso GDPR (Art. 9, 10, 25 e 32)",
  otpT: "Link protetti con codice OTP: anche verso Gmail, Outlook e Libero",
  otp: [
    "Il tuo cliente o paziente non deve registrarsi: riceve nella sua casella normale un avviso con un link protetto.",
    "Per aprire il messaggio inserisce un codice monouso (OTP) inviato a parte. Testo e allegati restano cifrati fino a quel momento.",
    "Il link scade automaticamente dopo 30 giorni: referti, atti e pareri non restano esposti per sempre.",
    "Il contenuto non transita mai in chiaro sui server di posta del destinatario.",
  ],
  pecT: "MailCripty e PEC a confronto",
  pecIntro:
    "La PEC certifica invio e consegna, ma non cifra il contenuto end-to-end. Le due soluzioni rispondono a esigenze diverse e possono convivere.",
  pecHead: ["Caratteristica", "PEC", "MailCripty"],
  pecRows: [
    ["Valore legale di invio e consegna", "Sì", "No (usa la PEC quando serve)"],
    ["Cifratura end-to-end del contenuto", "No: il gestore può leggere testo e allegati", "Sì, AES-256-GCM sul dispositivo"],
    ["Destinatari senza casella dedicata", "Serve una PEC anche dal destinatario", "Qualsiasi indirizzo, con link OTP"],
    ["Invio all'estero", "Limitato all'Italia", "In tutto il mondo"],
    ["Scadenza automatica dei contenuti", "No", "Link protetti scadono dopo 30 giorni"],
  ],
  pecNote: "Consiglio pratico: PEC per le comunicazioni con valore legale, MailCripty per il contenuto riservato.",
  domT: "Usa il dominio del tuo studio",
  domD: [
    "Scrivi da un indirizzo come avvocato@studiorossi.it mantenendo la cifratura end-to-end.",
    "Colleghiamo il tuo dominio con pochi record DNS e puoi creare indirizzi per colleghi e collaboratori.",
    "Il dominio resta tuo: nessun vincolo, nessuna migrazione forzata.",
  ],
  ctaT: "Inizia oggi con la promozione del primo anno",
  ctaD: "Attiva il piano adatto al tuo studio. Per la configurazione del dominio ti aiutiamo noi.",
  ctaPlans: "Vedi i piani",
  ctaContact: "Contattaci",
};

const en: ProText = {
  eyebrow: "Law firms, doctors and professionals",
  title: "Encrypted, GDPR-compliant email for people who handle sensitive data",
  intro:
    "Lawyers, notaries, doctors, psychologists, accountants and HR consultants handle special-category and judicial data every day. MailCripty encrypts messages and attachments on your device: no server, not even ours, can read them.",
  badges: ["Made in EU", "EU servers", "End-to-end encryption"],
  homeLink: ["Are you a Professional or a Company?", "See how to stay compliant"],
  footer: "Law firms & doctors",
  gdprT: "GDPR notice (Art. 9, 10, 25 and 32)",
  otpT: "OTP-protected links: even to Gmail, Outlook and Yahoo",
  otp: [
    "Your client or patient doesn't need to sign up: they receive a notice with a protected link in their usual inbox.",
    "To open the message they enter a one-time code (OTP) sent separately. Text and attachments stay encrypted until then.",
    "The link expires automatically after 30 days: reports, deeds and opinions are not exposed forever.",
    "The content never travels in clear text through the recipient's mail servers.",
  ],
  pecT: "MailCripty vs certified email (PEC)",
  pecIntro:
    "Italian certified email (PEC) proves sending and delivery, but does not encrypt content end-to-end. The two solve different needs and can work together.",
  pecHead: ["Feature", "PEC", "MailCripty"],
  pecRows: [
    ["Legal proof of sending and delivery", "Yes", "No (use PEC when needed)"],
    ["End-to-end content encryption", "No: the provider can read text and attachments", "Yes, AES-256-GCM on your device"],
    ["Recipients without a dedicated mailbox", "Recipient also needs PEC", "Any address, via OTP link"],
    ["Sending abroad", "Limited to Italy", "Worldwide"],
    ["Automatic content expiry", "No", "Protected links expire after 30 days"],
  ],
  pecNote: "Practical tip: PEC for legally binding notices, MailCripty for confidential content.",
  domT: "Use your firm's domain",
  domD: [
    "Write from an address like lawyer@smithlaw.com while keeping end-to-end encryption.",
    "We connect your domain with a few DNS records and you can create addresses for colleagues and staff.",
    "The domain stays yours: no lock-in, no forced migration.",
  ],
  ctaT: "Start today with the first-year promotion",
  ctaD: "Activate the plan that fits your practice. We help you set up your domain.",
  ctaPlans: "See plans",
  ctaContact: "Contact us",
};

const es: ProText = {
  eyebrow: "Despachos, médicos y profesionales",
  title: "Email cifrado y conforme al RGPD para quien trata datos sensibles",
  intro:
    "Abogados, notarios, médicos, psicólogos, asesores fiscales y laborales tratan cada día datos de categorías especiales y judiciales. MailCripty cifra mensajes y adjuntos en tu dispositivo: ningún servidor, ni siquiera el nuestro, puede leerlos.",
  badges: ["Hecho en la UE", "Servidores UE", "Cifrado de extremo a extremo"],
  homeLink: ["¿Eres un Profesional o una Empresa?", "Descubre cómo cumplir"],
  footer: "Despachos y médicos",
  gdprT: "Aviso RGPD (Art. 9, 10, 25 y 32)",
  otpT: "Enlaces protegidos con código OTP: también a Gmail y Outlook",
  otp: [
    "Tu cliente o paciente no necesita registrarse: recibe en su buzón habitual un aviso con un enlace protegido.",
    "Para abrir el mensaje introduce un código de un solo uso (OTP) enviado aparte. Texto y adjuntos siguen cifrados hasta entonces.",
    "El enlace caduca automáticamente a los 30 días: informes, escrituras y dictámenes no quedan expuestos para siempre.",
    "El contenido nunca pasa en claro por los servidores de correo del destinatario.",
  ],
  pecT: "MailCripty frente al correo certificado (PEC)",
  pecIntro:
    "El correo certificado demuestra envío y entrega, pero no cifra el contenido de extremo a extremo. Responden a necesidades distintas y pueden convivir.",
  pecHead: ["Característica", "PEC", "MailCripty"],
  pecRows: [
    ["Valor legal de envío y entrega", "Sí", "No (usa PEC cuando haga falta)"],
    ["Cifrado de extremo a extremo", "No: el proveedor puede leer texto y adjuntos", "Sí, AES-256-GCM en el dispositivo"],
    ["Destinatarios sin buzón específico", "El destinatario también necesita PEC", "Cualquier dirección, con enlace OTP"],
    ["Envío al extranjero", "Limitado a Italia", "En todo el mundo"],
    ["Caducidad automática", "No", "Los enlaces caducan a los 30 días"],
  ],
  pecNote: "Consejo práctico: PEC para comunicaciones con valor legal, MailCripty para el contenido confidencial.",
  domT: "Usa el dominio de tu despacho",
  domD: [
    "Escribe desde una dirección como abogado@despachogarcia.es manteniendo el cifrado de extremo a extremo.",
    "Conectamos tu dominio con unos pocos registros DNS y puedes crear direcciones para colegas y colaboradores.",
    "El dominio sigue siendo tuyo: sin ataduras ni migraciones forzadas.",
  ],
  ctaT: "Empieza hoy con la promoción del primer año",
  ctaD: "Activa el plan adecuado para tu despacho. Te ayudamos a configurar el dominio.",
  ctaPlans: "Ver planes",
  ctaContact: "Contáctanos",
};

const fr: ProText = {
  eyebrow: "Cabinets d'avocats, médecins et professionnels",
  title: "Email chiffré et conforme au RGPD pour ceux qui traitent des données sensibles",
  intro:
    "Avocats, notaires, médecins, psychologues, experts-comptables et conseillers sociaux traitent chaque jour des données sensibles et judiciaires. MailCripty chiffre messages et pièces jointes sur votre appareil : aucun serveur, pas même le nôtre, ne peut les lire.",
  badges: ["Fabriqué dans l'UE", "Serveurs UE", "Chiffrement de bout en bout"],
  homeLink: ["Vous êtes un Professionnel ou une Entreprise ?", "Découvrez comment rester conforme"],
  footer: "Cabinets et médecins",
  gdprT: "Avis RGPD (Art. 9, 10, 25 et 32)",
  otpT: "Liens protégés par code OTP : même vers Gmail et Outlook",
  otp: [
    "Votre client ou patient n'a pas besoin de s'inscrire : il reçoit dans sa boîte habituelle un avis avec un lien protégé.",
    "Pour ouvrir le message, il saisit un code à usage unique (OTP) envoyé séparément. Texte et pièces jointes restent chiffrés jusque-là.",
    "Le lien expire automatiquement après 30 jours : comptes rendus, actes et avis ne restent pas exposés indéfiniment.",
    "Le contenu ne transite jamais en clair par les serveurs de messagerie du destinataire.",
  ],
  pecT: "MailCripty face au courrier certifié (PEC)",
  pecIntro:
    "Le courrier électronique certifié prouve l'envoi et la remise, mais ne chiffre pas le contenu de bout en bout. Les deux répondent à des besoins différents et peuvent coexister.",
  pecHead: ["Caractéristique", "PEC", "MailCripty"],
  pecRows: [
    ["Valeur légale d'envoi et de remise", "Oui", "Non (utilisez la PEC si nécessaire)"],
    ["Chiffrement de bout en bout", "Non : le fournisseur peut lire texte et pièces jointes", "Oui, AES-256-GCM sur l'appareil"],
    ["Destinataires sans boîte dédiée", "Le destinataire doit aussi avoir une PEC", "Toute adresse, via lien OTP"],
    ["Envoi à l'étranger", "Limité à l'Italie", "Dans le monde entier"],
    ["Expiration automatique", "Non", "Les liens expirent après 30 jours"],
  ],
  pecNote: "Conseil pratique : PEC pour les communications à valeur légale, MailCripty pour le contenu confidentiel.",
  domT: "Utilisez le domaine de votre cabinet",
  domD: [
    "Écrivez depuis une adresse comme avocat@cabinetmartin.fr tout en gardant le chiffrement de bout en bout.",
    "Nous connectons votre domaine avec quelques enregistrements DNS et vous créez des adresses pour vos collègues.",
    "Le domaine reste le vôtre : aucun verrouillage, aucune migration forcée.",
  ],
  ctaT: "Commencez aujourd'hui avec la promotion de la première année",
  ctaD: "Activez l'offre adaptée à votre cabinet. Nous vous aidons à configurer le domaine.",
  ctaPlans: "Voir les offres",
  ctaContact: "Nous contacter",
};

const de: ProText = {
  eyebrow: "Kanzleien, Ärzte und Freiberufler",
  title: "Verschlüsselte, DSGVO-konforme E-Mail für alle, die sensible Daten verarbeiten",
  intro:
    "Anwälte, Notare, Ärzte, Psychologen, Steuer- und Personalberater verarbeiten täglich besondere und strafrechtliche Daten. MailCripty verschlüsselt Nachrichten und Anhänge auf Ihrem Gerät: kein Server, nicht einmal unserer, kann sie lesen.",
  badges: ["Hergestellt in der EU", "EU-Server", "Ende-zu-Ende-Verschlüsselung"],
  homeLink: ["Sie sind Freiberufler oder Unternehmen?", "So bleiben Sie konform"],
  footer: "Kanzleien & Ärzte",
  gdprT: "DSGVO-Hinweis (Art. 9, 10, 25 und 32)",
  otpT: "OTP-geschützte Links: auch an Gmail und Outlook",
  otp: [
    "Ihr Mandant oder Patient muss sich nicht registrieren: Er erhält in seinem gewohnten Postfach einen Hinweis mit einem geschützten Link.",
    "Zum Öffnen gibt er einen separat gesendeten Einmalcode (OTP) ein. Text und Anhänge bleiben bis dahin verschlüsselt.",
    "Der Link läuft nach 30 Tagen automatisch ab: Befunde, Urkunden und Gutachten bleiben nicht dauerhaft zugänglich.",
    "Der Inhalt läuft nie im Klartext über die Mailserver des Empfängers.",
  ],
  pecT: "MailCripty im Vergleich zur zertifizierten E-Mail (PEC)",
  pecIntro:
    "Die zertifizierte E-Mail belegt Versand und Zustellung, verschlüsselt den Inhalt aber nicht Ende-zu-Ende. Beide erfüllen unterschiedliche Zwecke und lassen sich kombinieren.",
  pecHead: ["Merkmal", "PEC", "MailCripty"],
  pecRows: [
    ["Rechtlicher Nachweis von Versand und Zustellung", "Ja", "Nein (bei Bedarf PEC nutzen)"],
    ["Ende-zu-Ende-Verschlüsselung", "Nein: der Anbieter kann Text und Anhänge lesen", "Ja, AES-256-GCM auf dem Gerät"],
    ["Empfänger ohne spezielles Postfach", "Empfänger braucht ebenfalls PEC", "Jede Adresse, per OTP-Link"],
    ["Versand ins Ausland", "Auf Italien beschränkt", "Weltweit"],
    ["Automatischer Ablauf", "Nein", "Links laufen nach 30 Tagen ab"],
  ],
  pecNote: "Praxistipp: PEC für rechtsverbindliche Mitteilungen, MailCripty für vertrauliche Inhalte.",
  domT: "Nutzen Sie die Domain Ihrer Kanzlei",
  domD: [
    "Schreiben Sie von einer Adresse wie anwalt@kanzlei-mueller.de, mit Ende-zu-Ende-Verschlüsselung.",
    "Wir verbinden Ihre Domain mit wenigen DNS-Einträgen, und Sie legen Adressen für Kollegen an.",
    "Die Domain bleibt Ihre: keine Bindung, keine erzwungene Migration.",
  ],
  ctaT: "Starten Sie heute mit der Aktion für das erste Jahr",
  ctaD: "Aktivieren Sie den passenden Plan. Bei der Domain-Einrichtung helfen wir Ihnen.",
  ctaPlans: "Pläne ansehen",
  ctaContact: "Kontakt",
};

const pt: ProText = {
  eyebrow: "Escritórios de advocacia, médicos e profissionais",
  title: "Email cifrado e em conformidade com o RGPD para quem trata dados sensíveis",
  intro:
    "Advogados, notários, médicos, psicólogos, contabilistas e consultores tratam todos os dias dados de categorias especiais e judiciais. O MailCripty cifra mensagens e anexos no seu dispositivo: nenhum servidor, nem mesmo o nosso, consegue lê-los.",
  badges: ["Feito na UE", "Servidores UE", "Cifragem ponta a ponta"],
  homeLink: ["É um Profissional ou uma Empresa?", "Saiba como manter a conformidade"],
  footer: "Advogados e médicos",
  gdprT: "Aviso RGPD (Art. 9, 10, 25 e 32)",
  otpT: "Links protegidos por código OTP: também para Gmail e Outlook",
  otp: [
    "O seu cliente ou paciente não precisa de se registar: recebe na caixa habitual um aviso com um link protegido.",
    "Para abrir a mensagem introduz um código de uso único (OTP) enviado à parte. Texto e anexos permanecem cifrados até lá.",
    "O link expira automaticamente após 30 dias: relatórios, escrituras e pareceres não ficam expostos para sempre.",
    "O conteúdo nunca passa em claro pelos servidores de email do destinatário.",
  ],
  pecT: "MailCripty vs email certificado (PEC)",
  pecIntro:
    "O email certificado comprova envio e entrega, mas não cifra o conteúdo ponta a ponta. Respondem a necessidades diferentes e podem coexistir.",
  pecHead: ["Característica", "PEC", "MailCripty"],
  pecRows: [
    ["Valor legal de envio e entrega", "Sim", "Não (use a PEC quando necessário)"],
    ["Cifragem ponta a ponta", "Não: o fornecedor pode ler texto e anexos", "Sim, AES-256-GCM no dispositivo"],
    ["Destinatários sem caixa dedicada", "O destinatário também precisa de PEC", "Qualquer endereço, via link OTP"],
    ["Envio para o estrangeiro", "Limitado a Itália", "Em todo o mundo"],
    ["Expiração automática", "Não", "Os links expiram após 30 dias"],
  ],
  pecNote: "Dica prática: PEC para comunicações com valor legal, MailCripty para conteúdo confidencial.",
  domT: "Use o domínio do seu escritório",
  domD: [
    "Escreva a partir de um endereço como advogado@escritoriosilva.pt mantendo a cifragem ponta a ponta.",
    "Ligamos o seu domínio com poucos registos DNS e pode criar endereços para colegas e colaboradores.",
    "O domínio continua a ser seu: sem vínculos nem migrações forçadas.",
  ],
  ctaT: "Comece hoje com a promoção do primeiro ano",
  ctaD: "Ative o plano adequado ao seu escritório. Ajudamos na configuração do domínio.",
  ctaPlans: "Ver planos",
  ctaContact: "Contacte-nos",
};

const ru: ProText = {
  eyebrow: "Юридические фирмы, врачи и специалисты",
  title: "Зашифрованная почта, соответствующая GDPR, для работы с чувствительными данными",
  intro:
    "Юристы, нотариусы, врачи, психологи, бухгалтеры и кадровые консультанты ежедневно обрабатывают особые категории и судебные данные. MailCripty шифрует письма и вложения на вашем устройстве: ни один сервер, даже наш, не может их прочитать.",
  badges: ["Сделано в ЕС", "Серверы в ЕС", "Сквозное шифрование"],
  homeLink: ["Вы специалист или компания?", "Узнайте, как соблюдать требования"],
  footer: "Юристы и врачи",
  gdprT: "Уведомление GDPR (ст. 9, 10, 25 и 32)",
  otpT: "Ссылки, защищённые кодом OTP: даже для Gmail и Outlook",
  otp: [
    "Клиенту или пациенту не нужно регистрироваться: он получает в обычный ящик уведомление с защищённой ссылкой.",
    "Чтобы открыть письмо, он вводит одноразовый код (OTP), отправленный отдельно. До этого текст и вложения остаются зашифрованными.",
    "Ссылка автоматически истекает через 30 дней: заключения, акты и документы не остаются доступными навсегда.",
    "Содержимое никогда не проходит в открытом виде через почтовые серверы получателя.",
  ],
  pecT: "MailCripty и сертифицированная почта (PEC)",
  pecIntro:
    "Сертифицированная почта подтверждает отправку и доставку, но не шифрует содержимое сквозным образом. Они решают разные задачи и могут сосуществовать.",
  pecHead: ["Характеристика", "PEC", "MailCripty"],
  pecRows: [
    ["Юридическое подтверждение отправки и доставки", "Да", "Нет (используйте PEC при необходимости)"],
    ["Сквозное шифрование", "Нет: провайдер может читать текст и вложения", "Да, AES-256-GCM на устройстве"],
    ["Получатели без специального ящика", "Получателю тоже нужна PEC", "Любой адрес, через ссылку OTP"],
    ["Отправка за границу", "Только Италия", "По всему миру"],
    ["Автоматическое истечение", "Нет", "Ссылки истекают через 30 дней"],
  ],
  pecNote: "Практический совет: PEC для юридически значимых сообщений, MailCripty для конфиденциального содержимого.",
  domT: "Используйте домен вашей фирмы",
  domD: [
    "Пишите с адреса вроде lawyer@yourfirm.ru, сохраняя сквозное шифрование.",
    "Мы подключаем домен несколькими записями DNS, и вы создаёте адреса для коллег.",
    "Домен остаётся вашим: никакой привязки и принудительной миграции.",
  ],
  ctaT: "Начните сегодня с акцией первого года",
  ctaD: "Выберите подходящий тариф. Мы поможем настроить домен.",
  ctaPlans: "Тарифы",
  ctaContact: "Связаться",
};

const zh: ProText = {
  eyebrow: "律师事务所、医生与专业人士",
  title: "为处理敏感数据的人提供符合 GDPR 的加密邮件",
  intro:
    "律师、公证人、医生、心理咨询师、会计师和人事顾问每天都在处理特殊类别和司法数据。MailCripty 在您的设备上加密邮件和附件：任何服务器，包括我们自己的，都无法读取。",
  badges: ["欧盟制造", "欧盟服务器", "端到端加密"],
  homeLink: ["您是专业人士或企业吗？", "了解如何保持合规"],
  footer: "律所与医生",
  gdprT: "GDPR 提示（第 9、10、25 和 32 条）",
  otpT: "OTP 验证码保护的链接：也可发送到 Gmail 和 Outlook",
  otp: [
    "您的客户或患者无需注册：他们会在常用邮箱中收到带有受保护链接的通知。",
    "打开邮件时需输入单独发送的一次性验证码（OTP）。在此之前，正文和附件始终保持加密。",
    "链接在 30 天后自动失效：报告、文书和意见不会永久暴露。",
    "内容从不以明文形式经过收件人的邮件服务器。",
  ],
  pecT: "MailCripty 与认证邮件（PEC）对比",
  pecIntro: "认证邮件可证明发送与送达，但不对内容进行端到端加密。两者满足不同需求，可以并用。",
  pecHead: ["功能", "PEC", "MailCripty"],
  pecRows: [
    ["发送与送达的法律效力", "是", "否（需要时使用 PEC）"],
    ["内容端到端加密", "否：服务商可读取正文和附件", "是，在设备上使用 AES-256-GCM"],
    ["收件人无需专用邮箱", "收件人也需要 PEC", "任何地址，通过 OTP 链接"],
    ["发送到国外", "仅限意大利", "全球"],
    ["内容自动过期", "否", "受保护链接 30 天后过期"],
  ],
  pecNote: "实用建议：具法律效力的通知用 PEC，机密内容用 MailCripty。",
  domT: "使用您事务所的域名",
  domD: [
    "使用类似 lawyer@yourfirm.com 的地址发信，同时保持端到端加密。",
    "只需几条 DNS 记录即可连接域名，并为同事创建地址。",
    "域名始终归您所有：无绑定，无强制迁移。",
  ],
  ctaT: "立即开始，享受首年优惠",
  ctaD: "选择适合您事务所的方案。我们协助您配置域名。",
  ctaPlans: "查看方案",
  ctaContact: "联系我们",
};

const hi: ProText = {
  eyebrow: "विधि फर्म, डॉक्टर और पेशेवर",
  title: "संवेदनशील डेटा संभालने वालों के लिए एन्क्रिप्टेड, GDPR-अनुरूप ईमेल",
  intro:
    "वकील, नोटरी, डॉक्टर, मनोवैज्ञानिक, लेखाकार और श्रम सलाहकार हर दिन विशेष श्रेणी और न्यायिक डेटा संभालते हैं। MailCripty आपके डिवाइस पर संदेश और अटैचमेंट एन्क्रिप्ट करता है: कोई सर्वर, हमारा भी नहीं, उन्हें पढ़ नहीं सकता।",
  badges: ["EU में निर्मित", "EU सर्वर", "एंड-टू-एंड एन्क्रिप्शन"],
  homeLink: ["क्या आप पेशेवर या कंपनी हैं?", "अनुपालन बनाए रखने का तरीका जानें"],
  footer: "वकील और डॉक्टर",
  gdprT: "GDPR सूचना (अनुच्छेद 9, 10, 25 और 32)",
  otpT: "OTP से सुरक्षित लिंक: Gmail और Outlook पर भी",
  otp: [
    "आपके क्लाइंट या मरीज़ को रजिस्टर करने की ज़रूरत नहीं: उन्हें अपने सामान्य इनबॉक्स में सुरक्षित लिंक वाली सूचना मिलती है।",
    "संदेश खोलने के लिए वे अलग से भेजा गया एक बार का कोड (OTP) दर्ज करते हैं। तब तक टेक्स्ट और अटैचमेंट एन्क्रिप्टेड रहते हैं।",
    "लिंक 30 दिनों बाद अपने आप समाप्त हो जाता है: रिपोर्ट और दस्तावेज़ हमेशा के लिए खुले नहीं रहते।",
    "सामग्री कभी भी प्राप्तकर्ता के मेल सर्वरों से सादे पाठ में नहीं गुज़रती।",
  ],
  pecT: "MailCripty बनाम प्रमाणित ईमेल (PEC)",
  pecIntro: "प्रमाणित ईमेल भेजने और डिलीवरी को प्रमाणित करता है, पर सामग्री को एंड-टू-एंड एन्क्रिप्ट नहीं करता। दोनों अलग ज़रूरतें पूरी करते हैं।",
  pecHead: ["विशेषता", "PEC", "MailCripty"],
  pecRows: [
    ["भेजने और डिलीवरी का कानूनी प्रमाण", "हाँ", "नहीं (ज़रूरत पर PEC उपयोग करें)"],
    ["एंड-टू-एंड एन्क्रिप्शन", "नहीं: प्रदाता टेक्स्ट और अटैचमेंट पढ़ सकता है", "हाँ, डिवाइस पर AES-256-GCM"],
    ["विशेष मेलबॉक्स के बिना प्राप्तकर्ता", "प्राप्तकर्ता को भी PEC चाहिए", "कोई भी पता, OTP लिंक से"],
    ["विदेश भेजना", "केवल इटली", "पूरी दुनिया"],
    ["स्वचालित समाप्ति", "नहीं", "लिंक 30 दिन बाद समाप्त"],
  ],
  pecNote: "व्यावहारिक सुझाव: कानूनी सूचनाओं के लिए PEC, गोपनीय सामग्री के लिए MailCripty।",
  domT: "अपनी फर्म का डोमेन उपयोग करें",
  domD: [
    "lawyer@yourfirm.in जैसे पते से लिखें और एंड-टू-एंड एन्क्रिप्शन बनाए रखें।",
    "हम कुछ DNS रिकॉर्ड से आपका डोमेन जोड़ते हैं और आप सहकर्मियों के लिए पते बना सकते हैं।",
    "डोमेन आपका ही रहता है: कोई बंधन नहीं, कोई ज़बरदस्ती माइग्रेशन नहीं।",
  ],
  ctaT: "पहले वर्ष के प्रमोशन के साथ आज ही शुरू करें",
  ctaD: "अपनी फर्म के लिए सही प्लान चुनें। डोमेन सेटअप में हम मदद करते हैं।",
  ctaPlans: "प्लान देखें",
  ctaContact: "संपर्क करें",
};

const bn: ProText = {
  eyebrow: "আইন সংস্থা, চিকিৎসক ও পেশাজীবী",
  title: "সংবেদনশীল ডেটা পরিচালনাকারীদের জন্য এনক্রিপ্টেড, GDPR-সম্মত ইমেল",
  intro:
    "আইনজীবী, নোটারি, চিকিৎসক, মনোবিদ, হিসাবরক্ষক ও শ্রম পরামর্শদাতারা প্রতিদিন বিশেষ শ্রেণির ও বিচারিক ডেটা পরিচালনা করেন। MailCripty আপনার ডিভাইসে বার্তা ও সংযুক্তি এনক্রিপ্ট করে: কোনো সার্ভার, আমাদেরটিও না, সেগুলো পড়তে পারে না।",
  badges: ["EU-তে তৈরি", "EU সার্ভার", "এন্ড-টু-এন্ড এনক্রিপশন"],
  homeLink: ["আপনি কি পেশাদার বা কোম্পানি?", "কীভাবে সম্মতি বজায় রাখবেন জানুন"],
  footer: "আইনজীবী ও চিকিৎসক",
  gdprT: "GDPR বিজ্ঞপ্তি (অনুচ্ছেদ 9, 10, 25 ও 32)",
  otpT: "OTP দিয়ে সুরক্ষিত লিঙ্ক: Gmail ও Outlook-এও",
  otp: [
    "আপনার ক্লায়েন্ট বা রোগীর নিবন্ধন লাগে না: তারা নিজের সাধারণ ইনবক্সে সুরক্ষিত লিঙ্কসহ একটি বিজ্ঞপ্তি পান।",
    "বার্তা খুলতে তারা আলাদাভাবে পাঠানো একবারের কোড (OTP) দেন। ততক্ষণ লেখা ও সংযুক্তি এনক্রিপ্টেড থাকে।",
    "লিঙ্ক 30 দিন পরে নিজে থেকে মেয়াদোত্তীর্ণ হয়: রিপোর্ট ও নথি চিরকাল উন্মুক্ত থাকে না।",
    "বিষয়বস্তু কখনো প্রাপকের মেল সার্ভার দিয়ে সাধারণ লেখায় যায় না।",
  ],
  pecT: "MailCripty বনাম প্রত্যয়িত ইমেল (PEC)",
  pecIntro: "প্রত্যয়িত ইমেল পাঠানো ও পৌঁছানো প্রমাণ করে, কিন্তু বিষয়বস্তু এন্ড-টু-এন্ড এনক্রিপ্ট করে না। দুটি আলাদা প্রয়োজন মেটায়।",
  pecHead: ["বৈশিষ্ট্য", "PEC", "MailCripty"],
  pecRows: [
    ["পাঠানো ও পৌঁছানোর আইনি প্রমাণ", "হ্যাঁ", "না (প্রয়োজনে PEC ব্যবহার করুন)"],
    ["এন্ড-টু-এন্ড এনক্রিপশন", "না: প্রদানকারী লেখা ও সংযুক্তি পড়তে পারে", "হ্যাঁ, ডিভাইসে AES-256-GCM"],
    ["বিশেষ মেলবক্স ছাড়া প্রাপক", "প্রাপকেরও PEC লাগে", "যেকোনো ঠিকানা, OTP লিঙ্কে"],
    ["বিদেশে পাঠানো", "শুধু ইতালি", "সারা বিশ্বে"],
    ["স্বয়ংক্রিয় মেয়াদ শেষ", "না", "লিঙ্ক 30 দিন পরে শেষ"],
  ],
  pecNote: "ব্যবহারিক পরামর্শ: আইনি বিজ্ঞপ্তির জন্য PEC, গোপন বিষয়বস্তুর জন্য MailCripty।",
  domT: "আপনার সংস্থার ডোমেন ব্যবহার করুন",
  domD: [
    "lawyer@yourfirm.com-এর মতো ঠিকানা থেকে লিখুন, এন্ড-টু-এন্ড এনক্রিপশন বজায় রেখে।",
    "কয়েকটি DNS রেকর্ড দিয়ে আমরা ডোমেন সংযুক্ত করি, আর আপনি সহকর্মীদের ঠিকানা তৈরি করতে পারেন।",
    "ডোমেন আপনারই থাকে: কোনো বাঁধন নেই, জোরপূর্বক স্থানান্তর নেই।",
  ],
  ctaT: "প্রথম বছরের প্রমোশন নিয়ে আজই শুরু করুন",
  ctaD: "আপনার সংস্থার উপযুক্ত প্ল্যান বেছে নিন। ডোমেন সেটআপে আমরা সাহায্য করি।",
  ctaPlans: "প্ল্যান দেখুন",
  ctaContact: "যোগাযোগ",
};

export const PRO_TEXTS: Record<string, ProText> = { it, en, "en-US": en, es, fr, de, pt, ru, zh, hi, bn };

export function proText(lang: string): ProText {
  return PRO_TEXTS[lang] ?? getLocale(lang)?.pro ?? en;
}
