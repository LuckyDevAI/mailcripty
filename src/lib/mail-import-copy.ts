const en = {
 desktop:'Selecting an SSD requires the updated MailCripty desktop app. The imported cloud archive can also be read here in the browser.',
 title:'Import email from SSD', intro:'Export readable EML/MBOX files on your own encrypted SSD. MailCripty re-encrypts them on your computer before upload; keys from another provider are not imported.',
 choose:'Select SSD folder', start:'Start / resume import', pause:'Pause', close:'Disconnect SSD', mode:'Import into the cloud', all:'Entire archive', recent12:'Last 12 months', recent24:'Last 24 months',
 consent:'I confirm that the SSD is encrypted and authorize uploading the selected messages, encrypted, to my MailCripty archive on Hetzner.',
 local:'Browse SSD locally', next:'Next local message', cloud:'Cloud archive', refresh:'Refresh archive', more:'Next 50', previous:'First page', open:'Open', remove:'Delete', confirmDelete:'Permanently delete this imported copy? The SSD original is not changed.',
 empty:'No imported email on this page.', unlock:'Unlock your mailbox to import or read the archive.', error:'Operation interrupted. Reconnect the SSD or retry; the current message is not skipped.',
 ready:'Ready', pending:'Incomplete — resume or delete', downloaded:'Download original EML', stats:'Messages checked', uploaded:'Uploaded', kept:'Kept on SSD', duplicates:'Already imported',
 hybrid:'Older messages and messages without a readable date stay on the SSD. Local reading requires the connected SSD. The cloud remains within the space of your plan; this is not an automatic 100 GB upgrade.',
 finished:'All messages in the selected folder were checked.', checkpoint:'Previous session', volatile:'This device cannot encrypt checkpoints. Pause/resume works while this window remains open; after restart, reselect the folder and duplicates are checked in the cloud.',
 review:'Inspect this local message before continuing', attachments:'Attachments', attachmentInfo:'The original EML includes every attachment. Download it to open attachments in your mail application.',
};
const it: typeof en = {
 desktop:'Per selezionare il SSD serve l’app desktop MailCripty aggiornata. L’archivio già importato nel cloud si può leggere anche qui dal browser.',
 title:'Importa email da SSD',intro:'Esporta file EML/MBOX leggibili sul tuo SSD cifrato. MailCripty li ricifra sul tuo computer prima del caricamento; non importa le chiavi di altri provider.',
 choose:'Seleziona cartella SSD',start:'Avvia / riprendi importazione',pause:'Pausa',close:'Scollega SSD',mode:'Importa nel cloud',all:'Tutto lo storico',recent12:'Ultimi 12 mesi',recent24:'Ultimi 24 mesi',
 consent:'Confermo che il SSD è cifrato e autorizzo il caricamento dei messaggi selezionati, cifrati, nel mio archivio MailCripty su Hetzner.',
 local:'Consulta SSD in locale',next:'Prossimo messaggio locale',cloud:'Archivio nel cloud',refresh:'Aggiorna archivio',more:'Successivi 50',previous:'Prima pagina',open:'Apri',remove:'Elimina',confirmDelete:'Eliminare definitivamente questa copia importata? L’originale sul SSD non viene modificato.',
 empty:'Nessuna email importata in questa pagina.',unlock:'Sblocca la Cassetta Postale per importare o leggere l’archivio.',error:'Operazione interrotta. Ricollega il SSD o riprova: il messaggio corrente non viene saltato.',
 ready:'Pronto',pending:'Incompleto — riprendi o elimina',downloaded:'Scarica EML originale',stats:'Messaggi controllati',uploaded:'Caricati',kept:'Conservati sul SSD',duplicates:'Già importati',
 hybrid:'I messaggi più vecchi e quelli senza data leggibile restano sul SSD. Per consultarli in locale il SSD deve essere collegato. Il cloud resta entro lo spazio del piano: non viene attivato automaticamente un pacchetto da 100 GB.',
 finished:'Controllati tutti i messaggi della cartella selezionata.',checkpoint:'Sessione precedente',volatile:'Questo dispositivo non può cifrare i checkpoint. Pausa e ripresa funzionano finché la finestra resta aperta; dopo un riavvio riseleziona la cartella: i duplicati vengono verificati nel cloud.',
 review:'Consulta questo messaggio locale prima di continuare',attachments:'Allegati',attachmentInfo:'L’EML originale contiene tutti gli allegati. Scaricalo per aprirli nella tua applicazione di posta.',
};
export const mailImportCopy=(lang:string):typeof en=>lang==='it'?it:en;
