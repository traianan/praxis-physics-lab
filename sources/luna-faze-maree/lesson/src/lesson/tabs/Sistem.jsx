import { useEffect, useRef, useState } from 'react';
import { RefreshCw, Eye, Crosshair, Timer, BookOpen, History, HelpCircle } from 'lucide-react';
import { ModuleLayout, SideBlock, SideHero } from '../Layout.jsx';
import { Section, Segmented, Slider, PlayButton, Chips, Toggle, Readouts, Callout, KeyList, TeX, Figure, useRaf, useLesson } from '../ui.jsx';
import { SyncRotation, Libration, Barycenter, TidalBraking } from '../viz/EarthMoon.jsx';
import { MOON, nf, norm360 } from '../astro.js';
import { LUNA, R_EARTH, libration } from '../lunar.js';
import { sfx } from '../sound.js';

export default function Sistem() {
  const [tab, setTab] = useState('sync');
  const [side, setSide] = useState('def');
  return (
    <ModuleLayout
      title="Sistemul Pământ – Lună"
      subtitle="Rotația sincronă, librațiile, centrul de masă comun și frânarea mareică ce îndepărtează Luna și lungește ziua"
      badge="Modul 3 din 3"
      stats={[
        { label: 'Rotația Lunii', value: '27,32 zile', hint: 'egală cu revoluția' },
        { label: 'Vizibilă în timp', value: '59 %', hint: 'datorită librațiilor' },
        { label: 'Baricentrul', value: '4671 km', hint: 'de centrul Pământului' },
        { label: 'Îndepărtarea Lunii', value: '3,8 cm/an', hint: 'măsurată cu laser' },
      ]}
      tabs={[
        { id: 'sync', label: 'Rotația sincronă', icon: RefreshCw },
        { id: 'lib', label: 'Librațiile', icon: Eye },
        { id: 'bary', label: 'Centrul de masă', icon: Crosshair },
        { id: 'brake', label: 'Frânarea mareică', icon: Timer },
      ]}
      tab={tab}
      onTab={setTab}
      side={
        <>
          <div className="mp-side-block mp-side-seg">
            <Segmented
              value={side}
              onChange={setSide}
              options={[
                { id: 'def', label: 'Teorie', icon: BookOpen },
                { id: 'hist', label: 'Istorie', icon: History },
                { id: 'myth', label: 'Mituri', icon: HelpCircle },
              ]}
            />
          </div>
          {side === 'def' && <SideTheory />}
          {side === 'hist' && <SideHistory />}
          {side === 'myth' && <SideMyths />}
        </>
      }
    >
      {tab === 'sync' && <SyncTab />}
      {tab === 'lib' && <LibTab />}
      {tab === 'bary' && <BaryTab />}
      {tab === 'brake' && <BrakeTab />}
    </ModuleLayout>
  );
}

function SideTheory() {
  return (
    <>
      <SideHero title="Un sistem dublu" tag="Definiție" meta="Pământul și satelitul său">
        <p>
          Luna are <b>1/81</b> din masa Pământului – foarte mult pentru un satelit. De aceea Pământul și Luna se rotesc
          amândouă în jurul unui <b>centru de masă comun</b> (baricentru), iar mareele lor reciproce au schimbat de-a
          lungul timpului ambele corpuri.
        </p>
        <p>
          Mareele produse de Pământ pe Lună au frânat rotația Lunii până când aceasta a devenit egală cu revoluția:
          <b> rotație sincronă</b> („blocare mareică”). Acum mareele produse de Lună pe Pământ frânează rotația
          Pământului.
        </p>
      </SideHero>
      <SideBlock title="Cifre">
        <KeyList
          items={[
            ['Raportul maselor', '81,3 : 1'],
            ['Excentricitatea orbitei', nf(LUNA.e, 4)],
            ['Librație în longitudine', '± 7,9°'],
            ['Librație în latitudine', '± 6,7°'],
            ['Suprafață vizibilă în timp', '≈ 59 %'],
            ['Îndepărtarea Lunii', '3,8 cm/an'],
            ['Lungirea zilei (frânare mareică)', '≈ 2,3 ms/secol'],
          ]}
        />
      </SideBlock>
    </>
  );
}

