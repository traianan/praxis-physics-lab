import { useMemo, useState } from 'react';
import { ClipboardCheck, BarChart3, CheckCircle2, XCircle, RotateCcw, ChevronRight, Trophy } from 'lucide-react';
import { ModuleLayout, SideBlock, SideHero } from '../Layout.jsx';
import { Section, Callout } from '../ui.jsx';
import { sfx } from '../sound.js';

// a = indexul variantei corecte
const QUESTIONS = [
  { cat: 'Rotație', q: 'Cât durează o rotație completă a Pământului în raport cu stelele (ziua siderală)?', o: ['24 h 00 min', '23 h 56 min 4 s', '24 h 3 min 56 s', '23 h 59 min'], a: 1, e: 'Ziua siderală are 86 164 s = 23 h 56 min 4 s. Ziua solară (24 h) e mai lungă cu ~4 min pentru că Pământul avansează și pe orbită.' },
  { cat: 'Rotație', q: 'Privit de deasupra Polului Nord, Pământul se rotește:', o: ['în sens orar', 'în sens antiorar (de la vest la est)', 'de la est la vest', 'alternativ, în funcție de anotimp'], a: 1, e: 'Rotația este directă: de la vest la est, antiorar văzută de deasupra Polului Nord. De aceea Soarele răsare la est.' },
  { cat: 'Rotație', q: 'Viteza liniară de rotație a unui punct de la Ecuator este aproximativ:', o: ['29,8 km/s', '1670 m/s', '465 m/s', '0 m/s'], a: 2, e: 'v = 2πR/T_sid = 2π·6378 km / 86 164 s ≈ 465 m/s (≈ 1670 km/h — atenție la unități!).' },
  { cat: 'Rotație', q: 'Care dintre următoarele este o dovadă directă a rotației Pământului?', o: ['paralaxa anuală a stelelor', 'pendulul lui Foucault', 'alternanța anotimpurilor', 'fazele Lunii'], a: 1, e: 'Planul de oscilație al pendulului Foucault se rotește față de Pământ (în 31,8 h la Paris), dovedind rotația. Paralaxa dovedește revoluția.' },
  { cat: 'Rotație', q: 'Două localități au longitudinile 15° E și 45° E. Care este diferența dintre orele lor solare locale?', o: ['30 min', '1 h', '2 h', '3 h'], a: 2, e: 'Δλ = 30°, iar 15° ↔ 1 h, deci 2 h. Localitatea de la est are ora mai târzie.' },
  { cat: 'Rotație', q: 'În emisfera nordică, forța Coriolis deviază corpurile aflate în mișcare:', o: ['spre dreapta', 'spre stânga', 'în sus', 'nu le deviază'], a: 0, e: 'În emisfera nordică deviația e spre dreapta direcției de mișcare, în cea sudică spre stânga; la Ecuator e nulă pe orizontală.' },
  { cat: 'Rotație', q: 'Din cauza rotației, Pământul este turtit la poli. Cu cât este mai mare raza ecuatorială decât raza polară?', o: ['≈ 2 km', '≈ 21 km', '≈ 210 km', 'sunt egale'], a: 1, e: '6378,137 km − 6356,752 km ≈ 21,4 km. Forța centrifugă, maximă la Ecuator, a „umflat” planeta în zona ecuatorială.' },
  { cat: 'Rotație', q: 'Viteza unghiulară de rotație a Pământului are valoarea aproximativă:', o: ['1°/h', '15°/h', '30°/h', '0,25°/h'], a: 1, e: '360° în 23 h 56 min ⇒ ≈ 15,04°/h. Spre deosebire de viteza liniară, viteza unghiulară este aceeași la toate latitudinile.' },
  { cat: 'Rotație', q: 'Viteza liniară de rotație a unui punct aflat la latitudinea de 60° este aproximativ:', o: ['465 m/s', '≈ 233 m/s', '≈ 403 m/s', '0 m/s'], a: 1, e: 'v = 465 m/s · cos 60° = 465 · 0,5 ≈ 233 m/s. Valoarea 403 m/s corespunde latitudinii de 30°.' },
  { cat: 'Rotație', q: 'De ce ziua solară este mai lungă decât ziua siderală cu aproximativ 4 minute?', o: ['pentru că rotația Pământului încetinește în fiecare zi', 'pentru că într-o zi Pământul parcurge ~1° pe orbită și trebuie să se mai rotească ~1° ca Soarele să revină la meridian', 'din cauza refracției atmosferice', 'din cauza precesiei axei'], a: 1, e: '360° / 365,25 zile ≈ 0,986° pe zi. Rotirea suplimentară cu ~1° durează ≈ 3 min 56 s.' },
  { cat: 'Rotație', q: 'La Polul Nord, planul de oscilație al unui pendul Foucault face o rotație completă în:', o: ['24 h', '23 h 56 min', '31,8 h', 'nu se rotește'], a: 1, e: 'T_F = T_sid / sin φ; la pol sin 90° = 1, deci T_F este egal cu ziua siderală. La Ecuator (sin 0° = 0) planul nu se rotește.' },
  { cat: 'Rotație', q: 'România folosește ora oficială:', o: ['UTC+1 tot anul', 'UTC+2 iarna și UTC+3 vara', 'UTC+3 tot anul', 'UTC+0 (ora Greenwich)'], a: 1, e: 'România se află în fusul Europei de Est (EET, UTC+2); vara se trece la ora de vară (EEST, UTC+3).' },
  { cat: 'Rotație', q: 'Traversând linia internațională de schimbare a datei de la est spre vest (din America spre Asia), data calendaristică:', o: ['crește cu o zi', 'scade cu o zi', 'rămâne aceeași', 'crește cu o oră'], a: 0, e: 'Spre vest, ora locală rămâne în urmă cu câte 1 h la 15°; pentru a compensa, la trecerea liniei (~180°) spre vest se adaugă o zi.' },
  { cat: 'Rotație', q: 'Care dintre următoarele NU este o consecință a mișcării de rotație?', o: ['alternanța zilelor și nopților', 'turtirea Pământului la poli', 'devierea vânturilor (forța Coriolis)', 'inegalitatea zilelor și nopților în cursul anului'], a: 3, e: 'Durata variabilă a zilelor de-a lungul anului rezultă din revoluție combinată cu înclinarea axei, nu din rotația propriu-zisă.' },
  { cat: 'Revoluție', q: 'Care este cauza principală a anotimpurilor?', o: ['variația distanței Pământ–Soare', 'înclinarea axei de rotație cu 23,44° față de perpendiculara pe orbită', 'variația vitezei orbitale', 'ciclul de 11 ani al activității solare'], a: 1, e: 'Înclinarea axei schimbă înălțimea Soarelui și durata zilei. Distanța contează puțin: suntem cel mai aproape de Soare în ianuarie.' },
  { cat: 'Revoluție', q: 'Pământul trece prin periheliu (cel mai aproape de Soare) la începutul lunii:', o: ['ianuarie', 'martie', 'iulie', 'septembrie'], a: 0, e: 'Periheliul are loc pe ~3 ianuarie (147,1 mil. km), afeliul pe ~4 iulie (152,1 mil. km).' },
  { cat: 'Revoluție', q: 'La solstițiul de vară (21 iunie), Soarele se află la amiază la zenit deasupra:', o: ['Ecuatorului', 'Tropicului Racului (23,44° N)', 'Tropicului Capricornului (23,44° S)', 'Cercului polar de nord'], a: 1, e: 'Declinația Soarelui e +23,44°, deci razele cad perpendicular pe Tropicul Racului.' },
  { cat: 'Revoluție', q: 'Conform legii a II-a a lui Kepler, viteza orbitală a Pământului este:', o: ['constantă', 'mai mare la periheliu', 'mai mare la afeliu', 'maximă la echinocții'], a: 1, e: 'Raza vectoare mătură arii egale în timpi egali, deci aproape de Soare Pământul se mișcă mai repede (30,29 km/s față de 29,29 km/s).' },
  { cat: 'Revoluție', q: 'Calendarul gregorian este construit astfel încât să urmărească:', o: ['anul sideral', 'anul tropic', 'anul anomalistic', 'luna sinodică'], a: 1, e: 'Anul tropic (365,2422 z) e intervalul dintre două echinocții de primăvară, deci păstrează anotimpurile la aceleași date. Media gregoriană: 365,2425 z.' },
  { cat: 'Revoluție', q: 'Viteza orbitală medie a Pământului în jurul Soarelui este aproximativ:', o: ['465 m/s', '≈ 29,8 km/s', '≈ 300 km/s', '≈ 1 km/s'], a: 1, e: 'v = 2π · 1 UA / 1 an ≈ 2π · 149,6·10⁶ km / 31,56·10⁶ s ≈ 29,8 km/s (≈ 107 000 km/h). 1 km/s este viteza Lunii în jurul Pământului.' },
  { cat: 'Revoluție', q: 'Durata anului sideral (o revoluție completă față de stele) este:', o: ['365,2422 zile', '365,2564 zile', '365,2596 zile', '354,37 zile'], a: 1, e: 'Anul sideral = 365,2564 z. 365,2422 z este anul tropic (mai scurt din cauza precesiei), 365,2596 z – anul anomalistic, 354,37 z – anul lunar.' },
  { cat: 'Revoluție', q: 'Excentricitatea orbitei Pământului este ≈ 0,0167. Asta înseamnă că orbita este:', o: ['o elipsă foarte alungită', 'aproape circulară: distanța față de Soare variază cu doar ~3,3 %', 'un cerc perfect', 'o parabolă'], a: 1, e: 'r_min = 147,1 mil. km, r_max = 152,1 mil. km; diferența de 5 mil. km reprezintă ~3,3 % din 1 UA.' },
  { cat: 'Revoluție', q: 'Dacă înclinarea axei Pământului ar fi de 30° în loc de 23,44°, tropicele s-ar afla la latitudinea de:', o: ['30°', '60°', '23,44°', '15°'], a: 0, e: 'Latitudinea tropicelor este egală cu înclinarea axei (ε), iar a cercurilor polare cu 90° − ε (aici ar fi 60°).' },
  { cat: 'Revoluție', q: 'Înălțimea Soarelui la amiază la București (φ ≈ 44,4° N) la solstițiul de iarnă este aproximativ:', o: ['≈ 22°', '≈ 46°', '≈ 69°', '≈ 90°'], a: 0, e: 'h = 90° − |φ − δ| = 90° − |44,4° − (−23,44°)| ≈ 22,2°. La solstițiul de vară h ≈ 69°, la echinocții ≈ 45,6°.' },
  { cat: 'Revoluție', q: 'La echinocții (~20 martie și ~22 septembrie):', o: ['Soarele răsare aproape exact la est, apune aproape exact la vest, iar ziua ≈ noaptea pe tot globul', 'ziua este cea mai lungă din an în emisfera nordică', 'Soarele se află la zenit deasupra Tropicului Racului', 'Pământul se află la periheliu'], a: 0, e: 'Declinația Soarelui este 0°, deci Soarele e la zenit deasupra Ecuatorului, iar terminatorul trece prin ambii poli.' },
  { cat: 'Revoluție', q: 'La Polul Nord, ziua polară durează aproximativ:', o: ['24 h', 'o lună', 'șase luni', 'tot anul'], a: 2, e: 'Soarele rămâne deasupra orizontului de la echinocțiul de primăvară până la cel de toamnă (~186 de zile, puțin peste jumătate de an, pentru că vara nordică Pământul e lângă afeliu și se mișcă mai încet).' },
  { cat: 'Revoluție', q: 'Când în România este iarnă (decembrie–februarie), în Australia este:', o: ['iarnă', 'vară', 'primăvară', 'toamnă'], a: 1, e: 'Emisfera sudică este atunci înclinată spre Soare: Soarele e sus pe cer și zilele sunt lungi. Anotimpurile din cele două emisfere sunt opuse.' },
  { cat: 'Eclipse', q: 'O eclipsă de Soare poate avea loc numai la:', o: ['Lună plină', 'Lună nouă', 'primul pătrar', 'ultimul pătrar'], a: 1, e: 'Luna trebuie să fie între Soare și Pământ – adică în faza de Lună nouă.' },
  { cat: 'Eclipse', q: 'De ce nu avem eclipse în fiecare lună?', o: ['Luna este prea mică', 'orbita Lunii este înclinată cu ~5° față de ecliptică', 'orbita Lunii este eliptică', 'Pământul se rotește prea repede'], a: 1, e: 'De obicei Luna trece pe deasupra sau pe dedesubtul Soarelui; eclipsa are loc doar dacă sizigia cade lângă un nod.' },
  { cat: 'Eclipse', q: 'O eclipsă inelară are loc atunci când:', o: ['Luna e aproape de apogeu, iar conul ei de umbră nu ajunge la Pământ', 'Luna e la perigeu', 'Luna trece prin penumbra Pământului', 'Soarele e la afeliu și pare mai mare'], a: 0, e: 'Diametrul aparent al Lunii e mai mic decât al Soarelui; observatorul e în antumbră și vede „inelul de foc”.' },
  { cat: 'Eclipse', q: 'În timpul unei eclipse totale de Lună, Luna capătă o culoare roșie-arămie pentru că:', o: ['reflectă lumina oceanelor', 'primește lumina refractată și filtrată de atmosfera Pământului', 'emite lumină proprie', 'praful lunar se încălzește'], a: 1, e: 'Atmosfera refractă lumina în umbră și împrăștie albastrul; ajunge la Lună mai ales roșul, ca la apus.' },
  { cat: 'Eclipse', q: 'Ciclul Saros, după care eclipsele se repetă, durează aproximativ:', o: ['346,6 zile', '18 ani 11 zile 8 ore', '19 ani', '29,5 zile'], a: 1, e: '223 de luni sinodice = 6585,32 zile ≈ 242 luni draconitice ≈ 239 luni anomalistice.' },
  { cat: 'Eclipse', q: 'Care este o metodă sigură de a privi faza parțială a unei eclipse de Soare?', o: ['ochelari de soare foarte închiși la culoare', 'ochelari de eclipsă certificați ISO 12312-2 sau proiecția prin orificiu', 'sticlă afumată sau un CD', 'direct, dacă Soarele e aproape de orizont'], a: 1, e: 'Doar filtrele certificate ISO 12312-2 sau metodele indirecte (proiecție) sunt sigure. Restul pot produce leziuni permanente ale retinei.' },
  { cat: 'Eclipse', q: 'O eclipsă de Lună poate avea loc numai la:', o: ['Lună nouă', 'Lună plină', 'primul pătrar', 'oricare fază'], a: 1, e: 'Pământul trebuie să fie între Soare și Lună, ca Luna să intre în umbra lui – adică la Lună plină.' },
  { cat: 'Eclipse', q: 'Durata maximă posibilă a fazei totale la o eclipsă de Soare, într-un loc dat, este aproximativ:', o: ['≈ 7,5 minute', '≈ 1 h 40 min', '≈ 3 ore', '≈ 30 de secunde'], a: 0, e: 'Umbra Lunii se deplasează rapid pe suprafața Pământului, așa că totalitatea durează cel mult ~7 min 32 s. Totalitatea unei eclipse de Lună poate depăși 1 h 40 min.' },
  { cat: 'Eclipse', q: 'De ce Luna, mult mai mică decât Soarele, îl poate acoperi complet?', o: ['Luna este mai aproape de Soare', 'Soarele are un diametru de ~400 de ori mai mare, dar este și de ~400 de ori mai departe, deci diametrele aparente sunt aproape egale (~0,5°)', 'atmosfera Pământului mărește imaginea Lunii', 'Luna este mai densă decât Soarele'], a: 1, e: 'α ≈ 2R/d: 2·696 000/149,6·10⁶ ≈ 2·1737/384 400 ≈ 0,0093 rad ≈ 0,53°. O coincidență cosmică!' },
  { cat: 'Eclipse', q: 'De ce o eclipsă totală de Lună se vede de pe o suprafață mult mai mare decât o eclipsă totală de Soare?', o: ['pentru că Luna este mai strălucitoare', 'pentru că eclipsa de Lună e vizibilă din toată emisfera aflată în noapte, pe când umbra Lunii pe Pământ are cel mult ~270 km lățime', 'pentru că eclipsele de Lună durează câteva zile', 'pentru că umbra Pământului este mai mică decât Luna'], a: 1, e: 'La eclipsa de Lună, Luna chiar se întunecă – oricine o vede pe cer observă eclipsa. La eclipsa de Soare, totalitatea se vede doar din banda îngustă atinsă de umbră.' },
  { cat: 'Eclipse', q: 'Numărul minim de eclipse de Soare dintr-un an calendaristic este:', o: ['0', '1', '2', '4'], a: 2, e: 'În fiecare an există cel puțin două sezoane de eclipse, fiecare cu cel puțin o eclipsă de Soare. Pe an: 2–5 eclipse de Soare, 4–7 eclipse în total.' },
  { cat: 'Eclipse', q: 'Sezoanele de eclipse (perioadele în care Soarele este lângă un nod al orbitei lunare) se repetă la un interval de aproximativ:', o: ['173,3 zile', '365,25 zile', '29,5 zile', '18 ani'], a: 0, e: 'Soarele revine la același nod după un an al eclipselor (346,62 z) și la nodul opus după jumătate din el: ≈ 173,3 zile. De aceea sezoanele „vin” cu ~19 zile mai devreme în fiecare an.' },
  { cat: 'Eclipse', q: 'Fenomenul „inelul cu diamant” se observă:', o: ['imediat înainte și imediat după faza totală a unei eclipse de Soare', 'la mijlocul unei eclipse totale de Lună', 'la maximul unei eclipse inelare', 'la fiecare Lună nouă'], a: 0, e: 'Ultima (sau prima) rază a fotosferei strălucește printre munții de pe marginea Lunii, iar coroana abia vizibilă formează „inelul”. Fără filtru, privește doar în timpul totalității!' },
];

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const CATS = ['Rotație', 'Revoluție', 'Eclipse'];
const PER_CAT = 5; // 3 × 5 = 15 întrebări pe încercare

