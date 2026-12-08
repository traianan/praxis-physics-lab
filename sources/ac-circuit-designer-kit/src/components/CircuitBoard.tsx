import { useMemo, useRef, useState, type DragEvent, type MouseEvent as ReactMouseEvent, type PointerEvent } from 'react'
import { HelpCircle, Sparkles, Trash2 } from 'lucide-react'
import type {
  CircuitElement,
  CircuitSolution,
  ElementKind,
  OscilloscopeDevice,
  ScopeProbePort,
  ToolKind,
} from '../lib/physics'
import { OSCILLOSCOPE_ID } from '../lib/physics'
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
  language: 'ro' | 'en'
  activeTool: ToolKind
  aspect: 'realist' | 'schematic'
  running: boolean
  animPhase: number
  onSelectElement: (id: string | null) => void
  onToggleSwitch: (id: string) => void
  onPlaceElement: (kind: ElementKind, n1: string, n2: string) => void
  onUpdateElement: (id: string, patch: Partial<CircuitElement>) => void
  scope: OscilloscopeDevice | null
  pendingProbePort: ScopeProbePort | null
  onPlaceOscilloscope: (x: number, y: number) => void
  onUpdateScope: (patch: Partial<OscilloscopeDevice>) => void
  onArmProbe: (port: ScopeProbePort) => void
  onConnectProbe: (port: ScopeProbePort, node: string) => void
  onClearBoard: () => void
  onDeleteSelected: () => void
  onOpenHelp: () => void
}

