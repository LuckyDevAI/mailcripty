# Completare la condivisione delle email degli alias

## Regola da rispettare
Ogni nuova email ricevuta da un alias condiviso e ogni risposta inviata da quell’alias devono essere leggibili da titolare e Manager assegnati, allegati compresi. Le email cifrate devono avere una copia protetta con la chiave di ciascun partecipante. Gli invii programmati devono diventare ricevuti/inviati soltanto alla consegna.

## Esito del controllo completo
Il precedente riepilogo riguardava **solo l’invio interno cifrato immediato**: non certifica ancora tutti i percorsi. In questa verifica ho letto i percorsi sotto elencati e le regole effettive del database; ho rieseguito i 26 test della correzione precedente, tutti superati.

| Dove si incontra la regola | Esito del codice letto |
|---|---|
| Nuova email interna cifrata, anche verso il proprio alias | Corretto: scopre titolare e Manager, ricontrolla destinatari/chiavi e salva copie cifrate separate. |
| Risposta interna a un alias condiviso | La consegna cifrata è corretta. Il comando Rispondi, però, non seleziona automaticamente come mittente l’alias che ha ricevuto l’email: può rispondere dall’indirizzo personale e saltare la condivisione delle risposte. |
| Rispondi a tutti, inoltro e destinatari multipli | Riutilizzano lo stesso invio; ereditano le differenze fra modalità cifrata e non cifrata. L’inoltro recupera gli allegati localmente, ma la successiva copia nella posta inviata degli altri partecipanti non li conserva. |
| Invio interno senza cifratura, dopo conferma | Non corretto: scrive una sola copia per il destinatario titolare e non condivide la posta inviata. Gli allegati sono preparati solo per quel destinatario. |
| Posta inviata da un alias condiviso, cifrata | Parziale: altri partecipanti ricevono il testo cifrato, ma la copia perde allegati, collegamento alla conversazione e riferimento alla risposta. Le chiavi mancanti vengono ignorate dalla ricerca dei partecipanti. |
| Invio interno cifrato programmato | La preparazione conserva data e copie per i destinatari. Manca la copia programmata nella posta inviata degli altri partecipanti dell’alias mittente. La consegna automatica tratta le copie come invii separati, senza un controllo unitario del mittente originario e delle assegnazioni. |
| Invio esterno non cifrato immediato | Condivide il testo nella posta inviata degli altri partecipanti, ma gli errori di copia vengono solo registrati. Non garantisce quindi che tutti vedano l’invio. Gli allegati esterni non sono supportati: limite esistente, non introdotto da questa correzione. |
| Invio esterno non cifrato programmato | Non corretto: non prepara le copie per gli altri partecipanti e l’attività automatica non le aggiunge. Va preservato un solo invio esterno, senza reinviare ogni copia condivisa. |
| Ricezione esterna tramite inoltro della posta, anche domini aziendali e varianti europee/internazionali | Distribuisce testo, HTML protetto e allegati per partecipante. Tuttavia, conferma successo anche se una copia per Manager fallisce; le regole personali vengono applicate soltanto al titolare e la classificazione del titolare viene riutilizzata per tutti. |
| Nuovo messaggio esterno con link protetto | Non corretto per la posta condivisa: salva soltanto la conversazione del mittente effettivo, senza copie nella posta inviata degli altri partecipanti. Gli allegati nel link protetto restano non supportati. |
| Risposta del destinatario dal link protetto | Non corretto: il browser ottiene una sola chiave e il server consegna soltanto al mittente effettivo, non a tutti i partecipanti dell’alias. |
| Importazione di una conversazione protetta nell’account del destinatario | È un’operazione individuale protetta dalla verifica del destinatario, non un nuovo invio. Non va usata per distribuire retroattivamente conversazioni già ricevute. |
| Risposte automatiche fuori sede | Non corretto: dipendono da `sender_id`; le copie interne dei Manager, volutamente senza questo campo per evitare duplicati negli Inviati, vengono scambiate per posta esterna. Anche le risposte automatiche dirette a un alias condiviso non distribuiscono copie a tutti. Gli invii automatici dall’alias non compaiono nella posta inviata condivisa. |
| Posta in arrivo, Inviati, ricerca e download degli allegati | Lettura e decifratura supportano già le copie personali. Dipendono però dalle copie e dai metadati che i percorsi sopra devono creare. |
| Elenco Programmati e accesso tramite assistente collegato | L’interfaccia principale esclude i programmati dall’Arrivo; gli strumenti collegati di elenco e conteggio non filtrano lo stato e possono presentarli come ricevuti prima della consegna. |
| Bozze | Restano personali e cifrate: non sono email inviate. Nessuna condivisione retroattiva da aggiungere. Il mittente dell’alias non è conservato nella bozza e va mantenuto quando si riprende una risposta. |
| Cestino, archiviazione, lettura, preferiti, filtri e posticipo | Operano sulla copia personale. Non verranno sincronizzati forzatamente né cambiati sulle email già consegnate. |
| Gestione Manager/assegnazioni e selettore mittente | Le assegnazioni sono decise dall’Admin e l’alias attivo autorizzato è disponibile al Manager. Non occorre cambiare ruoli, quote o assegnazioni. |
| Risoluzione degli indirizzi e funzioni del database | Identificano correttamente un titolare, alias attivi e varianti dei domini; non effettuano la distribuzione da sole. Le regole effettive proteggono copie e allegati per partecipante e bloccano account sospesi/congelati. Vanno mantenute. |
| API per applicazioni esterne | Invia tramite un mittente fisso autorizzato e non salva posta inviata: se quel mittente è un alias condiviso, manca la sua traccia per i partecipanti. Non va ampliato l’elenco di mittenti o destinatari autorizzati. |
| Esportazioni e report amministrativi | Leggono le copie già accessibili all’account o metadati autorizzati. Non creano consegne e non richiedono condivisioni retroattive. |
| Pulizia antispam, apprendimento, scadenza link, avvisi di spazio/prova e calendario | Non distribuiscono nuove conversazioni degli alias; regole e messaggi amministrativi individuali restano invariati. |
| App desktop Windows/macOS/Linux e Android | Caricano lo stesso sito: non hanno un invio separato. Il codice è stato letto; i pacchetti installati non sono stati eseguiti in questa verifica. |

