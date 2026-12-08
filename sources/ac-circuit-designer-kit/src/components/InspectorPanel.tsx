import { Minus, Plus, RotateCcw, RotateCw, Sparkles, Trash2 } from 'lucide-react'
import type { CircuitElement, CircuitSolution, OscilloscopeDevice, ScopeProbePort } from '../lib/physics'
import {
  formatCapacitance,
  formatImpedance,
  formatInductance,
  formatNumber,
} from '../lib/physics'
import { sound } from '../lib/audio'

interface InspectorPanelProps {
  selectedElement: CircuitElement | null
  solution: CircuitSolution
  onUpdateElement: (id: string, patch: Partial<CircuitElement>) => void
  onDeleteElement: (id: string) => void
  onTuneResonance: () => void
  scope: OscilloscopeDevice | null
  scopeSelected: boolean
  pendingProbePort: ScopeProbePort | null
  onArmProbe: (port: ScopeProbePort) => void
  onRotateElement: (id: string, degrees: 90 | 180) => void
  onRotateScope: (degrees: 90 | 180) => void
  onDeleteScope: () => void
}

function FineSlider({
  label,
  valueDisplay,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string
  valueDisplay: string
  value: number
  min: number
  max: number
  step: number
  unit: string
  onChange: (val: number) => void
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v))
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[13px]">
        <span className="text-[#586D63] font-medium">{label}</span>
        <span className="font-bold text-[#18332F]">{valueDisplay}</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(clamp(Number((value - step).toFixed(4))))}
          className="w-8 h-8 rounded-[8px] border border-[#DCE3DC] bg-[#FFFEFA] hover:bg-[#F2F5EF] flex items-center justify-center text-[#18332F] shrink-0"
          aria-label={`Scade ${label}`}
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={e => onChange(Number(e.target.value))}
          className="w-full accent-[#103F3B] cursor-pointer"
        />
        <button
          type="button"
          onClick={() => onChange(clamp(Number((value + step).toFixed(4))))}
          className="w-8 h-8 rounded-[8px] border border-[#DCE3DC] bg-[#FFFEFA] hover:bg-[#F2F5EF] flex items-center justify-center text-[#18332F] shrink-0"
          aria-label={`Crește ${label}`}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="flex items-center gap-2 text-[12px] text-[#586D63]">
        <span>Valoare exactă:</span>
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={Number(value.toFixed(3))}
          onChange={e => {
            const v = Number(e.target.value)
            if (Number.isFinite(v)) onChange(clamp(v))
          }}
          className="w-20 px-2 py-1 rounded-[7px] border border-[#DCE3DC] bg-[#FFFEFA] text-[#18332F] font-semibold text-right"
        />
        <span>{unit}</span>
      </div>
    </div>
  )
}

