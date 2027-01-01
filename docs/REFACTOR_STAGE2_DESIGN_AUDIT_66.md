# Refactorizare controlată · Etapa 2 · UX, dark mode și stări

Data verificării: 1 ianuarie 2027. Referință: worktree-ul `codex/praxis-fizica-audit-preview`, catalog cu 66 de laboratoare. Etapa 3 nu a fost începută.

## Modificări

- Centralizată paleta dark în `public/design-system/tokens.css`: suprafață `#1d2b28`, fond `#14211d`, text `#e3eee8`, text secundar `#a3b9ad`, contur `#3d5549`, accent/focus mint. `color-scheme: dark` se aplică odată cu tema. Culorile științifice semantice rămân separate.
- Corectate controalele comune în dark mode: butonul Sunet din antetul laboratorului, textul/contururile, hover-ul, focus-visible și starea disabled. Navigarea site-ului primește și ea suprafețele dark Praxis.
- Curbele, etichetele și scala graficelor 2D Faraday folosesc acum tokenurile de text `ink` și `muted`. Culoarea fiecărei serii rămâne din paleta științifică dark.
- La pierderea contextului WebGL, Faraday și Generator afișează un mesaj `role=status`, `aria-live=polite` care confirmă că datele și comenzile rămân disponibile. Mesajul dispare după restaurare; listener-ele și nodul de stare se elimină la dispose.
- Nu s-au adăugat blur peste Canvas, umbre multiple sau animații CSS noi. Starea `prefers-reduced-motion` folosește regulile existente.

## Verificare vizuală și funcțională

- Chromium, temă dark și stare inițială `t=0`: pagina Mișcarea rectilinie verificată la 390×844, 1024×768, 1440×1100, 1920×1080 și 3840×2160. Overflow orizontal: 0 px la toate; containerul la 3840 are 1500 px și este centrat. Canvasul observat la 390 este 308×169 px.
- Butonul Sound are 44×44 px pe desktop și 44×52 px pe telefon. Inventarul la telefon a găsit patru ținte sub 24 px: skip link-ul ascuns până la focus și trei checkbox-uri native de 16×16 px.
- Focusul tastaturii pe skip link are contur solid de 3 px, culoare `#bde8d2`. Emularea `prefers-reduced-motion: reduce` raportează tranziție și animație de 0 s pentru tabul laboratorului.
- Contrastul calculat din tokenurile randate: text primar/fond 13,96:1; text secundar/fond 7,98:1; accent/fond 9,55:1; focus/fond 12,36:1; text secundar/suprafață 7,07:1. Toate depășesc pragul WCAG AA pentru text normal; eșantionul nu certifică fiecare text hardcodat din cele 66 de lecții.
- WebGL `WEBGL_lose_context`: în ambele pagini mesajul de fallback devine vizibil la `webglcontextlost`, evenimentul rămâne prevenit de renderer, iar fallbackul se ascunde după `webglcontextrestored`; Canvasul rămâne montat.
- Graficele Faraday, după redrawing în tema dark, conțin pixelii exacți ai tokenurilor ink (`227,238,232`) și muted (`163,185,173`) în toate cele trei canvase.

## Capturi

Capturile `before-faraday-*` provin din etapa 0 și păstrează viewporturile 1024, 1920 și 3840, aceeași pagină, starea inițială și emularea dark a baseline-ului. `after-faraday-1920-dark.jpg` arată suprafața Praxis dark după actualizarea shellului; capturile finale ale graficelor după schimbarea culorii etichetelor nu au putut fi salvate: Chrome DevTools nu a încheiat capturile repetate ale paginii cu WebGL. Redraw-ul final a fost verificat prin valorile de pixeli descrise mai sus.

Capturile Mișcarea rectilinie sunt după schimbări, la 390, 1024, 1920 și 3840. Sunt utile pentru verificarea layoutului și a sistemului comun; Etapa 0 nu a avut capturi ale acestei rute în setul `before`.

## Limite rămase pentru checkpoint

- Verificarea vizuală cu capturi a acoperit sistemul comun, ruta Canvas și ruta WebGL Faraday; nu s-au redeschis și parcurs manual toate cele 66 de laboratoare și fiecare stare locală de loading/empty/error. Aceste stări sunt specifice lecțiilor; fallbackul WebGL comun celor două scene 3D a fost verificat.
- Cele trei checkbox-uri de 16×16 px nu au fost mărite; dimensiunea nativă rămâne în interiorul controalelor etichetate.
- Efectul dark asupra canvasului scenei 3D Faraday rămâne o suprafață ivoire calibrată pentru contrastul componentelor desenate. Schimbarea ei ar cere retestarea lizibilității materialelor și textului din scenă.
- Nu s-au modificat ecuațiile, parametrii sau starea simulărilor.

## Checkpoint 2

Etapa 2 este predată pentru revizuire. Aștept confirmarea înainte de Etapa 3.
