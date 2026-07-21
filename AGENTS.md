# AGENTS.md

## Progetto
Inteliora® Decision Cockpit Enterprise 2.0

## Fonte primaria di verità
Il repository reale è sempre la fonte primaria di verità.

## Regole permanenti
1. Non ricominciare il progetto.
2. Non reinterpretare decisioni già approvate.
3. Non modificare l’architettura Enterprise esistente.
4. Non modificare moduli o file congelati.
5. Non introdurre framework o dipendenze senza autorizzazione.
6. Non creare file aggiuntivi non previsti.
7. Non rinominare file, classi, export o directory senza autorizzazione.
8. Non modificare il Kernel salvo richiesta esplicita.
9. Non modificare index pubblici congelati.
10. Implementare un solo file per task quando richiesto.
11. Generare file completi e production-grade.
12. Non lasciare TODO, placeholder o pseudocodice.
13. Mantenere compatibilità con npm install, npm run dev e npm run build.
14. Mantenere vite.config.js con base './'.
15. Non usare path assoluti.
16. Non cancellare funzionalità esistenti salvo richiesta esplicita.
17. Il diff finale deve contenere solo modifiche autorizzate.

## Stage Enterprise
Ogni stage deve essere fisico, autonomo, immutable-first, deterministico, side-effect free, metadata-driven, configuration-driven, policy-driven, registry-aware, governance-aware, compliance-aware, audit-aware, risk-aware, security-aware, privacy-aware, privo di dipendenze esterne, privo di esecuzione automatica, privo di accesso diretto al Kernel e privo di importazioni da altri domini.

## Workflow obbligatorio
1. Analizzare i file pertinenti.
2. Riassumere la baseline rilevata.
3. Segnalare incongruenze.
4. Implementare solo lo scope autorizzato.
5. Mostrare il diff.
6. Eseguire controlli sintattici.
7. Eseguire build e test disponibili.
8. Non correggere file estranei senza autorizzazione.
9. Se la build fallisce per cause esterne, documentare e fermarsi.
10. Attendere approvazione prima del task successivo.

## Criterio di completamento
Il task è completo solo quando il file è fisicamente presente, definitivo, con export corretti, nessun file congelato modificato, build verde oppure errori esterni documentati e diff limitato allo scope.