function RotationControls({ onRotate }: { onRotate: (degrees: 90 | 180) => void }) {
  return (
    <div className="space-y-1.5">
      <div className="text-[12px] font-medium text-[#586D63]">Orientare</div>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onRotate(90)}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[9px] border border-[#DCE3DC] bg-[#FFFEFA] px-2 text-[12px] font-semibold text-[#18332F] hover:bg-[#F2F5EF]"
          aria-label="Rotește cu 90 de grade"
        >
          <RotateCw className="w-3.5 h-3.5" /> 90°
        </button>
        <button
          type="button"
          onClick={() => onRotate(180)}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[9px] border border-[#DCE3DC] bg-[#FFFEFA] px-2 text-[12px] font-semibold text-[#18332F] hover:bg-[#F2F5EF]"
          aria-label="Rotește cu 180 de grade"
        >
          <RotateCcw className="w-3.5 h-3.5" /> 180°
        </button>
      </div>
    </div>
  )
}

export function InspectorPanel({
  selectedElement,
  solution,
  onUpdateElement,
  onDeleteElement,
  onTuneResonance,
  scope,
  scopeSelected,
  pendingProbePort,
  onArmProbe,
  onRotateElement,
  onRotateScope,
  onDeleteScope,
}: InspectorPanelProps) {
  const meas = selectedElement ? solution.measurements[selectedElement.id] : undefined
  const phaseDeg = (solution.totalPhase * 180) / Math.PI

  return (
    <aside className="flex flex-col gap-3.5">
      {/* Inspector Card */}
      <div className="bg-[#FFFEFA] border border-[#DCE3DC] rounded-[14px] p-4 shadow-sm">
        {scopeSelected && scope ? (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[16px] font-bold text-[#18332F]">Inspector: Osciloscop</h2>
              <button
                type="button"
                onClick={onDeleteScope}
                className="p-1.5 rounded-[8px] border border-[#E4EAE3] text-[#586D63] hover:text-[#B42318] hover:bg-[#FEF3F2] transition-colors"
                title="Scoate osciloscopul de pe tablă"
                aria-label="Scoate osciloscopul de pe tablă"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[12px] leading-snug text-[#586D63]">
              Conectează fiecare canal la două noduri. Atinge un buton de sondă, apoi nodul dorit de pe tablă.
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {([
                ['ch1Positive', 'CH1 +', '#0066ff'],
                ['ch1Negative', 'CH1 −', '#0066ff'],
                ['ch2Positive', 'CH2 +', '#ed2929'],
                ['ch2Negative', 'CH2 −', '#ed2929'],
              ] as const).map(([port, label, color]) => {
                const node = scope[port]
                const armed = pendingProbePort === port
                return (
                  <button
                    key={port}
                    type="button"
                    onClick={() => onArmProbe(port)}
                    className={`min-h-[44px] rounded-[9px] border px-2 text-left transition-colors ${
                      armed ? 'border-[#103F3B] bg-[#EFF6EC] ring-1 ring-[#103F3B]/20' : 'border-[#DCE3DC] bg-[#FFFEFA] hover:bg-[#F7F9F5]'
                    }`}
                    aria-pressed={armed}
                    style={{ borderInlineStartWidth: 3, borderInlineStartColor: color }}
                  >
                    <span className="block text-[12px] font-bold text-[#18332F]">{label}</span>
                    <span className="block text-[11px] text-[#586D63]">{node ? `Nod ${node}` : 'Neconectată'}</span>
                  </button>
                )
              })}
            </div>
            {pendingProbePort && (
              <p role="status" className="text-[12px] font-semibold text-[#103F3B]">
                Alege nodul de pe tablă pentru sonda selectată.
              </p>
            )}
            <RotationControls onRotate={onRotateScope} />
          </div>
        ) : selectedElement ? (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[16px] font-bold text-[#18332F] truncate">
                Inspector: {selectedElement.label}
              </h2>
              <button
                type="button"
                onClick={() => {
                  sound.playRemove()
                  onDeleteElement(selectedElement.id)
                }}
                className="p-1.5 rounded-[8px] border border-[#E4EAE3] text-[#586D63] hover:text-[#B42318] hover:bg-[#FEF3F2] transition-colors"
                title="Șterge elementul"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#586D63] mb-1">
                Etichetă element
              </label>
              <input
                type="text"
                value={selectedElement.label}
                onChange={e => onUpdateElement(selectedElement.id, { label: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#DCE3DC] bg-[#FFFEFA] text-[13px] font-semibold text-[#18332F]"
              />
            </div>

            {selectedElement.kind !== 'wire' && (
              <RotationControls onRotate={degrees => onRotateElement(selectedElement.id, degrees)} />
            )}

            {selectedElement.kind === 'ac_source' && (
              <div className="space-y-3.5">
                <FineSlider
                  label="Tensiune efectivă (U)"
                  valueDisplay={`${formatNumber(selectedElement.value, 0)} V`}
                  value={selectedElement.value}
                  min={1}
                  max={240}
                  step={1}
                  unit="V"
                  onChange={val => onUpdateElement(selectedElement.id, { value: val })}
                />
                <FineSlider
                  label="Frecvență (f)"
                  valueDisplay={`${formatNumber(selectedElement.frequency ?? 50, 1)} Hz`}
                  value={selectedElement.frequency ?? 50}
                  min={5}
                  max={200}
                  step={0.5}
                  unit="Hz"
                  onChange={val => onUpdateElement(selectedElement.id, { frequency: val })}
                />
                {solution.resonanceFreq && (
                  <button
                    type="button"
                    onClick={onTuneResonance}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[9px] text-[13px] font-semibold bg-[#EFF6EC] text-[#103F3B] border border-[#C5E8A5] hover:bg-[#E1F0DA] transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#D4941A]" />
                    Setează la rezonanță (f₀ = {formatNumber(solution.resonanceFreq, 1)} Hz)
                  </button>
                )}
              </div>
            )}

            {selectedElement.kind === 'resistor' && (
              <FineSlider
                label="Rezistență (R)"
                valueDisplay={`${formatNumber(selectedElement.value, 0)} Ω`}
                value={selectedElement.value}
                min={5}
                max={500}
                step={5}
                unit="Ω"
                onChange={val => onUpdateElement(selectedElement.id, { value: val })}
              />
            )}

            {selectedElement.kind === 'inductor' && (
              <FineSlider
                label="Inductanță (L)"
                valueDisplay={formatInductance(selectedElement.value)}
                value={Math.round(selectedElement.value * 1000)}
                min={10}
                max={500}
                step={5}
                unit="mH"
                onChange={val => onUpdateElement(selectedElement.id, { value: val / 1000 })}
              />
            )}

            {selectedElement.kind === 'capacitor' && (
              <FineSlider
                label="Capacitate (C)"
                valueDisplay={formatCapacitance(selectedElement.value)}
                value={Math.round(selectedElement.value * 1e6)}
                min={5}
                max={300}
                step={5}
                unit="µF"
                onChange={val => onUpdateElement(selectedElement.id, { value: val * 1e-6 })}
              />
            )}

            {selectedElement.kind === 'switch' && (
              <button
                type="button"
                onClick={() => {
                  const next = selectedElement.closed === false
                  sound.playSwitch(next)
                  onUpdateElement(selectedElement.id, { closed: next })
                }}
                className={`w-full py-2 px-3 rounded-[9px] text-[13px] font-semibold border transition-colors ${
                  selectedElement.closed !== false
                    ? 'bg-[#103F3B] text-[#FFFEFA] border-[#103F3B]'
                    : 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]'
                }`}
              >
                {selectedElement.closed !== false
                  ? 'Întrerupător ÎNCHIS (apasă pt. deschidere)'
                  : 'Întrerupător DESCHIS (apasă pt. închidere)'}
              </button>
            )}

            {/* Automatic element measurements */}
            {meas && selectedElement.kind !== 'wire' && (
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#586D63] mb-1.5">
                  Măsurători automate
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="bg-[#F7F9F5] border border-[#E4EAE3] rounded-[8px] p-2 text-center">
                    <div className="text-[10.5px] text-[#586D63]">Tensiune</div>
                    <div className="text-[13px] font-bold text-[#18332F]">
                      {formatNumber(meas.voltageRms, 2)} V
                    </div>
                  </div>
                  <div className="bg-[#F7F9F5] border border-[#E4EAE3] rounded-[8px] p-2 text-center">
                    <div className="text-[10.5px] text-[#586D63]">Curent</div>
                    <div className="text-[13px] font-bold text-[#0066ff]">
                      {formatNumber(meas.currentRms, 2)} A
                    </div>
                  </div>
                  <div className="bg-[#F7F9F5] border border-[#E4EAE3] rounded-[8px] p-2 text-center">
                    <div className="text-[10.5px] text-[#586D63]">
                      {selectedElement.kind === 'resistor' ? 'Putere P' : 'Reactanță'}
                    </div>
                    <div className="text-[13px] font-bold text-[#B45309]">
                      {selectedElement.kind === 'resistor'
                        ? `${formatNumber(meas.activePower, 2)} W`
                        : `${formatNumber(Math.abs(meas.reactance), 1)} Ω`}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-[13px] text-[#586D63] py-3 text-center">
            Selectează un element din circuit (sursă, R, L, C, aparat de măsură) pentru a-i regla parametrii.
          </div>
        )}
      </div>

      {/* Circuit Measurements Card */}
      <div className="bg-[#FFFEFA] border border-[#DCE3DC] rounded-[14px] p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-[#18332F]">Măsurători circuit</h2>
          <span
            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
              solution.isResonant
                ? 'bg-[#FEF5DF] text-[#8A5A00] border border-[#E8B85C]'
                : solution.isClosedLoop
                  ? 'bg-[#EFF6EC] text-[#103F3B]'
                  : 'bg-[#F2F5EF] text-[#586D63]'
            }`}
          >
            {solution.isResonant
              ? 'La rezonanță'
              : solution.isClosedLoop
                ? 'Circuit activ'
                : 'Circuit deschis'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="bg-[#F7F9F5] border border-[#E4EAE3] rounded-[10px] p-2.5">
            <div className="text-[11px] text-[#586D63]">Curent total (I)</div>
            <div className="text-[16px] font-bold text-[#18332F]">
              {formatNumber(solution.totalCurrent, 3)} A
            </div>
          </div>
          <div className="bg-[#F7F9F5] border border-[#E4EAE3] rounded-[10px] p-2.5">
            <div className="text-[11px] text-[#586D63]">Impedanță (Z)</div>
            <div className="text-[16px] font-bold text-[#103F3B]">
              {solution.isClosedLoop ? formatImpedance(solution.equivalentImpedance) : '∞'}
            </div>
          </div>
          <div className="bg-[#F7F9F5] border border-[#E4EAE3] rounded-[10px] p-2.5">
            <div className="text-[11px] text-[#586D63]">Defazaj (Δφ)</div>
            <div className="text-[15px] font-bold text-[#922de0]">
              {formatNumber(phaseDeg, 1)}°
            </div>
          </div>
          <div className="bg-[#F7F9F5] border border-[#E4EAE3] rounded-[10px] p-2.5">
            <div className="text-[11px] text-[#586D63]">Factor putere (cos φ)</div>
            <div className="text-[15px] font-bold text-[#00a350]">
              {formatNumber(solution.powerFactor, 2)}
            </div>
          </div>
        </div>

        <div className="space-y-1.5 pt-1 border-t border-[#E4EAE3] text-[12.5px]">
          <div className="flex justify-between">
            <span className="text-[#586D63]">Reactanță inductivă (X_L):</span>
            <span className="font-semibold text-[#18332F]">{formatNumber(solution.totalXL, 1)} Ω</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#586D63]">Reactanță capacitivă (X_C):</span>
            <span className="font-semibold text-[#18332F]">{formatNumber(solution.totalXC, 1)} Ω</span>
          </div>
          {solution.resonanceFreq !== null && (
            <div className="flex justify-between">
              <span className="text-[#586D63]">Frecvență rezonanță (f₀):</span>
              <span className="font-bold text-[#8A5A00]">
                {formatNumber(solution.resonanceFreq, 2)} Hz
              </span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-[#586D63]">Putere activă (P):</span>
            <span className="font-semibold text-[#18332F]">{formatNumber(solution.activePower, 2)} W</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#586D63]">Putere reactivă (Q):</span>
            <span className="font-semibold text-[#18332F]">{formatNumber(solution.reactivePower, 2)} var</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#586D63]">Putere aparentă (S):</span>
            <span className="font-semibold text-[#18332F]">{formatNumber(solution.apparentPower, 2)} VA</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
