- [x] Cifratura ibrida RSA-OAEP + ML-KEM-768 per nuovi messaggi, allegati e chat, con passaggio automatico degli account e nuovo Kit di ripristino.
- [x] Modulo open source allineato all'app (quattro file, README, impronte) con test che ne impedisce il disallineamento.
- [x] Doppia firma degli aggiornamenti desktop: verifica nell'app, pannello e istruzioni pronti.
- [x] Attivare la doppia firma: chiave pubblica di approvazione configurata in `electron/update-keys.json`, doppio controllo attivo in app, feed e pannello; 6 prove automatiche verdi.
- [x] Predisporre le firme post-quantistiche ML-DSA-87 degli aggiornamenti desktop: formato, verifica in app, pannello, script e guida.
- [ ] Attivare le firme post-quantistiche: attende le due chiavi pubbliche ML-DSA-87 generate dal titolare (vedi docs/release-windows.md), poi una nuova versione desktop.
- [ ] Distribuire una nuova versione desktop compilata con le due chiavi: solo le app installate da quella versione in avanti pretendono due firme.
- [ ] Pubblicare la cartella del modulo nel repository GitHub pubblico: attende l'utente.

- [x] Cambiare il testo del link in home da «Sei uno studio legale o medico?» a «Sei un professionista o una società?», in tutte le 10 lingue.
- [x] Verificare il nuovo testo nell'anteprima in italiano, inglese, francese e tedesco, con build OK.

- [x] Mettere le tre schede del problema (Fatture, Accordi e NDA, Dati personali) su una sola riga, quasi quadrate.
- [x] Verificare in italiano ed inglese a 663/1280/375 px: riga unica, testo integro senza tagli, build OK.

- [x] Aggiungere nel titolo dell'avviso GDPR la riga «Professionista o società, sei conforme?» con stesso carattere e colore, in tutte le lingue.
- [x] Verificare nell'anteprima le due righe rosse in italiano e inglese a 1280 px, con build OK.

# Roadmap

- [x] Allineare il chatbot a controlli immagini, OCR locale, azioni Email, cifratura ibrida, Canary e politica sulla riservatezza dei test: 13 test superati, prova reale IA riuscita su OCR/formato/calendario/riservatezza, compilazione OK e revisione senza rilievi. Accesso, ticket e modello invariati; online attende pubblicazione del sito.
- [x] Rilanciare su GitHub i desktop Windows/macOS/Linux 27.10.30: richiesta accettata e avvio confermato nell’esecuzione 53148389907, dalla main f986570; gusci desktop che caricano il sito pubblicato. Hash e firme dei pacchetti precedenti invariati.
- [ ] Confermare l’esito e la pubblicazione GitHub dei pacchetti 27.10.30: esecuzione 53148389907 ancora in corso all’ultimo controllo. L’attivazione nel pannello dell’app e le firme offline del titolare restano separate dalla release GitHub.

- [x] Aggiornare la nota e l’ultima FAQ dell’articolo del 13 gennaio nelle 20 lingue: test e risultati non pubblicamente disponibili per sicurezza e riservatezza; segnalazione alle agenzie pubbliche dichiarata dal titolare. Data, titolo e limiti sulle certificazioni invariati; 85 test superati e nuova nota verificata nel browser con data simulata.

- [x] Preparare l’articolo caricato su stress test e certificazioni per il 13 gennaio 2027 alle 00:10 UTC, autore Luke Algers, 20 lingue: precisazioni con fonti ISO/AICPA/NIST, 88 test superati, accesso nascosto prima dell’orario e lettura IT/EN con data simulata verificati a 1280/390 px, build OK. Traduzioni automatiche non revisionate da madrelingua; online attende pubblicazione.

- [x] Anticipare anche l’articolo post-quantum dal 24 al 10 gennaio 2027 alle 00:10 UTC, in tutte le 20 lingue: 86 test superati, build OK; online attende pubblicazione.

- [x] Spostare i tre pilastri al 20 gennaio 2027 e impostare tutti i cinque articoli futuri alle 00:10 UTC nelle 20 lingue: 86 test superati, incluso accesso diretto prima e all’istante esatto; build OK. Online attende pubblicazione.

- [x] Preparare l’articolo «MailCripty: nuove protezioni, sulla base di una sicurezza già solida» per il 2 gennaio 2027 alle 00:10 UTC, senza date visibili, autore Luke Algers, nelle 20 lingue. 81 test superati, compreso accesso diretto nascosto prima dell’orario e disponibilità di tutte le lingue all’istante richiesto; catalogo e 404 verificati nel browser. Traduzioni automatiche, non revisionate da madrelingua.
- [x] Richiedere la pubblicazione del sito con l’articolo programmato ancora nascosto per il 2 gennaio alle 00:10 UTC. Richiesta inviata; completamento della distribuzione non ancora confermato.

- [x] Semplificare la barra immagini su una riga ampia e due mobile, aggiungere OFF/ON e spostare Solo testo / HTML in Impostazioni → Riquadro lettura mantenendo le scelte per mittente. Verificate cinque larghezze nel browser e aggiunta/rimozione formato con preferenze fittizie; 17 test superati, build OK. Salvataggio su account reale non esercitato.

