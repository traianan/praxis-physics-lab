# Controlul masei, traseul firului și viteza simulării — Laborator de mecanică — 2026-12-12

1. [x] Adaugă slider pentru masă, păstrează valoarea numerică și butoanele ±, și sincronizează controlul cu Inspectorul.
2. [x] Desenează segmentele firului tangente la scripete, paralele cu planul de sprijin sau verticale pentru corpurile suspendate.
3. [x] Adaugă viteze 0,1× și 0,05× în selector și în ambele limbi.
4. [x] Regenerează lecția Praxis și arhiva offline; verifică geometric, în browser și pe layout mobil.

# Verificarea montajului și a scenariului experimental — Laborator de mecanică — 2026-12-12

1. [x] Reproduce suportul de tavan și clarifică montarea scripetelui în Inspector.
2. [x] Înlocuiește montajul care arată ca un fir cu o prindere rigidă compactă; explică opțiunile.
3. [x] Înlocuiește paragraful din trusă cu un buton compact care deschide ghidul modal în RO/EN.
4. [x] Construiește și rulează un scenariu cu corpuri, scripete și fir; verifică viteza, tensiunea și actualizarea scenei.

# Restructurare suprafață de lucru — Laborator de mecanică — 2026-12-12

1. [x] Păstrează trusa și Inspectorul pe laterale; oferă coloana centrală integral scenei.
2. [x] Mută graficele sub scenă și mărește limitele de afișare ale tablei pentru ecrane late și modul tablă.
3. [x] Verifică desktop, tabletă, telefon, 4K, adăugarea unui element și absența overflow-ului; păstrează modelul fizic neschimbat.

# Clarificare trusă și layout — Laborator de mecanică — 2026-12-12

1. [x] Compară cerința cu kitul AC și identifică de ce adaptorul integrat mută trusa deasupra scenei.
2. [x] Păstrează trusa în coloana stângă pe desktop și tabletă lată; pe ecrane înguste, afișeaz-o înaintea scenei, într-un rând compact.
3. [x] Explică în RO/EN adăugarea prin selectare + click/atingere sau drag cu mouse-ul, mutarea prin selectare + drag și eliminarea individuală/separată față de „Golește”.
4. [x] Regenerează distribuția și verifică adăugarea, mutarea, ștergerea, layoutul responsive, RO/EN și consola în browser; fără schimbări de fizică.

# Integrare „Laborator de mecanică” — 2026-12-12

1. [x] Auditează sursa și modelul, apoi păstrează o copie reproductibilă în `sources/laborator-de-mecanica/`.
2. [x] Integrează lecția în shell-ul Praxis: registru, navigare, antet comun, RO/EN, touch, mod tablă și distribuție offline.
3. [x] Completează accesibilitatea traducerilor și corectează lucrul mecanic/frecarea la opritoarele de cursă.
4. [x] Verifică desktop, tabletă, telefon emulat, tablă, interacțiunile principale și consola; consemnează limitele de verificare.

Implementat local în worktree-ul `codex/mechanics-lesson-integration-20261212`. Nu s-au rulat suite de teste și nu s-a publicat.

# Modernizare „Urechea umană” — 2026-12-02

1. [x] Analizează integral PDF-ul și verifică anatomia, mecanismul auzului și ghidul de protecție cu surse NIDCD.
2. [x] Refă sursa autoritativă într-o secțiune anatomică SVG cu componente selectabile, animații lente și sincronizate, detaliu al membranei bazilare și controale independente 20–20.000 Hz / 0–140 dB.
3. [x] Păstrează conținutul existent și adaugă canalul auditiv, timpanul oblic, cele trei oscioare individuale, ferestrele ovală/rotundă, cohleea, celulele ciliate, nervul auditiv, trompa lui Eustachio și canalele semicirculare.
4. [x] Verifică protecția auzului la expunere prelungită ≥85 dBA, localizarea RO/EN, accesul tactil, aspectul responsiv și distribuția offline; actualizează PROGRESS.md.

Finalizat și publicat pe GitHub la 2026-12-02.

# Harta animată: graful Obsidian cu AI — 2026-12-01

1. [x] Analizează integral cerințele din PDF și păstrează randarea SVG/Canvas, arhitectura aplicației și experiența 3D; introdu D3 Force doar în worker și documentează schema semantică.
2. [x] Îmbogățește graful cu relații direcționale validate, referințe, analogii explicate și căutare; adaugă trasee, filtre compozabile, explorare locală, export Canvas/Markdown și statistici.
3. [x] Configurează aspectul/layoutul, preferințele persistente, forțele interactive și prezentarea pentru mobil/touch/tablă; protejează accesibilitatea și încărcarea leneșă a 3D.
4. [x] Verifică validatorul, testele focalizate, buildul, benchmarkul și funcțiile în browser pe ecrane mobile, desktop și 4K. Actualizează documentația și PROGRESS.md; publică numai la solicitarea explicită a utilizatorului.