## Correzioni da realizzare
1. Usare una gestione comune delle copie per nuovi invii interni cifrati e non cifrati, posta inviata e risposte: includere conversazione, data programmata e allegati per ciascun partecipante.
2. Quando si risponde a un’email ricevuta su un alias condiviso ancora autorizzato, proporre quell’alias come mittente; conservarlo nella bozza. Ricontrollare sempre l’autorizzazione al momento dell’invio.
3. Preparare insieme le nuove copie programmate e consegnarle come un unico invio logico. Non far partire email esterne duplicate per le copie negli Inviati e non mostrarle come ricevute prima della consegna. Se autorizzazioni o chiavi cambiano, non consegnare silenziosamente a un gruppo incompleto.
4. Completare il messaggio con link protetto e le **nuove risposte** del destinatario con copie cifrate individuali per gli attuali partecipanti autorizzati. Non cambiare codice, scadenza o contenuto delle conversazioni già inviate.
5. Rendere rilevabili e recuperabili le copie esterne fallite senza duplicare le copie riuscite; applicare a ciascuno le sue regole e preferenze già salvate, senza modificarle.
6. Risolvere le risposte automatiche per indirizzo effettivo, non per presenza di `sender_id`; distribuire i nuovi messaggi e registrarne la posta inviata condivisa, preservando impostazioni e limiti automatici esistenti.
7. Registrare le nuove email dell’API esterna per i partecipanti soltanto se il mittente già autorizzato risulta un alias condiviso, senza cambiare permessi o destinatari ammessi.

## Dati da lasciare intatti
- Nessuna ricostruzione o modifica di email già inviate, ricevute, eliminate definitivamente o conversazioni concluse.
- Nessuna modifica a Manager, assegnazioni, quote, piani, sospensioni, impostazioni o dati di esempio.
- Nessuna esposizione delle chiavi private; la cifratura interna e dei link resta nel browser.
- Nessuna aggiunta del supporto allegati agli invii esterni o ai link protetti in questo intervento.
- Nessuna modifica alla frequenza delle attività automatiche.

## Dettagli tecnici
- Aggiungere solo metadati di coordinamento per i nuovi invii/copie, con identità dell’invio originario e vincoli di unicità per destinatario/tipo di copia. Nessun backfill dei messaggi precedenti.
- Centralizzare scoperta del gruppo, validazione chiavi, persistenza delle copie e risultati di consegna nei moduli degli alias condivisi. Le funzioni autenticate continuano a verificare account e mittente; gli endpoint pubblici conservano la verifica del chiamante o del codice del link.
- Preservare RLS, MFA, controlli di moderazione e quote. Qualunque nuova struttura di coordinamento deve avere accesso minimo esplicito, senza allargare l’accesso a messaggi o chiavi.
- Collegare metadati degli allegati e conversazioni alle copie nuove; completare il caricamento prima di dichiarare pronta una consegna con allegati.
- Consegna automatica idempotente per invio logico, distinguendo le copie negli Inviati dai messaggi da trasmettere realmente. Chiavi/assegnazioni non più valide richiedono ripreparazione dal browser, non ricifratura sul server.

## Verifica e limiti attuali
- Conservare i 26 test esistenti e aggiungere casi per ogni regola corretta: invio non cifrato, copie degli Inviati con allegati, link protetto e risposta, programmazione, revoche, errori parziali, automazioni e lettura tramite assistente.
- Ripetere con account temporanei il percorso reale: mittente → titolare e Manager → risposta del Manager → replica ricevuta da entrambi, aprendo anche gli allegati e rileggendo gli Inviati condivisi.
- Provare la consegna programmata attraverso l’attività effettiva e verificare che una sola email esterna venga trasmessa per invio.
- **Già provato nel turno precedente:** invio interno cifrato immediato, allegato leggibile dai due partecipanti e scambio completo di risposte; dati temporanei rimossi.
- **Ancora non provato:** consegna differita reale, tutti i nuovi percorsi sopra, trasporto email esterno end-to-end e pacchetti desktop installati. La pubblicazione della precedente correzione resta necessaria per portarla sul sito pubblico.

Il controllo completo è concluso; queste ulteriori correzioni sono in attesa dell’approvazione del piano perché coinvolgono insieme copie cifrate, risposte protette e consegna automatica.