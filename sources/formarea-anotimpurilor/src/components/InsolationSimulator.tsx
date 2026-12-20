import React, { useMemo } from 'react';
import { Sun, Maximize2, Layers, ArrowDownRight } from 'lucide-react';
import { AstronomicalSnapshot } from '../types/lesson';
import { computeAstronomy, formatDegMin } from '../utils/astronomy';
import { lessonDate, t, useLessonLanguage } from '../i18n';

interface InsolationSimulatorProps {
  snapshot: AstronomicalSnapshot;
  latitudeDeg: number;
  onLatitudeChange: (lat: number) => void;
  onSelectDay: (day: number) => void;
}

export const InsolationSimulator: React.FC<InsolationSimulatorProps> = ({
  snapshot,
  latitudeDeg,
  onLatitudeChange,
  onSelectDay,
}) => {
  const language = useLessonLanguage();
  // Annual curve data (sampled every 5 days for crisp SVG polyline)
  const annualCurve = useMemo(() => {
    const pts: Array<{ day: number; flux: number; alt: number }> = [];
    for (let d = 1; d <= 365; d += 5) {
      const s = computeAstronomy(d, latitudeDeg);
      pts.push({ day: d, flux: s.topOfAtmosphereIrradianceWm2, alt: s.solarAltitudeDeg });
    }
    return pts;
  }, [latitudeDeg]);

  const juneSnap = useMemo(() => computeAstronomy(172, latitudeDeg), [latitudeDeg]);
  const decSnap = useMemo(() => computeAstronomy(355, latitudeDeg), [latitudeDeg]);

  const svgW = 640;
  const svgH = 210;
  const padL = 48;
  const padR = 18;
  const padT = 18;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const fluxPath = annualCurve
    .map((p, i) => {
      const x = padL + ((p.day - 1) / 364) * plotW;
      const y = padT + plotH - (p.flux / 1420) * plotH;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const curX = padL + ((snapshot.dayOfYear - 1) / 364) * plotW;
  const curY = padT + plotH - (snapshot.topOfAtmosphereIrradianceWm2 / 1420) * plotH;

  // Beam inclination visual geometry
  const altDeg = Math.max(3, snapshot.solarAltitudeDeg);
  const altRad = (altDeg * Math.PI) / 180;
  const beamWidthPx = 64;
  const footprintPx =
    snapshot.solarAltitudeDeg > 1
      ? Math.min(240, beamWidthPx / Math.sin(altRad))
      : 240;

  // Atmospheric air mass approximation (1 / sin(h) capped)
  const airMass =
    snapshot.solarAltitudeDeg > 3 ? (1 / Math.sin(altRad)).toFixed(2) : '> 19';

  return (
    <div className="space-y-4">
      {/* Header & 4 KPI Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-[#10241D]">
            {t('Unghiul de incidență și concentrația energiei solare', language)}
          </h2>
          <p className="text-sm text-[#4D6159]">
            {t('De ce încălzește mai puternic Soarele atunci când urcă sus pe cer', language)}
          </p>
        </div>
        <span className="text-xs font-medium text-[#0F4C3A] bg-[#EAF3EE] px-3 py-1 rounded-full">
          {t('Modul 2 din 3', language)}
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#F6F7F4] border border-[#E2E6E0] rounded-xl p-3.5">
          <div className="text-xs text-[#556961]">{t('Înălțimea Soarelui (h)', language)}</div>
          <div className="text-xl font-bold text-[#10241D] font-mono tabular-nums mt-1">
            {snapshot.solarAltitudeDeg > 0
              ? formatDegMin(snapshot.solarAltitudeDeg)
              : t('Sub orizont (0°)', language)}
          </div>
          <div className="text-[11px] text-[#0F4C3A] mt-0.5">
            {t('La amiaza solară', language)} ({latitudeDeg >= 0 ? `${latitudeDeg.toFixed(0)}°N` : `${Math.abs(latitudeDeg).toFixed(0)}°S`})
          </div>
        </div>

        <div className="bg-[#F6F7F4] border border-[#E2E6E0] rounded-xl p-3.5">
          <div className="text-xs text-[#556961]">{t('Suprafață iluminată (1 m² fascicul)', language)}</div>
          <div className="text-xl font-bold text-[#10241D] font-mono tabular-nums mt-1">
            {snapshot.solarAltitudeDeg > 2
              ? `${snapshot.beamFootprintRatio.toFixed(2)} m²`
              : t('Razant / 0', language)}
          </div>
          <div className="text-[11px] text-[#A6451A] mt-0.5">
            A = 1 / sin(h)
          </div>
        </div>

        <div className="bg-[#F6F7F4] border border-[#E2E6E0] rounded-xl p-3.5">
          <div className="text-xs text-[#556961]">{t('Iradiație geometrică la limita atmosferei', language)}</div>
          <div className="text-xl font-bold text-[#10241D] font-mono tabular-nums mt-1">
            {snapshot.topOfAtmosphereIrradianceWm2.toFixed(0)} W/m²
          </div>
          <div className="text-[11px] text-[#556961] mt-0.5">
            {t('Plan orizontal; fără atmosferă și nori', language)}
          </div>
        </div>

        <div className="bg-[#F6F7F4] border border-[#E2E6E0] rounded-xl p-3.5">
          <div className="text-xs text-[#556961]">{t('Drum prin atmosferă', language)}</div>
          <div className="text-xl font-bold text-[#10241D] font-mono tabular-nums mt-1">
            {airMass}×
          </div>
          <div className="text-[11px] text-[#556961] mt-0.5">
            {t('Față de incidența verticală (1×)', language)}
          </div>
        </div>
      </div>

      {/* Interactive Dark Beam Visualizer + Controls */}
      <div className="season-dark-panel rounded-xl overflow-hidden bg-[#050B18] border border-[#17253F] text-white">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 bg-[#071022]">
          <div>
            <h3 className="season-dark-heading text-sm font-semibold text-white">
              {t('Laborator optic: Împrăștierea unui fascicul solar de secțiune constantă', language)}
            </h3>
            <p className="text-xs text-slate-300">
              {t('Același fascicul luminos de 1 m² încălzește o zonă mică (concentrat) la unghi mare și se diluează pe o suprafață întinsă la unghi mic.', language)}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectDay(172)}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                Math.abs(snapshot.dayOfYear - 172) <= 2
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              {language === 'en' ? 'Jun 21' : '21 iunie'}
            </button>
            <button
              type="button"
              onClick={() => onSelectDay(79)}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                Math.abs(snapshot.dayOfYear - 79) <= 2
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              {language === 'en' ? 'Mar 20' : '20 martie'}
            </button>
            <button
              type="button"
              onClick={() => onSelectDay(355)}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                Math.abs(snapshot.dayOfYear - 355) <= 2
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              {language === 'en' ? 'Dec 21' : '21 decembrie'}
            </button>
          </div>
        </div>

        {/* SVG Beam Diagram */}
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 bg-[#081226] rounded-lg border border-white/10 p-3">
            <svg viewBox="0 0 460 260" className="w-full h-auto">
              <defs>
                <linearGradient id="beamGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FDE047" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.22" />
                </linearGradient>
                <linearGradient id="atmoLayer" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.22" />
                </linearGradient>
              </defs>

              {/* Atmosphere layer band */}
              <rect x="10" y="128" width="440" height="84" fill="url(#atmoLayer)" />
              <line
                x1="10"
                y1="128"
                x2="450"
                y2="128"
                stroke="#38BDF8"
                strokeOpacity="0.35"
                strokeDasharray="4 4"
              />
              <text x="18" y="143" fill="#7DD3FC" fontSize="10" fontFamily="JetBrains Mono">
                {t('Stratul atmosferic (absorbție / reflexie)', language)}
              </text>

              {/* Ground surface */}
              <rect x="10" y="212" width="440" height="38" fill="#143326" rx="4" />
              <line x1="10" y1="212" x2="450" y2="212" stroke="#34D399" strokeWidth="2" />

              {snapshot.solarAltitudeDeg > 1 ? (
                (() => {
                  // Center hit point at ground: (265, 212)
                  const gx = 265;
                  const gy = 212;
                  const halfFoot = footprintPx / 2;
                  const leftGround = Math.max(30, gx - halfFoot);
                  const rightGround = Math.min(435, gx + halfFoot);

                  // Ray vector coming from top-left toward (gx, gy) at angle altRad above horizontal
                  const dx = Math.cos(altRad);
                  const dy = Math.sin(altRad);
                  const dist = 195;

                  const lxTop = leftGround - dx * dist;
                  const lyTop = gy - dy * dist;
                  const rxTop = rightGround - dx * dist;
                  const ryTop = gy - dy * dist;

                  return (
                    <g>
                      {/* Light beam polygon */}
                      <polygon
                        points={`${lxTop},${lyTop} ${rxTop},${ryTop} ${rightGround},${gy} ${leftGround},${gy}`}
                        fill="url(#beamGrad)"
                        stroke="#FACC15"
                        strokeWidth="1.4"
                      />
                      {/* Sun indicator at top-left of beam */}
                      <circle cx={(lxTop + rxTop) / 2} cy={(lyTop + ryTop) / 2} r="14" fill="#FBBF24" />
                      <circle
                        cx={(lxTop + rxTop) / 2}
                        cy={(lyTop + ryTop) / 2}
                        r="20"
                        fill="#FDE047"
                        fillOpacity="0.25"
                      />

                      {/* Highlighted illuminated patch on ground */}
                      <line
                        x1={leftGround}
                        y1={gy}
                        x2={rightGround}
                        y2={gy}
                        stroke="#FDE047"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />

                      {/* Angle arc */}
                      <path
                        d={`M ${leftGround + 34} ${gy} A 34 34 0 0 0 ${
                          leftGround + 34 * Math.cos(altRad)
                        } ${gy - 34 * Math.sin(altRad)}`}
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                      <text
                        x={leftGround + 42}
                        y={gy - 10}
                        fill="#FFFFFF"
                        fontSize="11"
                        fontFamily="JetBrains Mono"
                        fontWeight="700"
                      >
                        h = {snapshot.solarAltitudeDeg.toFixed(1)}°
                      </text>

                      {/* Footprint bracket label */}
                      <text
                        x={(leftGround + rightGround) / 2}
                        y={gy + 22}
                        textAnchor="middle"
                        fill="#FDE68A"
                        fontSize="11"
                        fontFamily="JetBrains Mono"
                      >
                        {t('Aria fasciculului:', language)} {snapshot.beamFootprintRatio.toFixed(2)} m² · {t('iradiere TOA:', language)} {snapshot.topOfAtmosphereIrradianceWm2.toFixed(0)} W/m²
                      </text>
                    </g>
                  );
                })()
              ) : (
                <text
                  x="230"
                  y="196"
                  textAnchor="middle"
                  fill="#93C5FD"
                  fontSize="13"
                  fontWeight="600"
                >
                  {t('Noapte polară — Soarele nu urcă deasupra orizontului', language)}
                </text>
              )}
            </svg>
          </div>

          {/* Direct Summer vs Winter Comparison Cards */}
          <div className="lg:col-span-5 space-y-3">
            <div className="rounded-lg bg-white/5 border border-white/10 p-3.5">
              <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
                  <Sun className="w-4 h-4" />
                  {t('Comparație Solstițiu Vară vs. Iarnă', language)}
                </span>
                <span className="font-mono">
                  φ = {latitudeDeg >= 0 ? `${latitudeDeg.toFixed(0)}°N` : `${Math.abs(latitudeDeg).toFixed(0)}°S`}
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div>
                  <div className="flex justify-between text-slate-200 mb-1">
                    <span>{language === 'en' ? 'June 21' : '21 iunie'} ({formatDegMin(juneSnap.solarAltitudeDeg)})</span>
                    <span className="font-mono font-semibold text-amber-300">
                      {juneSnap.topOfAtmosphereIrradianceWm2.toFixed(0)} W/m²
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-amber-400 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, (juneSnap.topOfAtmosphereIrradianceWm2 / 1400) * 100)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-200 mb-1">
                    <span>{language === 'en' ? 'December 21' : '21 decembrie'} ({formatDegMin(decSnap.solarAltitudeDeg)})</span>
                    <span className="font-mono font-semibold text-sky-300">
                      {decSnap.topOfAtmosphereIrradianceWm2.toFixed(0)} W/m²
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-sky-400 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, (decSnap.topOfAtmosphereIrradianceWm2 / 1400) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Latitude interactive slider */}
            <div className="rounded-lg bg-white/5 border border-white/10 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200 flex items-center gap-1.5">
                  <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
                  {t('Latitudinea observatorului (φ)', language)}
                </span>
                <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                  {latitudeDeg > 0
                    ? `${latitudeDeg.toFixed(1)}° N`
                    : latitudeDeg < 0
                    ? `${Math.abs(latitudeDeg).toFixed(1)}° S`
                    : '0° (Ecuator)'}
                </span>
              </div>
              <input
                id="insolation-latitude"
                name="insolation-latitude"
                type="range"
                aria-label={t('Latitudine pentru insolație', language)}
                min={-90}
                max={90}
                step={0.5}
                value={latitudeDeg}
                onChange={(e) => onLatitudeChange(parseFloat(e.target.value))}
                className="w-full lab-slider bg-slate-700"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>90° S</span>
                <span>{language === 'en' ? '0° Equator' : '0° Ecuator'}</span>
                <span>{language === 'en' ? '45° N (Romania)' : '45° N (RO)'}</span>
                <span>90° N</span>
              </div>
            </div>

            <div className="rounded-lg bg-emerald-950/50 border border-emerald-500/25 p-3 text-xs text-emerald-100 leading-relaxed flex gap-2">
              <Layers className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <strong>{t('Legea lui Lambert:', language)}</strong> {language === 'en' ? 'Energy per m² = I · sin(h). At 90° (zenith), all of the beam’s energy falls on 1 m²; at 30°, sin(30°) = 0.5, so the energy per unit area is halved.' : 'Energie pe m² = I · sin(h). La 90° (zenit), 100% din energia fasciculului cade pe 1 m²; la 30°, sin(30°) = 0,5, deci energia se înjumătățește pe aceeași suprafață!'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Annual Solar Flux Chart */}
      <div className="bg-white border border-[#E2E6E0] rounded-xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h4 className="text-sm font-bold text-[#10241D] flex items-center gap-1.5">
              <ArrowDownRight className="w-4 h-4 text-[#0F4C3A]" />
              {t('Curba anuală a insolației la amiază (45° N)', language).replace('(45° N)', `(${Math.abs(latitudeDeg).toFixed(0)}° ${latitudeDeg >= 0 ? 'N' : 'S'})`)}
            </h4>
            <p className="text-xs text-[#556961]">
              {t('Click pe oricare lună sau folosește cursorul de jos pentru a vedea evoluția energiei solare pe 365 de zile.', language)}
            </p>
          </div>
          <span className="font-mono text-xs text-[#0F4C3A] bg-[#EAF3EE] px-2.5 py-1 rounded">
            {t('Data curentă:', language)} {lessonDate(snapshot.dateLabel, language)} · {snapshot.topOfAtmosphereIrradianceWm2.toFixed(0)} W/m²
          </span>
        </div>

        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto">
          {/* Grid lines */}
          {[0, 350, 700, 1050, 1400].map((val) => {
            const y = padT + plotH - (val / 1420) * plotH;
            return (
              <g key={val}>
                <line
                  x1={padL}
                  y1={y}
                  x2={svgW - padR}
                  y2={y}
                  stroke="#E2E6E0"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 6}
                  y={y + 3}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="9.5"
                  fontFamily="JetBrains Mono"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Month markers */}
          {[
            { day: 1, lbl: language === 'en' ? 'Jan' : 'Ian' },
            { day: 79, lbl: '20 Mar' },
            { day: 172, lbl: language === 'en' ? 'Jun 21' : '21 Iun' },
            { day: 265, lbl: '22 Sep' },
            { day: 355, lbl: '21 Dec' },
          ].map((m) => {
            const x = padL + ((m.day - 1) / 364) * plotW;
            return (
              <g key={m.lbl} className="cursor-pointer" onClick={() => onSelectDay(m.day)}>
                <line x1={x} y1={padT} x2={x} y2={padT + plotH} stroke="#CBD5E1" strokeWidth="1" />
                <text
                  x={x}
                  y={svgH - 8}
                  textAnchor="middle"
                  fill="#475569"
                  fontSize="10"
                  fontFamily="DM Sans"
                >
                  {m.lbl}
                </text>
              </g>
            );
          })}

          {/* Flux curve */}
          <path d={fluxPath} fill="none" stroke="#0F4C3A" strokeWidth="2.6" />

          {/* Current point marker */}
          <line
            x1={curX}
            y1={padT}
            x2={curX}
            y2={padT + plotH}
            stroke="#D97706"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />
          <circle cx={curX} cy={curY} r="5.5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      </div>
    </div>
  );
};
