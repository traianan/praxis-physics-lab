import React, { useMemo } from 'react';
import { Sunrise, Sunset, Clock, Globe2 } from 'lucide-react';
import { AstronomicalSnapshot } from '../types/lesson';
import { computeAstronomy, formatDegMin, formatHoursToHM } from '../utils/astronomy';
import { lessonDate, MathText, t, translateSubsolarLabel, useLessonLanguage } from '../i18n';

interface DayLengthExplorerProps {
  snapshot: AstronomicalSnapshot;
  latitudeDeg: number;
  onLatitudeChange: (lat: number) => void;
  onSelectDay: (day: number) => void;
}

const REFERENCE_LATITUDES = [
  { name: 'Polul Nord', lat: 90 },
  { name: 'Cercul Polar de Nord (Tromsø)', lat: 69 },
  { name: 'România (paralela 45° N)', lat: 45 },
  { name: 'Tropicul Racului (Aswan)', lat: 23.44 },
  { name: 'Ecuator (Quito)', lat: 0 },
  { name: 'Sydney (Emisfera Sudică)', lat: -33.9 },
  { name: 'Polul Sud (Amundsen–Scott)', lat: -90 },
];

export const DayLengthExplorer: React.FC<DayLengthExplorerProps> = ({
  snapshot,
  latitudeDeg,
  onLatitudeChange,
  onSelectDay,
}) => {
  const language = useLessonLanguage();
  const sunriseHour = 12 - snapshot.dayLengthHours / 2;
  const sunsetHour = 12 + snapshot.dayLengthHours / 2;

  const latTable = useMemo(() => {
    return REFERENCE_LATITUDES.map((item) => ({
      ...item,
      snap: computeAstronomy(snapshot.dayOfYear, item.lat),
    }));
  }, [snapshot.dayOfYear]);

  // Sky arc geometry for solar path
  const arcCx = 220;
  const arcCy = 165;
  const arcR = 125;
  const noonHeightNorm = Math.sin((Math.max(0, snapshot.solarAltitudeDeg) * Math.PI) / 180);
  const apexY = arcCy - noonHeightNorm * arcR;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-[#10241D]">
            {t('Solstiții, echinocții și durata zilei pe Glob', language)}
          </h2>
          <p className="text-sm text-[#4D6159]">
            {t('Cum variază durata zilei-lumină, arcul aparent al Soarelui și zonele polare în timpul revoluției', language)}
          </p>
        </div>
        <span className="text-xs font-medium text-[#0F4C3A] bg-[#EAF3EE] px-3 py-1 rounded-full">
          {t('Modul 3 din 3', language)}
        </span>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#F6F7F4] border border-[#E2E6E0] rounded-xl p-3.5">
          <div className="text-xs text-[#556961]">{t('Durata zilei-lumină', language)}</div>
          <div className="text-xl font-bold text-[#10241D] font-mono tabular-nums mt-1">
            {formatHoursToHM(snapshot.dayLengthHours)}
          </div>
          <div className="text-[11px] text-[#0F4C3A] mt-0.5">
            {snapshot.polarState === 'polar_day'
              ? t('Zi polară continuă', language)
              : snapshot.polarState === 'polar_night'
              ? t('Noapte polară continuă', language)
              : `${t('Noapte', language)}: ${formatHoursToHM(snapshot.nightLengthHours)}`}
          </div>
        </div>

        <div className="bg-[#F6F7F4] border border-[#E2E6E0] rounded-xl p-3.5">
          <div className="text-xs text-[#556961]">{t('Răsărit / Apus solar local', language)}</div>
          <div className="text-xl font-bold text-[#10241D] font-mono tabular-nums mt-1">
            {snapshot.polarState === 'normal'
              ? `${formatHoursToHM(sunriseHour).replace(' h ', ':').replace(' min', '')} / ${formatHoursToHM(sunsetHour).replace(' h ', ':').replace(' min', '')}`
              : snapshot.polarState === 'polar_day'
              ? t('Fără apus', language)
              : t('Fără răsărit', language)}
          </div>
          <div className="text-[11px] text-[#556961] mt-0.5">{t('Ora solară adevărată', language)}</div>
        </div>

        <div className="bg-[#F6F7F4] border border-[#E2E6E0] rounded-xl p-3.5">
          <div className="text-xs text-[#556961]">{t('Anotimp Emisfera Nordică', language)}</div>
          <div className="text-xl font-bold text-[#10241D] mt-1">
            {t(snapshot.seasonNorth, language)}
          </div>
          <div className="text-[11px] text-[#A6451A] mt-0.5">
            {t('Sudică', language)}: {t(snapshot.seasonSouth, language)}
          </div>
        </div>

        <div className="bg-[#F6F7F4] border border-[#E2E6E0] rounded-xl p-3.5">
          <div className="text-xs text-[#556961]">{t('Punct subsolar (Zenit 90°)', language)}</div>
          <div className="text-lg font-bold text-[#10241D] mt-1 leading-tight">
            {translateSubsolarLabel(snapshot.subsolarLabel, language)}
          </div>
          <div className="text-[11px] text-[#556961] font-mono mt-0.5">
            δ = {formatDegMin(snapshot.solarDeclinationDeg, true)}
          </div>
        </div>
      </div>

      {/* Sky Arc & 24h Day/Night Bar */}
      <div className="season-dark-panel rounded-xl overflow-hidden bg-[#050B18] border border-[#17253F] text-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="season-dark-heading text-sm font-semibold text-white">
              {t('Traiectoria aparentă a Soarelui deasupra orizontului (45° N)', language).replace('(45° N)', `(${latitudeDeg >= 0 ? `${latitudeDeg.toFixed(0)}° N` : `${Math.abs(latitudeDeg).toFixed(0)}° S`})`)}
            </h3>
            <p className="text-xs text-slate-300">
              {lessonDate(snapshot.dateLabel, language)} — {snapshot.astronomicalEvent ? t(snapshot.astronomicalEvent, language) : `${t('Sezon', language)}: ${t(snapshot.seasonNorth, language)} (N) / ${t(snapshot.seasonSouth, language)} (S)`}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { d: 79, lbl: '20 mar' },
              { d: 172, lbl: '21 iun' },
              { d: 265, lbl: '22 sep' },
              { d: 355, lbl: '21 dec' },
            ].map((b) => (
              <button
                key={b.d}
                type="button"
                onClick={() => onSelectDay(b.d)}
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                  Math.abs(snapshot.dayOfYear - b.d) <= 2
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {language === 'en' ? ({79:'Mar 20',172:'Jun 21',265:'Sep 22',355:'Dec 21'} as Record<number,string>)[b.d] : b.lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Sky Dome SVG */}
          <div className="lg:col-span-6 bg-[#081226] border border-white/10 rounded-lg p-3">
            <svg viewBox="0 0 440 215" className="w-full h-auto">
              {/* Horizon Ellipse */}
              <ellipse
                cx={arcCx}
                cy={arcCy}
                rx={165}
                ry={26}
                fill="#0F291E"
                stroke="#34D399"
                strokeWidth="1.5"
              />
              {/* Cardinal markers */}
              <text x={50} y={arcCy + 4} fill="#FDE68A" fontSize="11" fontWeight="700">
                {t('EST', language)}
              </text>
              <text x={372} y={arcCy + 4} fill="#FDE68A" fontSize="11" fontWeight="700">
                {t('VEST', language)}
              </text>
              <text x={arcCx} y={arcCy + 20} textAnchor="middle" fill="#94A3B8" fontSize="10">
                {language === 'en' ? 'SOUTH (noon meridian)' : 'SUD (meridianul amiezii)'}
              </text>

              {/* Dashed Sky Meridian */}
              <path
                d={`M ${arcCx - 125} ${arcCy} A 125 125 0 0 1 ${arcCx + 125} ${arcCy}`}
                fill="none"
                stroke="rgba(148,163,184,0.22)"
                strokeDasharray="4 4"
              />

              {/* Solar apparent path arc */}
              {snapshot.solarAltitudeDeg > 0 ? (
                <>
                  <path
                    d={`M ${arcCx - 125} ${arcCy} Q ${arcCx} ${
                      apexY - (arcCy - apexY) * 0.85
                    } ${arcCx + 125} ${arcCy}`}
                    fill="none"
                    stroke="#FBBF24"
                    strokeWidth="2.8"
                  />
                  {/* Sun at noon */}
                  <circle cx={arcCx} cy={apexY} r="16" fill="#FDE047" fillOpacity="0.24" />
                  <circle cx={arcCx} cy={apexY} r="10" fill="#FBBF24" />

                  {/* Altitude line */}
                  <line
                    x1={arcCx}
                    y1={arcCy}
                    x2={arcCx}
                    y2={apexY}
                    stroke="#FDE047"
                    strokeOpacity="0.45"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={arcCx + 14}
                    y={Math.min(arcCy - 12, apexY + 4)}
                    fill="#FEF08A"
                    fontSize="11"
                    fontFamily="JetBrains Mono"
                    fontWeight="700"
                  >
                    <MathText text={`h_max = ${formatDegMin(snapshot.solarAltitudeDeg)}`} language={language} />
                  </text>
                </>
              ) : (
                <text
                  x={arcCx}
                  y={100}
                  textAnchor="middle"
                  fill="#93C5FD"
                  fontSize="12"
                  fontWeight="600"
                >
                  {t('Soarele rămâne sub orizont (Noapte polară)', language)}
                </text>
              )}
            </svg>
          </div>

          {/* 24-Hour Day/Night Visual Bar & Latitude Selector */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white/5 border border-white/10 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <Sunrise className="w-4 h-4" />
                  {t('Zi-lumină', language)}: {formatHoursToHM(snapshot.dayLengthHours)}
                </span>
                <span className="inline-flex items-center gap-1.5 text-sky-300">
                  <Sunset className="w-4 h-4" />
                  {t('Noapte', language)}: {formatHoursToHM(snapshot.nightLengthHours)}
                </span>
              </div>

              {/* 24h segmented bar */}
              <div className="h-7 rounded-lg overflow-hidden bg-slate-900 border border-white/15 flex">
                {snapshot.dayLengthHours > 0 && snapshot.dayLengthHours < 24 && (
                  <>
                    <div
                      className="bg-[#0B1B36] h-full transition-all duration-300"
                      style={{ width: `${(sunriseHour / 24) * 100}%` }}
                    />
                    <div
                      className="bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 h-full transition-all duration-300 flex items-center justify-center text-[10px] font-bold text-slate-950 font-mono"
                      style={{ width: `${(snapshot.dayLengthHours / 24) * 100}%` }}
                    >
                      {snapshot.dayLengthHours >= 4 ? `${snapshot.dayLengthHours.toFixed(1)} h` : ''}
                    </div>
                    <div
                      className="bg-[#0B1B36] h-full transition-all duration-300"
                      style={{ width: `${((24 - sunsetHour) / 24) * 100}%` }}
                    />
                  </>
                )}
                {snapshot.dayLengthHours >= 24 && (
                  <div className="w-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 flex items-center justify-center text-xs font-bold text-slate-950 font-mono">
                    24 h 00 min — {language === 'en' ? 'Polar day (midnight sun)' : 'Zi polară (Soare de la miezul nopții)'}
                  </div>
                )}
                {snapshot.dayLengthHours <= 0 && (
                  <div className="w-full bg-[#091224] flex items-center justify-center text-xs font-semibold text-sky-300 font-mono">
                    0 h 00 min — {t('Noapte polară', language)}
                  </div>
                )}
              </div>

              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>00:00</span>
                <span>06:00</span>
                <span>{t('12:00 (Amiază)', language)}</span>
                <span>18:00</span>
                <span>24:00</span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-lg p-3.5 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-200 font-medium flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-400" />
                  {t('Testează latitudinea pe Glob', language)}
                </span>
                <span className="font-mono text-emerald-300">
                  {latitudeDeg >= 0 ? `${latitudeDeg.toFixed(1)}° N` : `${Math.abs(latitudeDeg).toFixed(1)}° S`}
                </span>
              </div>
              <input
                id="daylight-latitude"
                name="daylight-latitude"
                type="range"
                aria-label={t('Latitudine pentru durata zilei', language)}
                min={-90}
                max={90}
                step={0.5}
                value={latitudeDeg}
                onChange={(e) => onLatitudeChange(parseFloat(e.target.value))}
                className="w-full lab-slider bg-slate-700"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Global Latitudes Comparison Table */}
      <div className="bg-white border border-[#E2E6E0] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E6E0] bg-[#F6F7F4] flex items-center justify-between">
          <h4 className="text-sm font-bold text-[#10241D] flex items-center gap-1.5">
            <Globe2 className="w-4 h-4 text-[#0F4C3A]" />
            {t('Compararea simultană a latitudinilor la data de', language)} {lessonDate(snapshot.dateLabel, language)}
          </h4>
          <span className="text-xs text-[#556961]">{t('Click pe un rând pentru a selecta latitudinea', language)}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E6E0] text-[#556961] bg-[#FAF9F5]">
                <th className="py-2.5 px-4 font-semibold">{t('Regiune / Paralelă', language)}</th>
                <th className="py-2.5 px-3 font-semibold">{t('Latitudine', language)}</th>
                <th className="py-2.5 px-3 font-semibold">{t('Anotimp', language)}</th>
                <th className="py-2.5 px-3 font-semibold"><MathText text="h_max (amiază)" language={language} /></th>
                <th className="py-2.5 px-3 font-semibold">{t('Durata zilei', language)}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1EC]">
              {latTable.map((row) => {
                const isSelected = Math.abs(latitudeDeg - row.lat) < 0.6;
                return (
                  <tr
                    key={row.name}
                    onClick={() => onLatitudeChange(row.lat)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#EAF3EE]' : 'hover:bg-[#F8F7F2]'
                    }`}
                  >
                    <td className="py-2.5 px-4 font-medium text-[#10241D]">{t(row.name, language)}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-[#4D6159]">
                      {row.lat >= 0 ? `${row.lat}° N` : `${Math.abs(row.lat)}° S`}
                    </td>
                    <td className="py-2.5 px-3 text-[#10241D]">
                      {t(row.lat >= 0 ? row.snap.seasonNorth : row.snap.seasonSouth, language)}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-[#10241D]">
                      {row.snap.solarAltitudeDeg > 0
                        ? formatDegMin(row.snap.solarAltitudeDeg)
                        : t('0° (sub orizont)', language)}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums font-semibold text-[#0F4C3A]">
                      {formatHoursToHM(row.snap.dayLengthHours)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