function SideHistory() {
  return (
    <SideHero title="Cum s-a aflat" tag="Istorie">
      <ul className="mp-list">
        <li><b>1610</b> – Galilei observă munții și craterele Lunii; mai târziu remarcă și librațiile.</li>
        <li><b>1695</b> – Edmond Halley observă că eclipsele antice nu se potrivesc cu mișcarea actuală a Lunii: semn că ziua se lungește.</li>
        <li><b>1959</b> – sonda sovietică <b>Luna 3</b> fotografiază pentru prima dată fața ascunsă.</li>
        <li><b>1963</b> – John Wells numără inelele zilnice din coralii devonieni: ~400 de zile pe an acum 380 de milioane de ani.</li>
        <li><b>1969 – azi</b> – oglinzile lăsate de Apollo 11, 14, 15 și Lunokhod permit măsurarea distanței cu laserul la câțiva milimetri: Luna se îndepărtează cu 3,8 cm pe an.</li>
        <li><b>2019</b> – sonda chineză <b>Chang'e 4</b> aselenizează prima pe fața ascunsă.</li>
      </ul>
    </SideHero>
  );
}

function SideMyths() {
  return (
    <SideHero title="Greșeli frecvente" tag="Mituri">
      <div className="mp-myths">
        <p><b>„Luna nu se rotește, de aceea vedem mereu aceeași față.”</b> Fals. Tocmai pentru că se rotește o dată la
          fiecare revoluție, ne arată mereu aceeași față. Fără rotație am vedea pe rând toată Luna.</p>
        <p><b>„Fața ascunsă e mereu întunecată.”</b> Fals. Ea e luminată la Luna nouă, când fața noastră e întunecată.</p>
        <p><b>„Pământul stă pe loc și Luna se învârte în jurul lui.”</b> Aproape: centrul Pământului descrie și el un cerc
          cu raza de 4671 km în jurul baricentrului, o dată pe lună.</p>
        <p><b>„Luna va cădea pe Pământ.”</b> Fals. Se îndepărtează încet, cu 3,8 cm pe an.</p>
      </div>
    </SideHero>
  );
}

function useAngle(rate, initial = 0) {
  const { speed } = useLesson();
  const box = useRef(null);
  const [th, setTh] = useState(initial);
  const [playing, setPlaying] = useState(false);
  useRaf((dt) => setTh((x) => norm360(x + dt * rate * speed)), playing, box);
  return { box, th, setTh, playing, setPlaying };
}

function SyncTab() {
  const { box, th, setTh, playing, setPlaying } = useAngle(30, 0);
  const [sync, setSync] = useState(true);
  const prevSync = useRef(sync);
  useEffect(() => {
    if (prevSync.current !== sync) (sync ? sfx.success() : sfx.reveal());
    prevSync.current = sync;
  }, [sync]);
  return (
    <Section title="De ce vedem mereu aceeași față" subtitle="Compară o Lună care se rotește sincron cu una care nu se rotește deloc." tag="Simulare" dark>
      <div ref={box}>
        <SyncRotation th={th} sync={sync} />
      </div>
      <div className="mp-controls">
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} onReset={() => setTh(0)} />
        <Slider label="Poziția pe orbită" value={Math.round(th)} min={0} max={359} step={1} onChange={setTh} format={(v) => `${v}° · ziua ${nf((v / 360) * MOON.sidereal, 1)}`} />
      </div>
      <div className="mp-controls mp-toggles">
        <Toggle checked={sync} onChange={setSync} label="Rotație sincronă (ca în realitate)" />
      </div>
      <Readouts
        items={[
          { label: 'Rotația proprie a Lunii', value: sync ? `${Math.round(th)}°` : '0°', tone: 'accent' },
          { label: 'Revoluția în jurul Pământului', value: `${Math.round(th)}°` },
          { label: 'Fața văzută de pe Pământ', value: sync ? 'mereu aceeași' : 'se schimbă' },
        ]}
      />
      <Callout tone="idea" title="Blocarea mareică">
        Pământul ridică pe Lună umflături mareice de ~20 de ori mai mari decât cele ridicate de Lună pe Pământ. Cât timp
        Luna se rotea mai repede, frecarea acestor umflături i-a frânat rotația, până când rotația a devenit egală cu
        revoluția. Majoritatea sateliților mari din Sistemul Solar sunt blocați mareic; Pluto și Charon sunt blocați
        reciproc.
      </Callout>
      <div className="mp-formula-row">
        <TeX block>{'T_{rotație} = T_{revoluție} = 27{,}32\\ \\text{zile}'}</TeX>
      </div>
    </Section>
  );
}