- [x] Aggiungere lo switch «Traduci immagini / Più tempo» spento inizialmente, OCR locale e traduzione sotto l'email: riconoscimento e traduzione inglese/italiano reali verificati con immagini fittizie, consenso esterno, annullamento, cambio messaggio e 1280/637/390 px; 40 test verdi. La cassetta autenticata e gli allegati cifrati reali non sono stati esercitati. Immagini esterne solo se consentite e leggibili dal browser; massimo 10 immagini, 8 MP ciascuna, allegati fino a 3 MB. Lingue del traduttore locale invariate. Online attende pubblicazione.

- [x] Riordinare le azioni email in due gruppi di righe e aggiungere Precedente/Prossima nella lista visibile: 8 test superati, controlli reali provati con messaggi fittizi a 1280/637/390 px, navigazione ai bordi, stato lettura, apertura Calendario e Posticipa verificati. Alle larghezze minime i gruppi vanno a capo senza fuoriuscite; cassetta autenticata sbloccata e salvataggio di eventi reali non esercitati.

- [x] Aggiungere la storia illustrata del 2026 con le sette immagini originali, autore Luke Algers e nota separata sul Canary del 1° gennaio; firma pubblica verificata.
- [x] Completare le 20 lingue della storia: 78 test superati, tutte le versioni aperte nel browser, sette immagini integre e centrate, cambio lingua e visualizzazione a 390/1280 px verificati; build OK. Il sito online attende pubblicazione.

- [x] Uniformare Apple e Google: stessa larghezza, altezza di 44 px, sfondo bianco, testo scuro e forma, con loghi ufficiali e diciture tradotte; verificati homepage e /login nel browser a 415/1280 px. Build OK; accesso completo ai provider non esercitato.

- [x] Pubblicato il 23 dicembre l’articolo IT/EN sul gateway di prova e gli allegati cifrati a Norimberga, distinguendo MX principali ancora Cloudflare e invio gestito. Build OK; catalogo, cambio lingua, link, FAQ, metadati e sitemap verificati in anteprima e sul sito pubblicato; entrambe le pagine aperte con HTTP 200 nel browser su mailcripty.com.

- [x] Correggere l’altezza rimasta piccola dopo rimozione o secondo allegato, preservando 7/30 righe e altezza manuale: 12 test superati, campo reale verificato in isolamento nel browser a 1280/452 px per nuovi messaggi e risposte, trascinamento e digitazione inclusi; build OK. Cassetta autenticata completa non esercitata.

- [x] Mostrare 30 righe iniziali nelle risposte e non annullare l’altezza manuale durante la scrittura; verificati nel browser il campo reale in isolamento, trascinamento, digitazione, allegato e larghezza 452 px. Nuovi messaggi invariati; 6 test delle anteprime superati, build OK. La cassetta autenticata completa non è stata esercitata.

- [x] Richiedere Master Password corretta e seconda conferma con spunta + OK per il passaggio Europa → Global: 13 test superati, password errata/annullamento/ricarica/ritorno UE e finestra a 479 px verificati nel browser con chiave cifrata sintetica e sola lettura profilo simulata. Nessuna chiave reale modificata, nessun trasferimento dati.

- [x] Rinominare Datacenter location, impostare UE iniziale e richiedere spunta + OK per Global; chiarire che la preferenza non trasferisce i dati e non elimina automaticamente le tutele GDPR.
- [x] Verificare annullamento, conferma, riapertura e persistenza nella pagina autenticata: 7 test superati, Annulla/Escape e ritorno UE immediato verificati a 390/627/1280 px, nessun errore; vecchie scelte Global prive di consenso ignorate.

- [x] Ripristinare accesso alla posta per sessioni senza @mailcripty.com e rendere facoltativa la scelta dell’indirizzo; account di prova autenticato con mailcripty_address NULL arriva a /mailcripty dalla home e dal pulsante di continuazione, con Master Password ancora richiesta, nessun errore e 5 test superati.

- [x] Completare Sign in with Apple gestito e accesso email + biometria: pulsante ufficiale, ritorno con MFA obbligatoria, assegnazione @mailcripty.com anche con Apple Private Relay e revoca Apple dopo eliminazione account; 115 test Vitest + 7 Bun superati, build OK, assegnazione/duplicati verificati sul database.
- [ ] Verificare il flusso OAuth reale con un Apple ID, la revoca su dispositivo e Face ID/Touch ID su iPhone: richiede interazione dell’utente e un dispositivo Apple; il sandbox ha provato interfaccia, avvio OAuth, ritorno e provisioning, non l’autenticazione Apple completa.

- [x] Estendere il controllo degli alias condivisi a invio cifrato/non cifrato, posta inviata, allegati, risposte, bozze, link protetti, ricezione esterna, automazioni, API, lettura/esportazioni, app native e regole effettive del database; rieseguiti 26 test, tutti superati.
- [ ] Completare tutti i percorsi ancora incompleti degli alias condivisi e provarli end-to-end — attende approvazione del piano complessivo; nessuna modifica a email già consegnate, ruoli, assegnazioni, impostazioni o dati di esempio.

