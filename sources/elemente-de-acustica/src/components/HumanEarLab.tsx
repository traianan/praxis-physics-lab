import React, { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { TouchControl } from './TouchControl';

type EarStructureId =
  | 'external'
  | 'tympanum'
  | 'ossicles'
  | 'oval-window'
  | 'cochlea'
  | 'sensory'
  | 'vestibular'
  | 'eustachian'
  | 'auditory-nerve';

type EarStageId =
  | 'canal'
  | 'tympanum'
  | 'ossicles'
  | 'oval-window'
  | 'cochlea'
  | 'basilar'
  | 'hair-cells'
  | 'nerve';

interface EarStage {
  id: EarStageId;
  title: string;
  structure: EarStructureId;
  copy: string;
  note: string;
}

const EAR_STAGES: EarStage[] = [
  {
    id: 'canal',
    title: 'Pavilionul și conductul auditiv',
    structure: 'external',
    copy: 'Pavilionul captează undele sonore, iar conductul auditiv extern le conduce până la timpan. În aer, particulele oscilează înainte și înapoi, paralel cu direcția de propagare; compresiunile și rarefierile se deplasează spre membrană.',
    note: 'Mișcarea particulelor este longitudinală. Deplasarea lor locală este mult mai mică decât distanța parcursă de undă.',
  },
  {
    id: 'tympanum',
    title: 'Membrana timpanică',
    structure: 'tympanum',
    copy: 'Variațiile de presiune din conduct pun în vibrație membrana timpanică, subțire și ușor înclinată. În model, frecvența controlează ritmul demonstrativ, iar nivelul sonor controlează amplitudinea vizuală.',
    note: 'Animația este încetinită intenționat și nu redă oscilațiile reale la scară temporală.',
  },
  {
    id: 'ossicles',
    title: 'Ciocanul, nicovala și scărița',
    structure: 'ossicles',
    copy: 'Ciocanul (malleus), nicovala (incus) și scărița (stapes) formează lanțul osicular. Ele transmit și amplifică mecanic vibrația timpanului către fereastra ovală.',
    note: 'Scărița se sprijină pe fereastra ovală; mișcarea ei pune în mișcare lichidul din cohlee.',
  },
  {
    id: 'oval-window',
    title: 'Fereastra ovală',
    structure: 'oval-window',
    copy: 'Talpa scăriței oscilează la fereastra ovală și transmite vibrația către lichidul urechii interne. Fereastra rotundă se deplasează compensator, permițând variația presiunii în lichid.',
    note: 'Oscilația ferestrei ovale este reprezentată separat de mișcarea oscioarelor.',
  },
  {
    id: 'cochlea',
    title: 'Lichidul din cohlee',
    structure: 'cochlea',
    copy: 'Cohleea este un canal spiralat, plin cu lichid. Vibrația de la fereastra ovală produce o undă care se propagă prin lichid și pune în mișcare structurile interne.',
    note: 'Săgețile și undele din schemă arată direcția procesului, nu dimensiunile anatomice reale.',
  },
  {
    id: 'basilar',
    title: 'Membrana bazilară și frecvența',
    structure: 'sensory',
    copy: 'Unda călătoare produce o vibrație maximă într-o anumită regiune a membranei bazilare. Poziția depinde de frecvență: baza cohleei răspunde mai ales la frecvențe înalte, iar vârful la frecvențe joase.',
    note: 'Marcajul auriu se deplasează pe membrana bazilară când reglezi frecvența.',
  },
  {
    id: 'hair-cells',
    title: 'Celulele ciliate și transducția',
    structure: 'sensory',
    copy: 'Mișcarea membranei bazilare îndoaie stereocilii celulelor ciliate față de structura de deasupra lor. Canalele mecanosensibile se deschid, iar celula transformă stimulul mecanic într-un semnal electric și chimic către fibrele nervoase.',
    note: 'Celulele ciliate sunt receptori senzoriali; nu sunt fire care transportă sunetul.',
  },
  {
    id: 'nerve',
    title: 'Nervul auditiv și creierul',
    structure: 'auditory-nerve',
    copy: 'Fibrele nervului auditiv preiau semnalele generate în cohlee și le transmit spre creier, unde sunt interpretate ca sunete.',
    note: 'Traseul auditiv continuă dincolo de ureche; desenul se oprește la fasciculul nervos.',
  },
];

const EXTRA_STRUCTURES: Record<'vestibular' | 'eustachian', { title: string; copy: string }> = {
  vestibular: {
    title: 'Canalele semicirculare și echilibrul',
    copy: 'Canalele semicirculare conțin lichid și receptori vestibulari. Mișcarea lichidului la rotirea capului contribuie la detectarea mișcărilor și la menținerea echilibrului; aceste canale nu fac parte din traseul auzului.',
  },
  eustachian: {
    title: 'Trompa lui Eustachio și presiunea',
    copy: 'Trompa lui Eustachio leagă urechea medie de partea superioară a faringelui. Ea ajută la egalizarea presiunii de pe cele două fețe ale timpanului, de exemplu la înghițire sau căscat.',
  },
};

const STAGE_FOR_STRUCTURE: Partial<Record<EarStructureId, EarStageId>> = {
  external: 'canal',
  tympanum: 'tympanum',
  ossicles: 'ossicles',
  'oval-window': 'oval-window',
  cochlea: 'cochlea',
  sensory: 'basilar',
  'auditory-nerve': 'nerve',
};

const MIN_FREQUENCY = 20;
const MAX_FREQUENCY = 20_000;
const FREQUENCY_SLIDER_MAX = 1000;
const clampFrequency = (value: number) => Math.min(MAX_FREQUENCY, Math.max(MIN_FREQUENCY, Math.round(value)));
const frequencyToSlider = (value: number) =>
  Math.round((Math.log(clampFrequency(value) / MIN_FREQUENCY) / Math.log(MAX_FREQUENCY / MIN_FREQUENCY)) * FREQUENCY_SLIDER_MAX);
const sliderToFrequency = (value: number) =>
  clampFrequency(MIN_FREQUENCY * (MAX_FREQUENCY / MIN_FREQUENCY) ** (value / FREQUENCY_SLIDER_MAX));

interface HumanEarLabProps {
  onJumpToProtection: () => void;
}

export const HumanEarLab: React.FC<HumanEarLabProps> = ({ onJumpToProtection }) => {
  const [selectedStage, setSelectedStage] = useState<EarStageId>('tympanum');
  const [selectedStructure, setSelectedStructure] = useState<EarStructureId>('tympanum');
  const [earFrequency, setEarFrequency] = useState(440);
  const [frequencyDraft, setFrequencyDraft] = useState<string | null>(null);
  const [earDemoDb, setEarDemoDb] = useState(65);
  const [animationPlaying, setAnimationPlaying] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (reducedMotion) setAnimationPlaying(false);
  }, [reducedMotion]);

  const frequencyPosition = useMemo(
    () => Math.log(earFrequency / MIN_FREQUENCY) / Math.log(MAX_FREQUENCY / MIN_FREQUENCY),
    [earFrequency],
  );
  const cycleSeconds = 3.2 - frequencyPosition * 2.25;
  const membraneAmplitude = 2 + (earDemoDb / 140) * 9;
  const activeStage = EAR_STAGES.find(stage => stage.id === selectedStage) ?? EAR_STAGES[1]!;
  const activeExtra = selectedStructure in EXTRA_STRUCTURES
    ? EXTRA_STRUCTURES[selectedStructure as 'vestibular' | 'eustachian']
    : null;
  const displayedFrequency = earFrequency >= 1000
    ? `${Number((earFrequency / 1000).toFixed(earFrequency >= 10_000 ? 0 : 1))} kHz`
    : `${earFrequency} Hz`;
  const diagramMotion = animationPlaying && !reducedMotion ? 'ear-demo-motion' : '';

  const selectStage = (stage: EarStage) => {
    setSelectedStage(stage.id);
    setSelectedStructure(stage.structure);
  };

  const selectStructure = (structure: EarStructureId) => {
    setSelectedStructure(structure);
    const stage = STAGE_FOR_STRUCTURE[structure];
    if (stage) setSelectedStage(stage);
  };

  const activateStructureByKey = (event: React.KeyboardEvent<SVGGElement>, structure: EarStructureId) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectStructure(structure);
    }
  };

  const changeFrequency = (value: number) => {
    setEarFrequency(clampFrequency(value));
    setFrequencyDraft(null);
  };

  const commitFrequencyDraft = () => {
    if (frequencyDraft === null) return;
    const parsed = Number(frequencyDraft);
    if (Number.isFinite(parsed)) setEarFrequency(clampFrequency(parsed));
    setFrequencyDraft(null);
  };

  const svgStyle = {
    '--ear-cycle': `${cycleSeconds.toFixed(2)}s`,
    '--ear-amplitude': `${membraneAmplitude.toFixed(1)}px`,
    '--ear-frequency-position': `${(frequencyPosition * 100).toFixed(1)}%`,
  } as React.CSSProperties;

  return (
    <section className="rounded-2xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-4 sm:p-5 space-y-4" aria-labelledby="human-ear-title">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="human-ear-title" className="text-xl sm:text-2xl font-semibold text-[#142019] dark:text-white">
            Urechea umană: anatomie și mecanismul auzului
          </h2>
          <p className="mt-1 text-sm sm:text-base text-[#52645a] dark:text-[#aebfb5]">
            Urmărește transformarea undei sonore în semnal nervos. Selectează o structură sau o etapă pentru explicații.
          </p>
        </div>
        <button
          type="button"
          onClick={onJumpToProtection}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-[#dce3db] dark:border-[#283930] px-3 py-2 text-sm font-semibold text-[#0f3f31] dark:text-emerald-300 hover:bg-[#eef5f0] dark:hover:bg-[#1b2922] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f3f31]"
        >
          Protecția auzului <span aria-hidden="true">→</span>
        </button>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 xl:gap-5 items-start">
        <figure className="xl:col-span-7 min-w-0 rounded-xl border border-[#e2e8e1] dark:border-[#24332b] bg-[#f8faf7] dark:bg-[#0e1612] p-2 sm:p-3" aria-labelledby="ear-figure-caption">
          <svg
            viewBox="0 0 1120 640"
            className={`human-ear-svg ${diagramMotion} block w-full h-auto select-none`}
            style={svgStyle}
            role="group"
            aria-labelledby="human-ear-svg-title human-ear-svg-desc"
          >
            <title id="human-ear-svg-title">Secțiune schematică a urechii umane</title>
            <desc id="human-ear-svg-desc">Pavilion, conduct auditiv, timpan, oscioare, ferestrele ovală și rotundă, cohlee cu membrană bazilară și celule ciliate, canale semicirculare, trompa lui Eustachio și nerv auditiv.</desc>
            <defs>
              <marker id="ear-flow-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#58786a" />
              </marker>
              <linearGradient id="ear-cochlea-fluid" x1="0" x2="1" y1="0" y2="1">
                <stop offset="0" stopColor="#dcefeb" />
                <stop offset="1" stopColor="#e5e9f4" />
              </linearGradient>
            </defs>

            <rect x="20" y="64" width="300" height="354" rx="18" fill="#f2e7e1" opacity=".72" />
            <rect x="332" y="64" width="294" height="354" rx="18" fill="#f5eddc" opacity=".76" />
            <rect x="638" y="64" width="462" height="354" rx="18" fill="#e6edf2" opacity=".76" />
            <text className="ear-zone-label" x="42" y="98">URECHEA EXTERNĂ</text>
            <text className="ear-zone-label" x="356" y="98">URECHEA MEDIE</text>
            <text className="ear-zone-label" x="662" y="98">URECHEA INTERNĂ</text>

            <g className="ear-incoming-waves" aria-hidden="true">
              <path className="ear-incoming-wave" d="M22 232 Q40 271 22 310" />
              <path className="ear-incoming-wave" d="M36 232 Q54 271 36 310" />
              <path className="ear-incoming-wave" d="M50 232 Q68 271 50 310" />
            </g>

            <g
              className={`ear-svg-hit ${selectedStructure === 'external' ? 'is-selected' : ''}`}
              role="button"
              tabIndex={0}
              aria-pressed={selectedStructure === 'external'}
              aria-label="Pavilionul și conductul auditiv extern"
              onClick={() => selectStructure('external')}
              onKeyDown={event => activateStructureByKey(event, 'external')}
            >
              <path className="ear-pinna" d="M180 199 C159 162 122 156 91 179 C58 204 45 259 54 304 C61 341 83 365 111 363 C138 361 157 342 158 320 C160 301 145 291 129 282 C108 270 105 243 121 223 C136 205 158 207 174 229 C184 242 184 260 182 276 L209 278 C218 242 207 216 180 199Z" />
              <path className="ear-canal-wall" d="M174 253 C219 246 273 248 329 258 M174 292 C222 300 275 294 329 283" />
              <path className="ear-canal-lumen" d="M183 273 C232 270 276 271 328 271" />
              <g className="ear-air-particles" aria-hidden="true">
                {[0, 1, 2, 3, 4, 5].map(index => (
                  <circle key={index} cx={210 + index * 19} cy={271 + (index % 2 ? 3 : -3)} r="3.5" />
                ))}
              </g>
              <text className="ear-label" x="58" y="392">Pavilion</text>
              <text className="ear-label" x="245" y="326" textAnchor="middle">Conduct auditiv extern</text>
            </g>

            <g
              className={`ear-svg-hit ${selectedStructure === 'tympanum' ? 'is-selected' : ''}`}
              role="button"
              tabIndex={0}
              aria-pressed={selectedStructure === 'tympanum'}
              aria-label="Membrana timpanică, subțire și ușor înclinată"
              onClick={() => selectStructure('tympanum')}
              onKeyDown={event => activateStructureByKey(event, 'tympanum')}
            >
              <path className="ear-tympanum" d="M336 250 Q350 271 336 294" />
              <text className="ear-label" x="340" y="352">Timpan</text>
            </g>

            <g
              className={`ear-svg-hit ${selectedStructure === 'ossicles' ? 'is-selected' : ''}`}
              role="button"
              tabIndex={0}
              aria-pressed={selectedStructure === 'ossicles'}
              aria-label="Ciocanul, nicovala și scărița, cele trei oscioare ale urechii medii"
              onClick={() => selectStructure('ossicles')}
              onKeyDown={event => activateStructureByKey(event, 'ossicles')}
            >
              <g className="ear-ossicle-chain">
                <path className="ear-bone" d="M357 279 L379 257 L390 244" />
                <ellipse className="ear-bone-joint" cx="392" cy="241" rx="13" ry="10" />
                <path className="ear-bone" d="M399 245 L423 261 L430 280" />
                <path className="ear-bone" d="M423 261 L449 247 L468 251 L482 271" />
                <path className="ear-bone" d="M482 271 L502 257 M482 271 L502 286 M502 257 Q514 271 502 286" />
                <ellipse className="ear-bone-joint" cx="481" cy="271" rx="7" ry="6" />
              </g>
              <text className="ear-label" x="356" y="210" textAnchor="middle">Ciocan</text>
              <text className="ear-label" x="434" y="210" textAnchor="middle">Nicovală</text>
              <text className="ear-label" x="512" y="210" textAnchor="middle">Scăriță</text>
            </g>

            <g
              className={`ear-svg-hit ${selectedStructure === 'oval-window' ? 'is-selected' : ''}`}
              role="button"
              tabIndex={0}
              aria-pressed={selectedStructure === 'oval-window'}
              aria-label="Fereastra ovală și fereastra rotundă"
              onClick={() => selectStructure('oval-window')}
              onKeyDown={event => activateStructureByKey(event, 'oval-window')}
            >
              <ellipse className="ear-window ear-window-oval" cx="536" cy="270" rx="9" ry="16" />
              <ellipse className="ear-window ear-window-round" cx="536" cy="322" rx="8" ry="12" />
              <text className="ear-label" x="548" y="250">Fereastră ovală</text>
              <text className="ear-small-label" x="548" y="331">Fereastră rotundă</text>
            </g>

            <g
              className={`ear-svg-hit ${selectedStructure === 'eustachian' ? 'is-selected' : ''}`}
              role="button"
              tabIndex={0}
              aria-pressed={selectedStructure === 'eustachian'}
              aria-label="Trompa lui Eustachio, egalizarea presiunii"
              onClick={() => selectStructure('eustachian')}
              onKeyDown={event => activateStructureByKey(event, 'eustachian')}
            >
              <path className="ear-eustachian-tube" d="M431 312 C426 334 415 350 403 369 L388 397" markerEnd="url(#ear-flow-arrow)" />
              <text className="ear-label" x="350" y="430">Trompa lui Eustachio</text>
              <text className="ear-small-label" x="386" y="454">spre faringe</text>
            </g>

            <g
              className={`ear-svg-hit ${selectedStructure === 'vestibular' ? 'is-selected' : ''}`}
              role="button"
              tabIndex={0}
              aria-pressed={selectedStructure === 'vestibular'}
              aria-label="Vestibul și canale semicirculare, organe ale echilibrului"
              onClick={() => selectStructure('vestibular')}
              onKeyDown={event => activateStructureByKey(event, 'vestibular')}
            >
              <circle className="ear-vestibule" cx="690" cy="277" r="32" />
              <path className="ear-semicircular" d="M675 247 C660 207 681 157 719 157 C755 157 766 201 745 229" />
              <path className="ear-semicircular" d="M685 245 C708 212 755 215 772 244 C787 272 771 301 746 310" />
              <path className="ear-semicircular" d="M700 245 C720 207 710 172 685 165 C665 160 653 178 658 196" />
              <text className="ear-label" x="650" y="138">Canale semicirculare</text>
              <text className="ear-small-label" x="688" y="328">echilibru</text>
            </g>

            <g
              className={`ear-svg-hit ${selectedStructure === 'cochlea' ? 'is-selected' : ''}`}
              role="button"
              tabIndex={0}
              aria-pressed={selectedStructure === 'cochlea'}
              aria-label="Cohleea, canal spiralat plin cu lichid"
              onClick={() => selectStructure('cochlea')}
              onKeyDown={event => activateStructureByKey(event, 'cochlea')}
            >
              <path className="ear-cochlea-shell" d="M714 282 C727 245 779 235 811 261 C846 290 834 345 797 360 C760 375 729 350 738 319 C746 292 781 281 797 300 C812 317 800 338 783 337 C769 336 764 324 772 315" />
              <path className="ear-cochlea-fluid ear-fluid-wave" d="M722 285 C740 257 779 249 806 269 C831 289 826 330 799 348 C775 362 747 347 749 323 C751 302 775 292 791 303 C801 311 798 324 789 328" />
              <path className="ear-cochlea-fluid ear-fluid-wave ear-fluid-wave-delay" d="M728 291 C746 266 780 261 801 277 C820 292 816 323 795 340" />
              <text className="ear-label" x="774" y="384">Cohlee (canal cu lichid)</text>
            </g>

            <g
              className={`ear-svg-hit ${selectedStructure === 'sensory' ? 'is-selected' : ''}`}
              role="button"
              tabIndex={0}
              aria-pressed={selectedStructure === 'sensory'}
              aria-label="Membrana bazilară și celulele ciliate din cohlee"
              onClick={() => selectStructure('sensory')}
              onKeyDown={event => activateStructureByKey(event, 'sensory')}
            >
              <path className="ear-callout" d="M780 363 C776 394 758 420 738 452" />
              <rect className="ear-basil-panel" x="647" y="454" width="448" height="166" rx="14" />
              <text className="ear-label" x="667" y="482">Detaliu: membrana bazilară și organul Corti</text>
              <text className="ear-small-label" x="671" y="510">Vârf · joase</text>
              <text className="ear-small-label" x="1005" y="510" textAnchor="end">Bază · înalte</text>
              <path className="ear-basilar-membrane" d="M684 527 C776 521 902 521 1052 527" />
              <circle className="ear-frequency-marker" cx={684 + frequencyPosition * 368} cy="527" r="11" />
              <path className="ear-basilar-wave" d={`M${690 + frequencyPosition * 368} 527 q 14 -14 28 0 t 28 0`} />
              <path className="ear-hair-cell" d="M765 570 Q775 547 785 570 L785 597 Q775 607 765 597Z" />
              <path className="ear-hair-cell" d="M814 570 Q824 547 834 570 L834 597 Q824 607 814 597Z" />
              <path className="ear-hair-cell" d="M863 570 Q873 547 883 570 L883 597 Q873 607 863 597Z" />
              <path className="ear-stereocilia" d="M770 568 l-4 -14 M777 565 l0 -18 M784 568 l5 -13 M819 568 l-3 -13 M826 565 l1 -18 M833 568 l5 -13 M868 568 l-3 -13 M875 565 l1 -18 M882 568 l5 -13" />
              <path className="ear-tectorial" d="M748 550 Q818 538 899 549" />
              <text className="ear-small-label" x="914" y="579">Celule ciliate și stereocilii</text>
              <text className="ear-tiny-label" x="914" y="599">îndoire → semnal electric</text>
            </g>

            <g
              className={`ear-svg-hit ${selectedStructure === 'auditory-nerve' ? 'is-selected' : ''}`}
              role="button"
              tabIndex={0}
              aria-pressed={selectedStructure === 'auditory-nerve'}
              aria-label="Nervul auditiv, fascicul de fibre spre creier"
              onClick={() => selectStructure('auditory-nerve')}
              onKeyDown={event => activateStructureByKey(event, 'auditory-nerve')}
            >
              <path className="ear-nerve-fiber" d="M811 280 C886 251 948 236 1058 224" />
              <path className="ear-nerve-fiber" d="M812 288 C890 270 958 257 1060 250" />
              <path className="ear-nerve-fiber" d="M810 296 C888 291 970 282 1060 278" />
              <path className="ear-nerve-fiber" d="M807 304 C884 311 960 309 1054 306" />
              <path className="ear-nerve-fiber ear-nerve-pulses" d="M811 280 C886 251 948 236 1058 224 M812 288 C890 270 958 257 1060 250 M810 296 C888 291 970 282 1060 278 M807 304 C884 311 960 309 1054 306" />
              <text className="ear-label" x="930" y="202">Nerv auditiv</text>
              <text className="ear-small-label" x="1026" y="330" textAnchor="end">spre creier</text>
            </g>

            <path className="ear-process-guide" d="M202 38 H1027" markerEnd="url(#ear-flow-arrow)" />
            <text className="ear-process-label" x="597" y="58" textAnchor="middle">aer → vibrație mecanică → undă în lichid → impuls nervos</text>
          </svg>
          <figcaption id="ear-figure-caption" className="mt-2 px-1 text-xs sm:text-sm text-[#52645a] dark:text-[#aebfb5]">
            Schemă funcțională, nu la scară. Structurile din desen pot fi selectate cu atingerea, mouse-ul sau tastatura.
          </figcaption>
        </figure>

        <div className="xl:col-span-5 min-w-0 space-y-4">
          <div>
            <h3 className="mb-2 text-sm font-semibold text-[#223b31] dark:text-[#d4e2d9]">Etapele transmiterii sunetului</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4 gap-2" role="group" aria-label="Selectează etapa auzului">
              {EAR_STAGES.map((stage, index) => (
                <button
                  key={stage.id}
                  type="button"
                  aria-pressed={selectedStage === stage.id && !activeExtra}
                  aria-controls="ear-stage-detail"
                  onClick={() => selectStage(stage)}
                  className={`min-h-[48px] rounded-lg border px-2.5 py-2 text-left text-xs sm:text-sm font-medium leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f3f31] ${selectedStage === stage.id && !activeExtra ? 'border-[#0f3f31] bg-[#e8f1ec] text-[#103f3b] dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-200' : 'border-[#dce3db] bg-white text-[#30463b] hover:bg-[#f1f5f1] dark:border-[#283930] dark:bg-[#17221d] dark:text-[#d0ddd5] dark:hover:bg-[#1f2e27]'}`}
                >
                  <span className="mr-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#eaf0eb] px-1 text-[11px] font-bold text-[#385a4b] dark:bg-[#24372d] dark:text-emerald-200">{index + 1}</span>
                  {stage.title}
                </button>
              ))}
            </div>
          </div>

          <section id="ear-stage-detail" aria-live="polite" className="rounded-xl border border-[#dce3db] dark:border-[#24332b] bg-[#f8faf7] dark:bg-[#111a16] p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#537565] dark:text-emerald-300">{activeExtra ? 'Structură asociată' : 'Etapa activă'}</p>
            <h3 className="text-base sm:text-lg font-bold text-[#142019] dark:text-white">{activeExtra?.title ?? activeStage.title}</h3>
            <p className="text-sm sm:text-base leading-relaxed text-[#314238] dark:text-[#c7d6cd]">{activeExtra?.copy ?? activeStage.copy}</p>
            {!activeExtra && <p className="text-xs sm:text-sm leading-relaxed text-[#52645a] dark:text-[#aebfb5]">{activeStage.note}</p>}
          </section>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Alte funcții ale urechii">
            <button type="button" aria-pressed={selectedStructure === 'eustachian'} onClick={() => selectStructure('eustachian')} className={`min-h-[44px] rounded-lg border px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f3f31] ${selectedStructure === 'eustachian' ? 'border-[#0f3f31] bg-[#e8f1ec] text-[#103f3b] dark:bg-emerald-950/40 dark:text-emerald-200' : 'border-[#dce3db] bg-white text-[#30463b] dark:border-[#283930] dark:bg-[#17221d] dark:text-[#d0ddd5]'}`}>
              Trompa lui Eustachio
            </button>
            <button type="button" aria-pressed={selectedStructure === 'vestibular'} onClick={() => selectStructure('vestibular')} className={`min-h-[44px] rounded-lg border px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f3f31] ${selectedStructure === 'vestibular' ? 'border-[#0f3f31] bg-[#e8f1ec] text-[#103f3b] dark:bg-emerald-950/40 dark:text-emerald-200' : 'border-[#dce3db] bg-white text-[#30463b] dark:border-[#283930] dark:bg-[#17221d] dark:text-[#d0ddd5]'}`}>
              Canale semicirculare · echilibru
            </button>
          </div>

          <div className="rounded-xl border border-[#dce3db] dark:border-[#24332b] p-3 sm:p-4 space-y-3" style={{ '--ear-cycle': `${cycleSeconds.toFixed(2)}s`, '--ear-amplitude': `${membraneAmplitude.toFixed(1)}px` } as React.CSSProperties}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-semibold text-[#223b31] dark:text-[#d4e2d9]">Parametrii demonstrației</h3>
              <button
                type="button"
                aria-pressed={animationPlaying && !reducedMotion}
                disabled={reducedMotion}
                onClick={() => setAnimationPlaying(value => !value)}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-[#dce3db] dark:border-[#283930] px-3 py-2 text-sm font-semibold text-[#0f3f31] dark:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {animationPlaying && !reducedMotion ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
                {reducedMotion ? 'Animație oprită · mișcare redusă' : animationPlaying ? 'Pauză animație' : 'Pornește animația'}
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2 text-sm text-[#3e4e44] dark:text-[#b4c4ba]">
                <label htmlFor="ear-frequency-range" className="font-medium">Frecvența sunetului · 20–20.000 Hz</label>
                <output htmlFor="ear-frequency-range" className="font-mono font-semibold tabular-nums text-[#103f3b] dark:text-emerald-300">{displayedFrequency}</output>
              </div>
              <div className="acoustics-step-row flex items-center gap-2">
                <button type="button" aria-label="Scade frecvența cu un semiton" onClick={() => changeFrequency(earFrequency / 2 ** (1 / 12))} className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-[#d6ded6] bg-white text-[#22342a] dark:border-[#2a3b32] dark:bg-[#17221d] dark:text-[#d7e5dc]">−</button>
                <input id="ear-frequency-range" type="range" min="0" max={FREQUENCY_SLIDER_MAX} step="1" value={frequencyToSlider(earFrequency)} onChange={event => changeFrequency(sliderToFrequency(Number(event.currentTarget.value)))} aria-valuetext={displayedFrequency} aria-label="Frecvența sunetului, scară logaritmică" className="praxis-slider w-full" />
                <button type="button" aria-label="Crește frecvența cu un semiton" onClick={() => changeFrequency(earFrequency * 2 ** (1 / 12))} className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-[#d6ded6] bg-white text-[#22342a] dark:border-[#2a3b32] dark:bg-[#17221d] dark:text-[#d7e5dc]">+</button>
                <input type="number" min={MIN_FREQUENCY} max={MAX_FREQUENCY} step="1" value={frequencyDraft ?? earFrequency} onChange={event => setFrequencyDraft(event.currentTarget.value)} onBlur={commitFrequencyDraft} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }} aria-label="Valoarea numerică a frecvenței în hertzi" className="min-h-[44px] w-24 rounded-lg border border-[#d6ded6] bg-white px-2 text-center font-mono text-sm tabular-nums text-[#142019] dark:border-[#2a3b32] dark:bg-[#17221d] dark:text-[#e9f0eb]" />
              </div>
              <p className="text-xs text-[#52645a] dark:text-[#aebfb5]">Scară logaritmică; ritm demonstrativ: <span className="font-mono tabular-nums">{cycleSeconds.toFixed(1)} s/ciclu</span>.</p>
            </div>

            <TouchControl label="Nivel sonor simulat" symbol="L" unit="dB" value={earDemoDb} min={0} max={140} step={1} onChange={setEarDemoDb} />
            <p className="text-xs leading-relaxed text-[#52645a] dark:text-[#aebfb5]">Nivelul controlează numai amplitudinea animației. Simularea nu măsoară presiunea acustică și nu redă sunet.</p>
            <div role="note" className="rounded-lg border border-[#ead7a8] bg-[#fff7e6] px-3 py-2.5 text-sm leading-relaxed text-[#654914] dark:border-[#5b4820] dark:bg-[#2b2415] dark:text-[#f2d89a]">
              Expunerea lungă sau repetată la niveluri de cel puțin 85 dBA poate afecta auzul; un zgomot impulsional foarte puternic poate produce leziuni și după o singură expunere. Cu cât nivelul este mai mare, cu atât timpul până la afectare poate fi mai scurt.
            </div>
            {reducedMotion && <p className="text-xs text-[#52645a] dark:text-[#aebfb5]">Animația este oprită deoarece dispozitivul preferă mișcarea redusă.</p>}
          </div>

          <p className="text-xs leading-relaxed text-[#52645a] dark:text-[#aebfb5]">
            Repere: <a className="font-semibold underline underline-offset-2" href="https://www.nidcd.nih.gov/health/how-do-we-hear" target="_blank" rel="noreferrer">NIH/NIDCD · Cum auzim</a> · <a className="font-semibold underline underline-offset-2" href="https://www.nidcd.nih.gov/health/how-loud-too-loud" target="_blank" rel="noreferrer">NIH/NIDCD · Cât de tare este prea tare?</a>
          </p>
        </div>
      </div>
    </section>
  );
};