Finalizat local la 2026-12-01; nu s-a publicat.

# Revizie lecție Circuitul oscilant și corectare CI — 2026-11-30

1. [x] Reproduce deplasarea panourilor, suprapunerile scenei, comenzile sliderelor și eșecul accessibility CI.
2. [x] Reorganizează aspectul: grafice stabile, câmpuri de control coerente, faza lângă jurnal, teorie pe subtaburi și câte două probleme pe rând.
3. [x] Elimină trimiterile la manual/capitole/figuri din conținut; verifică accesibilitatea, traducerile și comportamentul offline.
4. [x] Adaugă barele E_tot pentru circuit (E_el + E_mag + Q) și resort (E_p + E_c); ținte tactile 52×52 px. Build și CI local 511/511 (7 omise), audit Chrome PASS; agent-browser confirmă tap, fără overflow la 390×844 și layout tablă la 1920×1080/3840×2160. Publicat pe `main` în `9499ca5`; GitHub Actions run `46482303133` și verificarea Vercel au trecut.

## Revizie laboratoare și integrare funcție de gradul al doilea — 2026-11-18

## Revizie toate laboratoarele și lecția de gradul al doilea

1. Auditează toate laboratoarele existente: activități principale/secundare, spațiere, contururi, titluri, overflow și încadrare pe tablă. Separă constatările reale de cadre/scene intenționate fără padding.
2. Aplică remedii în surse/adaptoare, validează laboratoarele afectate în RO/EN și la dimensiunile proiectului; regenerează arhivele, publică și verifică producția.
3. Evaluează sursa `D:/ProiecteAI/functia-gradul-al-doilea/index.html`; integrează lecția în Elemente de matematică, completează funcțiile necesare și verifică formulele cu SymPy.
4. Testează noua lecție, afișarea tactilă, traducerile, offline și CI; publică și verifică producția. Păstrează rezultatele în PROGRESS.md.

Finalizat: auditul publicat în 19545dc, lecția nouă și compatibilitatea CSS în f397978. Ambele validări GitHub Actions au trecut; producția verificată, inclusiv 60 stări responsive ale lecției noi și navigarea publică. Rezultatele și limita emulării tablei sunt în PROGRESS.md.

## Revizie integrală după captura spațiului liber

1. Măsoară toate cele opt taburi existente; identifică paddingul de 120 px, lățimile imbricate și conținutul excedentar.
2. Separă Probleme / Calculatoare / Verificare; adaugă activități explicite în teorie, experimente și resurse, fără schimbarea ecuațiilor. Normalizează spațierea și ierarhia titlurilor.
3. Verifică toate activitățile RO/EN, text 100/200%, Mod tablă, desktop/tabletă/mobil; testează interacțiunile și accesibilitatea, inclusiv titlurile.
4. Regenerează arhiva, rulează CI, publică pe GitHub și verifică producția.

Revizie implementată și publicată: 740 stări de layout, 58 stări axe fără încălcări, 32 combinații tactile, interacțiuni locale/offline și CI 490 teste trecute (7 omise). Incluse regresiile ancorelor repetate și ale Canvasului demontat. Confirmarea producției se rulează prin `PRAXIS_QA_BASE=https://praxis-physics-lab.vercel.app node scripts/qa/ohm-layout-interactions.mjs`; raportul este în `outputs/ohm-layout/online-final.log`.

1. Reproduce suprapunerile în circuit și măsurări; verifică harta fără suport CSS @scope.
2. Generează CSS compatibil cu Chrome Android mai vechi și rezervă spațiu separat pentru citiri, simboluri și explicații. Păstrează modelele electrice și starea React.
3. Verifică nodurile/căutarea/zoomul/navigarea hărții, ambele montaje, preseturi/extreme, RO/EN, text 100–200%, 1920×1080/3840×2160 și layouturi înguste.
4. Regenerează distribuția și arhiva Ohm, rulează regresiile și verificările proiectului; consemnează ce a fost emulat și limitele testării pe tabla fizică.

Finalizat: implementare, verificări locale/offline, publicare și repetarea celor 60 stări pe producție. Rezultate și limitări în PROGRESS.md.