- [x] Correggere la consegna interna cifrata agli alias condivisi: copie separate per titolare e Manager, inclusi allegati e invii differiti.
- [x] Verificare destinatari autorizzati, cifratura individuale e consegna: 26 test superati; nei tre account temporanei invio interno, apertura e download dell’allegato da entrambi i partecipanti, risposta del Manager e replica interna ricevuta e decifrata da titolare e Manager; nessun errore, build OK. La programmazione è verificata nei test, non attendendo la consegna differita reale.

- [x] Inserire l’anteprima solo con un allegato dentro la casella Messaggio, immediatamente dopo l’ultima riga del testo, senza cambiare invio o cifratura.
- [x] Verificare scelta/rimozione, passaggio uno/due allegati, testo lungo e disposizione a 609/1280 px nella cassetta autenticata: immagini locali visibili e apribili, PDF apribili, HTML solo scaricabili, URL revocati, nessun errore o fuoriuscita; 8 test superati.

- [x] Spostare le caselle email sotto il rispettivo dominio in /azienda, senza modificare aziende, indirizzi o controlli.
- [x] Verificare la separazione per dominio: 7 test superati; pagina autenticata a 680 e 1280 px con 1 casella fastiseasy.com, 4 toptickets.store, 4 evertwin.ai e 10 apprentice.technology, 38 personali separate; gruppi conservati dopo ricarica, comandi invariati, nessuna fuoriuscita né errore.

- [x] Raggruppare le caselle email sotto la rispettiva azienda in /azienda, mantenendo separate le caselle personali e conservando Attiva/Disattiva.
- [x] Verificare il raggruppamento con 4 test e nella pagina autenticata a 680 e 1280 px: 10 indirizzi Apprentice, 9 Fastiseasy e 38 personali, conservati dopo ricarica, senza fuoriuscite né errori.

- [x] Correggere la ricerca dei destinatari per inviare posta interna cifrata al proprio account e ai propri alias, incluse le varianti .com/.eu; verificati tutti i 38 indirizzi/varianti nell'account admin.dev.ai.
- [x] Verificare la regressione con 30 test e controllare apertura link HTML in una nuova scheda a 680/1280 px: già consentita, nessuna modifica al sandbox, nessuna richiesta per immagini/CSS e nessun errore.
- [ ] Verificare invio e lettura completi dalla cassetta reale: attende lo sblocco da parte dell'utente con la Master Password, non disponibile né richiesta; i precedenti avvisi con link protetto restano legati al loro codice.

- [x] Aggiungere «Professionista o società, sei conforme?» sopra l'avviso GDPR in /professionisti, rinominare il link «Studi Professionali e Società» e rimuovere «Accedi alla cassetta postale» dal piè di pagina.
- [x] Verificare le tre modifiche nell'anteprima a 680 e 1280 px: domanda sopra l'avviso, link rinominato presente, link di accesso rimosso, nessun errore.

- [x] Ridimensionare indirizzi, etichette, data, stati e pulsanti del messaggio, senza fuoriuscite nelle finestre strette.
- [x] Verificare la dimensione del lettore in isolamento a 390/680/1280 px, per posta normale, spam, programmata, posticipata e cestinata; nessuna fuoriuscita, anteprima senza errori.
- [ ] Verificare apertura e azioni nella cassetta reale dopo sblocco da parte dell'utente; accesso temporaneo riuscito, ma Master Password non disponibile e non richiesta in chat.

- [x] Predisporre WKD e MTA-STS per entrambe le edizioni, senza pubblicare chiavi incompatibili o dichiarare certificazioni non verificate; 24 test superati, inclusi lookup anonimi reali, divieto elenco/scrittura e policy dei due host.
- [x] Collegare i due sottodomini MTA-STS tramite Lovable: entrambi connessi, instradamento DNS verificato; policy .com Cloudflare e .eu IONOS separate.
- [x] Documentare prerequisiti, directory ancora senza chiavi, cifratura PGP/MIME da integrare e limiti di DANE/certificazioni.
- [ ] Attivare discovery MTA-STS dopo pubblicazione e verifica HTTPS senza redirect/login: TXT .com pronto, TXT .eu richiede modifica DNS IONOS. Non pubblicare chiavi degli account prima della futura integrazione PGP/MIME.

- [x] Separare finestra cookie sulla prima pagina pubblica prima del login e scelta edizione dopo l'accesso; trasferire integralmente il testo «Solo cookie necessari» nella finestra cookie.
- [x] Verificare cookie su prima pagina e /home, assenza automatica su login/privacy, rifiuto e accettazione conservati dopo ricarica a 390/681/1280 px; 18 test superati, anteprima senza errori.
- [ ] Verificare scelta edizione e sincronizzazione cookie in un account reale — attendo l'indirizzo dell'account di prova offerto dall'utente; Master Password non necessaria per questo controllo.

- [x] Rimuovere da «Domini aziendali» i comandi duplicati per suggerimenti del mouse e carattere, lasciandoli soltanto in Impostazioni.
- [x] Verificato nella pagina autenticata: zero occorrenze in «Domini aziendali», voci «Carattere» e «Mouse Tips» presenti in Impostazioni, build OK.

