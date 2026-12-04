# Praxis-Fizica — status rapid

Generat din labs.manifest.json de comanda status:generate.

- Catalog: 61 laboratoare în 8 capitole.
- Distribuție offline: 58 arhive (57 obișnuite, 1 Faraday) și 3 web-only.
- Arhive offline: GitHub Release offline-archives-v1; ZIP-urile sunt excluse din Git și din dist/.
- Sursa site-ului: public/; preview direct: npm start.
- Build complet: npm run build (generare intenționată în sursă, apoi distribuție).
- Build pur al distribuției: npm run build:dist; preview: npm run preview:dist.
- Verificări: npm run check; raport axe: npm run audit:a11y.
- Deciziile și istoricul: PROGRESS.md; reguli de laborator: docs/REGULI_LABORATOARE.md.