# Graficele funcțiilor trigonometrice — 2026-11-23

1. Înlocuiește controalele de undă generalizată cu explorarea graficului funcției de bază selectate: sin, cos, tan sau cot.
2. Arată unghiul curent și valoarea funcției; animația parcurge graficul, tratează corect punctele nedefinite și actualizează proprietățile specifice fiecărei funcții. Localizează complet RO/EN și păstrează țintele tactile.
3. Verifică formulele și comportamentul la zerouri/asimptote, toate cele patru selecții, randarea desktop/tabletă/touch și arhiva offline; publică remedierea pe main.

Finalizat: graficele au explorare dedicată, valori și proprietăți specifice pentru fiecare funcție; animație și radiani verificate, textul din panoul de proprietăți localizat, contrastul hover clarificat, arhiva offline și build regenerate. SymPy confirmă perioadele și familiile de zerouri/asimptote.

# Lecția Lucrul mecanic. Puterea — 2026-11-25

1. Integrează lecția în catalogul Praxis și păstrează versiunea offline bilingvă.
2. Corectează diagramele/vectorii și adaptează lecția la touch și tabla digitală.
3. Verifică formulele, buildul și testele catalogului înainte de publicare.

Finalizat: lecția a fost importată în aplicație și arhiva offline; vectorii și animațiile verificate, layoutul adaptat pentru tablă și touch.

# Accessibility CI follow-up — 2026-11-30

1. Reproduce the remaining Axe findings from the failing GitHub run and map each selector to its source or generated public asset.
2. Fix the semantic, naming, and contrast causes across the affected labs; regenerate public bundles and offline packages where a source is available.
3. Run focused static checks and the complete CI accessibility audit, then publish only the scoped fixes if the workflow passes.

# Harta cunoștințelor și exportul Obsidian — audit extins — 2026-11-30

1. Corectează căutarea, stările fără rezultate, contextul grafului și navigarea 2D cu tastatura; adaugă sugestii și deep-link cu istoric.
2. Repară experiența touch și mobilă, legenda filtrabilă, etichetele/hit-targets și modul local; nu lăsa bannerele comune să acopere harta.
3. Adaugă structura pe capitole, scalarea/forma după semnificație, explicații ale legăturilor, lecții similare și continuarea traseului cu progres local.
4. Repară exportul Obsidian (linkuri reale, legendă, culori) și oferă note Markdown per lecție; adaugă căutarea celui mai scurt drum și quiz.
5. Fă 3D semantic și lizibil sau păstrează-l doar ca alternativă dacă nu poate trece verificarea funcțională/performance; verifică RO/EN, mobil, tablă, tastatură, build, teste și CI.

# Lecțiile de astronomie — 2026-12-01

1. Integrează sursa și media lecției Mișcările Pământului, adaugă precesia și nutația, apoi integrează Luna: faze și maree cu datele, activitățile și imaginile proprii.
2. Folosește antetul comun Praxis, păstrează prezentarea din arhive în ghid, adaptează taburile, formulele și comenzile pentru mobil și tablă.
3. Actualizează catalogul, traseele și nodurile hărții, resursele offline și localizarea. Tradu integral în engleză materialul didactic rămas în română.
4. Verifică buildul, registrul, harta, pachetele offline și afișarea pe mobil, tabletă și tablă.

# Elemente de acustică — 2026-12-01

1. Integrează sursa, resursele și antetul comun.
2. Separă vederile dense, corectează indicii și validează comenzile tactile.
3. Actualizează catalogul, harta și arhiva offline. Verifică buildul și rezoluțiile țintă.

## Unde electromagnetice — 2026-12-01

1. Integrare a celor șapte module și a resurselor în interfața comună Praxis.
2. Înregistrare în catalog, harta de cunoștințe și exportul autonom.
3. Verificarea modelului și a simulărilor în browser pe mobil și tablă.

# Interferența luminii — refacere integrală — 2026-12-02

1. Auditează toate cele 19 teme, activitățile, notația, formulele, montajele Fresnel/Young/lamele/pana/Newton și resursele lecției.
2. Separă diagramele explicative de simulările cantitative, adaptează controalele la touch și elimină bara redundantă fără să pierzi accesul la ghid sau preferințe.
3. Verifică dispozitivul și calculele Haidinger, indici/indici de refracție, factorii geometrici și distribuțiile de franje.
4. Regenerează lecția și harta, construiește proiectul, verifică responsive și activitățile în browser, actualizează PROGRESS și publică modificările autorizate pe GitHub.

# Remedieri din auditul Praxis-Fizica — 2026-12-04