- [x] Aggiungere il pulsante Modifica con icona matita accanto a Scrivi nella rubrica, riutilizzando i campi del contatto.
- [x] Verificare apertura, modifica, salvataggio e annullamento nella rubrica autenticata; dati conservati dopo ricarica, preferiti invariati, prova rimossa e visualizzazione verificata a 1280/681/390 px.

- [x] Rendere gemelli indirizzi e alias .com/.eu esistenti e futuri, senza duplicare quota o account e senza conflitti di proprietà.
- [x] Allineare risoluzione, ricezione applicativa, ricerca destinatari, accesso e selezione mittente delle due estensioni; alias creato e riletto in entrambe le varianti nel conto reale, consegna applicativa .eu verificata e prova rimossa.
- [x] Aggiornare la scheda europea in tutte le lingue con riferimento GDPR e informativa privacy, senza dichiarare conformità non verificata; verificato primo avvio IT/EN e impostazioni a 390/593 px.
- [ ] Attivare il vero mittente SMTP @mailcripty.eu — dominio europeo non verificato dal servizio di invio; per ora la scelta europea è conservata nel messaggio e nel Reply-To, le notifiche esterne mantengono il mittente tecnico esistente.

- [x] Rilevare la lingua del browser al primo avvio, offrire scelta .eu/.com e conservarla nelle Impostazioni.
- [x] Aggiungere avviso privacy iniziale e scelte statistiche collegate, con preferenze sempre riapribili.
- [x] Verificare primo avvio, scelte salvate, cambio edizione e privacy su desktop/mobile e account autenticato.

- [x] Creare edizioni internazionale .com ed europea .eu sulla stessa piattaforma, con account condivisi e lingua iniziale dedicata.
- [x] Collegare mailcripty.eu e www.mailcripty.eu al sito; protezione antirobot aggiornata.
- [ ] Disattivare il redirect al dominio principale — richiede «Unset as primary» dal menu del dominio principale nelle impostazioni Lovable.
- [x] Predisporre indirizzi e alias @mailcripty.eu e verificarne i controlli senza alterare gli account esistenti; alias temporaneo creato, riletto e rimosso.
- [ ] Attivare ricezione esterna @mailcripty.eu — Cloudflare richiede zona attiva: completare delega IONOS con conservazione record sito prima di configurare MX/SPF/DKIM e regola verso il Worker esistente. DNS IONOS non modificati.
- [x] Verificare edizioni, lingua iniziale, accesso condiviso, alias, pagamenti centralizzati e layout mobile; 18 test superati e flusso account verificato nel browser.
- [ ] Pubblicare le modifiche del sito — in attesa di pubblicazione, distinta dalle modifiche già applicate al database.

- [x] Aggiungere al blog la guida sulla privacy delle email per grandi patrimoni in inglese e italiano, con verifica dei contenuti, immagini e collegamento tra le lingue.
- [x] Verificare l’apertura dei due articoli dal blog, il cambio lingua e i dati per i motori di ricerca.

- [x] Creare l’azienda Apprentice separata da Fastiseasy e collegare apprentice.technology in attesa di verifica.
- [x] Confermare Apprentice nel pannello autenticato; amministratore aggiornato ad admin.dev.ai@apprentice.technology.
- [x] Attivare la posta di apprentice.technology — MX/SPF/DKIM/DMARC e dieci regole Cloudflare attivi.
- [x] Collegare alla cassetta admin.dev.ai i prefissi algeri1010, amministra, manager010, manager030, admin.dev.ai, info, support, social, user102030 e algeri5050 su apprentice.technology, sostituendo luca.
- [x] Verificare i dieci indirizzi con 12 test autenticati e la consegna interna con messaggio di prova (200 OK); invio SMTP esterno non verificabile dal sandbox, rifiutato per reverse DNS.

