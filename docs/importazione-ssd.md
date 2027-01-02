# Importazione email da SSD

## Dove si trova

Impostazioni → Importa email da SSD. La Cassetta Postale deve essere sbloccata con la Master Password. Il comando di selezione della cartella è presente soltanto nel nuovo guscio desktop; i pacchetti già distribuiti non hanno ancora il ponte SSD. Il vecchio comando «Importa email (.eml)» resta separato e invariato.

## Preparazione

Esportare sul computer del cliente EML o MBOX già leggibili. Le chiavi e i formati cifrati di un concorrente non sono importati direttamente. Usare un SSD cifrato con BitLocker, FileVault o VeraCrypt e un filesystem adatto ai file grandi, non FAT32. L’app richiede una conferma dell’utente: non può certificare che il volume sia realmente cifrato.

## Importazione

- Tutto lo storico, oppure ultimi 12/24 mesi; 24 mesi è l’impostazione iniziale.
- I messaggi senza data leggibile restano locali nelle modalità ibride.
- Un messaggio originale EML/MBOX può occupare fino a 100 MiB. Un messaggio più grande o un MBOX non riconosciuto interrompe l’importazione con un errore visibile, senza essere saltato automaticamente.
- Lettura locale e cifratura a blocchi da 5 MiB. Ogni messaggio usa una chiave AES casuale avvolta per l’account, con autenticazione di indice, ultimo blocco e metadati.
- Il MIME originale, inclusi gli allegati, viene conservato cifrato su Hetzner; nel cloud applicativo restano metadati cifrati, riferimenti e dimensioni. Oggetto, cartella e mittente non sono trasmessi in chiaro.
- La somma degli archivi importati e delle prenotazioni conta nella quota del piano. Non è incluso un aumento automatico a 100 GB.
- Pausa interrompe il caricamento corrente. Riprendi rilegge il messaggio corrente con la stessa chiave/nonce; una consegna completata viene riconosciuta tramite SHA-256 del MIME originale.
- I checkpoint sul computer sono cifrati con l’archivio credenziali del sistema operativo; il backend Linux `basic_text` è rifiutato. Senza un archivio sicuro, la pausa in finestra resta disponibile, ma il checkpoint non viene scritto.
- Uscire dalla pagina o disconnettersi revoca la cartella selezionata. Dopo un riavvio occorre riselezionare la cartella. Il checkpoint mostra la sessione precedente; la scansione riparte e verifica i duplicati sul server senza ricaricare quelli completati. Non assume che l’ordine dei file sia rimasto identico.
- Il cursore di consultazione locale è indipendente: sfogliare il SSD non fa avanzare un’importazione in pausa.

## Lettura e allegati

Lo storico cloud si legge nella stessa sezione, 50 messaggi per pagina, anche nel browser. Si scarica soltanto il messaggio aperto e lo si decifra sul dispositivo. Il contenuto HTML passa dal lettore condiviso con sanificazione, iframe isolato e consenso immagini. Il download EML contiene gli allegati originali, apribili in un client di posta; non sono inseriti come nuovi allegati nei messaggi consegnati. Lo storico locale richiede il SSD collegato e il desktop aggiornato.

## Pulizia e quote

Eliminare una copia importata non modifica il SSD originale. La cancellazione dell’account o di un’importazione lascia una coda indipendente dall’account per rimuovere gli oggetti. Si attendono almeno 20 minuti prima della rimozione fisica per far scadere gli URL di caricamento già emessi; il processo riprova in caso di errore. La chiamata gestita `mail-import-storage-cleanup`, 08:15–21:15 UTC ogni ora, richiede la pubblicazione della nuova pagina server. Ogni chiamata elimina fino a 1.000 oggetti completati e interrompe fino a 10 caricamenti incompleti.

I contatori preesistenti di posta visibile e di controllo quota continuano ad avere le rispettive regole di visibilità; entrambi includono gli importati. Non sono stati unificati e i file preesistenti non sono stati spostati.

## Verifiche e limiti

La ricerca automatica della posta è limitata a 24 mesi e 2.000 voci, con massimo 16.000 caratteri del corpo per voce. Non indicizza automaticamente lo storico importato.

Test automatici coprono cifratura e integrità, ricostruzione del MIME, duplicati, modalità ibride, parser e controlli SSD, cursori separati, autorizzazioni, dimensioni firmate, pulizia ritentabile e date di paginazione. La prova browser utilizza un account temporaneo con messaggi sintetici e un ponte SSD simulato; lettura locale, download EML e modalità ibrida sono stati esercitati su desktop/mobile. Un SSD fisico da 100 GB, un upload reale di importazione da 100 MB, prestazioni su 200.000 messaggi e packaging/distribuzione dei nuovi desktop restano da verificare.

Il bucket Hetzner deve consentire PUT/GET da mailcripty.com, .eu e .app e restituire `ETag`, `Content-Range`, con supporto all’intestazione `Range`. La configurazione corrente non è stata modificata da questa implementazione. I nuovi testi dettagliati sono in italiano e inglese; le altre lingue usano l’inglese come ripiego.
