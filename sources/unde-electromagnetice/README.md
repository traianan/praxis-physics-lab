# Unde electromagnetice — lecție interactivă (praxis SCIENCE LAB)

Lecție web statică, gata de integrare într-o aplicație gazdă, construită pe modelul de UI
„praxis SCIENCE LAB”: banner de lecție, bară de taburi, șapte module cu pastile de progres,
carduri albe pe fundal crem și accente teal.

Conținutul este inspirat din materialul didactic de fizică privind undele electromagnetice,
dar a fost extins și reorganizat pentru învățare activă. **Nu conține referiri la manual,
capitol sau numere de paragraf.**

## URLs / entry points

| Cale | Descriere |
|---|---|
| `index.html` | Aplicația completă (single page, fără build step) |
| `index.html#modul-3` | Deep link direct la un modul (1–7) |
| `index.html?module=5` | Aceeași navigare, prin query string |
| `index.html#ghid` · `#dictionar` | Deep link la Ghid și formule, respectiv Dicționar |

Integrare în aplicația gazdă: se copiază `index.html`, `css/` și `js/` în proiect și se
înlocuiesc butoanele de navigație globală (Bibliotecă, Toate lecțiile, Contact etc.) cu
rutele reale ale aplicației părinte. Toate dependențele externe sunt CDN-uri publice
(Google Fonts); restul este cod propriu, fără framework.

## Structura lecției (7 module)

1. **Concepte de bază** — câmp E ⊥ B, undă transversală, propagare în vid; animație canvas
   a undei cu frecvență/amplitudine reglabile, toggle câmpuri, „îngheață unda” și ton audio
   pentru a simți legătura frecvență–înălțime.
2. **Spectrul electromagnetic** — bară spectrală interactivă (7 benzi), slider logaritmic
   1 pm … 100 km, casetă de detaliu (λ, ν, energia fotonului, perioadă, aplicații), tabel
   complet + carduri despre fotoni și radiații ionizante.
3. **Calculator de unde** — conversii λ ↔ ν în mai multe unități, mediu cu indice de
   refracție, ieșiri pentru λ₀, ν, T, E (J și eV), v, λ în mediu, banda spectrală, plus grafic
   log-log λ(ν) cu punctul calculat evidențiat.
4. **Flux și aplicații** — simulare emițător → receptor (distanță logaritmică, mediu), timp de
   propagare, intensitate relativă 1/r², nivel în dB, baleiaj automat, grafic live + șase
   carduri de tehnologii (radio/TV, radar, Wi-Fi/5G, cuptor, termoviziune, X/gamma).
5. **Exemple practice** — patru probleme rezolvate pas cu pas (radio FM, aer→sticlă, ecou
   radar, energie foton verde) și două exerciții cu verificare numerică (toleranță) și feedback.
6. **Laborator live** — osciloscop E(t)/B(t) în timp real cu frecvență, amplitudine și rată de
   eșantionare reglabile; tabel cu ultimele eșantioane; export CSV/JSON al măsurătorilor
   (max. 2000 eșantioane).
7. **Test final** — 9 întrebări cu feedback audio (corect/greșit), explicație pentru fiecare
   răspuns, punctaj, nivel, confetti la succes și export CSV/JSON al rezultatelor.

Fiecare modul are o întrebare de verificare rapidă (feedback audio + explicație) și butoane
„Finalizează modulul” / „Modulul următor”.

## Funcționalități transversale

- **Taburi:** Laborator interactiv · Ghid și formule · Dicționar.
- **Ghidul** are trei sub-ecrane (Formule și legi, Spectru, Reguli și capcane) și o diagramă
  SVG a fluxului de energie (Sursă → Transmis / Absorbit), plus buton de tipărire.
- **Dicționar:** 16 termeni cu căutare fără diacritice.
- **Audio:** feedback sintetizat cu WebAudio (fără fișiere media) — arpegiu pentru răspuns
  corect, două note descendente pentru greșit, sunete de navigare și final. Pornirea
  AudioContext se face la prima interacțiune, conform politicii browserelor.
- **Preferințe laborator:** pornire/oprire sunet, volum, animații, salvare locală; mărime text
  (3 trepte) și contrast ridicat din „Text / afișare”; „Ascunde antetul”; „Mod tablă”.
- **Export date:** CSV și JSON pentru curbă de propagare, măsurători din laborator și
  rezultatele testului (nume de fișier cu timestamp).
- **Accesibilitate:** ARIA pe taburi/progressbar, `role="img"` cu descrieri pe canvasuri,
  focus vizibil, `prefers-reduced-motion`, navigare cu Alt+←/→ între module.
- **Touch/mobil:** ținte ≥ 40 px, slidere native, tabele și bara spectrală derulabile orizontal,
  breakpoints la 980/760/620/420 px, fără scroll orizontal al paginii.

## Fișiere

```
index.html            structura celor 7 module + ghid + dicționar + modale
css/style.css         design system (variabile, componente, responsive, print)
js/util.js            formatare ro-RO (virgulă zecimală, notație științifică), CSV, download
js/sound.js           motor audio WebAudio (feedback + ton continuu)
js/wave.js            animația undei pe canvas (E, B, λ, vectori)
js/lab.js             spectru, calculator, simulare propagare, osciloscop, exporturi
js/quiz.js            test final, punctaj, export rezultate
js/app.js             shell: taburi, module, progres, preferințe, tur, confetti, deep links
images/referinta-ui.png  modelul de UI folosit ca referință de design (documentație)
```

Ordinea de încărcare a scripturilor este obligatorie: `util.js` înainte de celelalte.

## Stocare

Numai `localStorage`, cu două chei — nu se șterg niciodată automat la upgrade:

- `praxis.unde-em.progress.v1` — `{ completed: {1..7: true}, quiz: {pct, score, total, at}, module }`
- `praxis.unde-em.prefs.v1` — `{ sound, volume, motion, persist, textsize, contrast }`

Datele laboratorului și rezultatele testului trăiesc în memorie cât timp pagina este deschisă
și se exportă explicit în CSV/JSON. Nu există backend, cont sau tabel de date.

## Testat

Verificat în browser headless (Chromium) la 1280 px și 390 px:

- randare pe desktop și mobil, fără scroll orizontal și fără cod sursă vizibil;
- toate cele 7 module, ghidul cu sub-ecrane, dicționarul, testul final;
- spectru: fiecare bandă se clasifică corect (pm → km);
- calculator: 100 MHz → 3 m; 500 nm → vizibil (verde), 2,48 eV;
- laborator: colectare eșantioane, tabel, osciloscop activ;
- 6 exporturi (CSV + JSON × propagare, laborator, test) cu anteturi corecte;
- progres salvat în `localStorage`; fără `NaN`, `undefined` sau separatori zecimali greșiți.

## Posibile extinderi

- Legarea navigației globale (Bibliotecă, Toate lecțiile) la API-ul aplicației gazdă.
- Salvare progres pe server (tabele + access rules) dacă se dorește urmărirea elevilor.
- Traducere EN a conținutului și a etichetelor din interfață.
