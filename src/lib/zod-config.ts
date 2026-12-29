/**
 * Da importare prima di creare schemi Zod usati nel browser: senza questa opzione
 * Zod prova `new Function`, che la nostra CSP blocca e segnala a ogni visita.
 */
import { config } from "zod";

config({ jitless: true });