- [x] Leggere per intero https://proton.me/mail/pricing e allineare i confronti della campagna (fatto 2026-10-30, prezzi in euro e limiti del Free)
- [x] Verificare con le immagini caricate se il piano gratuito Proton è davvero senza scadenza e correggere il rapporto (fatto 2026-10-30)
- [x] Avere uno screenshot reale della cassetta postale (fatto 2026-10-30: inbox reale dello studio legale)
- [x] Scelta della direzione visiva e set di immagini (fatto 2026-10-30: 3 grafiche in marketing/ads/)
- [x] Testi degli annunci (fatto 2026-10-30: 3 angoli copy in italiano)
- [x] Comporre la bozza completa della campagna (fatto 2026-10-30, raccolta «Prima campagna professionisti»)
- [ ] Collegare l'account Facebook/Instagram — rimandato dall'utente a gennaio (scheda rifiutata il 2026-10-30); senza questo la campagna non si crea
- [ ] Conteggio delle iscrizioni portate dagli annunci
- [ ] Pubblicazione della campagna (rinviata a gennaio dall'utente)
- [x] Correggere la compilazione dell'AAB Android (fatto 2026-11-03: parentesi in `android/app/build.gradle` + campo opzionale «Codice interno» nel workflow)
- [ ] Lanciare il workflow «Android AAB» e caricare il nuovo pacchetto nella release di Google Play — in attesa dell'utente su GitHub/Play Console
- [x] Mettere «Professionista o società, sei conforme?» sopra «Avviso GDPR · Art. 9, 10, 25 e 32» (fatto 2026-11-14: ordine invertito in home.tsx, verificato in italiano e inglese)
- [x] Spezzare il link sotto l'avviso GDPR su due righe: «Sei un Professionista o una Società?» + «Scopri come restare conforme →» (fatto 2026-11-14: homeLink diventa coppia di righe in 10 lingue, verificato in tutte)

- [x] Rinominare Apprentice in apprentice.technology e unire caselle e domini in un solo blocco, senza unire aziende diverse.
- [x] Verificare titolo, blocco unico e controlli esistenti nella pagina autenticata a 1280 e 680 px: 10 caselle, dominio attivo, nessuna fuoriuscita né errore; 4 test superati.

- [x] Reindirizzare in modo permanente mailcripty.eu, www.mailcripty.eu e www.mailcripty.com verso https://mailcripty.com, mantenendo le caselle email e gli indirizzi di servizio (WKD, MTA-STS) attivi sui propri domini.
- [x] Verificare il reindirizzamento nel server di sviluppo: 301 con percorso e parametri conservati, endpoint WKD e MTA-STS non reindirizzati, localhost invariato; 14 test superati, build OK.

- [x] Aggiungere e verificare compilazione e modifica dei dati fiscali in Impostazioni → Fatture: 7 test superati, salvataggio/ricarica/ripristino nel browser con richieste fiscali simulate a 1280 e 429 px; campi Paddle business/address verificati nei test. Nessuna modifica ai dati reali dell’account.
- [ ] Verificare la fattura PDF emessa da Paddle dopo un pagamento reale con dati aziendali — richiede un acquisto dell’utente.

- [x] Aggiornare le dipendenze alte/critiche correggibili senza aggiungere o rimuovere dipendenze dirette: MCP, DOMPurify, postal-mime, Zod, Electron, Vite e dipendenze indirette cross-spawn, body-parser, undici e ws. Scansione produzione senza alte/critiche; aggiornati entrambi i lockfile.
- [x] Verificare compilazione di produzione e accesso: build riuscita, 38 test superati, rifiuto credenziali non valide e sessione autorizzata fino alla richiesta Master Password verificati nel browser. OAuth Apple reale e accesso con password valida non esercitati.
- [ ] Eliminare la vulnerabilità alta residua di tar — Capacitor CLI portato a 8.7.1 (tar 8); resta tar 7 in electron-builder 26 (app-builder-lib e node-gyp 12): attende electron-builder 27 stabile, oggi solo alpha. Niente override.
- [x] Configurare Dependabot (.github/dependabot.yml): solo correzioni di sicurezza per npm e Gradle, aggiornamenti settimanali raggruppati per le GitHub Actions. Da attivare su GitHub: Dependabot alerts e security updates.

- [x] Abilitare chatbot visitatori con Turnstile obbligatorio, sessioni firmate, limiti atomici in Cloud, avvisi in 70 lingue caricati su richiesta e modulo ticket integrato; nessun indirizzo di assistenza esposto dal widget.
- [x] Verificare widget e modulo in tutte le 70 lingue a 533 px, risposte anonime reali IT/EN/AR/LA, salvataggio e rimozione dei ticket di prova, permessi diretti negati, richieste abusive rifiutate; 26 test superati e build OK. Traduzioni automatiche, non riviste da madrelingua; pubblicazione non eseguita.

## Correzioni della scansione di sicurezza selezionata
- [x] Proteggere identità del profilo, classificazione spam del destinatario e dimensione reale degli allegati; prove transazionali annullate sul database hanno bloccato modifiche vietate senza bloccare quelle ammesse.
- [x] Impedire apprendimento spam ripetuto o simultaneo e assegnazione a se stessi di piani a pagamento, anche tramite accesso diretto ai dati.
- [x] Limitare importazioni di cassette sicure a una copia nella casella di chi importa, senza attribuire contenuti non verificabili al mittente originale; ridurre i link desktop a un’ora.
- [x] Rafforzare avvisi esterni con prova/piano per le cassette sicure, link legato alla cassetta e dominio ufficiale; destinatari e contenuti consegnati derivano dai record salvati.
- [x] Verificare le correzioni: 39 test automatici superati, prove transazionali sul solo account temporaneo annullate, credenziali errate rifiutate e accesso temporaneo fino alla generazione delle chiavi verificati nel browser; manifest desktop disponibile e build OK. Il controllo rapido del database non trova problemi; la scansione approfondita del codice non è stata ripetuta.
- [x] Due avvisi sui destinatari esterni: posta mantenuta libera, protezioni sul mittente aggiunte, avvisi accettati dall’utente come comportamento previsto.

## Posta degli utenti separata dalle notifiche ufficiali
- [x] Mittente «via MailCripty» per email esterne, risposte automatiche e avvisi delle cassette sicure, con nota bilingue «non è una comunicazione ufficiale»; le notifiche del servizio restano «MailCripty». Destinatari liberi.
- [x] Reclami spam e indirizzi inesistenti attribuiti all’account che ha spedito; 3 reclami in 30 giorni sospendono il solo invio esterno, riattivabile dall’admin in MailManager (il conteggio riparte). 13 nuovi test superati, invio reale di prova accettato, eventi non firmati rifiutati (401), build OK.
- [ ] Pubblicare: gli eventi di recapito arrivano solo al sito pubblicato. Non verificati: un reclamo reale di un provider e la colonna «Invio esterno sospeso» nel pannello admin (richiede accesso admin con verifica a due fattori).
- [x] Due avvisi dell’invio esterno accettati dall’utente come comportamento previsto del servizio di posta (14/12/2026); nessuna segnalazione attiva.

## Email tradotte in formato originale
- [x] La traduzione locale conserva la grafica HTML (tabelle, colori, pulsanti, link, immagini): si traducono solo i testi visibili; «Originale/Traduzione» e «Solo testo» restano disponibili. 6 nuovi test superati; verificato nel browser con una traduzione reale inglese→italiano a 1280 e 452 px sul lettore isolato, non nella cassetta autenticata. Pubblicazione non eseguita.

## Articolo sul caso Mailbird
- [x] Articolo bilingue IT/EN sull'attacco alla supply chain di Mailbird Next 4.38.2 (fatti dall'avviso ufficiale del 14/12/2026), con le verifiche dell'app desktop MailCripty e i loro limiti. Pubblicazione non eseguita.
- [x] Master Password con Argon2id (64 MiB, 3 passate) in Web Worker, migrazione automatica al primo sblocco, chiave privata non esportabile, impronta SHA-256, validazione chiavi pubbliche.
- [x] Messaggi v2 con `keyId` come AAD: campi `key_id`/`sender_key_id` su posta e `key_id` su bozze; scrittura attiva per posta, bozze, importazione .eml, alias condivisi (consegna e copie inviate), risposta e importazione delle cassette sicure. Messaggi precedenti leggibili. 31 test superati, build OK; invio e lettura reali in una cassetta sbloccata non esercitati.
- [ ] Pubblicare il nuovo formato: il sito pubblicato non apre ancora i messaggi v2 scritti dall'anteprima. Restano nel formato precedente l'HTML originale della posta esterna (cifrato dal server in ricezione) e i contenuti delle cassette sicure protetti dal codice.