type BoardDrag = {
  pointerId: number
  startClientX: number
  startClientY: number
  moved: boolean
  target:
    | { kind: 'element'; id: string; n1: string; n2: string }
    | { kind: 'wire-endpoint'; id: string; end: 'n1' | 'n2' }
    | { kind: 'scope'; x: number; y: number }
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
  if (el.kind === 'ac_source') return `${formatNumber(el.value, 0)} V | ${formatNumber(el.frequency ?? 50, 1)} Hz`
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
  language,
  activeTool,
  aspect,
  running,
  animPhase,
  onSelectElement,
  onToggleSwitch,
  onPlaceElement,
  onUpdateElement,
  scope,
  pendingProbePort,
  onPlaceOscilloscope,
  onUpdateScope,
  onArmProbe,
  onConnectProbe,
  onClearBoard,
  onDeleteSelected,
  onOpenHelp,
}: CircuitBoardProps) {
  const [pendingNode, setPendingNode] = useState<string | null>(null)
  const [hoverNode, setHoverNode] = useState<string | null>(null)
  const dragRef = useRef<BoardDrag | null>(null)
  const suppressClickRef = useRef(false)

  const isBuildTool = activeTool !== 'select'
  const hasSelectedItem = selectedId === OSCILLOSCOPE_ID ? Boolean(scope) : elements.some(element => element.id === selectedId)
  const voltmeterLeadWireIds = useMemo(() => {
    const wiresByNode = new Map<string, CircuitElement[]>()
    const circuitNodes = new Set<string>()
    const voltmeters = elements.filter(element => element.kind === 'voltmeter')
    const wires = elements.filter(element => element.kind === 'wire')
    const leadIds = new Set<string>()

    for (const element of elements) {
      if (element.kind !== 'wire' && element.kind !== 'voltmeter') {
        circuitNodes.add(element.n1)
        circuitNodes.add(element.n2)
      }
    }
    for (const wire of wires) {
      for (const node of [wire.n1, wire.n2]) {
        const attached = wiresByNode.get(node) ?? []
        attached.push(wire)
        wiresByNode.set(node, attached)
      }
    }

    for (const meter of voltmeters) {
      for (const terminal of [meter.n1, meter.n2]) {
        const visited = new Set<string>()
        const queue = [terminal]
        while (queue.length) {
          const node = queue.shift()!
          if (visited.has(node) || circuitNodes.has(node)) continue
          visited.add(node)
          for (const wire of wiresByNode.get(node) ?? []) {
            leadIds.add(wire.id)
            queue.push(wire.n1 === node ? wire.n2 : wire.n1)
          }
        }
      }
    }
    return leadIds
  }, [elements])

  const handleNodeClick = (nodeId: string) => {
    if (pendingProbePort) {
      onConnectProbe(pendingProbePort, nodeId)
      return
    }
    if (activeTool === 'oscilloscope') {
      const { x, y } = parseNode(nodeId)
      onPlaceOscilloscope(x, y)
      return
    }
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
    const tool = e.dataTransfer.getData('application/praxis-tool') as ToolKind
    if (!tool || tool === 'select') return
    const rect = e.currentTarget.getBoundingClientRect()
    const sx = ((e.clientX - rect.left) / rect.width) * 760
    const sy = ((e.clientY - rect.top) / rect.height) * 420
    if (tool === 'oscilloscope') {
      onPlaceOscilloscope(sx, sy)
      setPendingNode(null)
      return
    }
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

  const beginDrag = <T extends SVGElement,>(
    event: PointerEvent<T>,
    target: BoardDrag['target']
  ) => {
    if (activeTool !== 'select' || event.button !== 0) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      moved: false,
      target,
    }
  }

  const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    const deltaPxX = event.clientX - drag.startClientX
    const deltaPxY = event.clientY - drag.startClientY
    if (!drag.moved && Math.hypot(deltaPxX, deltaPxY) < 6) return
    drag.moved = true
    suppressClickRef.current = true

    if (drag.target.kind === 'element') {
      const start = parseNode(drag.target.n1)
      const end = parseNode(drag.target.n2)
      const rawDx = Math.round((deltaPxX * 760) / rect.width / STEP_X)
      const rawDy = Math.round((deltaPxY * 420) / rect.height / STEP_Y)
      const dx = Math.max(-Math.min(start.gx, end.gx), Math.min(COLS - 1 - Math.max(start.gx, end.gx), rawDx))
      const dy = Math.max(-Math.min(start.gy, end.gy), Math.min(ROWS - 1 - Math.max(start.gy, end.gy), rawDy))
      onUpdateElement(drag.target.id, {
        n1: `${start.gx + dx},${start.gy + dy}`,
        n2: `${end.gx + dx},${end.gy + dy}`,
      })
      onSelectElement(drag.target.id)
      return
    }

    if (drag.target.kind === 'wire-endpoint') {
      const x = ((event.clientX - rect.left) / rect.width) * 760
      const y = ((event.clientY - rect.top) / rect.height) * 420
      const gx = Math.max(0, Math.min(COLS - 1, Math.round((x - PAD_X) / STEP_X)))
      const gy = Math.max(0, Math.min(ROWS - 1, Math.round((y - PAD_Y) / STEP_Y)))
      onUpdateElement(drag.target.id, { [drag.target.end]: `${gx},${gy}` })
      onSelectElement(drag.target.id)
      return
    }

    const dx = (deltaPxX * 760) / rect.width
    const dy = (deltaPxY * 420) / rect.height
    onUpdateScope({
      x: Math.max(68, Math.min(692, drag.target.x + dx)),
      y: Math.max(46, Math.min(374, drag.target.y + dy)),
    })
    onSelectElement(OSCILLOSCOPE_ID)
  }

  const finishDrag = (event: PointerEvent<SVGSVGElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return
    if (dragRef.current.moved) {
      suppressClickRef.current = true
      window.setTimeout(() => {
        suppressClickRef.current = false
      }, 0)
    }
    dragRef.current = null
  }

  const handleBoardClick = (event: ReactMouseEvent<SVGSVGElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    if (event.target !== event.currentTarget) return
    if (activeTool === 'oscilloscope') {
      const rect = event.currentTarget.getBoundingClientRect()
      onPlaceOscilloscope(((event.clientX - rect.left) / rect.width) * 760, ((event.clientY - rect.top) / rect.height) * 420)
      return
    }
    if (!isBuildTool && !pendingProbePort) onSelectElement(null)
  }

  const hintText = pendingProbePort
    ? 'Conectează sonda selectată: apasă nodul circuitului pe care vrei să-l măsori.'
    : activeTool === 'oscilloscope'
      ? 'Plasare osciloscop: trage instrumentul pe tablă sau apasă un nod. Apoi selectează bornele CH1/CH2 din Inspector.'
      : isBuildTool
    ? pendingNode
      ? `Selectează al doilea nod pentru a conecta: ${activeTool.replace('_', ' ')} (click pe același nod pentru anulare).`
      : `Mod Construire: apasă două noduri de pe tablă sau trage un element din Trusa de scule.`
    : 'Mod Selectare: trage o piesă pentru a o muta; selecteaz-o pentru reglaje și rotire. Trage capătul albastru al unui fir ca să-i schimbi lungimea.'

  return (
    <div className="bg-[#FFFEFA] border border-[#DCE3DC] rounded-[14px] p-4 shadow-sm flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <div className="flex h-10 min-w-0 items-center justify-between gap-2">
          <p className="line-clamp-2 h-10 min-w-0 flex-1 overflow-hidden text-[13px] leading-5 text-[#586D63]">
            {hintText}
          </p>
          {solution.isResonant ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#E8B85C] bg-[#FEF5DF] px-2 py-1 text-[11px] font-semibold text-[#8A5A00]">
              <Sparkles className="h-3.5 w-3.5 text-[#D4941A]" />
              f₀ ≈ {formatNumber(solution.resonanceFreq ?? 0, 1)} Hz
            </span>
          ) : (
            <span aria-hidden="true" className="hidden sm:block sm:w-[118px]" />
          )}
        </div>
        <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:min-h-11 sm:justify-end">
          <button
            type="button"
            onClick={() => {
              if (hasSelectedItem) sound.playRemove()
              setPendingNode(null)
              onDeleteSelected()
            }}
            className={`inline-flex min-h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] border px-2 text-[12px] font-semibold sm:w-auto sm:px-3 ${
              hasSelectedItem
                ? 'border-[#E4C9C6] bg-[#FFFEFA] text-[#9F2D25] hover:bg-[#FEF3F2]'
                : 'border-[#DCE3DC] bg-[#FFFEFA] text-[#586D63] hover:bg-[#F2F5EF]'
            }`}
            title={hasSelectedItem
              ? (language === 'en' ? 'Delete selected component' : 'Șterge elementul selectat')
              : (language === 'en' ? 'Switch to Select, then tap a component to delete it' : 'Activează Selectează, apoi atinge elementul de șters')}
            aria-label={hasSelectedItem
              ? (language === 'en' ? 'Delete selected component' : 'Șterge elementul selectat')
              : (language === 'en' ? 'Select a component to delete' : 'Selectează un element pentru ștergere')}
          >
            <Trash2 className="h-4 w-4" />
            <span>{hasSelectedItem ? (language === 'en' ? 'Delete' : 'Șterge') : (language === 'en' ? 'Select' : 'Selectează')}</span>
          </button>
          <button
            type="button"
            onClick={onOpenHelp}
            className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] border border-[#DCE3DC] bg-[#FFFEFA] px-2 text-[12px] font-semibold text-[#18332F] hover:bg-[#F2F5EF] sm:w-auto sm:px-3"
            title={language === 'en' ? 'Open the interactive kit guide' : 'Deschide ghidul interactiv'}
            aria-label={language === 'en' ? 'Help for the AC circuit kit' : 'Ajutor pentru trusa de circuite AC'}
          >
            <HelpCircle className="h-4 w-4" />
            <span>{language === 'en' ? 'Help' : 'Ajutor'}</span>
          </button>
          {elements.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                sound.playRemove()
                setPendingNode(null)
                onClearBoard()
              }}
              className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] border border-[#E4EAE3] bg-[#FFFEFA] px-2 text-[12px] font-medium text-[#586D63] hover:bg-[#FEF3F2] hover:text-[#B42318] sm:w-auto sm:px-3"
              title={language === 'en' ? 'Clear the board' : 'Golește tabla'}
            >
              <Trash2 className="h-4 w-4" />
              {language === 'en' ? 'Clear' : 'Golește'}
            </button>
          ) : (
            <span aria-hidden="true" className="min-h-11" />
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
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onClick={handleBoardClick}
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
                  {(isBuildTool || pendingProbePort) && (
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
              (el.kind === 'wire'
                ? !voltmeterLeadWireIds.has(el.id) && solution.totalCurrent > 1e-4
                : branchI > 1e-4)

            const amp = el.kind === 'wire' ? solution.totalCurrent : branchI
            const oscOffset = showCurrent
              ? Math.sin(animPhase - branchPhase) * Math.min(14, 4 + amp * 28)
              : 0

            return (
              <g
                key={el.id}
                className="cursor-pointer group"
                style={{ touchAction: activeTool === 'select' ? 'none' : undefined }}
                onPointerDown={event => beginDrag(event, { kind: 'element', id: el.id, n1: el.n1, n2: el.n2 })}
                onClick={e => {
                  if (suppressClickRef.current) {
                    suppressClickRef.current = false
                    return
                  }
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
                        {el.label} | {elementSubtitle(el)}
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
                          U = {formatNumber(meas.voltageRms, 2)} V | I = {formatNumber(meas.currentRms, 2)} A
                        </text>
                      )}
                    </g>
                  )
                })()}

                {isSelected && el.kind === 'wire' && ([
                  { end: 'n1' as const, point: p1 },
                  { end: 'n2' as const, point: p2 },
                ].map(({ end, point }) => (
                  <g key={end}>
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r="22"
                      fill="transparent"
                      className="cursor-grab active:cursor-grabbing"
                      style={{ touchAction: 'none' }}
                      onPointerDown={event => {
                        event.stopPropagation()
                        beginDrag(event, { kind: 'wire-endpoint', id: el.id, end })
                      }}
                      onClick={event => event.stopPropagation()}
                    />
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r="7"
                      fill="#FFFEFA"
                      stroke="#0066ff"
                      strokeWidth="3"
                      pointerEvents="none"
                    />
                  </g>
                )))}
              </g>
            )
          })}

          {/* Keep build/probe node hit targets above component terminals and their transparent hit strokes. */}
          {(isBuildTool || pendingProbePort) && Array.from({ length: ROWS * COLS }, (_, index) => {
            const gx = index % COLS
            const gy = Math.floor(index / COLS)
            const id = `${gx},${gy}`
            return (
              <circle
                key={`node-hit-${id}`}
                cx={PAD_X + gx * STEP_X}
                cy={PAD_Y + gy * STEP_Y}
                r={24}
                fill="transparent"
                pointerEvents="all"
                className="cursor-pointer"
                style={{ touchAction: 'none' }}
                onMouseEnter={() => setHoverNode(id)}
                onMouseLeave={() => setHoverNode(null)}
                onClick={event => {
                  event.stopPropagation()
                  handleNodeClick(id)
                }}
              />
            )
          })}

          {scope && ([
            { port: 'ch1Positive' as const, label: 'CH1 +', color: '#4DA3FF', offsetX: -48 },
            { port: 'ch1Negative' as const, label: 'CH1 −', color: '#4DA3FF', offsetX: -16 },
            { port: 'ch2Positive' as const, label: 'CH2 +', color: '#FF5A5A', offsetX: 16 },
            { port: 'ch2Negative' as const, label: 'CH2 −', color: '#FF5A5A', offsetX: 48 },
          ].map(({ port, color, offsetX }) => {
            const node = scope[port]
            if (!node) return null
            const point = parseNode(node)
            const radians = (scope.rotation * Math.PI) / 180
            const portX = scope.x + offsetX * Math.cos(radians) - 25 * Math.sin(radians)
            const portY = scope.y + offsetX * Math.sin(radians) + 25 * Math.cos(radians)
            return (
              <line
                key={`${port}-lead`}
                x1={portX}
                y1={portY}
                x2={point.x}
                y2={point.y}
                stroke={color}
                strokeWidth="2.5"
                strokeDasharray="5 4"
                opacity="0.85"
                pointerEvents="none"
              />
            )
          }))}

          {scope && (
            <g
              className="cursor-grab active:cursor-grabbing"
              style={{ touchAction: 'none' }}
              onPointerDown={event => beginDrag(event, { kind: 'scope', x: scope.x, y: scope.y })}
              onClick={event => {
                if (suppressClickRef.current) {
                  suppressClickRef.current = false
                  return
                }
                event.stopPropagation()
                onSelectElement(OSCILLOSCOPE_ID)
              }}
            >
              <title>Osciloscop dual-canal. Trage pentru a-l muta; selectează bornele pentru a conecta sondele.</title>
              <g transform={`translate(${scope.x} ${scope.y}) rotate(${scope.rotation})`}>
                <rect
                  x="-72"
                  y="-50"
                  width="144"
                  height="88"
                  rx="10"
                  fill="#0F2421"
                  stroke={selectedId === OSCILLOSCOPE_ID ? '#C5E8A5' : '#2F625A'}
                  strokeWidth={selectedId === OSCILLOSCOPE_ID ? 3 : 2}
                />
                <text x="0" y="-31" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFEFA" pointerEvents="none">
                  OSCILOSCOP
                </text>
                <text x="-34" y="-10" textAnchor="middle" fontSize="10" fontWeight="700" fill="#4DA3FF" pointerEvents="none">
                  CH1 · u(t)
                </text>
                <text x="36" y="-10" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FF5A5A" pointerEvents="none">
                  CH2 · u(t)
                </text>
                {([
                  { port: 'ch1Positive' as const, label: 'CH1 +', color: '#4DA3FF', offsetX: -48 },
                  { port: 'ch1Negative' as const, label: 'CH1 −', color: '#4DA3FF', offsetX: -16 },
                  { port: 'ch2Positive' as const, label: 'CH2 +', color: '#FF5A5A', offsetX: 16 },
                  { port: 'ch2Negative' as const, label: 'CH2 −', color: '#FF5A5A', offsetX: 48 },
                ]).map(({ port, label, color, offsetX }) => (
                  <g key={port}>
                    <circle
                      cx={offsetX}
                      cy="25"
                      r="14"
                      fill="transparent"
                      className="cursor-crosshair"
                      onPointerDown={event => event.stopPropagation()}
                      onClick={event => {
                        event.stopPropagation()
                        onArmProbe(port)
                      }}
                    />
                    <circle
                      cx={offsetX}
                      cy="25"
                      r="5.5"
                      fill={scope[port] ? color : '#FFFEFA'}
                      stroke={color}
                      strokeWidth="2"
                      pointerEvents="none"
                    />
                    <text
                      x={offsetX}
                      y="48"
                      textAnchor="middle"
                      fontSize="7.5"
                      fontWeight="700"
                      fill={color}
                      pointerEvents="none"
                    >
                      {label}
                    </text>
                  </g>
                ))}
              </g>
            </g>
          )}
        </svg>
      </div>
    </div>
  )
}
