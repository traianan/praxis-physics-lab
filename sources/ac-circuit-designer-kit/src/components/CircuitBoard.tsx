import { useState, type DragEvent } from 'react'
import { Sparkles, Trash2 } from 'lucide-react'
import type {
  CircuitElement,
  CircuitSolution,
  ElementKind,
  ToolKind,
} from '../lib/physics'
import {
  formatCapacitance,
  formatInductance,
  formatNumber,
} from '../lib/physics'
import { sound } from '../lib/audio'

interface CircuitBoardProps {
  elements: CircuitElement[]
  solution: CircuitSolution
  selectedId: string | null
  activeTool: ToolKind
  aspect: 'realist' | 'schematic'
  running: boolean
  animPhase: number
  onSelectElement: (id: string | null) => void
  onToggleSwitch: (id: string) => void
  onPlaceElement: (kind: ElementKind, n1: string, n2: string) => void
  onClearBoard: () => void
}

const COLS = 9
const ROWS = 5
const PAD_X = 60
const PAD_Y = 55
const STEP_X = 80
const STEP_Y = 78

function parseNode(n: string): { gx: number; gy: number; x: number; y: number } {
  const [gx, gy] = n.split(',').map(Number)
  return { gx, gy, x: PAD_X + gx * STEP_X, y: PAD_Y + gy * STEP_Y }
}

function elementSubtitle(el: CircuitElement): string {
  if (el.kind === 'ac_source') return `${formatNumber(el.value, 0)} V · ${formatNumber(el.frequency ?? 50, 1)} Hz`
  if (el.kind === 'resistor') return `${formatNumber(el.value, 0)} Ω`
  if (el.kind === 'inductor') return formatInductance(el.value)
  if (el.kind === 'capacitor') return formatCapacitance(el.value)
  if (el.kind === 'switch') return el.closed !== false ? 'Închis' : 'Deschis'
  return ''
}