1. [x] Alege sursa unică pentru preview; separă generarea din sursă de buildul pur `dist`; verifică recursiv acoperirea `public/` → `dist/`.
2. [x] Corectează problemele de nume accesibil și titlul H1; folosește un dialog modal real pentru consimțământ; publică raportul axe ca artefact CI.
3. [x] Actualizează informațiile despre catalog, offline și comenzile locale; generează status, sitemap, robots, manifest PWA și 404.
4. [x] Migrează arhivele offline la GitHub Releases: publică 57 ZIP-uri și manifestul SHA-256, verifică cele 58 active, actualizează linkurile și elimină ZIP-urile din Git și dist/.
5. [x] Generează inventarul surselor versionate, locale-only și absente din checkout.
6. [ ] Rezolvă locațiile upstream pentru sursele locale-only/absente și marchează explicit laboratoarele bundle-only.
7. [x] Generează și încarcă leneș un index compact al textului lecțiilor la căutare; extinde testele pentru cuvinte din conținut și filtrele pe capitole.
8. [ ] Continuă incremental: cache-ul offline al bibliotecii este implementat; rămân starea partajabilă, KaTeX comun, PRAXIS_G, stilurile și consecvența pedagogică.
9. [x] Rulează build și verificările disponibile; notează eșecurile preexistente și limitele de acces browser/loopback.

# Audit și remediere integrală — Laboratorul de mecanică — 2026-12-13

1. [x] Corectează opritorul de sol și constrângerile unilaterale contact/fir; aliniază vectorii la direcțiile reale și păstrează seriile semnate per corp. Contabilizează explicit pierderea la impact.
2. [x] Aliniază exemplele cu presetările și remediază harness-ul de fizică pentru proiectul ES modules.
3. [x] Adaugă unelte explicite pentru forțe vectoriale și resorturi, cu legea lui Hooke, energie elastică, controale mouse/touch și conținut RO/EN.
4. Verifică UI în browser, buildul și pachetul integrat; publicarea cere o solicitare separată. Buildul importerului și inspectarea browserului sunt momentan blocate de limitele mediului, conform PROGRESS.

Fazele 1–3 sunt implementate și verificate numeric/static. Faza 4 rămâne deschisă: browserul nu expune DOM/capturi în această sesiune, iar regenerarea importerului cere `esbuild`, absent local. Nu au fost instalate dependențe și nu au fost publicate schimbări.

# Energia mecanică — reglaje fine, animație stabilă și pistă editabilă — 2026-12-26

1. [x] Faceți toate butoanele sliderelor să aibă pereche grosieră existentă plus pereche fină; aliniați `step` HTML la increment, astfel încât deformarea resortului să poată ajunge exact la zero.
2. [x] Eliminați reflow-ul în timpul oscilației și remediați inversarea la zero din simularea pistei.
3. [x] Adăugați subtab „Pistă editabilă” cu spline cubică cu formă păstrată, puncte de control accesibile, viteză/frecare și animație separată de randare.
4. [x] Verificați unitățile, limitele și bilanțul energetic; reconstruiți pagina și arhiva offline, verificați sintaxa/registry-ul și publicați pe `main`.

Finalizat local; înainte de livrare sunt necesare revizia diff-ului și publicarea commitului.

# Energia mecanică — ghidaj de pornire și stabilizare — 2026-12-27

1. [x] Adaugă reperul punctat al nivelului inițial și mută readout-ul de viteză sub animația pistei editabile.
2. [x] Stabilizează layoutul oscilației, păstrează vizibil graficul energiei și adaugă viteze de redare selectabile.
3. [x] Sincronizează cele trei fișiere generate semnalate de Actions; verifică sintaxa, registrul și diff-ul.
4. [ ] Publică lecția pe `main` și confirmă verificările Actions; actualizează așteptările de catalog și așteaptă rerularea CI.

# Energia mecanică — x₀ prin glisare și animație stabilă — 2026-12-27

1. [x] Adaugă un reper vertical auriu, trasabil pe pistă și sincronizat bidirecțional cu sliderul x₀; păstrează controalele existente.
2. [x] Separă poziția fizică animată de afișările numerice și rezervă geometria readout-urilor pentru a preveni reflow-ul repetat.
3. [x] Regenerează lecția și arhiva offline; verifică sintaxa fișierelor lecției, registrul și diff-ul.
4. [ ] Publică pe `main` și verifică Actions. Inspecția vizuală locală este blocată de lipsa `node_modules/konva` la build și de imposibilitatea browserului MCP de a accesa loopback.
