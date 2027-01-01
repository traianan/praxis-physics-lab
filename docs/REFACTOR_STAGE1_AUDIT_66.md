# Refactorizare controlată · Etapa 1 · inventar extins la 66

Data verificării: 1 ianuarie 2027. Referință: worktree-ul `codex/praxis-fizica-audit-preview`, commit de bază `c5a8fc1`. Registry-ul verifică 66 de laboratoare. Capturile cu 62 erau din checkout-ul principal diferit.

## Modificări

- Unde electromagnetice oprește animația undei la pauză, când pagina devine ascunsă și la `pagehide`. Laboratorul cu osciloscop programează numai cât măsurarea rulează și pagina este vizibilă. Reluarea și resetarea păstrează ceasul și eșantioanele cerute.
- Condensatorul folosește un singur scheduler pentru Canvasul laboratorului și animația teoretică. `ResizeObserver`, `visibilitychange`, `pagehide` și `pageshow` pornesc sau opresc cadrele. Ceasul teoriei avansează după timpul vizibil, nu după timpul petrecut într-o secțiune ascunsă.
- Circuitele de curent alternativ publică ceasul prin `useSyncExternalStore`. Între file rămâne timpul numeric în model, iar `ExperimentTab` cere randare numai când este montat. Am verificat un pas de 30° și revenirea din teorie.
- Faraday redesenează scena WebGL după `webglcontextrestored`, elimină ascultătorul la demontare și eliberează geometrii, materiale, texturi de Canvas și hartă de umbre. `pagehide` persistent păstrează scena pentru BFCache; ieșirea definitivă o demontează.
- Generatorul redesenează scena restaurată cu aceeași stare, eliberează resurse și Canvasurile instrumentelor la ieșirea definitivă și elimină elementele DOM adăugate de scenă. Am păstrat dialogul de extindere prezent în copia de lucru cu 66.
- Funcția de gradul al doilea elimină butonul vechi care dubla preferințele mutate de integrarea cursului. Importatorul folosește acum selectorul corect pentru buton.
- În pagina React a curentului alternativ, inițializarea setării audio nu mai citește `detail` dintr-un eveniment care nu există.

Nu s-au schimbat formulele, unitățile, parametrii sau pașii fizici ai simulărilor.

## Verificări

- Chromium 157, aceeași sesiune GPU Intel HD Graphics 530 / ANGLE D3D11, DPR 1, dark mode forțat. Fiecare dintre cele 66 de rute a răspuns HTTP 200 la 1920×1080, 1024×768 și 3840×2160.
- Nicio excepție JavaScript, nicio eroare în consolă și nicio cerere locală eșuată. Toate cele 66 de pagini au expus butoane active; 45 au avut Canvas activ în starea inițială. Două contexte WebGL au fost obținute în încărcarea inițială, la Faraday și Generator.
- Browser tests au reprodus înainte și au trecut după remediere pentru buclele undei și osciloscopului, cele două animații ale condensatorului, generator și Faraday. Pierderea și restaurarea contextului au păstrat pixelul citit și starea. În Faraday am verificat și ștergerea referinței scenei la ieșirea definitivă.
- Testul ceasului alternativ a verificat incrementarea de 30° la Pas, păstrarea stării după schimbarea filei și reluarea animației.
- Testul funcției pătratice a verificat deschiderea preferințelor, bifarea și resetarea opțiunii, plus randarea graficului.
- `node --test` a rulat 547 teste: 544 trecute, 0 eșuate, 3 omise. Cele omise depind de arhivele offline lipsă din checkout. Buildul local `dist` a trecut. Registrul 66/66 și verificarea sintaxei a 559 fișiere JavaScript au trecut.
- Capturile înainte/după pentru cele patru pagini modificate și măsurătorile Canvas pentru toate rutele la 1024, 1920 și 3840 px sunt în `D:/ProiecteAI/Praxis-Baseline-0/extended/`. Geometria Canvas a rămas identică după schimbările de ciclu de viață în paginile retestate.

## Restanțe măsurate

- Un test sintetic de `visibilitychange` a găsit un singur callback `requestAnimationFrame` încă programat după 140 ms în 23 de laboratoare. Acest test nu dovedește execuție repetată sau consum în fundal. Încercarea de a muta real fila în fundal prin CDP nu a schimbat `document.hidden` în Chrome-ul controlat. Suspendarea nativă a callback-urilor într-o filă reală de fundal rămâne neverificată.
- Modelul atomic Bohr are depășire orizontală. `scrollWidth` a fost 1032 la 1024, 2113 la 1920 și 4865 la 3840. Este o problemă vizuală preexistentă observată în inventar. Nu am schimbat layoutul în etapa arhitecturală.
- Inventarul dinamic confirmă două contexte WebGL la încărcare; două laboratoare candidate suplimentare se activează doar prin interacțiune și nu au fost forțate în acest test de catalog. VRAM rezidentă și recuperarea ei nu au fost cuantificate.

## Complexitate

Am adăugat un scheduler comun de Canvas numai în lecția condensatorului și un ceas extern minimal pentru React. Celelalte schimbări sunt anulări și eliberări explicite în ciclurile de viață existente. Nu am introdus dependențe. Diff-ul urmărit are 288 de inserări și 102 eliminări, inclusiv testele. Cele trei scripturi QA sunt locale proiectului.

## Punct de verificare 1

Etapa 1 este completă pentru rutele și comportamentele raportate mai sus. Etapa 2 nu a fost începută. Cele trei restanțe măsurate rămân de discutat înainte de design.