export function CircuitBoard({
  elements,
  solution,
  selectedId,
  activeTool,
  aspect,
  running,
  animPhase,
  onSelectElement,
  onToggleSwitch,
  onPlaceElement,
  onClearBoard,
}: CircuitBoardProps) {
  const [pendingNode, setPendingNode] = useState<string | null>(null)
  const [hoverNode, setHoverNode] = useState<string | null>(null)

  const isBuildTool = activeTool !== 'select' && activeTool !== 'oscilloscope'

  const handleNodeClick = (nodeId: string) => {
    if (!isBuildTool) return
    if (!pendingNode) {
      sound.playSelect()
      setPendingNode(nodeId)
      return
    }
    if (pendingNode === nodeId) {
      setPendingNode(null)
      return
    }
    onPlaceElement(activeTool as ElementKind, pendingNode, nodeId)
    setPendingNode(null)
  }

  const handleDrop = (e: DragEvent<SVGSVGElement>) => {
    e.preventDefault()
    const tool = e.dataTransfer.getData('application/praxis-tool') as ElementKind
    if (!tool) return
    const rect = e.currentTarget.getBoundingClientRect()
    const sx = ((e.clientX - rect.left) / rect.width) * 760
    const sy = ((e.clientY - rect.top) / rect.height) * 420
    const gx = Math.max(0, Math.min(COLS - 1, Math.round((sx - PAD_X) / STEP_X)))
    const gy = Math.max(0, Math.min(ROWS - 1, Math.round((sy - PAD_Y) / STEP_Y)))

    // Snap to nearest horizontal or vertical 1-cell segment
    const dx = Math.abs(sx - (PAD_X + gx * STEP_X))
    const dy = Math.abs(sy - (PAD_Y + gy * STEP_Y))
    const n1 = `${gx},${gy}`
    let n2 = `${Math.min(COLS - 1, gx + 1)},${gy}`
    if (dy > dx || gx === COLS - 1) {
      const ny = gy < ROWS - 1 ? gy + 1 : gy - 1
      n2 = `${gx},${ny}`
    }
    if (n1 !== n2) {
      onPlaceElement(tool, n1, n2)
      setPendingNode(null)
    }
  }

  const hintText = isBuildTool
    ? pendingNode
      ? `Selectează al doilea nod pentru a conecta: ${activeTool.replace('_', ' ')} (click pe același nod pentru anulare).`
      : `Mod Construire: apasă două noduri de pe tablă sau trage un element din Trusa de scule.`
    : 'Mod Selectare: apasă pe un element pentru a-i modifica valoarea în Inspector sau pe întrerupător pentru a-l comuta.'

  return (
    <div className="bg-[#FFFEFA] border border-[#DCE3DC] rounded-[14px] p-4 shadow-sm flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] text-[#586D63] leading-snug">{hintText}</p>
        <div className="flex items-center gap-2">
          {solution.isResonant && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-semibold bg-[#FEF5DF] text-[#8A5A00] border border-[#E8B85C] animate-pulse">
              <Sparkles className="w-3.5 h-3.5 text-[#D4941A]" />
              Rezonanță atinsă (f ≈ {formatNumber(solution.resonanceFreq ?? 0, 1)} Hz)
            </span>
          )}
          {elements.length > 0 && (
            <button
              type="button"
              onClick={() => {
                sound.playRemove()
                setPendingNode(null)
                onClearBoard()
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[12px] font-medium text-[#586D63] hover:text-[#B42318] hover:bg-[#FEF3F2] border border-[#E4EAE3] transition-colors"
              title="Golește tabla"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Golește
            </button>
          )}
        </div>
      </div>

      <div
        className={`relative rounded-[12px] border overflow-x-auto overflow-y-hidden transition-colors ${
          solution.isResonant
            ? 'border-[#E8B85C] bg-[#FFFCF5] shadow-[0_0_0_2px_rgba(232,184,92,0.18)]'
            : 'border-[#E4EAE3] bg-[#FDFDF9]'
        }`}
      >
        <svg
          viewBox="0 0 760 420"
          className="block h-auto min-w-[760px] w-full select-none touch-pan-x"
          onDragOver={e => e.preventDefault()}
          onDrop={handleDrop}
          onClick={e => {
            if (e.target === e.currentTarget && !isBuildTool) {
              onSelectElement(null)
            }
          }}
        >
          {/* Subtle grid dots */}
          {Array.from({ length: ROWS }, (_, gy) =>
            Array.from({ length: COLS }, (_, gx) => {
              const id = `${gx},${gy}`
              const cx = PAD_X + gx * STEP_X
              const cy = PAD_Y + gy * STEP_Y
              const isPending = pendingNode === id
              const isHover = hoverNode === id
              return (
                <g key={id}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isPending ? 7 : isBuildTool && isHover ? 6 : 2.3}
                    fill={
                      isPending
                        ? '#103F3B'
                        : isBuildTool && isHover
                          ? '#00a350'
                          : '#CBD5CE'
                    }
                    className={isBuildTool ? 'cursor-pointer transition-all' : ''}
                  />
                  {isBuildTool && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={24}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoverNode(id)}
                      onMouseLeave={() => setHoverNode(null)}
                      onClick={() => handleNodeClick(id)}
                    />
                  )}
                </g>
              )
            })
          )}

          {/* Pending wire preview */}
          {isBuildTool && pendingNode && hoverNode && pendingNode !== hoverNode && (() => {
            const p1 = parseNode(pendingNode)
            const p2 = parseNode(hoverNode)
            return (
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="#103F3B"
                strokeWidth="2.5"
                strokeDasharray="6 4"
                opacity="0.6"
              />
            )
          })()}

          {/* Empty state prompt */}
          {elements.length === 0 && (
            <g transform="translate(380 210)">
              <rect
                x="-190"
                y="-44"
                width="380"
                height="88"
                rx="12"
                fill="#FFFEFA"
                stroke="#DCE3DC"
                strokeDasharray="5 4"
              />
              <text
                y="-8"
                textAnchor="middle"
                fill="#18332F"
                fontSize="14"
                fontWeight="600"
              >
                Tabla de lucru este goală
              </text>
              <text y="16" textAnchor="middle" fill="#586D63" fontSize="12.5">
                Alege o unealtă din Trusa de scule sau selectează un circuit model
              </text>
            </g>
          )}

          {/* Render circuit elements */}
          {elements.map(el => {
            const p1 = parseNode(el.n1)
            const p2 = parseNode(el.n2)
            const mx = (p1.x + p2.x) / 2
            const my = (p1.y + p2.y) / 2
            const dx = p2.x - p1.x
            const dy = p2.y - p1.y
            const len = Math.hypot(dx, dy)
            const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI
            const isSelected = selectedId === el.id
            const meas = solution.measurements[el.id]
            const branchI = meas?.currentRms ?? 0
            const branchPhase = meas?.currentPhase ?? 0

            // Sinusoidal AC charge dot animation along conducting elements
            const showCurrent =
              running &&
              solution.isClosedLoop &&
              el.kind !== 'voltmeter' &&
              !(el.kind === 'switch' && el.closed === false) &&
              (el.kind === 'wire' ? solution.totalCurrent > 1e-4 : branchI > 1e-4)

            const amp = el.kind === 'wire' ? solution.totalCurrent : branchI
            const oscOffset = showCurrent
              ? Math.sin(animPhase - branchPhase) * Math.min(14, 4 + amp * 28)
              : 0

            return (
              <g
                key={el.id}
                className="cursor-pointer group"
                onClick={e => {
                  if (isBuildTool) return
                  e.stopPropagation()
                  if (el.kind === 'switch') {
                    sound.playSwitch(el.closed === false)
                    onToggleSwitch(el.id)
                  } else {
                    sound.playSelect()
                  }
                  onSelectElement(el.id)
                }}
              >
                {/* Invisible wider hit area */}
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="transparent"
                  strokeWidth="28"
                />

                {/* Selection halo */}
                {isSelected && (
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#C5E8A5"
                    strokeWidth="14"
                    strokeLinecap="round"
                    opacity="0.7"
                  />
                )}

                {/* Base wire connecting terminals */}
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={
                    el.kind === 'voltmeter'
                      ? '#0066ff'
                      : isSelected
                        ? '#103F3B'
                        : '#2C473E'
                  }
                  strokeWidth={el.kind === 'wire' ? 3 : 2.5}
                  strokeDasharray={el.kind === 'voltmeter' ? '4 3' : undefined}
                />

                {/* Animated AC charge carriers */}
                {showCurrent && len > 20 && (
                  <g transform={`translate(${mx} ${my}) rotate(${angleDeg})`}>
                    {[-len * 0.28, 0, len * 0.28].map((baseX, idx) => {
                      const cx = baseX + oscOffset
                      if (Math.abs(cx) > len * 0.44) return null
                      return (
                        <circle
                          key={idx}
                          cx={cx}
                          cy={0}
                          r={3}
                          fill={solution.isResonant ? '#E8B85C' : '#00a350'}
                          opacity="0.9"
                        />
                      )
                    })}
                  </g>
                )}

                {/* Terminal solder dots */}
                <circle cx={p1.x} cy={p1.y} r="4" fill="#103F3B" />
                <circle cx={p2.x} cy={p2.y} r="4" fill="#103F3B" />

                {/* Component body */}
                {el.kind === 'ac_source' && (
                  <g transform={`translate(${mx} ${my})`}>
                    <circle
                      r="25"
                      fill="#FFFEFA"
                      stroke={isSelected ? '#103F3B' : '#2C473E'}
                      strokeWidth="2.5"
                    />
                    <path
                      d="M-14 0 C-9 -13, -3 -13, 0 0 C3 13, 9 13, 14 0"
                      fill="none"
                      stroke="#0066ff"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <text
                      x="-34"
                      y="-4"
                      textAnchor="end"
                      fontSize="11.5"
                      fontWeight="700"
                      fill="#18332F"
                    >
                      {el.label}
                    </text>
                    <text
                      x="-34"
                      y="11"
                      textAnchor="end"
                      fontSize="11"
                      fill="#586D63"
                    >
                      {elementSubtitle(el)}
                    </text>
                  </g>
                )}

                {el.kind === 'resistor' && (
                  <g transform={`translate(${mx} ${my}) rotate(${angleDeg})`}>
                    {aspect === 'realist' ? (
                      <>
                        <rect
                          x="-28"
                          y="-10"
                          width="56"
                          height="20"
                          rx="5"
                          fill="#F3E5C8"
                          stroke="#8B6F47"
                          strokeWidth="2"
                        />
                        <line x1="-17" y1="-9" x2="-17" y2="9" stroke="#C0392B" strokeWidth="3.5" />
                        <line x1="-7" y1="-9" x2="-7" y2="9" stroke="#2C3E50" strokeWidth="3.5" />
                        <line x1="4" y1="-9" x2="4" y2="9" stroke="#27AE60" strokeWidth="3.5" />
                        <line x1="17" y1="-9" x2="17" y2="9" stroke="#D4AF37" strokeWidth="3" />
                      </>
                    ) : (
                      <rect
                        x="-26"
                        y="-9"
                        width="52"
                        height="18"
                        fill="#FFFEFA"
                        stroke="#18332F"
                        strokeWidth="2.2"
                      />
                    )}
                  </g>
                )}

                {el.kind === 'inductor' && (
                  <g transform={`translate(${mx} ${my}) rotate(${angleDeg})`}>
                    <rect x="-32" y="-12" width="64" height="24" fill="#FDFDF9" />
                    <path
                      d="M-30 0 C-30 -16, -15 -16, -15 0 C-15 -16, 0 -16, 0 0 C0 -16, 15 -16, 15 0 C15 -16, 30 -16, 30 0"
                      fill="none"
                      stroke={aspect === 'realist' ? '#B45309' : '#18332F'}
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                    {aspect === 'realist' && (
                      <line
                        x1="-26"
                        y1="-14"
                        x2="26"
                        y2="-14"
                        stroke="#64748B"
                        strokeWidth="2"
                      />
                    )}
                  </g>
                )}

                {el.kind === 'capacitor' && (
                  <g transform={`translate(${mx} ${my}) rotate(${angleDeg})`}>
                    <rect x="-12" y="-18" width="24" height="36" fill="#FDFDF9" />
                    <line
                      x1="-6"
                      y1="-17"
                      x2="-6"
                      y2="17"
                      stroke={aspect === 'realist' ? '#00a2be' : '#18332F'}
                      strokeWidth="3.2"
                    />
                    <line
                      x1="6"
                      y1="-17"
                      x2="6"
                      y2="17"
                      stroke={aspect === 'realist' ? '#00a2be' : '#18332F'}
                      strokeWidth="3.2"
                    />
                  </g>
                )}

                {el.kind === 'switch' && (
                  <g transform={`translate(${mx} ${my}) rotate(${angleDeg})`}>
                    <rect x="-20" y="-14" width="40" height="28" fill="#FDFDF9" />
                    <circle cx="-16" cy="0" r="3.5" fill="#103F3B" />
                    <circle cx="16" cy="0" r="3.5" fill="#103F3B" />
                    <line
                      x1="-16"
                      y1="0"
                      x2="15"
                      y2={el.closed !== false ? 0 : -16}
                      stroke="#103F3B"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </g>
                )}

                {el.kind === 'ammeter' && (
                  <g transform={`translate(${mx} ${my})`}>
                    <circle
                      r="18"
                      fill="#103F3B"
                      stroke="#FFFEFA"
                      strokeWidth="2"
                    />
                    <text
                      y="4"
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="700"
                      fill="#C5E8A5"
                    >
                      A
                    </text>
                    <rect
                      x="-32"
                      y="-38"
                      width="64"
                      height="18"
                      rx="5"
                      fill="#18332F"
                    />
                    <text
                      y="-25.5"
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="600"
                      fill="#FFFEFA"
                    >
                      {formatNumber(meas?.currentRms ?? 0, 2)} A
                    </text>
                  </g>
                )}

                {el.kind === 'voltmeter' && (
                  <g transform={`translate(${mx} ${my})`}>
                    <circle
                      r="18"
                      fill="#0066ff"
                      stroke="#FFFEFA"
                      strokeWidth="2"
                    />
                    <text
                      y="4"
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="700"
                      fill="#FFFEFA"
                    >
                      V
                    </text>
                    <rect
                      x="-32"
                      y="22"
                      width="64"
                      height="18"
                      rx="5"
                      fill="#18332F"
                    />
                    <text
                      y="34.5"
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="600"
                      fill="#FFFEFA"
                    >
                      {formatNumber(meas?.voltageRms ?? 0, 2)} V
                    </text>
                  </g>
                )}

                {/* Component label & value badge for R, L, C, K */}
                {(el.kind === 'resistor' ||
                  el.kind === 'inductor' ||
                  el.kind === 'capacitor' ||
                  el.kind === 'switch') && (() => {
                  const isVertical = Math.abs(dy) > Math.abs(dx)
                  const lx = isVertical ? mx + 22 : mx
                  const ly = isVertical ? my - 4 : my - 22
                  const anchor = isVertical ? 'start' : 'middle'
                  return (
                    <g>
                      <text
                        x={lx}
                        y={ly}
                        textAnchor={anchor}
                        fontSize="11.5"
                        fontWeight="700"
                        fill="#18332F"
                      >
                        {el.label} · {elementSubtitle(el)}
                      </text>
                      {el.kind !== 'switch' && meas && solution.isClosedLoop && (
                        <text
                          x={lx}
                          y={ly + 13}
                          textAnchor={anchor}
                          fontSize="10.5"
                          fontWeight="600"
                          fill="#0066ff"
                        >
                          U = {formatNumber(meas.voltageRms, 2)} V · I = {formatNumber(meas.currentRms, 2)} A
                        </text>
                      )}
                    </g>
                  )
                })()}
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}
