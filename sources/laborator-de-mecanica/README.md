# Laboratorul de mecanică

Lecție interactivă Praxis Science Lab pentru studiul mișcării pe plan înclinat și orizontal, al frecării, al scripetelui ideal și al firului ideal. Aplicația rulează direct din `file://`, fără build, fără framework și fără dependențe externe.

## Pornire

Deschide `index.html` în orice browser modern. Pentru un server local opțional:

```powershell
python -m http.server 8080
# http://localhost:8080/
```

Nu există pas de compilare. Fișierele JavaScript sunt scripturi clasice încărcate în ordinea din `index.html`.

## Ce conține

- **Laborator**: tablă interactivă cu plan înclinat cu unghi variabil, plan orizontal, corpuri cu masă și material, scripete ideal, fir ideal, inspector de proprietăți, măsurători live, energii, lucru mecanic și mini-grafice.
- **Teorie**: 7 secțiuni cu formule, note și figuri SVG.
- **Grafice în timp real**: patru grafice (viteză, accelerație, tensiune, energie), serii semnate pentru fiecare corp, fereastră de timp reglabilă, rezumatul experimentului și export CSV.
- **Exerciții practice**: 9 exerciții cu răspuns numeric, toleranță, soluție și progres salvat local.
- **Probleme rezolvate**: 5 probleme complete, pas cu pas, cu trimitere către presetul potrivit.
- **Evaluare**: test grilă de 10 întrebări cu feedback și recapitulare.
- **Accesibilitate și clasă**: text mărit (100 / 115 / 130 %), contrast ridicat, mișcare redusă, mod tablă, ecran complet, română/engleză, sunete sintetizate opționale.

## Sisteme model

| Preset | Conținut |
| --- | --- |
| Plan înclinat | Corp de lemn pe plan de lemn la 30° |
| Plan ideal | Același plan, fără frecare |
| Plan + scripete | Corp pe plan legat printr-un fir de un corp suspendat; mase egale sau 2 kg + 3 kg |
| Masă + scripete | Plan orizontal și corp suspendat; frecare lemn–lemn implicită sau μk = 0,30 personalizat |
| Scripete Atwood | Două corpuri suspendate, 3 kg și 2 kg |
| Frecare statică | Sistem care rămâne în repaus |
| Urcare pe plan | Corp lansat spre vârf, cu viteză inițială |
| Tablă goală | Construcție liberă din trusă |

## Trusa de scule

- **Selectează** — inspectează și editează elementele.
- **Plan înclinat / Plan orizontal** — plasare pe tablă, unghi și lungime reglabile.
- **Corp** — masă, material, poziție, viteză inițială, forță aplicată cu direcție reglabilă și resort ideal cu `F = −k(s − s₀)`. Forța poate fi aplicată prin resort, de-a lungul axei sale.
- **Scripete ideal** — fără masă și frecare.
- **Fir ideal** — inextensibil și fără masă; apasă pe două corpuri pentru a le lega (sau folosește butonul, care alege automat perechea potrivită peste un scripete existent).
- **Forță / Resort** — atașează elementul unui corp. Când corpul are resort, forța poate fi transmisă prin resort și acționează de-a lungul axei lui; altfel are direcție vectorială configurabilă. Resortul are `k` și coordonată fără deformare `s₀`, iar energia sa elastică este inclusă în energia potențială.
- **Șterge** — elimină un element.

Trage de corpuri pentru poziția inițială și de mânerul rotund al planului pentru unghi. Inspectorul permite și editarea numerică exactă, inclusiv perechi de frecare personalizate.

## Modelul fizic

Convenții de coordonate:

- Pe un plan, `s` crește de la vârf spre baza planului.
- Pentru un corp suspendat, `s` crește în jos, de la scripete.
- Un fir peste un scripete fix impune `a₁ + a₂ = 0` și aceeași tensiune pe ambele ramuri.
- Lungimea inițială `L₀ = s₁ + s₂` rămâne fixă când repoziționezi un corp: dacă firul este întins, corpul legat se mută în sens opus. Lungimea firului se poate modifica separat din inspectorul firului; scurtarea repoziționează ambele corpuri spre scripete, iar alungirea creează joc.

Ecuații de bază:

- Reacțiune normală: `N = max(0, m g cos θ − F·n̂)`, unde `n̂` este normala orientată în afara planului; desprinderea de plan nu este simulată
- Forță motoare pe plan: `m g sin θ` (plus eventuala forță aplicată)
- Frecare statică: `|f_s| ≤ μ_s N`; frecare cinetică: `f_k = -μ_k N · sign(v)`
- Plan ideal: `a = g(sin θ - μ_k cos θ)`
- Atwood: `a = (m₁ - m₂)g / (m₁ + m₂)`, `T = m₁(g - a)`
- Energie: `E = K + U`, `W_f = ∫ f_k ds`

