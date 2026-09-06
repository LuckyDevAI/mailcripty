# Blocco completo MailManager

## Obiettivo
Rendere impossibile aggirare la sospensione dell’account o il congelamento della casella tramite accesso diretto, sessioni già aperte, chiamate server o percorsi alternativi di invio e ricezione.

## Interventi
- Applicare la sospensione nel controllo centrale delle pagine riservate: una sessione già aperta viene disconnessa e non può entrare nelle aree dell’account.
- Applicare lo stesso controllo a tutte le funzioni server autenticate, così una chiamata diretta non può bypassare l’interfaccia.
- Rafforzare nel database i vincoli su messaggi e cassette protette, mantenendo il blocco di invio e ricezione anche per processi privilegiati e integrazioni esterne.
- Bloccare la consegna programmata e le risposte automatiche quando mittente o destinatario risultano sospesi o congelati.
- Verificare i flussi principali con controlli mirati e scansione dei riferimenti residui.

## Comportamento atteso
- **Sospensione:** impedisce l’uso dell’account e della posta, anche con una sessione già esistente.
- **Congelamento email:** lascia possibile l’accesso alle altre aree, ma impedisce invio e ricezione da ogni canale.
- **Riattivazione:** ripristina automaticamente il comportamento normale senza modificare i messaggi esistenti.

## Dettagli tecnici
La protezione sarà multilivello: controllo centrale della sessione, middleware delle operazioni autenticate e vincoli atomici nel database. L’interfaccia resta un’indicazione visiva, non il confine di sicurezza.