- [x] Lettore email: tasti Segna già letta/da leggere, Posticipa, Traduci, Cestina e Archivia su una sola riga sotto l'avviso «Questa email NON è criptata»; HTML/Solo testo a destra del consenso immagini. Disposizione verificata in isolamento a 1280 e 642 px (una riga, senza scorrimento); a 390 px la riga scorre in orizzontale. Cassetta autenticata non esercitata.
- [ ] Pubblicare le app desktop 1.0.3 (Windows, macOS, Linux x64 già impacchettate nei File, cartella desktop-1.0.3): attende la chiave di firma DESKTOP_UPDATE_PRIVATE_KEY dall'utente; poi firmare, caricare i pacchetti, aggiornare versione, impronte e firme.

## Calendario importabile ed esportabile
- [x] Importazione .ics manuale con anteprima, duplicati saltati, ricorrenze per 12 mesi ed eventi passati senza promemoria; esportazione .ics manuale; nessuna sincronizzazione automatica. 7 test dedicati superati; prova browser simulata con importazione, reimportazione senza duplicati, download e schermo stretto riuscita. Nessun dato reale modificato.

- [x] Aggiungere «Aggiungi al calendario» alle azioni dell’email su due righe, con lettura locale di data/ora da testo, iCalendar e link Google/Outlook/Apple e finestra di conferma; tre promemoria email pre-selezionati (3 giorni, 1 giorno, 3 ore) anche per eventi creati a mano.
- [x] Verificare calendario e finestra email: 29 test superati; creazione, tre avvisi, salvataggio dalla finestra ed eliminazione degli eventi di prova riusciti; spazi superiori della posta compattati. Cassetta completa con Master Password non esercitata.

- [x] Preparare il nodo MX di prova (`infra/mx-gateway`, guida in `docs/mx-proprietari.md`): 7 test superati; gateway avviato nel sandbox con API simulata e invii SMTP reali (consegna, STARTTLS, relay negato, utente inesistente, API in errore/spenta, due destinatari, messaggio troppo grande, DMARC reject).
- [ ] Installare il nodo su un server europeo e provarlo con posta reale su `mxtest.mailcripty.com` — attende il server, il record DNS e il reverse DNS dell'utente. Docker, certificato e `setup.sh` non sono stati eseguiti nel sandbox.