// Extrage echilibrat câte PER_CAT întrebări din fiecare categorie și amestecă și variantele de răspuns.
const drawTest = () =>
  shuffle(
    CATS.flatMap((c) =>
      shuffle(QUESTIONS.map((q, i) => (q.cat === c ? i : -1)).filter((i) => i >= 0)).slice(0, PER_CAT),
    ),
  ).map((qi) => ({ qi, perm: shuffle(QUESTIONS[qi].o.map((_, i) => i)) }));

const grade = (correct, n) => Math.round((1 + (9 * correct) / n) * 100) / 100;

export default function Test() {
  const [tab, setTab] = useState('quiz');
  const [draw, setDraw] = useState(drawTest);
  const [attempt, setAttempt] = useState(1);
  const order = useMemo(() => draw.map((d) => d.qi), [draw]);
  const [answers, setAnswers] = useState({});
  const [pos, setPos] = useState(0);
  const n = draw.length;
  const answered = Object.keys(answers).length;
  const correct = Object.entries(answers).filter(([i, v]) => QUESTIONS[i].a === v).length;
  const done = answered === n;

  const restart = () => {
    sfx.whoosh();
    setAnswers({});
    setPos(0);
    setDraw(drawTest());
    setAttempt((a) => a + 1);
    setTab('quiz');
  };
  const pick = (qi, v) => {
    if (answers[qi] !== undefined) return;
    const next = { ...answers, [qi]: v };
    setAnswers(next);
    if (QUESTIONS[qi].a === v) sfx.success(); else sfx.error();
    if (Object.keys(next).length === n) {
      setTimeout(() => sfx.fanfare(), 700);
    }
  };

  const byCat = CATS.map((c) => {
    const idx = order.filter((i) => QUESTIONS[i].cat === c);
    return { c, total: idx.length, ok: idx.filter((i) => answers[i] === QUESTIONS[i].a).length };
  });

  return (
    <ModuleLayout
      title="Test final"
      subtitle="Verifică ce ai învățat. Fiecare răspuns primește imediat o explicație."
      badge={done ? `Nota ${grade(correct, n).toLocaleString(window.PraxisI18n?.locale || 'ro-RO')}` : `${answered} / ${n} răspunsuri`}
      stats={[
        { label: 'Întrebări', value: String(n), hint: `extrase din ${QUESTIONS.length} · încercarea ${attempt}` },
        { label: 'Răspunsuri corecte', value: `${correct}`, hint: `din ${answered} date` },
        { label: 'Procent', value: answered ? `${Math.round((correct / answered) * 100)} %` : '—', hint: 'din răspunsurile date' },
        { label: 'Nota estimată', value: done ? grade(correct, n).toLocaleString(window.PraxisI18n?.locale || 'ro-RO') : '—', hint: '1 punct din oficiu' },
      ]}
      tabs={[
        { id: 'quiz', label: 'Întrebări', icon: ClipboardCheck },
        { id: 'res', label: 'Rezultate și recapitulare', icon: BarChart3 },
      ]}
      tab={tab}
      onTab={setTab}
      side={
        <>
          <SideHero title="Instrucțiuni" tag={`${n} itemi`}>
            <ul className="mp-list">
              <li>La fiecare încercare se extrag aleatoriu {n} întrebări din banca de {QUESTIONS.length} ({PER_CAT} pentru fiecare temă: rotație, revoluție, eclipse), iar variantele de răspuns apar în altă ordine.</li>
              <li>Alege o singură variantă; răspunsul nu mai poate fi schimbat.</li>
              <li>Citește explicația după fiecare întrebare.</li>
              <li>Nota = 1 + 9 × (răspunsuri corecte / {n}).</li>
            </ul>
          </SideHero>
          <SideBlock title="Progres">
            <div className="mp-dots">
              {order.map((qi, i) => (
                <button
                  key={qi}
                  className={`${i === pos ? 'is-current ' : ''}${answers[qi] === undefined ? '' : answers[qi] === QUESTIONS[qi].a ? 'is-ok' : 'is-bad'}`}
                  onClick={() => { sfx.click(); setPos(i); setTab('quiz'); }}
                  aria-label={`Întrebarea ${i + 1}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <button className="mp-btn is-ghost mp-full" onClick={restart}><RotateCcw size={15} /> Reia testul (întrebări noi)</button>
          </SideBlock>
        </>
      }
    >
      {tab === 'quiz' && (
        <Question
          index={pos}
          total={n}
          qi={order[pos]}
          perm={draw[pos].perm}
          chosen={answers[order[pos]]}
          onPick={pick}
          onNext={() => {
            sfx.tab();
            if (pos < n - 1) setPos(pos + 1);
            else setTab('res');
          }}
          last={pos === n - 1}
        />
      )}
      {tab === 'res' && (
        <Section title="Rezultate" subtitle={done ? 'Ai terminat testul!' : `Mai ai ${n - answered} întrebări fără răspuns.`} tag="Evaluare">
          <div className="mp-result-hero">
            <Trophy size={40} />
            <div>
              <strong>{correct} / {n}</strong>
              <span>{done ? `Nota: ${grade(correct, n).toLocaleString(window.PraxisI18n?.locale || 'ro-RO')}` : 'test în desfășurare'}</span>
            </div>
            <p>
              {!done ? 'Termină toate întrebările pentru a primi nota.'
                : correct === n ? 'Perfect! Stăpânești complet mișcările Pământului.'
                  : correct >= 0.8 * n ? 'Foarte bine! Recitește explicațiile la greșeli.'
                    : correct >= 0.5 * n ? 'Bine, dar mai exersează cu animațiile și problemele rezolvate.'
                      : 'Reia modulele de teorie și încearcă din nou.'}
            </p>
          </div>
          <div className="mp-bars">
            {byCat.map((b) => (
              <div key={b.c} className="mp-bar">
                <span>{b.c}</span>
                <div><i style={{ width: `${(b.ok / b.total) * 100}%` }} /></div>
                <b>{b.ok}/{b.total}</b>
              </div>
            ))}
          </div>
          <div className="mp-review">
            {order.map((qi, i) => {
              const q = QUESTIONS[qi];
              const v = answers[qi];
              return (
                <div key={qi} className={`mp-review-item ${v === undefined ? '' : v === q.a ? 'is-ok' : 'is-bad'}`}>
                  <b>{i + 1}. {q.q}</b>
                  <span>Răspuns corect: {q.o[q.a]}{v !== undefined && v !== q.a ? ` · tu ai ales: ${q.o[v]}` : ''}</span>
                </div>
              );
            })}
          </div>
          <button className="mp-btn" onClick={restart}><RotateCcw size={15} /> Reia testul cu alte {n} întrebări</button>
        </Section>
      )}
    </ModuleLayout>
  );
}

function Question({ index, total, qi, perm, chosen, onPick, onNext, last }) {
  const q = QUESTIONS[qi];
  const letters = ['A', 'B', 'C', 'D'];
  return (
    <Section title={`Întrebarea ${index + 1} din ${total}`} subtitle={q.cat} tag="Alegere multiplă">
      <div className="mp-progress"><i style={{ width: `${((index + 1) / total) * 100}%` }} /></div>
      <p className="mp-question">{q.q}</p>
      <div className="mp-options">
        {perm.map((i, k) => {
          const o = q.o[i];
          const state = chosen === undefined ? '' : i === q.a ? 'is-ok' : i === chosen ? 'is-bad' : 'is-dim';
          return (
            <button key={o} className={`mp-option ${state}`} onClick={() => onPick(qi, i)} disabled={chosen !== undefined}>
              <span className="mp-letter">{letters[k]}</span>
              <span>{o}</span>
              {state === 'is-ok' && <CheckCircle2 size={18} />}
              {state === 'is-bad' && <XCircle size={18} />}
            </button>
          );
        })}
      </div>
      {chosen !== undefined && (
        <>
          <Callout tone={chosen === q.a ? 'idea' : 'warn'} title={chosen === q.a ? 'Corect!' : 'Greșit'}>{q.e}</Callout>
          <button className="mp-btn" onClick={onNext}>
            {last ? 'Vezi rezultatele' : 'Următoarea întrebare'} <ChevronRight size={15} />
          </button>
        </>
      )}
    </Section>
  );
}
