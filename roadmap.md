## Verifica a due fattori obbligatoria
- [x] Impedire l'accesso ai dati con la sola password quando il secondo fattore è attivo, includendo funzioni riservate e accessi diretti.
- [x] Mantenere funzionanti login, verifica del codice e account senza secondo fattore.
- [x] Verificare rifiuto prima del codice e accesso dopo il codice con test e prova reale sull'account test; il fattore temporaneo è stato rimosso dopo la verifica.

## Email HTML sicure
- [x] Conservare HTML insieme al testo delle nuove email, senza indebolire la protezione della posta.
- [x] Aggiungere vista HTML e Solo testo in entrambe le viste di lettura.
- [x] Bloccare le immagini esterne inizialmente e salvare/revocare la scelta per mittente.
- [x] Verificare sicurezza, consenso, revoca e lettura con test e prove nel browser su email di esempio.
- [ ] Verificare ricezione e rilettura HTML nella casella reale: manca una sessione dell’account identificato e lo sblocco della posta; le email già salvate solo come testo non conservano l’HTML originale.

## Filtro antispam unificato
- [x] Unire le due sezioni mantenendo liste, apprendimento e prova email, con switch Normale/Forte al posto dei tre livelli e della soglia numerica.
- [x] Verificare le due modalità con test e controllare switch, liste, prova email e disposizione su schermi ampi e stretti in una pagina di test isolata.
- [ ] Verificare il salvataggio e la rilettura nella pagina Impostazioni con l’account reale: in attesa dell’accesso dell’utente nell’anteprima.

## Impostazioni unificate
- [ ] Unire le preferenze di interfaccia e account nella pagina Impostazioni, mantenendo il vecchio indirizzo /dashboard funzionante.

## Marchio
- [x] Sostituire il logo precedente con il nuovo nelle pagine, nell'icona browser e nella sorgente delle icone desktop.
- [x] Sostituire il logo principale con l'immagine fornita, aggiornando icona e favicon.
- [x] Rimuovere la scacchiera incorporata dal logo principale e rendere trasparente il suo sfondo.
- [x] Portare l'anno di copyright da 2020 a 2025 nel piè di pagina, nel pacchetto desktop e nella licenza.

## Piano Enterprise (da fare dopo il filtro antispam)
- Dominio aziendale personalizzato per l'organizzazione
- Alias illimitati per utente sul piano Enterprise
- Pannello di gestione centralizzata degli account aziendali

## Posta esterna di terzi
- Sezione Gmail riservata agli account già attivi al 12 settembre 2026; i nuovi account non ricevono accesso
- Yahoo: nessun collegamento diretto disponibile; valutare guida all'inoltro automatico verso l'indirizzo MailCripty

## Visibilità dei comandi nella posta
- [x] Evidenziare i collegamenti e i pulsanti nei temi, e ripristinare i pulsanti delle email HTML quando è disponibile il loro URL.

## Scadenza Master Password
- [x] Ridurre lo sblocco a 3 ore, bloccare automaticamente la cassetta e aggiornare l'avviso.

## 2026-10-01 — SMTP per campagne
- Da screenshot di un'altra chat: vuole mittente campagne@mailcripty.com + SMTP vero (smtp.mailcripty.com:465, utente/password). MailCripty non ha SMTP: se lo strumento campagne accetta solo SMTP -> provider esterno (Brevo/SMTP2GO/Mailgun) + DNS su mailcripty.com (SPF/DKIM su un sottodominio nuovo, notify.* resta delegato a Lovable); se accetta chiamata web -> /api/public/send con mittente campagne@. In attesa di sapere cosa accetta lo strumento.
- Scelta confermata: strumento campagne via chiamata web (API). Endpoint /api/public/send aggiornato per leggere MAILCRIPTY_API_TOKEN (fallback APP_SEND_TOKEN). Alias campagne@mailcripty.com creato per l'account admin (le risposte arrivano in cassetta). Token da far salvare all'utente nel modulo sicuro (mai in chat); configurare poi nello strumento campagne POST https://mailcripty.com/api/public/send con Authorization: Bearer <token> e from campagne@mailcripty.com.

## Home
- [x] Banda d'avviso nella sezione «Il Problema»: privacy in calo, A.I. fuori controllo, «Chiudi la porta delle tue email» + pulsante di registrazione, in tutte le lingue.
- [x] Tre frasi della banda in monospazio grassetto con la grandezza dello screen, seconda frase su due righe dopo la virgola e «emails» in italiano.

## Link e promemoria
- [x] Link lunghi mostrati corti nelle email
- [x] Promemoria evento a tendina (minuti/ore/giorni)

## Traduttore
- [x] Correggere ripetizioni e collegamenti alterati nella traduzione locale; verificato il modello nel browser con una mail di prova e URL/indirizzi intatti.
- [x] Traduttore locale sul dispositivo (privacy, nessun credito)
- [x] Selezione del testo nel riquadro di lettura ripristinata

- [ ] App Android su Google Play: caricare i secret firma su GitHub, eseguire workflow Android, caricare AAB in Play Console

## Filtri e regole automatiche
- [x] Filtri stile Gmail (Da, A, Oggetto, Testo contiene, allegati) con archivio/cestino/cartella automatici all'arrivo e sulle email esistenti.
- [x] Bottone "Filtri e regole" sotto ogni email aperta, tra "Rispondi a tutti" e "Inoltra": apre i filtri già compilati con il mittente del messaggio.