## Allegati Hetzner
- [x] Collegare nuovi allegati in uscita e in ingresso, con lettura compatibile dei precedenti e verifica autorizzazioni; alias condivisi legati allo stesso invio e alle assegnazioni correnti.
- [x] Verificare test, compilazione e collegamento reale al bucket: 36 test superati, caricamento/lettura/cancellazione reale di un file cifrato senza dati personali; download anonimo negato nel browser, build OK.
- [ ] Verificare invio/apertura/download nella cassetta sbloccata: richiede interazione dell’utente; nessuna Master Password richiesta in chat.
- [ ] Pulizia automatica degli oggetti dopo cancellazione definitiva manuale o programmata: attende approvazione della coda di pulizia condivisa (problema preesistente; nessuna migrazione dei file storici).

## Posta in arrivo affidabile
- [x] Consegna tutto-o-niente: se un allegato non si archivia non resta alcuna email incompleta e chi consegna riprova; doppioni riconosciuti per casella (anche negli alias condivisi); casella piena o sospesa rifiutata subito. Worker Cloudflare pubblicato con due ritentativi. 18 nuovi test superati; prova reale ripetuta su una casella di prova (una sola email salvata, dati di prova rimossi).
- [x] Policy MTA-STS di mailcripty.com: aggiunto in anticipo mx1.mailcripty.com, modalità testing invariata.
- [x] Nessuna perdita silenziosa in ricezione: allegati oltre i limiti rifiutati (413), chiave mancante o cifratura fallita fanno riprovare (503), allegati bloccati o illeggibili segnalati con avviso, consegna «completata» solo a salvataggio finito, errori di ricerca del destinatario e MIME illeggibile fanno riprovare, doppioni riconosciuti dal contenuto anche senza Message-ID. Una prova per ogni punto.
- [x] Invii programmati in sospeso: il motivo (account sospeso, destinatario non disponibile, invio esterno in pausa, mittente non più dell'account) è registrato sul messaggio, mostrato nell'elenco e comunicato all'autore con un solo avviso email; il messaggio parte da solo quando il blocco è rimosso. Non provato dal vivo.
- [ ] Ripubblicare il Worker Cloudflare (decisione del proprietario): la versione nel codice rifiuta i messaggi illeggibili e tratta il 413 come definitivo; quella pubblicata è ancora la precedente.
- [ ] Pubblicare il sito: finché non è pubblicato, mailcripty.com usa ancora la consegna precedente (il Worker già riprova, ma i doppioni non vengono riconosciuti).
- [ ] Spostare i record MX di mailcripty.com su mx1: attende la decisione dell'utente e, consigliato, un secondo nodo e un monitoraggio.


## Monitoraggio CCC
- [x] Controllo CCC ogni giovedì alle 08:15 UTC (09:15 Italia in inverno, 10:15 in estate), archivio delle sole novità e riepilogo riservato nel pannello amministratore.
- [x] Feed reale verificato: 20 notizie iniziali escluse, controlli ripetuti senza duplicati; accessi anonimi rifiutati, riepilogo e aggiornamento verificati nell’account amministratore a 1280/449 px, revisione senza rilievi.
- [ ] Pubblicare il sito per rendere disponibile il nuovo controllo settimanale al pianificatore; prima esecuzione automatica del giovedì non ancora osservata.

## Correzioni dal documento di sicurezza
- [x] Policy del sito pubblico ristretta, caratteri e bandiere locali, segnalazioni CSP senza dati personali, anti-robot su recupero password e attivazione dal link protetto; provati nel browser con la policy pubblica, traduttore incluso.
- [x] Attivazione dei domini aziendali solo dopo verifica DNS e accesso alla posta solo con abbonamenti reali.
- [x] Filtro antispam: controllo AI spento all'inizio, attivo solo con il consenso di chi riceve; dichiarato nella pagina Privacy.
- [ ] Pubblicare il sito per attivare le correzioni online; azioni DNS (DMARC, TLS-RPT) a cura dell'utente.

## Scansione selezionata del 29 dicembre: accessi alla posta
- [x] Proteggere allegati, quote, posta programmata, appartenenza e proprietà aziendale, chiavi personali, motivazioni di eliminazione e cartelle delle regole; 8 problemi raggruppati risolti, nessun altro rilievo modificato o ignorato.
- [x] Verificare caricamento/download/anteprima/inoltro/immagini incorporate tramite lettori condivisi, regole in ricezione e applicazione manuale, elenco admin e MailManager, ricerca membri e chiavi dei link sicuri; controllati i percorsi interessati senza cambiare messaggi già inviati.
- [x] 20 test automatici superati; prove transazionali sul database annullate (divieti e operazioni ammesse, copia del destinatario intatta), pannello admin verificato nel browser con account temporaneo e dopo ricarica; ruolo temporaneo rimosso. Build OK, revisione indipendente senza rilievi critici/alti.
- [x] Riservare gli indirizzi aziendali (membri e alias) all'approvazione della piattaforma; provato nel database e nel pannello amministratore.
- [x] Far imparare l'antispam condiviso solo da segnalazioni approvate; 51 impronte esistenti intatte.
- [x] Richiedere la prova di sblocco per leggere/esportare posta non cifrata e scrivere in chat; provata con account temporaneo.
- [ ] Dopo la pubblicazione, verificare che il primo sblocco dal sito pubblico abbia attivato la protezione per tutti; attende la pubblicazione.
- [ ] Decidere se richiedere lo sblocco anche per inviare email e per la pagina Gmail; attende risposta dell'utente.
- [ ] Pubblicare le modifiche applicative: le restrizioni dei dati sono già attive in Lovable Cloud, il nuovo elenco amministrativo e i controlli applicativi attendono pubblicazione.

- [x] Warrant Canary con avviso di scadenza, rinnovo firmato in Amministrazione, file pubblici e promemoria; contatti di vulnerabilità su security@ e canonical su mailcripty.com.
- [ ] Inserire la chiave pubblica Ed25519 — attende il contenuto di canary.pub dal titolare.
- [x] Attivata la casella security@mailcripty.com sull’account amministratore; email di prova ricevuta, nome ancora riservato agli altri utenti.

## Articolo sui tre pilastri di sicurezza
- [x] Creare articolo IT/EN su cifratura ibrida, modulo aperto allineato e doppia firma desktop, senza riferimenti a implementazioni recenti; data confermata 20 gennaio 2027 alle 00:10 UTC.
- [x] Verificare catalogo, data futura e lettura IT/EN in anteprima: 7 test superati, cambio lingua e data simulata nel browser riusciti; build OK.
- [x] Piano editoriale confermato dal titolare: i cinque articoli futuri alle 00:10 UTC, tre pilastri spostato al 20 gennaio.

- [x] Blog multilingue: memorizzate le 20 lingue principali, autore «Luke Algers» su tutti i 24 articoli, inglese prima dell'italiano, selettore lingua e hreflang su ogni articolo, corpi tradotti caricati solo all'apertura. 13 test verdi, build OK; articolo tedesco aperto nel browser con selettore e hreflang corretti.
- [x] Completate le traduzioni di tutti i 13 articoli nelle 20 lingue (86 aggiunte); catalogo aggiornato e test di completezza. Traduzioni automatiche, non riviste da madrelingua.
- [x] Scrivere l'articolo bilingue «Post-quantum email protection» / «Protezione post-quantum delle email», autore Luke Algers, data provvisoria 24 gennaio 2027; 14 test del blog superati e pubblicazione/cambio lingua verificati nel browser.
- [x] Integrate le 18 traduzioni del nuovo articolo post-quantum: 20 lingue totali, catalogo aggiornato, 15 test superati, data programmata e arabo RTL con ritorno inglese verificati nel browser. Traduzioni automatiche, non revisionate da madrelingua.

- [x] Ridurre app e assistenza alle 20 lingue principali e conservare le altre 50 in `archive/lingue-70`.
- [x] Tradurre in 18 lingue i testi dell'interfaccia rimasti in inglese (download, calendario, guida, interoperabilità, controllo AI, datacenter) e sistemare i test falliti: tutti superati, build OK; download, guida e home verificati nel browser in 7 lingue. Traduzioni automatiche, non riviste da madrelingua.

- [x] Riepilogo 2026 in Storie verticali: copertina, nascita, codice aperto, Argon2id e RSA + ML-KEM senza date, 9 guide in 20 lingue, ringraziamento.
- [x] Mettere «Scarica immagini» e «Traduci immagini / Più tempo» su una sola riga con carattere stretto, cornice leggera e senza icona davanti a «Scarica immagini»: verificato a 1280/921/619 px su una riga e 390/360 px su due, nessuna fuoriuscita, 6 test superati, build OK. Salvataggio su account reale non esercitato; online attende pubblicazione.

## Revisione testi Home
- [x] Allineate le sette rifiniture nelle 20 lingue, mantenendo 25 MB pubblici e i limiti tecnici invariati; metadati Home coerenti.
- [x] Verificati i nove testi aggiornati in tutte le 20 lingue nel browser, arabo RTL e layout a 621 px senza fuoriuscite; build OK. Traduzioni non revisionate da madrelingua; completate anche le 5 chiavi del riquadro sicurezza in 18 lingue, 10 test delle lingue superati.

## Importazione email da SSD
- [x] Importatore desktop EML/MBOX a blocchi con checkpoint cifrato, controlli di percorso e ripresa; test SSD sintetici superati.
- [x] Archivio cloud cifrato su Hetzner, prenotazioni atomiche incluse nelle quote, duplicati, lettura privata e coda di pulizia a gruppi; migrazioni applicate e RLS/grants verificati, pianificatore gestito attivo (nuovo endpoint disponibile dopo pubblicazione).
- [x] Modalità ibrida 12/24 mesi e consultazione locale con cursore indipendente dall’importazione; provate nel browser con account e SSD sintetici, EML scaricato e HTML isolato verificati.
- [x] Ricerca automatica limitata a 24 mesi/2.000 voci, 581 test superati, build OK; due casi limite della revisione risolti con test di regressione.
- [ ] Distribuire il nuovo desktop e verificare SSD fisico da 100 GB: richiede pacchetto installato e SSD del cliente.

- [ ] Verificare un upload reale di importazione da 100 MB e CORS Hetzner (ETag/Content-Range/Range): richiede account con importazione cloud attiva e nuovo desktop. Nessun archivio originale spostato dal cliente.
