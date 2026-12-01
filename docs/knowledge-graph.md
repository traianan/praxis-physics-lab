# Harta cunoștințelor

## Surse și validare

`labs.manifest.json` rămâne catalogul lecțiilor. `scripts/knowledge-graph-metadata.json` păstrează legăturile existente din catalog, iar `scripts/knowledge-graph-details.json` adaugă metadate didactice și relații selectate editorial. `scripts/knowledge-graph-semantics.mjs` validează capetele, unicitatea, limba, referințele la lecții, ecuațiile, prerechizitele aciclice și analogiile. Regenerează fișierul public cu `npm run registry:generate`.

Nodurile semantice pot include aliasuri, simbol, unitate SI, clasificare, definiție, ecuație, variabile și condiții de valabilitate. Muchiile au `relation`, etichete și explicații RO/EN, `directed`, `validation`, `references` și `crossChapter`. Relațiile de catalog indică asocierea structurală existentă; numai relațiile marcate `validated` sunt prezentate ca verificate. Muchia `requires` este orientată de la lecția dependentă spre prerechizită. Analogiile valide au două sisteme și ecuațiile lor, corespondențe, structură comună, diferențe și limite.

## Explorare și randare

`public/harta/graph-utils.js` construiește indexul de adiacență, căutarea accent-insensitive, filtrarea compozabilă, explorarea BFS cu adâncimi 1–3 și traseele structurale/de studiu. `graph-exploration.js` redă în siguranță detalii, proveniența relațiilor, referințe, analogii și legături între capitole folosind `textContent`.

Harta 2D rămâne SVG; stratul de forțe rulează în Web Worker local, pachetizat din `d3-force` la compilare. Aranjamentele grupat, radial și ierarhic sunt deterministe. Vizualizarea 3D existentă este încărcată la cerere și folosește Canvas 2D cu proiecție perspectivă. Workerul nu blochează interfața. Preferințele de temă, forțe, noduri, etichete, legături, aspect, layout, adâncime și lățime a panoului se păstrează în `localStorage` și pot fi resetate.

Se poate exporta harta completă sau doar filtrul vizibil în Obsidian Canvas și în notițe Markdown conectate. Exportul vizibil folosește pozițiile curente; nodurile și relațiile păstrează ID-urile canonice și URL-urile către lecții.

## Verificare și benchmark

Rulează `node --test test/knowledge-graph.test.mjs test/knowledge-graph-advanced.test.mjs test/graph-semantics.test.mjs`, `npm run build` și `node scripts/benchmark-knowledge-graph.mjs`. Build-ul regenerează registrul și bundle-ul workerului. Verificarea manuală trebuie să acopere căutare, filtre, trasee, export, setări, 2D/3D, tastatură și touch la 390×844, 1920×1080 și 3840×2160. Adaptează evaluarea pentru browserul folosit: emularea tactilă nu înlocuiește tabla fizică.