function LibTab() {
  const { speed } = useLesson();
  const box = useRef(null);
  const [t, setT] = useState(5);
  const [playing, setPlaying] = useState(false);
  useRaf((dt) => setT((x) => (x + dt * 4 * speed) % (3 * MOON.anomalistic)), playing, box);
  const lib = libration(t);
  return (
    <>
      <Section title="Librațiile: Luna se „clatină”" subtitle="Vedem pe rând puțin dincolo de marginile estică, vestică, nordică și sudică." tag="Simulare" dark>
        <div ref={box}>
          <Libration t={t} />
        </div>
        <div className="mp-controls">
          <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} onReset={() => setT(0)} />
          <Slider label="Timpul" value={+t.toFixed(1)} min={0} max={+(3 * MOON.anomalistic).toFixed(1)} step={0.1} onChange={setT} format={(v) => `ziua ${nf(v, 1)}`} />
        </div>
        <Readouts
          items={[
            { label: 'Librație în longitudine', value: `${nf(lib.lon, 1)}°`, tone: 'accent' },
            { label: 'Librație în latitudine', value: `${nf(lib.lat, 1)}°` },
            { label: 'Distanța Pământ – Lună', value: `${nf(lib.dist, 0)} km` },
          ]}
        />
        <div className="mp-grid-2">
          <Callout tone="info" title="În longitudine (est – vest)">
            Rotația Lunii e uniformă, dar viteza pe orbita eliptică nu: la perigeu Luna merge mai repede și rotația
            „rămâne în urmă”, la apogeu o ia înainte. Vedem alternativ puțin dincolo de marginea de est și de vest.
          </Callout>
          <Callout tone="info" title="În latitudine (nord – sud)">
            Axa de rotație a Lunii e înclinată cu ~6,7° față de planul orbitei. Ca la anotimpurile Pământului, o dată vedem
            mai mult din polul nord al Lunii, peste două săptămâni din polul sud.
          </Callout>
        </div>
      </Section>
      <Section title="Fața ascunsă a Lunii" subtitle="41 % din suprafața Lunii nu se vede niciodată de pe Pământ." tag="Foto">
        <div className="mp-grid-2">
          <Figure
            src="./img/luna-fata-ascunsa.jpg"
            alt="Fața ascunsă a Lunii, mozaic al sondei Lunar Reconnaissance Orbiter"
            caption="Fața ascunsă a Lunii (mozaic LRO): aproape fără mări, acoperită de cratere."
            credit="NASA / GSFC / Arizona State University (domeniu public)"
            href="https://commons.wikimedia.org/wiki/File:Moon_Farside_LRO.jpg"
          />
          <div className="mp-prose">
            <h5 className="mp-h5">De ce e atât de diferită?</h5>
            <p>
              Scoarța Lunii e mai groasă pe fața ascunsă (~60 km față de ~30 – 40 km pe fața vizibilă). Lava din interior
              a ajuns mai greu la suprafață, așa că s-au format foarte puține mări.
            </p>
            <p>
              Datorită librațiilor, în timp vedem <b>59 %</b> din suprafața Lunii: 41 % se vede mereu, 18 % doar uneori,
              iar restul de 41 % niciodată.
            </p>
          </div>
        </div>
      </Section>
    </>
  );
}

const SYSTEMS = [
  { label: 'Pământ – Lună (81,3)', value: LUNA.massRatio },
  { label: 'Pluto – Charon (8,2)', value: 8.2 },
  { label: 'Mase egale (1)', value: 1 },
];

