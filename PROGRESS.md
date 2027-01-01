# Refactorizare controlată · Checkpoint 3 · 2027-01-01

- Etapa 3: evaluat Generatorul electric și Unde electromagnetice în dark mode, Chrome 159/ANGLE Intel HD Graphics 530, DPR 1, cinci probe cold/warm la 1920×1080 și 1024×768; capturi cold la 3840×2160 înainte. Rularea înainte/după a ciclului experimental folosește aceeași configurație de browser.
- Ciclul 1 (cache raster pentru curbele Generatorului) nu a redus timpul RAF ori frame time în mod repetabil și a crescut vârful de heap la 1920; codul experimental a fost eliminat. Nu s-a aplicat al doilea ciclu.
- Cinci navigări mount/unmount pe fiecare Generator și Faraday: heap după GC stabil ~1,15 MiB; contorii DOM rămași constanți per rută. Resurse GPU rezidente/VRAM nu pot fi citite exact cu instrumentarea locală.
- Acceptanță catalog: 66/66 rute, fără erori JS/HTTP/consolă și fără overflow la 390, 1024, 1920 sau 3840 px. Remediat un overflow al titlului accesibil din Modelul atomic Bohr.
- Axe-core 4.14.0: 164 stări în RO/EN, 164 PASS, zero violări. Buildul și verificările CI au trecut; 559 fișiere JS verificate și 547 teste (544 trecute, 3 omise, 0 eșuate).
- Raport final: `docs/REFACTOR_STAGE3_FINAL_66.md`. Dovezi complete: `docs/refactor-stage3/`. Deciziile despre importuri la cerere, instancing/batching și Web Worker rămân neaplicate.
- Acceptanță finală pentru artefactul `dist`: 66/66 rute, fără erori sau overflow la 390/1024/1920/3840 px; minimum 8 controale active. Sumar: `docs/refactor-stage3/acceptance-dist-66-summary.json`.
- `node scripts/check-ci.mjs`: 541 teste, 531 trecute, 10 omise, 0 eșuate; suitea completă `npm run check`: 547 teste, 544 trecute, 3 omise, 0 eșuate.
