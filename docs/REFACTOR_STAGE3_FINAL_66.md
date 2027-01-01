# Praxis-Fizica · Raport final Etapa 3 · catalog 66 laboratoare

Data: 1 ianuarie 2027. Worktree: `codex/praxis-fizica-audit-preview`. Scopul etapei a fost compararea țintelor de performanță și o re-evaluare limitată, nu certificarea tuturor celor 66 de laboratoare.

## Mediu și protocol

Rulările etapelor 3 „înainte” și „după” au folosit Chrome 159.0.8154.113, aceeași mașină Windows, ANGLE Intel HD Graphics 530 D3D11, DPR 1, locale ro-RO, tema dark și aceeași procedură cold/warm. La 1920×1080 și 1024×768: cinci contexte izolate per scenariu, fiecare cu cold și warm; la 3840×2160: o singură captură cold înainte. Runnerul original din Etapa 0 folosea Chrome 157, deci comparația cu acel reper este orientativă. Rularea etapa 3 a folosit Chrome headless; variația de versiune/mod nu permite atribuire sigură a diferențelor mici.

„firstDraw” și „nextRAF” sunt proxy-uri de primul desen Canvas/WebGL și primul rAF ulterior, nu confirmă prezentarea pe ecran sau interactivitatea. `TBTproxy`, `CLSsum` și `fps` sunt metrici instrumentate de protocol, nu scoruri Lighthouse. Heap-ul din benchmark nu a fost colectat forțat; etapa separată de cicluri raportează `Runtime.getHeapUsage` după GC. `texProxy` și `bufferUpload` sunt volume cumulative aproximative, nu VRAM rezidentă.

## Rezultatul țintelor

| Țintă | Verdict | Dovadă și limită |
|---|---|---|
| Memorie −70% | **NEATINS** | În experimentul local înainte/după, Generator 1920 cold: `used` 12,98→13,80 MiB (+6,3%), `peakSample` 16,92→19,78 MiB (+16,9%); proxy-urile GPU și transferul nu s-au redus. Generator 1024 cold: heap curent −13,2%, dar peak +7,3%. `heap_after_gc` comparabil cu baseline-ul lipsește; baseline-ul nu făcea GC forțat. VRAM alocată exact: **N/A (nemăsurat)**. |
| Pornire și încărcare −90% | **NEATINS** | Generator 1920 cold: `firstDraw` 858,7→853,2 ms (−0,6%), `nextRAF` 1126,9→1107,3 ms (−1,7%), transfer total 2955,6 KiB→2955,6 KiB. Împărțirea parse/compile/init pe module grele: **N/A (nemăsurat)**; scena Three.js rămâne încărcată inițial. Proxy-ul de primul desen nu este time-to-interactive. |
| Throughput +200% | **NEATINS** | Generator 1920 cold: FPS 59,52→59,52, frame interval 16,8→16,8 ms, CPU în callback rAF 16,3→16,3 ms. Acest FPS este limitat de cadența rAF observată (~60 Hz) și nu măsoară independent throughput-ul solverului. `physics step time` separat: **N/A (nemăsurat)**. |

## Reevaluare, ciclu 1

Am încercat să cachez fundalul static al celor trei grafice ale Generatorului, deoarece `renderGraphs` recalculează punctele curbelor în timpul redării. La 1920×1080 nu s-a redus măsurabil costul RAF: 16,3 ms cold și frame interval 16,8 ms au rămas la fel; warm RAF a variat 14,9→16,4 ms. TBTproxy cold a crescut 613→652 ms. Capturile rămân practic identice. Schimbarea experimentală a fost eliminată. Datele indică drept cost rămas randarea și actualizarea completă a scenei/UI; nu există dovadă că eșantionarea graficelor este blocajul dominant. Nu am rulat al doilea ciclu.

## Montare/demontare și integritate științifică

Am navigat de cinci ori prin fiecare rută 3D și apoi am demontat-o prin navigare la pagină goală; după fiecare demontare am cerut GC și am înregistrat heap-ul și contorii DOM:

| Rută | Heap după GC pe 5 cicluri | DOM după demontare | Rezultat |
|---|---:|---:|---|
| Generator electric | 1,147–1,152 MiB | 540 noduri, 7 documente, 0 listeners CDP la toate ciclurile | Fără creștere cumulativă observată |
| Faraday | 1,153 MiB la toate ciclurile | 22 noduri, 6 documente, 0 listeners CDP la toate ciclurile | Fără creștere cumulativă observată |

Contorii DOM includ infrastructura browserului și nu sunt zero; stabilitatea lor după fiecare demontare este criteriul verificat. Ciclurile de navigare confirmă comportamentul `pagehide` al scenei, dar nu măsoară VRAM înainte/după. Datele detaliate sunt în `docs/refactor-stage3/lifecycle.json`.

Au trecut 22 teste țintite: `generator-model.test.mjs`, `generator-integration.test.mjs`, `wave-physics.test.mjs`, `waves-canvas-formula.test.mjs`. Acestea verifică formulele generatorului, limite, conservarea energiei și evoluția numerică a undelor; nu s-au modificat ecuații, parametri ori integratoare. `node --check public/simulari/generator-electric/view.js` și `git diff --check` au trecut.

