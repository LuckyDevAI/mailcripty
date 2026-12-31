import type { BlogPost } from "./blog-posts";

export const SECURITY_POST_EN: BlogPost = {
  slug: "corporate-information-security-protecting-assets-2026",
  lang: "en",
  alternate: "sicurezza-informazioni-aziendali",
  author: "Luke Algers",
  title: "Corporate Information Security: Protecting Your Data in 2026",
  description:
    "From perimeter defense to zero-knowledge encryption: how to protect contracts, invoices and tax data with client-side encryption, verifiable code and cryptographic proof for GDPR.",
  date: "2026-11-01",
  dateLabel: "November 1, 2026",
  readMinutes: 12,
  takeaways: [
    "Adopt a zero-knowledge architecture: even if the server is breached, the data remains an unreadable block.",
    "Shift your focus from the network perimeter to encrypting each individual document with AES-256-GCM and RSA-OAEP 2048.",
    "Keep your Master Password and private keys on the device only, never on the provider's servers.",
    "Verify the code of your security tools to rule out hidden tracking and stay GDPR compliant.",
    "Distinguish cybersecurity from information security: what matters is the integrity and confidentiality of the data, not just the hardware.",
  ],
  sections: [
    {
      id: "integrity",
      title: "Information security starts with data integrity",
      blocks: [
        { type: "p", text: "Protecting corporate data means guaranteeing its confidentiality, integrity and availability. Confidentiality keeps information away from unauthorized parties; integrity ensures it is not altered during storage or transmission; availability lets authorized people reach it when needed." },
        { type: "p", text: "You need both technical controls (firewalls, multi-factor authentication, automatic threat detection) and clear organizational rules on how to share, store and delete data. The rules must be simple and applicable, otherwise human error defeats the technical protections." },
        { type: "p", text: "A zero-knowledge architecture encrypts data directly on the user's device before it reaches the server. Keys are generated and stored locally: the provider cannot decrypt anything and cannot be forced to hand over what it is unable to read." },
        { type: "p", text: "A zero-knowledge system stays strong only if the local environment is strong too: a weak Master Password or a compromised device opens the door to attacks. Pair encryption with minimum password requirements and device protections." },
      ],
    },
    {
      id: "client-side-encryption",
      title: "Client-side encryption creates a boundary the provider cannot cross",
      blocks: [
        { type: "p", text: "In a zero-knowledge architecture the cryptographic module runs entirely in the browser or the desktop app. Emails and attachments are encrypted with AES-256-GCM before they leave the device: authenticated, fast encryption that also guarantees content integrity in transit and on the provider's disks." },
        { type: "p", text: "Traditional email services such as Gmail, Zoho or Fastmail work on a trust model instead: they encrypt the traffic, but they manage the keys and can read the content on their own servers to index or analyze it. This makes it accessible to internal administrators and deliverable in plain text in case of a legal request." },
        { type: "p", text: "With client-side encryption the provider becomes a blind custodian: it stores encrypted blocks but holds no keys to read them. Even in the event of a total server breach, the stolen data remains unusable. How the module works is documented on the MailCripty cryptographic code page." },
        {
          type: "table",
          head: ["Feature", "Traditional email (Zoho/Fastmail)", "Zero-knowledge email (MailCripty)"],
          rows: [
            ["Where encryption happens", "On the server (provider's keys)", "On the device (user's keys)"],
            ["Access to data", "The provider can decrypt", "The provider cannot see the text"],
            ["Main algorithm", "TLS in transit, server-managed AES at rest", "Client-managed AES-256-GCM"],
            ["Authority requests", "Can hand over content in plain text", "Can only hand over encrypted data"],
            ["Insider threat", "Staff can access", "Staff cannot read"],
          ],
        },
      ],
    },
    {
      id: "verifiable-code",
      title: "Verifiable code eliminates the hidden cost of tracking",
      blocks: [
        { type: "p", text: "«Zero tracking» is often just a slogan, until the code running in the browser is inspectable. Without being able to check the client-side scripts, a company cannot know whether metadata or keys are being collected secretly." },
        { type: "p", text: "Transparency of the cryptographic implementation is the objective way to tell a secure service from a marketing facade. A serious encrypted email service declares and shows its parameters: MailCripty, for example, derives the key from the Master Password with Argon2id (64 MiB, 3 passes), so security professionals can verify resistance to brute-force attacks and that encryption happens locally." },
        { type: "p", text: "If a provider refuses to show its client-side code, the promise of confidentiality is an invitation to trust a black box. Demand tools that allow independent verification of their cryptographic claims." },
      ],
    },
    {
      id: "fiscal-documents",
      title: "Invoices and tax documents require document-level isolation",
      blocks: [
        { type: "p", text: "Accountants and consultants handle signed contracts, invoices and tax data: a prime target for espionage and identity theft. Generic office suites favor convenience over cryptographic isolation." },
        { type: "p", text: "Accumulating these files in a regular cloud means a single stolen credential can expose years of financial history, because the provider manages the keys." },
        { type: "p", text: "End-to-end encrypted email turns every message into an isolated container: encrypted on the sender's device, decrypted only on the recipient's. If the server is compromised, messages and attachments remain unreadable strings, and the breach of one communication does not compromise the entire archive. Check the plans page for the storage available for your retention needs." },
      ],
    },
    {
      id: "enterprises",
      title: "Above 100 users you need rules, not individual choices",
      blocks: [
        { type: "p", text: "Beyond a certain size, security cannot depend on individual goodwill: access, sharing and data retention must be governed centrally, so protection becomes a function of the infrastructure." },
        { type: "p", text: "In zero-knowledge systems only the user holds the key to their own mailbox. This protects against external attacks, but it also means that no one — not even the provider — can recover a forgotten Master Password. MailCripty has no back doors: that is why every user generates a personal Recovery Kit to keep offline." },
        { type: "p", text: "In an organization, business continuity is planned in advance: define a procedure for keeping Recovery Kits in a safe, offline place, and use the company domains panel to manage addresses and team members. Always avoid «backdoors»: they weaken everyone's security." },
      ],
    },
    {
      id: "gdpr",
      title: "Compliance moves from checkboxes to cryptographic proof",
      blocks: [
        { type: "p", text: "Data processing agreements remain mandatory, but they are no longer enough as primary evidence during an inspection: auditors ask you to demonstrate that the architecture itself prevents unauthorized access." },
        { type: "p", text: "The GDPR rewards data protection by design (art. 25): if the provider has no technical means to read the data, unauthorized processing becomes impossible, not just prohibited. The provider leaves the trust perimeter and the audit scope shrinks." },
        { type: "p", text: "Document your encryption flows and choose providers with transparent cryptographic schemes, verifiable without accessing the data. Evaluating a service's GDPR compliance today means examining its zero-knowledge capabilities and key management." },
      ],
    },
  ],
  faq: [
    { q: "What is information security, in simple terms?", a: "It is the set of practices that protect data from unauthorized access, use, disclosure, modification or destruction, keeping it confidential, intact and available to those entitled to it." },
    { q: "Why is information security important?", a: "It prevents financial losses, fines and reputational damage in the event of a breach, and it guarantees business continuity by protecting the data your company depends on every day." },
    { q: "Are information security and cybersecurity the same thing?", a: "No. Information security protects data in every form, including paper; cybersecurity concerns digital data and the systems that hold it. A good corporate strategy integrates both." },
    { q: "What are the 4 types of information security?", a: "The ones usually cited are network security, cloud security, application security and infrastructure security: each covers a different layer of the corporate environment." },
    { q: "Can MailCripty recover my Master Password?", a: "No. With the zero-knowledge architecture the Master Password never leaves your device. That is why MailCripty has you generate a personal Recovery Kit to keep in a safe place." },
  ],
  checklist: {
    title: "Checklist: choosing an infrastructure for data sovereignty",
    items: [
      "Verify the access boundaries: can your cloud provider decrypt corporate data without your authorization?",
      "Verify the code: does the tool you chose let you inspect the code to rule out hidden tracking?",
      "Assess the isolation: are invoices and valuable documents encrypted individually, so that one breach does not compromise the whole archive?",
      "Check the rules: where do you still depend on employee discretion instead of automatic cryptographic policies?",
      "Test the compliance: are your reports based on ticked boxes or on verifiable cryptographic proof?",
    ],
  },
};
