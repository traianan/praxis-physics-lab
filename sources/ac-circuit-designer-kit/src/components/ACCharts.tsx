import { useMemo, useState } from 'react'
import { Pause, Play, RotateCcw, Sparkles } from 'lucide-react'
import type { CircuitElement, CircuitSolution, ScopeChannelReading } from '../lib/physics'
import { formatImpedance, formatNumber, solveCircuitMNA } from '../lib/physics'

const TAU = Math.PI * 2

interface OscilloscopeProps {
  solution: CircuitSolution
  animPhase: number
  running: boolean
  onToggleRunning: () => void
  onResetPhase: () => void
  compact?: boolean
  probeReadings?: { ch1: ScopeChannelReading; ch2: ScopeChannelReading }
}

export function OscilloscopePanel({
  solution,
  animPhase,
  running,
  onToggleRunning,
  onResetPhase,
  compact = false,
  probeReadings,
}: OscilloscopeProps) {
  const [showU, setShowU] = useState(true)
  const [showI, setShowI] = useState(true)
  const [showP, setShowP] = useState(false)
  const probeMode = Boolean(probeReadings && (probeReadings.ch1.connected || probeReadings.ch2.connected))

  const width = 760
  const height = compact ? 235 : 290
  const mid = height / 2
  const padX = 36

  const { points, maxU, maxI, maxP } = useMemo(() => {
    const pts: { x: number; u: number; i: number; p: number }[] = []
    const uPeak = Math.max(1, Math.SQRT2 * solution.sourceVoltage)
    const iPeak = Math.max(0.01, Math.SQRT2 * solution.totalCurrent)
    const steps = 180
    for (let k = 0; k <= steps; k++) {
      const theta = (k / steps) * TAU * 2
      const u = solution.hasSource ? uPeak * Math.sin(theta + animPhase) : 0
      const i = solution.isClosedLoop
        ? iPeak * Math.sin(theta + animPhase - solution.totalPhase)
        : 0
      pts.push({
        x: padX + (k / steps) * (width - padX * 2),
        u,
        i,
        p: u * i,
      })
    }
    const mU = Math.max(1, uPeak)
    const mI = Math.max(0.01, iPeak)
    const mP = Math.max(1, ...pts.map(pt => Math.abs(pt.p)))
    return { points: pts, maxU: mU, maxI: mI, maxP: mP }
  }, [solution, animPhase, width])

  const makePath = (key: 'u' | 'i' | 'p', maxVal: number) =>
    points
      .map((pt, idx) => {
        const reading = key === 'u' ? probeReadings?.ch1 : key === 'i' ? probeReadings?.ch2 : undefined
        const theta = (idx / (points.length - 1)) * TAU * 2 + animPhase
        const value = probeMode && reading && key !== 'p'
          ? reading.connected ? Math.SQRT2 * reading.rms * Math.sin(theta + reading.phase) : 0
          : pt[key]
        const scale = probeMode && key === 'u' ? Math.max(0.01, Math.SQRT2 * (probeReadings?.ch1.rms ?? 0))
          : probeMode && key === 'i' ? Math.max(0.01, Math.SQRT2 * (probeReadings?.ch2.rms ?? 0))
          : maxVal
        const y = mid - (value / scale) * (height * 0.36)
        return `${idx === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')

  const phaseDeg = (solution.totalPhase * 180) / Math.PI
  const phaseLabel = probeMode && probeReadings
    ? `CH1 ${probeReadings.ch1.connected ? `${formatNumber(probeReadings.ch1.rms, 2)} V RMS` : 'neconectat'} · CH2 ${probeReadings.ch2.connected ? `${formatNumber(probeReadings.ch2.rms, 2)} V RMS` : 'neconectat'}`
    : !solution.isClosedLoop
    ? 'Circuit deschis (i = 0)'
    : Math.abs(phaseDeg) < 1.5
      ? 'Δφ ≈ 0° | În fază (Rezonanță!)'
      : phaseDeg > 0
        ? `Δφ = +${formatNumber(phaseDeg, 1)}° | Curentul întârzie (inductiv)`
        : `Δφ = ${formatNumber(phaseDeg, 1)}° | Curentul precede (capacitiv)`

  // Visual phase-shift bracket between first positive zero-crossing of u and i
  const zeroUPhase = ((-animPhase % TAU) + TAU) % TAU
  const zeroIPhase = (((solution.totalPhase - animPhase) % TAU) + TAU) % TAU
  const xZeroU = padX + (zeroUPhase / (TAU * 2)) * (width - padX * 2)
  const xZeroI = padX + (zeroIPhase / (TAU * 2)) * (width - padX * 2)

  return (
    <div className="bg-[#FFFEFA] border border-[#DCE3DC] rounded-[14px] p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[15px] font-bold text-[#18332F]">
            {probeMode ? "Osciloscop cu sonde — CH1(t), CH2(t)" : "Osciloscop dual-canal — u(t), i(t) &amp; defazaj Δφ"}
          </h3>
          <p className="text-[12.5px] text-[#586D63]">{phaseLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowU(v => !v)}
            className={`px-2.5 py-1 rounded-[8px] text-[12px] font-semibold border transition-colors ${
              showU
                ? 'bg-[#EFF6FF] text-[#0066ff] border-[#0066ff]/40'
                : 'bg-[#FFFEFA] text-[#586D63] border-[#DCE3DC]'
            }`}
          >
            {probeMode ? "CH1(t)" : "u(t)"}
          </button>
          <button
            type="button"
            onClick={() => setShowI(v => !v)}
            className={`px-2.5 py-1 rounded-[8px] text-[12px] font-semibold border transition-colors ${
              showI
                ? 'bg-[#FEF2F2] text-[#ed2929] border-[#ed2929]/40'
                : 'bg-[#FFFEFA] text-[#586D63] border-[#DCE3DC]'
            }`}
          >
            {probeMode ? "CH2(t)" : "i(t)"}
          </button>
          {!probeMode && <button
            type="button"
            onClick={() => setShowP(v => !v)}
            className={`px-2.5 py-1 rounded-[8px] text-[12px] font-semibold border transition-colors ${
              showP
                ? 'bg-[#FFF7ED] text-[#ff8a00] border-[#ff8a00]/40'
                : 'bg-[#FFFEFA] text-[#586D63] border-[#DCE3DC]'
            }`}
          >
            p(t)
          </button>}
          <button
            type="button"
            onClick={onToggleRunning}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[12px] font-semibold bg-[#F2F5EF] text-[#103F3B] border border-[#DCE3DC] hover:bg-[#E4EDE2]"
          >
            {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {running ? 'Pauză' : 'Pornește'}
          </button>
          <button
            type="button"
            onClick={onResetPhase}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[12px] font-semibold bg-[#FFFEFA] text-[#586D63] border border-[#DCE3DC] hover:bg-[#F2F5EF]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Resetează
          </button>
        </div>
      </div>

      <div className="rounded-[10px] border border-[#E4EAE3] bg-[#0F2421] overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block">
          {/* Scope grid */}
          {[0.25, 0.5, 0.75, 1].map(f => (
            <line
              key={`vx-${f}`}
              x1={padX + f * (width - padX * 2)}
              x2={padX + f * (width - padX * 2)}
              y1={14}
              y2={height - 14}
              stroke="#1E413C"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          ))}
          {[0.2, 0.5, 0.8].map(f => (
            <line
              key={`hz-${f}`}
              x1={padX}
              x2={width - padX}
              y1={f * height}
              y2={f * height}
              stroke={f === 0.5 ? '#2F625A' : '#1E413C'}
              strokeWidth={f === 0.5 ? 1.4 : 1}
            />
          ))}

          {/* Phase shift highlight band */}
          {solution.isClosedLoop && showU && showI && Math.abs(xZeroI - xZeroU) > 3 && Math.abs(xZeroI - xZeroU) < 160 && (
            <g>
              <rect
                x={Math.min(xZeroU, xZeroI)}
                y={mid - 26}
                width={Math.abs(xZeroI - xZeroU)}
                height={52}
                fill="#E8B85C"
                opacity="0.18"
                rx="3"
              />
              <line
                x1={xZeroU}
                y1={mid - 28}
                x2={xZeroI}
                y2={mid - 28}
                stroke="#E8B85C"
                strokeWidth="2"
              />
              <text
                x={(xZeroU + xZeroI) / 2}
                y={mid - 33}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#E8B85C"
              >
                Δφ
              </text>
            </g>
          )}

          {showP && (
            <path
              d={makePath('p', maxP)}
              fill="none"
              stroke="#ff8a00"
              strokeWidth="2"
              opacity="0.85"
            />
          )}
          {showU && (
            <path
              d={makePath('u', maxU)}
              fill="none"
              stroke="#4DA3FF"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          )}
          {showI && (
            <path
              d={makePath('i', maxI)}
              fill="none"
              stroke="#FF5A5A"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          )}

          <text x={padX + 6} y={24} fontSize="11" fill="#9BC0B7">
            U_max = {formatNumber(Math.SQRT2 * solution.sourceVoltage, 1)} V | I_max ={' '}
            {formatNumber(Math.SQRT2 * solution.totalCurrent, 2)} A
          </text>
          <text x={width - padX} y={height - 10} textAnchor="end" fontSize="11" fill="#9BC0B7">
            2 perioade (T = {formatNumber(1000 / Math.max(1, solution.frequency), 1)} ms)
          </text>
        </svg>
      </div>
    </div>
  )
}

export function PhasorDiagram({
  elements,
  solution,
  animPhase,
}: {
  elements: CircuitElement[]
  solution: CircuitSolution
  animPhase: number
}) {
  const size = 280
  const cx = size / 2
  const cy = size / 2
  const maxR = 98

  const rEl = elements.find(e => e.kind === 'resistor')
  const lEl = elements.find(e => e.kind === 'inductor')
  const cEl = elements.find(e => e.kind === 'capacitor')

  const uR = rEl ? solution.measurements[rEl.id]?.voltageRms ?? 0 : 0
  const uL = lEl ? solution.measurements[lEl.id]?.voltageRms ?? 0 : 0
  const uC = cEl ? solution.measurements[cEl.id]?.voltageRms ?? 0 : 0

  const maxV = Math.max(1, solution.sourceVoltage, uR, uL, uC)
  const scaleV = maxR / maxV

  // Source voltage at angle animPhase, current at animPhase - totalPhase
  const uAng = -animPhase // SVG y is downward, so counter-clockwise = negative angle
  const iAng = -(animPhase - solution.totalPhase)
  const uLen = solution.hasSource ? solution.sourceVoltage * scaleV : 0
  const iLen = solution.isClosedLoop ? maxR * 0.72 : 0

  const arrow = (len: number, ang: number, color: string, label: string, dashed = false) => {
    if (len < 3) return null
    const x2 = cx + len * Math.cos(ang)
    const y2 = cy + len * Math.sin(ang)
    const lx = cx + (len + 15) * Math.cos(ang)
    const ly = cy + (len + 15) * Math.sin(ang)
    return (
      <g key={label}>
        <line
          x1={cx}
          y1={cy}
          x2={x2}
          y2={y2}
          stroke={color}
          strokeWidth="2.8"
          strokeDasharray={dashed ? '4 3' : undefined}
          strokeLinecap="round"
        />
        <circle cx={x2} cy={y2} r="3.5" fill={color} />
        <text
          x={lx}
          y={ly + 4}
          textAnchor="middle"
          fontSize="11.5"
          fontWeight="700"
          fill={color}
        >
          {label}
        </text>
      </g>
    )
  }

  return (
    <div className="bg-[#FFFEFA] border border-[#DCE3DC] rounded-[14px] p-4 shadow-sm space-y-2">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-[15px] font-bold text-[#18332F]">Diagramă fazorială</h3>
          <p className="text-[12px] text-[#586D63]">Fazori rotitori U și I (unghi φ)</p>
        </div>
        <span className="text-[12px] font-bold text-[#922de0] bg-[#F5EEFD] px-2.5 py-0.5 rounded-full">
          φ = {formatNumber((solution.totalPhase * 180) / Math.PI, 1)}°
        </span>
      </div>

      <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[270px] mx-auto block">
        <circle cx={cx} cy={cy} r={maxR} fill="none" stroke="#E4EAE3" strokeDasharray="4 4" />
        <circle cx={cx} cy={cy} r={maxR * 0.5} fill="none" stroke="#EDF2EC" />
        <line x1={18} y1={cy} x2={size - 18} y2={cy} stroke="#DCE3DC" />
        <line x1={cx} y1={18} x2={cx} y2={size - 18} stroke="#DCE3DC" />

        {arrow(uLen, uAng, '#0066ff', 'U')}
        {arrow(iLen, iAng, '#ed2929', 'I')}
        <circle cx={cx} cy={cy} r="3.5" fill="#18332F" />
      </svg>

      <div className="flex items-center justify-center gap-4 text-[12px] text-[#586D63]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#0066ff]" /> Tensiune U
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ed2929]" /> Curent I
        </span>
      </div>
    </div>
  )
}

export function FrequencyResponseChart({
  elements,
  solution,
  onSetFrequency,
}: {
  elements: CircuitElement[]
  solution: CircuitSolution
  onSetFrequency: (f: number) => void
}) {
  const [hoverF, setHoverF] = useState<number | null>(null)
  const width = 760
  const height = 270
  const pad = 46

  const f0 = solution.resonanceFreq ?? 50
  const fMin = 5
  const fMax = Math.max(150, Math.round(f0 * 2.4))

  const sweep = useMemo(() => {
    const pts: { f: number; current: number; impedance: number; xl: number; xc: number }[] = []
    for (let i = 0; i <= 100; i++) {
      const f = fMin + ((fMax - fMin) * i) / 100
      const res = solveCircuitMNA(elements, f)
      pts.push({
        f,
        current: res.totalCurrent,
        impedance: Math.min(res.equivalentImpedance || 0, 2000),
        xl: res.totalXL,
        xc: res.totalXC,
      })
    }
    return pts
  }, [elements, fMin, fMax])

  const maxI = Math.max(0.05, ...sweep.map(d => d.current)) * 1.12
  const maxZ = Math.max(10, ...sweep.map(d => d.impedance)) * 1.12
  const xOf = (f: number) => pad + ((f - fMin) / (fMax - fMin)) * (width - pad * 2)
  const yI = (val: number) => height - 34 - (val / maxI) * (height - 64)
  const yZ = (val: number) => height - 34 - (val / maxZ) * (height - 64)

  const pathI = sweep
    .map((d, idx) => `${idx === 0 ? 'M' : 'L'}${xOf(d.f).toFixed(1)},${yI(d.current).toFixed(1)}`)
    .join(' ')
  const pathZ = sweep
    .map((d, idx) => `${idx === 0 ? 'M' : 'L'}${xOf(d.f).toFixed(1)},${yZ(d.impedance).toFixed(1)}`)
    .join(' ')

  const curX = xOf(Math.min(fMax, Math.max(fMin, solution.frequency)))
  const hovPoint =
    hoverF !== null
      ? sweep[Math.min(100, Math.max(0, Math.round(((hoverF - fMin) / (fMax - fMin)) * 100)))]
      : null

  return (
    <div className="bg-[#FFFEFA] border border-[#DCE3DC] rounded-[14px] p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[15px] font-bold text-[#18332F]">
            Răspuns în frecvență — Curent I(f) și Impedanță Z(f)
          </h3>
          <p className="text-[12.5px] text-[#586D63]">
            Apasă oriunde pe grafic pentru a schimba frecvența sursei AC
          </p>
        </div>
        {solution.resonanceFreq !== null && (
          <button
            type="button"
            onClick={() => onSetFrequency(Number(solution.resonanceFreq!.toFixed(1)))}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold bg-[#FEF5DF] text-[#8A5A00] border border-[#E8B85C] hover:bg-[#FCECC6]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            f₀ = {formatNumber(solution.resonanceFreq, 2)} Hz
          </button>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block cursor-crosshair"
        onMouseMove={e => {
          const rect = e.currentTarget.getBoundingClientRect()
          const sx = ((e.clientX - rect.left) / rect.width) * width
          const f = fMin + (Math.min(Math.max(sx - pad, 0), width - pad * 2) / (width - pad * 2)) * (fMax - fMin)
          setHoverF(f)
        }}
        onMouseLeave={() => setHoverF(null)}
        onClick={e => {
          const rect = e.currentTarget.getBoundingClientRect()
          const sx = ((e.clientX - rect.left) / rect.width) * width
          const f = fMin + (Math.min(Math.max(sx - pad, 0), width - pad * 2) / (width - pad * 2)) * (fMax - fMin)
          onSetFrequency(Number(f.toFixed(1)))
        }}
      >
        {[0, 0.25, 0.5, 0.75, 1].map(v => {
          const fTick = fMin + v * (fMax - fMin)
          return (
            <g key={v}>
              <line
                x1={pad}
                x2={width - pad}
                y1={24 + v * (height - 58)}
                y2={24 + v * (height - 58)}
                stroke="#EDF2EC"
              />
              <text
                x={pad + v * (width - pad * 2)}
                y={height - 12}
                textAnchor="middle"
                fontSize="11"
                fill="#586D63"
              >
                {formatNumber(fTick, 0)} Hz
              </text>
            </g>
          )
        })}

        {/* Resonance marker */}
        {solution.resonanceFreq !== null && solution.resonanceFreq >= fMin && solution.resonanceFreq <= fMax && (
          <g>
            <line
              x1={xOf(solution.resonanceFreq)}
              x2={xOf(solution.resonanceFreq)}
              y1={22}
              y2={height - 34}
              stroke="#E8B85C"
              strokeWidth="2"
              strokeDasharray="5 4"
            />
            <text
              x={xOf(solution.resonanceFreq)}
              y={15}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#B45309"
            >
              REZONANȚĂ f₀
            </text>
          </g>
        )}

        <path d={pathZ} fill="none" stroke="#922de0" strokeWidth="2.2" opacity="0.75" />
        <path d={pathI} fill="none" stroke="#ed2929" strokeWidth="2.8" />

        {/* Current frequency vertical cursor */}
        <line
          x1={curX}
          x2={curX}
          y1={24}
          y2={height - 34}
          stroke="#103F3B"
          strokeWidth="1.6"
        />
        <circle cx={curX} cy={yI(solution.totalCurrent)} r="5" fill="#ed2929" stroke="#FFFEFA" strokeWidth="1.5" />

        {hovPoint && (
          <g>
            <line
              x1={xOf(hovPoint.f)}
              x2={xOf(hovPoint.f)}
              y1={24}
              y2={height - 34}
              stroke="#586D63"
              strokeDasharray="3 3"
            />
            <rect
              x={Math.min(width - 175, xOf(hovPoint.f) + 8)}
              y={26}
              width="162"
              height="48"
              rx="8"
              fill="#18332F"
              opacity="0.92"
            />
            <text
              x={Math.min(width - 175, xOf(hovPoint.f) + 8) + 10}
              y={44}
              fontSize="11"
              fontWeight="700"
              fill="#C5E8A5"
            >
              f = {formatNumber(hovPoint.f, 1)} Hz
            </text>
            <text
              x={Math.min(width - 175, xOf(hovPoint.f) + 8) + 10}
              y={61}
              fontSize="11"
              fill="#FFFEFA"
            >
              I = {formatNumber(hovPoint.current, 2)} A | Z = {formatImpedance(hovPoint.impedance)}
            </text>
          </g>
        )}
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#586D63]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#ed2929] inline-block" /> Curent I(f)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#922de0] inline-block" /> Impedanță Z(f)
          </span>
        </div>
        <span>Frecvență curentă: {formatNumber(solution.frequency, 1)} Hz</span>
      </div>
    </div>
  )
}

export function ReactanceChart({
  elements,
  solution,
}: {
  elements: CircuitElement[]
  solution: CircuitSolution
}) {
  const width = 760
  const height = 240
  const pad = 46
  const f0 = solution.resonanceFreq ?? 50
  const fMin = 5
  const fMax = Math.max(150, Math.round(f0 * 2.4))

  const sweep = useMemo(() => {
    const pts: { f: number; xl: number; xc: number }[] = []
    for (let i = 0; i <= 100; i++) {
      const f = fMin + ((fMax - fMin) * i) / 100
      const res = solveCircuitMNA(elements, f)
      pts.push({ f, xl: res.totalXL, xc: Math.min(res.totalXC, 400) })
    }
    return pts
  }, [elements, fMin, fMax])

  const maxX = Math.max(50, ...sweep.map(d => Math.max(d.xl, d.xc))) * 1.1
  const xOf = (f: number) => pad + ((f - fMin) / (fMax - fMin)) * (width - pad * 2)
  const yOf = (val: number) => height - 30 - (val / maxX) * (height - 54)

  const pathXL = sweep
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${xOf(d.f).toFixed(1)},${yOf(d.xl).toFixed(1)}`)
    .join(' ')
  const pathXC = sweep
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${xOf(d.f).toFixed(1)},${yOf(d.xc).toFixed(1)}`)
    .join(' ')

  return (
    <div className="bg-[#FFFEFA] border border-[#DCE3DC] rounded-[14px] p-4 shadow-sm space-y-2.5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-[15px] font-bold text-[#18332F]">
            Reactanțe în funcție de frecvență — X_L(f) și X_C(f)
          </h3>
          <p className="text-[12.5px] text-[#586D63]">
            La intersecția X_L = X_C apare rezonanța (f₀)
          </p>
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block">
        {[0, 0.25, 0.5, 0.75, 1].map(v => (
          <g key={v}>
            <line x1={pad} x2={width - pad} y1={20 + v * (height - 50)} y2={20 + v * (height - 50)} stroke="#EDF2EC" />
            <text
              x={pad + v * (width - pad * 2)}
              y={height - 10}
              textAnchor="middle"
              fontSize="11"
              fill="#586D63"
            >
              {formatNumber(fMin + v * (fMax - fMin), 0)} Hz
            </text>
          </g>
        ))}

        {solution.resonanceFreq !== null && solution.resonanceFreq >= fMin && solution.resonanceFreq <= fMax && (
          <line
            x1={xOf(solution.resonanceFreq)}
            x2={xOf(solution.resonanceFreq)}
            y1={16}
            y2={height - 30}
            stroke="#E8B85C"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
        )}

        <path d={pathXL} fill="none" stroke="#922de0" strokeWidth="2.6" />
        <path d={pathXC} fill="none" stroke="#00a2be" strokeWidth="2.6" />
        <line
          x1={xOf(Math.min(fMax, Math.max(fMin, solution.frequency)))}
          x2={xOf(Math.min(fMax, Math.max(fMin, solution.frequency)))}
          y1={16}
          y2={height - 30}
          stroke="#103F3B"
          strokeWidth="1.5"
        />
      </svg>

      <div className="flex items-center gap-5 text-[12px] text-[#586D63]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#922de0] inline-block" /> Reactanță inductivă X_L = 2πfL
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#00a2be] inline-block" /> Reactanță capacitivă X_C = 1/(2πfC)
        </span>
      </div>
    </div>
  )
}