## Capturi și date

| Scenariu | Înainte | După ciclul experimental |
|---|---|---|
| Generator · 1920×1080 · dark | [PNG](refactor-stage3/before/1920-generator-electric.png) | [PNG](refactor-stage3/after/1920-generator-electric.png) |
| Generator · 1024×768 · dark | [PNG](refactor-stage3/before/1024-generator-electric.png) | [PNG](refactor-stage3/after/1024-generator-electric.png) |
| Unde electromagnetice · 1920×1080 · dark | [PNG](refactor-stage3/before/1920-unde-electromagnetice.png) | [PNG](refactor-stage3/after/1920-unde-electromagnetice.png) |
| Unde electromagnetice · 1024×768 · dark | [PNG](refactor-stage3/before/1024-unde-electromagnetice.png) | [PNG](refactor-stage3/after/1024-unde-electromagnetice.png) |

Capturile sunt făcute înainte de interacțiune și includ dialogul de preferințe, la fel în cele două seturi. La 3840×2160 s-a salvat doar starea cold „înainte”; măsurători comparative după: **N/A (nemăsurat)**. Agregatele mediane sunt în `docs/refactor-stage3/before/baseline.csv` și `docs/refactor-stage3/after/baseline.csv`; JSON-urile păstrează probele individuale. `docs/refactor-stage3/run.cjs` și `after/run.cjs` documentează protocolul.

## Probleme și oportunități viitoare

- Scena 3D Generator este în importul inițial; încărcarea Three.js/GSAP la cerere ar putea reduce activitatea inițială, cu un ecran static accesibil cât scena se pregătește. Nu am aplicat această decizie: e nevoie de măsurarea separată a shellului, a scenei la cerere și a timpului până la primul cadru 3D.
- `rafCPU` al Generatorului rămâne aproape de bugetul cadrului observat. O măsurare distinctă solver versus DOM versus WebGL și un profil Main/Frames sunt necesare înaintea unei schimbări de instancing, batching sau worker.
- Reducerea memoriei de 70% nu este susținută de date; alocările exacte GPU și comparația `heap_after_gc` cu baseline-ul nu sunt disponibile.
- Nu extrapola aceste două laboratoare la toate 66; alte pagini Canvas/WebGL și dispozitive nu au fost profilate în această etapă.

## Checkpoint 3

Etapa 3 este predată. Țintele de −70%, −90% și +200% au rămas neatinse în baza măsurătorilor disponibile. Ciclul experimental de cacheare a fost eliminat. Deciziile despre importuri la cerere, instancing/batching și Web Worker rămân neaplicate.

## Acceptanță finală pentru catalogul complet

După încheierea checkpointului de performanță am rulat QA de acceptanță pe toate cele 66 de intrări din manifest, în dark mode și la 390×844, 1024×768, 1920×1080 și 3840×2160. La prima trecere, Modelul atomic Bohr avea overflow de 8 px la 1024 și 193/1025 px la desktop. Cauza era selectorul flex comun pentru layoutul reading, care întindea titlul accesibil ascuns la 100% din lățimea conținutului. Selectorul exclude acum `.praxis-lab-accessible-title`; la retestarea în Chrome scrollWidth a rămas în interiorul viewportului în toate cele patru dimensiuni.

Rezultatul final: 66/66 HTTP 200, fără rută lipsă, fără erori JavaScript, erori HTTP, erori de consolă sau overflow. Fiecare rută a păstrat cel puțin patru controale active, iar verificarea de ascundere/reluare a buclelor s-a încheiat. Sumarul și fișierele pe rută sunt în `docs/refactor-stage3/acceptance-66-summary.json` și `docs/refactor-stage3/acceptance-66/`.

Auditul axe-core 4.14.0, Chrome 159, a rulat 164 stări (66 laboratoare, pagini comune și capitole; română și engleză): 164 PASS, zero violări. Raportul brut este `docs/refactor-stage3/accessibility-66-dark.json`.

Buildul de producție a regenerat și verificat catalogul cu 66 de laboratoare. `npm run check` a trecut: 559 fișiere JavaScript verificate, 547 teste, 544 reușite, 0 eșuate, 3 omise. `node scripts/check-ci.mjs` a terminat fără erori.
Finalizarea buildului a fost verificată și pe `dist`: toate cele 66 de rute au HTTP 200, conținut și minimum opt controale active, fără erori JavaScript/HTTP/consolă și fără overflow la cele patru viewporturi. Sumarul și rezultatele pe rută sunt în `docs/refactor-stage3/acceptance-dist-66-summary.json` și `docs/refactor-stage3/acceptance-dist-66/`.

`node scripts/check-ci.mjs` a trecut: 541 teste, 531 reușite, 0 eșuate, 10 omise. Rulele build/check folosesc un junction temporar către dependențele existente, cu versiunile verificate în lockfile; junction-ul a fost eliminat după execuție.
