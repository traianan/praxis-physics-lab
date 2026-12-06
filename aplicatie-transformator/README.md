# Transformatorul · lecție interactivă de fizică

Aplicație web educațională pentru liceu despre **transformatorul electric**: teorie, un simulator interactiv, aplicații reale și evaluare cu explicații. Interfața este complet în limba română și folosește o paletă inspirată de platformele de laborator științific: crem cald, verde închis, carduri albe și accente portocalii.

Totul rulează local, în browser, **fără dependențe externe** (fără framework, fără biblioteci, fără fonturi descărcate).

## Pornire

1. Deschide `index.html` direct în browser, **sau**
2. rulează un server local în folder și deschide adresa afișată:

```powershell
python -m http.server 8123
# http://127.0.0.1:8123/index.html
```

Nu este nevoie de build, instalare sau conexiune la internet. Funcționează și din `file://`.

## Ce conține

| Fișier | Rol |
| --- | --- |
| `index.html` | Structura lecției: bara de sus, hero, taburi, cele patru module, dialoguri |
| `styles.css` | Designul complet: paletă, layout responsive, animații, osciloscop, quiz |
| `app.js` | Logica: navigare pe taburi, simulator, osciloscop, sunete Web Audio, aplicații, quiz |

### Modulele lecției

1. **Teorie** – șase secțiuni: ce este transformatorul, construcție, principiul de funcționare (cu demonstrația „împinge magnetul” și comparația CA/CC), formule, randament și pierderi, istorie.
2. **Experiment** – „kit” de laborator cu:
   - parametri reglabili: spire primar (N₁), spire secundar (N₂), tensiune primară (U₁), sarcină (R);
   - modele predefinite (adaptor 12 V, rețea electrică, sonerie, încărcător, tablă goală);
   - transformator desenat în SVG, cu flux magnetic animat și bobine actualizate;
   - osciloscop pe canvas pentru U₁ și U₂;
   - inspector cu U₂, I₁, I₂, P₁, P₂, randament și bilanț energetic;
   - trei provocări care se bifează automat.
3. **Aplicații** – lanțul energiei (de la centrală la priză) și opt fișe pe domenii (energie, electronică, măsurare, industrie, audio), filtrabile.
4. **Evaluare** – șase întrebări cu variante, feedback explicativ imediat, scor, inel de progres și fișă de recapitulare.

## Simulatorul: model didactic

Modelul este intenționat simplificat, pentru a se vedea clar relațiile:

- `k = N₂ / N₁`
- `U₂ = U₁ · k` (înmulțit cu 0,97 când sunt activate pierderile)
- `I₂ = U₂ / R`
- `P₂ = U₂ · I₂`
- `P₁ = P₂ / η`, cu `η = 95 %` când sunt activate pierderile și `100 %` altfel
- `I₁ = P₁ / U₁`

Valorile nu corespund unui aparat real, iar osciloscopul afișează amplitudinile relative ale celor două tensiuni.

## Sunete

Toate sunetele sunt **sintetizate în browser cu Web Audio** (fără fișiere audio): clicuri fine, un bâzâit discret de transformator când circuitul este activ, sunete de reușit/eroare la quiz. Sunetul este **oprit implicit**; se activează din butonul din bara de sus, după un gest al utilizatorului (cerință a browserelor).

## Accesibilitate și responsive

- Taburi cu roluri ARIA și navigare de la tastatură (săgeți, Home/End).
- Elemente interactive native (butoane, inputuri range, dialog).
- Text alternativ / etichete pentru grafice și SVG-uri.
- `prefers-reduced-motion` oprește animațiile decorative.
- Layout adaptat pentru desktop, tabletă și telefon.
- Contrast pe fundal crem/verde și focus vizibil.

## Integrare în altă aplicație web

Lecția este autonoma și poate fi integrată ca atare:

- **iframe** (cel mai simplu): `<iframe src="index.html" style="width:100%;height:100vh;border:0"></iframe>`
- **copiere directă** a celor trei fișiere în proiectul gazdă, păstrând aceleași căi relative.

Câteva puncte de personalizare:

- Culorile și razele sunt variabile CSS în `:root` din `styles.css`.
- Întrebările quiz-ului sunt în array-ul `QUIZ` din `app.js`.
- Modelele din laborator sunt în obiectul `PRESETS` din `app.js`.
- Conținutul teoretic este direct în `index.html`.

## Cerințe

Browser modern (Chrome, Edge, Firefox, Safari) cu suport pentru CSS grid, `<dialog>`, canvas și Web Audio. Nu folosește module ES, deci merge și deschis direct din filesystem.