function BaryTab() {
  const { box, th, setTh, playing, setPlaying } = useAngle(25, 30);
  const [ratio, setRatio] = useState(LUNA.massRatio);
  const rb = MOON.mean / (1 + ratio);
  const inside = rb < R_EARTH;
  const prev = useRef(inside);
  useEffect(() => {
    if (prev.current !== inside) sfx.chime(inside ? 660 : 440);
    prev.current = inside;
  }, [inside]);
  return (
    <Section title="Centrul de masă al sistemului" subtitle="Pământul și Luna se rotesc amândouă în jurul baricentrului, o dată la 27,3 zile." tag="Simulare" dark>
      <div ref={box}>
        <Barycenter ratio={ratio} th={th} />
      </div>
      <div className="mp-controls">
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} onReset={() => setTh(30)} />
        <Slider label="Raportul maselor M₁ / M₂" value={ratio} min={1} max={150} step={0.1} onChange={setRatio} format={(v) => nf(v, 1)} />
      </div>
      <Chips value={ratio} onChange={setRatio} options={SYSTEMS} />
      <Readouts
        items={[
          { label: 'Distanța baricentrului de centrul corpului mare', value: `${nf(rb, 0)} km`, tone: 'accent' },
          { label: 'Raportat la raza Pământului', value: `${nf(rb / R_EARTH, 2)} R⊕` },
          { label: 'Poziția', value: inside ? `${nf(R_EARTH - rb, 0)} km sub suprafață` : 'în afara corpului' },
        ]}
      />
      <Callout tone="idea" title="O consecință măsurabilă">
        Centrul Pământului se mișcă pe un cerc cu raza de ~4700 km o dată pe lună. De aceea poziția Soarelui și a
        planetelor pe cer se „clatină” ușor cu perioada lunii, iar astronomii trebuie să țină cont de acest efect.
        Aceeași metodă (clătinarea stelei în jurul baricentrului) se folosește pentru a descoperi exoplanete.
      </Callout>
      <div className="mp-formula-row">
        <TeX block>{'r_b = \\frac{d}{1+\\frac{M_P}{M_L}} = \\frac{384\\,400}{1+81{,}3} \\approx 4671\\ \\text{km} \\ (\\approx 0{,}73\\,R_\\oplus)'}</TeX>
      </div>
    </Section>
  );
}

function BrakeTab() {
  const [lag, setLag] = useState(12);
  const [years, setYears] = useState(380);
  const dayNow = 24;
  const dayThen = dayNow - (2.3e-5 * years * 1e6) / 3600;
  const daysYear = 8766 / dayThen;
  const dist = (MOON.mean * 1000 - 0.038 * years * 1e6) / 1000;
  return (
    <Section title="Frânarea mareică: ziua se lungește, Luna se îndepărtează" subtitle="Rotația Pământului duce umflătura mareică înaintea Lunii, iar atracția dintre ele schimbă energie de rotație." tag="Model" dark>
      <TidalBraking lag={lag} years={years} dayHours={dayThen} />
      <div className="mp-controls">
        <Slider label="Unghiul de defazaj (exagerat; real ≈ 3°)" value={lag} min={0} max={30} step={1} onChange={setLag} format={(v) => `${v}°`} />
        <Slider label="Acum câți milioane de ani" value={years} min={0} max={600} step={10} onChange={setYears} format={(v) => `${v} mil. ani`} accent="#ffd166" />
      </div>
      <Chips
        value={years}
        onChange={setYears}
        options={[
          { label: 'Azi', value: 0 },
          { label: 'Dinozauri (70 mil.)', value: 70 },
          { label: 'Devonian (380 mil.)', value: 380 },
        ]}
      />
      <Readouts
        items={[
          { label: 'Durata zilei (ritm constant)', value: `≈ ${nf(dayThen, 1)} h`, tone: 'accent' },
          { label: 'Zile într-un an', value: `≈ ${nf(daysYear, 0)}` },
          { label: 'Distanța Lunii (3,8 cm/an)', value: `≈ ${nf(dist, 0)} km` },
        ]}
      />
      <p className="mp-small">Estimarea presupune un ritm constant; în realitate ritmul a variat cu forma oceanelor. Datele geologice (puncte pe grafic) dau ~21,9 h pentru Devonian.</p>
      <div className="mp-grid-2">
        <Callout tone="info" title="Momentul cinetic se conservă">
          Luna trage umflătura înapoi, deci rotația Pământului încetinește. Umflătura trage Luna înainte pe orbită, deci
          Luna urcă pe o orbită mai largă. Ce pierde Pământul ca rotație câștigă Luna ca mișcare orbitală.
        </Callout>
        <Callout tone="idea" title="Ceasurile din corali">
          Coralii depun un strat subțire în fiecare zi și o bandă în fiecare an. Coralii devonieni au ~400 de straturi
          zilnice pe an: un an avea ~400 de zile, deci ziua dura ~21,9 ore.
        </Callout>
      </div>
      <div className="mp-formula-row">
        <TeX block>{'T_{zi} = \\frac{8766\\ \\text{h}}{400} \\approx 21{,}9\\ \\text{h}, \\qquad \\Delta d = 3{,}8\\ \\tfrac{\\text{cm}}{\\text{an}} \\cdot 10^{9}\\ \\text{ani} = 38\\,000\\ \\text{km}'}</TeX>
      </div>
    </Section>
  );
}
