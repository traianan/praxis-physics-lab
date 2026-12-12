# Praxis-Fizica — status rapid

Generat din labs.manifest.json de comanda status:generate.

- Catalog: 64 laboratoare în 8 capitole.
- Distribuție offline: 59 arhive (58 obișnuite, 1 Faraday) și 5 web-only.
- Arhive offline: GitHub Release offline-archives-v1; ZIP-urile sunt excluse din Git și din dist/.
- Sursa site-ului: public/; preview direct: npm start.
- Build complet: npm run build (generare intenționată în sursă, apoi distribuție).
- Build pur al distribuției: npm run build:dist; preview: npm run preview:dist.
- Verificări: npm run check; raport axe: npm run audit:a11y.
- Deciziile și istoricul: PROGRESS.md; reguli de laborator: docs/REGULI_LABORATOARE.md.