Integrarea folosește pași mici (maximum `1/480 s`) și împarte pasul la momentul inversării vitezei, impactului cu opritorul sau prinderii firului. Pentru resorturi folosește o corecție de tip velocity-Verlet, astfel energia elastică nu acumulează deriva numerică observată în integrarea anterioară. Firul este unilateral: transmite tensiune, dar nu împinge; la scurtarea distanței dintre corpuri devine slăbit. Capetele cursei sunt opritoare fizice. Pierderea de energie la opritor și la întinderea bruscă a firului este raportată separat de lucrul frecării.

Gravitația poate fi Pământ (`9,81 m/s²`), Lună (`1,62 m/s²`) sau Marte (`3,71 m/s²`). Coeficienții de frecare sunt valori didactice pentru suprafețe uscate, la temperatura camerei; perechile necunoscute primesc valori estimate marcate în interfață.

### Limitări intenționate

- **Fără ciocniri între corpuri** — subiectul este tratat într-o lecție separată.
- Corpurile rămân constrânse pe plan/ghidaj. Componenta normală a forței schimbă reacțiunea și frecarea, însă modelul nu simulează desprinderea sau rotația corpului.
- Scripetele și firul sunt ideale: fără masă, fără frecare în ax, fir inextensibil.
- Planul este rigid; nu există deformări, vibrații sau aerodinamică.
- Frecarea este model Coulomb simplificat, dependentă doar de materiale și de sensul mișcării.

## Structură

```
Laborator de mecanica/
├── index.html            # scheletul DOM, ordinea scripturilor
├── css/styles.css        # sistemul vizual Praxis, layout, responsive, mod tablă
├── js/
│   ├── physics.js        # motorul newtonian, frecare, energii, măsurători
│   ├── presets.js        # cele 10 sisteme model
│   ├── i18n.js           # texte RO/EN, formatare numerică
│   ├── content.js        # teorie, exerciții, probleme, quiz
│   ├── audio.js          # sunete Web Audio sintetizate, pornite implicit oprit
│   ├── render.js         # desenarea scenei realiste/schematice, hit testing
│   ├── charts.js         # grafice, rezumat, export CSV
│   └── app.js            # stare, simulare, taburi, inspector, dialoguri, integrare
├── assets/               # imagini și resurse statice
└── tests/physics.test.cjs # verificări analitice pentru motor și preseturi
```

## Teste

```powershell
node --test tests/physics.test.cjs
```

Testele verifică analitic: accelerația pe plan ideal și cu frecare, conservarea energiei, bilanțul lucrului mecanic, Atwood, planul cu scripete, masa cu scripete, frecarea statică, oprirea la urcare, gravitația Lunii/Marte și stabilitatea la capetele cursei.

## Integrare în aplicația Web

Aplicația poate fi încorporată într-un `iframe`. La încărcare trimite evenimentul `mecanica:ready` pe `window` și adaugă clasa `embed-mode` pe `body` când rulează într-un cadru.

API disponibil pe `window.MecanicaApp`:

```js
MecanicaApp.version;                 // '1.0.0'
MecanicaApp.loadPreset('atwood');    // încarcă un preset
MecanicaApp.play();
MecanicaApp.pause();
MecanicaApp.reset();
MecanicaApp.setLanguage('ro');       // 'ro' sau 'en'
MecanicaApp.setTab('charts');        // lab | theory | charts | exercises | problems | quiz
MecanicaApp.getState();              // preset, timp, corpuri, sistem, eșantioane
MecanicaApp.getPresetId();
```

Comenzi `postMessage` acceptate (răspunsul este `mecanica:ack`):

```js
iframe.contentWindow.postMessage({ type: 'mecanica:load-preset', preset: 'incline-pulley' }, window.location.origin);
iframe.contentWindow.postMessage({ type: 'mecanica:play' }, window.location.origin);
iframe.contentWindow.postMessage({ type: 'mecanica:pause' }, window.location.origin);
iframe.contentWindow.postMessage({ type: 'mecanica:reset' }, window.location.origin);
iframe.contentWindow.postMessage({ type: 'mecanica:set-language', lang: 'en' }, window.location.origin);
iframe.contentWindow.postMessage({ type: 'mecanica:set-tab', tab: 'theory' }, window.location.origin);
iframe.contentWindow.postMessage({ type: 'mecanica:get-state' }, window.location.origin);
```

Exemplu de ascultare a stării:

```js
window.addEventListener('message', (event) => {
  if (event.data?.type === 'mecanica:ack' && event.data.command === 'get-state') {
    console.log(event.data.state);
  }
});
```

Progresul exercițiilor este păstrat în `localStorage` sub cheia `mecanica-lab-progress-v1`. Preferințele de afișare, sunet, viteză și preset sunt păstrate separat, local.

## Compatibilitate

Chrome, Edge, Firefox și Safari moderne. Canvas 2D și Web Audio sunt necesare pentru scena și sunete; sunetul este oprit implicit și poate fi activat din antet sau cu tasta `S`.

Scurtături: `Space` pornește/pauzează, `→` sau `.` avansează un pas, `R` resetează, `Delete` șterge selecția, `Esc` anulează selecția, `S` comută sunetul, `V` schimbă aspectul, `F` ecran complet, `B` mod tablă.
