import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  Award,
  BookOpen,
  CheckSquare,
  ChevronUp,
  Eye,
  FlaskConical,
  HelpCircle,
  LineChart,
  Maximize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import {
  solveCircuitMNA,
  type CircuitElement,
  type ElementKind,
  type OscilloscopeDevice,
  type ScopeProbePort,
  type PresetId,
  type ToolKind,
} from '../lib/physics'
import { OSCILLOSCOPE_ID } from '../lib/physics'
import { PRESETS } from '../lib/presets'
import { sound } from '../lib/audio'
import { Toolbox } from '../components/Toolbox'
import { CircuitBoard } from '../components/CircuitBoard'
import { InspectorPanel } from '../components/InspectorPanel'
import {
  FrequencyResponseChart,
  OscilloscopePanel,
  PhasorDiagram,
  ReactanceChart,
} from '../components/ACCharts'
import {
  ExercisesSection,
  QuizSection,
  SolvedProblemsSection,
  TheorySection,
} from '../components/LearningSections'

type MainTab = 'lab' | 'theory' | 'charts' | 'exercises' | 'problems' | 'quiz'

const DEFAULT_VALUES: Record<ElementKind, { label: string; value: number; frequency?: number }> = {
  wire: { label: 'Fir', value: 0 },
  ac_source: { label: 'Sursă AC', value: 12, frequency: 50 },
  resistor: { label: 'R', value: 50 },
  inductor: { label: 'L', value: 0.1 },
  capacitor: { label: 'C', value: 100e-6 },
  switch: { label: 'K', value: 0 },
  ammeter: { label: 'A', value: 0 },
  voltmeter: { label: 'V', value: 0 },
}

const GRID_COLS = 9
const GRID_ROWS = 5
function nodeCoordinates(node: string) {
  const [gx, gy] = node.split(',').map(Number)
  return { gx, gy }
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<MainTab>('lab')
  const [language, setLanguage] = useState<'ro' | 'en'>('ro')
  const [activePreset, setActivePreset] = useState<PresetId>('rlc-series')
  const [elements, setElements] = useState<CircuitElement[]>(() =>
    PRESETS[0].elements.map(e => ({ ...e }))
  )
  const [selectedId, setSelectedId] = useState<string | null>('s1')
  const [scope, setScope] = useState<OscilloscopeDevice | null>(null)
  const [pendingProbePort, setPendingProbePort] = useState<ScopeProbePort | null>(null)
  const [activeTool, setActiveTool] = useState<ToolKind>('select')
  const [aspect, setAspect] = useState<'realist' | 'schematic'>('realist')
  const [running, setRunning] = useState(true)
  const [soundEnabled, setSoundEnabled] = useState(false)
  const [boardMode, setBoardMode] = useState(false)
  const [embeddedMode] = useState(() => window.self !== window.top)
  const [headerHidden, setHeaderHidden] = useState(embeddedMode)
  const [showGuide, setShowGuide] = useState(false)
  const [animPhase, setAnimPhase] = useState(0)

  useEffect(() => {
    const sync = (event: Event) => {
      const next = (event as CustomEvent<{ lang?: string }>).detail?.lang
      if (next === 'ro' || next === 'en') setLanguage(next)
    }
    const message = (event: MessageEvent) => {
      if (event.origin !== location.origin || event.data?.type !== 'praxis-kit-state') return
      setLanguage(event.data.lang === 'en' ? 'en' : 'ro')
      setBoardMode(Boolean(event.data.boardMode))
      setSoundEnabled(Boolean(event.data.soundEnabled))
    }
    const board = (event: Event) => setBoardMode(Boolean((event as CustomEvent<{ enabled: boolean }>).detail?.enabled))
    const audio = (event: Event) => setSoundEnabled(Boolean((event as CustomEvent<{ enabled: boolean }>).detail?.enabled))
    window.addEventListener('praxis-kit-language-change', sync)
    window.addEventListener('message', message)
    window.addEventListener('praxis-board-mode', board)
    window.addEventListener('praxis-sound-state', audio)
    return () => {
      window.removeEventListener('praxis-kit-language-change', sync)
      window.removeEventListener('message', message)
      window.removeEventListener('praxis-board-mode', board)
      window.removeEventListener('praxis-sound-state', audio)
    }
  }, [])

  useEffect(() => {
    sound.enabled = soundEnabled
  }, [soundEnabled])

  useEffect(() => {
    if (!showGuide) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowGuide(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [showGuide])

  const oscRef = useRef<HTMLDivElement | null>(null)
  const wasResonantRef = useRef(false)

  // Solve AC circuit in real time
  const solution = useMemo(() => solveCircuitMNA(elements), [elements])

  // Play pleasant harmonic chime when entering resonance
  useEffect(() => {
    if (solution.isResonant && !wasResonantRef.current) {
      sound.playResonance()
    }
    wasResonantRef.current = solution.isResonant
  }, [solution.isResonant])

  // Smooth animation loop for AC current carriers, oscilloscope & phasors
  useEffect(() => {
    if (!running) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const visualSpeed = 1.6 + Math.min(3.5, solution.frequency / 45)
      setAnimPhase(p => (p + dt * visualSpeed) % (Math.PI * 200))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [running, solution.frequency])

  const loadPreset = (id: PresetId) => {
    const preset = PRESETS.find(p => p.id === id)
    if (!preset) return
    sound.playPlace()
    setActivePreset(id)
    const cloned = preset.elements.map(e => ({ ...e }))
    setElements(cloned)
    setSelectedId(cloned[0]?.id ?? null)
    setActiveTool('select')
    setActiveTab('lab')
  }

  const handleUpdateElement = (id: string, patch: Partial<CircuitElement>) => {
    setElements(prev => prev.map(el => (el.id === id ? { ...el, ...patch } : el)))
  }

  const handleUpdateScope = (patch: Partial<OscilloscopeDevice>) => {
    setScope(previous => (previous ? { ...previous, ...patch } : previous))
  }

  const handlePlaceScope = (x: number, y: number) => {
    if (scope) {
      setSelectedId(OSCILLOSCOPE_ID)
      setActiveTool('select')
      return
    }
    setScope({
      x: Math.max(70, Math.min(690, x)),
      y: Math.max(55, Math.min(365, y)),
      rotation: 0,
      ch1Positive: null,
      ch1Negative: null,
      ch2Positive: null,
      ch2Negative: null,
    })
    setSelectedId(OSCILLOSCOPE_ID)
    setActiveTool('select')
    setPendingProbePort(null)
  }

  const handleArmProbe = (port: ScopeProbePort) => {
    setSelectedId(OSCILLOSCOPE_ID)
    setActiveTool('select')
    setPendingProbePort(previous => (previous === port ? null : port))
  }

  const handleConnectProbe = (port: ScopeProbePort, node: string) => {
    setScope(previous => (previous ? { ...previous, [port]: node } : previous))
    setPendingProbePort(null)
  }

  const handleRotateElement = (id: string, degrees: 90 | 180) => {
    const element = elements.find(item => item.id === id)
    if (!element || element.kind === 'wire') return
    if (degrees === 180) {
      handleUpdateElement(id, { n1: element.n2, n2: element.n1 })
      return
    }

    const start = nodeCoordinates(element.n1)
    const end = nodeCoordinates(element.n2)
    const centerX = (start.gx + end.gx) / 2
    const centerY = (start.gy + end.gy) / 2
    const rotatedDx = -(end.gy - start.gy)
    const rotatedDy = end.gx - start.gx
    let firstX = Math.round(centerX - rotatedDx / 2)
    let firstY = Math.round(centerY - rotatedDy / 2)
    let secondX = Math.round(centerX + rotatedDx / 2)
    let secondY = Math.round(centerY + rotatedDy / 2)
    const shiftX = firstX < 0 || secondX < 0 ? 1 : firstX >= GRID_COLS || secondX >= GRID_COLS ? -1 : 0
    const shiftY = firstY < 0 || secondY < 0 ? 1 : firstY >= GRID_ROWS || secondY >= GRID_ROWS ? -1 : 0
    firstX += shiftX
    secondX += shiftX
    firstY += shiftY
    secondY += shiftY
    handleUpdateElement(id, {
      n1: `${firstX},${firstY}`,
      n2: `${secondX},${secondY}`,
    })
  }

  const handleRotateScope = (degrees: 90 | 180) => {
    if (!scope) return
    handleUpdateScope({ rotation: ((scope.rotation + degrees) % 360) as OscilloscopeDevice['rotation'] })
  }

  const handleDeleteElement = (id: string) => {
    setElements(prev => prev.filter(el => el.id !== id))
    if (selectedId === id) setSelectedId(null)
  }

  const handleSelectTool = (tool: ToolKind) => {
    setActiveTool(tool)
    if (tool === 'select') {
      setSelectedId(null)
      setPendingProbePort(null)
    }
  }

  const handleToggleSwitch = (id: string) => {
    setElements(prev =>
      prev.map(el => (el.id === id ? { ...el, closed: el.closed === false } : el))
    )
  }

  const handlePlaceElement = (kind: ElementKind, n1: string, n2: string) => {
    sound.playPlace()
    const def = DEFAULT_VALUES[kind]
    const count = elements.filter(e => e.kind === kind).length + 1
    const label =
      kind === 'wire'
        ? 'Fir'
        : kind === 'ac_source'
          ? 'Sursă AC'
          : `${def.label}${count}`
    const newEl: CircuitElement = {
      id: `${kind}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind,
      label,
      n1,
      n2,
      value: def.value,
      frequency: def.frequency,
      closed: kind === 'switch' ? true : undefined,
    }
    setElements(prev => [...prev, newEl])
    setSelectedId(newEl.id)
    setActivePreset('empty')
  }

  const handleTuneResonance = () => {
    if (!solution.resonanceFreq) return
    const src = elements.find(e => e.kind === 'ac_source')
    if (!src) return
    handleUpdateElement(src.id, { frequency: Number(solution.resonanceFreq.toFixed(1)) })
  }

  const toggleSound = () => {
    const next = !soundEnabled
    sound.enabled = next
    setSoundEnabled(next)
    if (next) sound.playSelect()
  }

  const selectedElement = elements.find(e => e.id === selectedId) ?? null
  const scopeSelected = selectedId === OSCILLOSCOPE_ID
  const handleDeleteSelected = () => {
    if (!selectedId) {
      handleSelectTool('select')
      return
    }
    if (scopeSelected) {
      setScope(null)
      setPendingProbePort(null)
      setSelectedId(null)
      setActiveTool('select')
      return
    }
    if (selectedElement) handleDeleteElement(selectedElement.id)
  }
  const scopeReadings = scope
    ? {
        ch1: getScopeReading(scope.ch1Positive, scope.ch1Negative),
        ch2: getScopeReading(scope.ch2Positive, scope.ch2Negative),
      }
    : undefined

  function getScopeReading(positiveNode: string | null, negativeNode: string | null) {
    if (!positiveNode || !negativeNode) return { connected: false, rms: 0, phase: 0 }
    const positive = solution.nodeVoltages[positiveNode] ?? { re: 0, im: 0 }
    const negative = solution.nodeVoltages[negativeNode] ?? { re: 0, im: 0 }
    const voltage = { re: positive.re - negative.re, im: positive.im - negative.im }
    return {
      connected: true,
      rms: Math.hypot(voltage.re, voltage.im),
      phase: Math.atan2(voltage.im, voltage.re),
    }
  }

  const tabs: { id: MainTab; label: string; icon: React.ReactNode }[] = [
    { id: 'lab', label: 'Laborator', icon: <FlaskConical className="w-4 h-4" /> },
    { id: 'theory', label: 'Teorie', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'charts', label: 'Grafice în timp real', icon: <LineChart className="w-4 h-4" /> },
    { id: 'exercises', label: 'Exerciții practice', icon: <CheckSquare className="w-4 h-4" /> },
    { id: 'problems', label: 'Probleme rezolvate', icon: <Activity className="w-4 h-4" /> },
    { id: 'quiz', label: 'Evaluare', icon: <Award className="w-4 h-4" /> },
  ]

  return (
    <div
      className={`min-h-screen bg-[#F7F5EE] text-[#18332F] font-sans ${
        boardMode ? 'text-[17px]' : 'text-[15px]'
      }`}
    >
      {/* Top Praxis Header */}
      {!headerHidden ? (
        <header className="bg-[#FFFEFA] border-b border-[#DCE3DC] sticky top-0 z-30">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-[64px] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-[8px] bg-[#103F3B] text-[#C5E8A5] font-extrabold text-[18px] flex items-center justify-center">
                  p
                </div>
                <div className="leading-none">
                  <div className="text-[17px] font-extrabold tracking-tight text-[#103F3B]">
                    praxis
                  </div>
                  <div className="text-[9px] font-bold tracking-[0.14em] text-[#586D63] uppercase">
                    SCIENCE LAB
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setHeaderHidden(true)}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] border border-[#DCE3DC] text-[12px] font-medium text-[#586D63] hover:bg-[#F2F5EF]"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                Ascunde antetul
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowGuide(true)}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-[13px] font-medium text-[#18332F] hover:bg-[#F2F5EF]"
              >
                Cum folosești laboratorul
              </button>
              <button
                type="button"
                onClick={() => setBoardMode(v => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border text-[13px] font-semibold transition-colors ${
                  boardMode
                    ? 'bg-[#103F3B] text-[#FFFEFA] border-[#103F3B]'
                    : 'bg-[#FFFEFA] text-[#18332F] border-[#DCE3DC] hover:bg-[#F2F5EF]'
                }`}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Mod tablă
              </button>
              <button
                type="button"
                onClick={toggleSound}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border text-[13px] font-semibold transition-colors ${
                  soundEnabled
                    ? 'bg-[#EFF6EC] text-[#103F3B] border-[#C5E8A5]'
                    : 'bg-[#FFFEFA] text-[#586D63] border-[#DCE3DC]'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#00a350]" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
                {soundEnabled ? 'Sunet activ' : 'Sunet inactiv'}
              </button>
              <div className="inline-flex rounded-lg border border-[#DCE3DC] bg-[#FFFEFA] p-0.5" role="group" aria-label="Language / Limbă">
                {(['ro', 'en'] as const).map(code => (
                  <button key={code} type="button" aria-pressed={language === code}
                    onClick={() => {
                      setLanguage(code)
                      window.parent.postMessage({ type: 'praxis-kit-language', lang: code }, location.origin)
                      window.dispatchEvent(new CustomEvent('praxis-kit-language-change', { detail: { lang: code } }))
                    }}
                    className={`min-h-11 min-w-11 rounded-md px-2 text-xs font-bold ${language === code ? 'bg-[#103F3B] text-white' : 'text-[#18332F]'}`}>
                    {code.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </header>
      ) : !embeddedMode ? (
        <div className="max-w-[1440px] mx-auto px-4 pt-2 flex justify-end">
          <button
            type="button"
            onClick={() => setHeaderHidden(false)}
            className="px-3 py-1 rounded-[8px] bg-[#FFFEFA] border border-[#DCE3DC] text-[12px] font-medium text-[#586D63] shadow-xs"
          >
            Arată antetul
          </button>
        </div>
      ) : null}

      {/* Main Content Container */}
      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 py-4 space-y-4">
        {/* Breadcrumb */}
        <nav className="text-[12.5px] text-[#586D63] flex items-center gap-1.5">
          <span className="text-[#103F3B] font-medium">Bibliotecă</span>
          <span>/</span>
          <span className="text-[#103F3B] font-medium">Electricitate, magnetism și circuite</span>
          <span>/</span>
          <span className="text-[#18332F] font-semibold">
            Kit pentru circuite de curent alternativ
          </span>
        </nav>

        {/* Petrol Hero Banner */}
        <section className="bg-[#103F3B] text-[#FFFEFA] rounded-[16px] px-6 py-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight text-[#FFFEFA]">
              Kit pentru circuite de curent alternativ
            </h1>
            <p className="text-[13.5px] sm:text-[14.5px] text-[#C5E8A5]">
              Laborator interactiv de electrocinetică AC · Impedanță, rezonanță și defazaj · Măsurători automate în timp real
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#F7F5EE] text-[#103F3B] text-[13.5px] font-semibold hover:bg-[#E7F0DF] transition-colors shrink-0 self-start sm:self-center"
          >
            <HelpCircle className="w-4 h-4" />
            Cum folosești trusa
          </button>
        </section>

        {/* Section Tabs */}
        <div className="bg-[#FFFEFA] border border-[#DCE3DC] rounded-[14px] p-2 shadow-sm flex flex-wrap gap-1.5">
          {tabs.map(t => {
            const active = activeTab === t.id
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  sound.playSelect()
                  setActiveTab(t.id)
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] text-[13.5px] font-semibold border transition-all ${
                  active
                    ? 'bg-[#EFF6EC] border-[#103F3B] text-[#103F3B]'
                    : 'bg-transparent border-transparent text-[#586D63] hover:bg-[#F7F9F5] hover:text-[#18332F]'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            )
          })}
        </div>

        {/* TAB 1: LABORATOR */}
        {activeTab === 'lab' && (
          <div className="space-y-4">
            {/* Presets & View Controls Bar */}
            <div className="bg-[#FFFEFA] border border-[#DCE3DC] rounded-[14px] p-3.5 shadow-sm space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12.5px] font-semibold text-[#586D63] mr-1">
                  Circuite model:
                </span>
                {PRESETS.map(p => {
                  const isActive = activePreset === p.id
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => loadPreset(p.id)}
                      className={`px-3 py-1.5 rounded-[9px] text-[13px] font-semibold border transition-colors ${
                        isActive
                          ? 'bg-[#EFF6EC] border-[#103F3B] text-[#103F3B]'
                          : 'bg-[#FFFEFA] border-[#DCE3DC] text-[#18332F] hover:bg-[#F7F9F5]'
                      }`}
                    >
                      {p.name}
                    </button>
                  )
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EDF2EC]">
                <button
                  type="button"
                  onClick={() => {
                    sound.playSelect()
                    setAspect(a => (a === 'realist' ? 'schematic' : 'realist'))
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] border border-[#DCE3DC] bg-[#FFFEFA] text-[12.5px] font-semibold text-[#18332F] hover:bg-[#F2F5EF]"
                >
                  <Eye className="w-3.5 h-3.5 text-[#103F3B]" />
                  Aspect: {aspect === 'realist' ? 'Realist' : 'Schematic'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playSelect()
                    setRunning(r => !r)
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] border border-[#DCE3DC] bg-[#FFFEFA] text-[12.5px] font-semibold text-[#18332F] hover:bg-[#F2F5EF]"
                >
                  {running ? (
                    <Pause className="w-3.5 h-3.5 text-[#103F3B]" />
                  ) : (
                    <Play className="w-3.5 h-3.5 text-[#103F3B]" />
                  )}
                  {running ? 'Pauză flux' : 'Pornește flux'}
                </button>
                {solution.resonanceFreq !== null && (
                  <button
                    type="button"
                    onClick={handleTuneResonance}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] border border-[#E8B85C] bg-[#FEF5DF] text-[12.5px] font-semibold text-[#8A5A00] hover:bg-[#FCECC6]"
                  >
                    Rezonanță (f₀ = {solution.resonanceFreq.toFixed(1).replace('.', ',')} Hz)
                  </button>
                )}
              </div>
            </div>

            {/* 3-Column Workbench */}
            <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr_300px] gap-4 items-start">
              <Toolbox
                activeTool={activeTool}
                onSelectTool={handleSelectTool}
                onFocusOscilloscope={() => {
                  if (scope) {
                    setSelectedId(OSCILLOSCOPE_ID)
                    setActiveTool('select')
                    oscRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  } else {
                    setActiveTool('oscilloscope')
                  }
                }}
              />

              <div className="space-y-4 min-w-0">
                <CircuitBoard
                  elements={elements}
                  solution={solution}
                  selectedId={selectedId}
                  language={language}
                  activeTool={activeTool}
                  aspect={aspect}
                  running={running}
                  animPhase={animPhase}
                  onSelectElement={setSelectedId}
                  onToggleSwitch={handleToggleSwitch}
                  onPlaceElement={handlePlaceElement}
                  onUpdateElement={handleUpdateElement}
                  scope={scope}
                  pendingProbePort={pendingProbePort}
                  onPlaceOscilloscope={handlePlaceScope}
                  onUpdateScope={handleUpdateScope}
                  onArmProbe={handleArmProbe}
                  onConnectProbe={handleConnectProbe}
                  onDeleteSelected={handleDeleteSelected}
                  onOpenHelp={() => setShowGuide(true)}
                  onClearBoard={() => {
                    setElements([])
                    setScope(null)
                    setPendingProbePort(null)
                    setSelectedId(null)
                    setActivePreset('empty')
                  }}
                />

                <div ref={oscRef}>
                  <OscilloscopePanel
                    solution={solution}
                    animPhase={animPhase}
                    running={running}
                    onToggleRunning={() => setRunning(r => !r)}
                    onResetPhase={() => setAnimPhase(0)}
                    probeReadings={scopeReadings}
                    compact
                  />
                </div>
              </div>

              <InspectorPanel
                selectedElement={selectedElement}
                solution={solution}
                onUpdateElement={handleUpdateElement}
                onDeleteElement={handleDeleteElement}
                onTuneResonance={handleTuneResonance}
                scope={scope}
                scopeSelected={scopeSelected}
                pendingProbePort={pendingProbePort}
                onArmProbe={handleArmProbe}
                onRotateElement={handleRotateElement}
                onRotateScope={handleRotateScope}
                onDeleteScope={() => {
                  setScope(null)
                  setPendingProbePort(null)
                  setSelectedId(null)
                  setActiveTool('select')
                }}
              />
            </div>
          </div>
        )}

        {/* TAB 2: TEORIE */}
        {activeTab === 'theory' && <TheorySection />}

        {/* TAB 3: GRAFICE ÎN TIMP REAL */}
        {activeTab === 'charts' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 items-start">
              <OscilloscopePanel
                solution={solution}
                animPhase={animPhase}
                running={running}
                onToggleRunning={() => setRunning(r => !r)}
                onResetPhase={() => setAnimPhase(0)}
              />
              <PhasorDiagram
                elements={elements}
                solution={solution}
                animPhase={animPhase}
              />
            </div>

            <FrequencyResponseChart
              elements={elements}
              solution={solution}
              onSetFrequency={f => {
                const src = elements.find(e => e.kind === 'ac_source')
                if (src) handleUpdateElement(src.id, { frequency: f })
              }}
            />

            <ReactanceChart elements={elements} solution={solution} />
          </div>
        )}

        {/* TAB 4: EXERCIȚII PRACTICE */}
        {activeTab === 'exercises' && <ExercisesSection />}

        {/* TAB 5: PROBLEME REZOLVATE */}
        {activeTab === 'problems' && <SolvedProblemsSection onLoadPreset={loadPreset} />}

        {/* TAB 6: EVALUARE */}
        {activeTab === 'quiz' && <QuizSection />}
      </main>

      {/* Responsive guide modal for mouse, touch and keyboard use. */}
      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-5"
          onClick={() => setShowGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ac-kit-help-title"
            className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[16px] border border-[#DCE3DC] bg-[#FFFEFA] shadow-xl"
            onClick={event => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#E4EAE3] px-4 py-3 sm:px-6">
              <h2 id="ac-kit-help-title" className="text-[18px] font-bold text-[#103F3B]">
                {language === 'en' ? 'AC Circuit Kit Help' : 'Ajutor pentru trusa de circuite AC'}
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[9px] text-[#586D63] hover:bg-[#F2F5EF]"
                aria-label={language === 'en' ? 'Close help' : 'Închide ajutorul'}
                autoFocus
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
              <ul className="list-disc space-y-3 pl-5 text-[14px] leading-relaxed text-[#18332F]">
                {language === 'en' ? (
                  <>
                    <li><strong>Build on touch:</strong> Tap a tool, then tap two board nodes to place a component or wire. On a computer you can also drag a tool onto the board.</li>
                    <li><strong>Move and rotate:</strong> Choose Select, then drag a component. Select a wire and drag a blue endpoint to change its length. Use the Inspector buttons to rotate components by 90° or 180°.</li>
                    <li><strong>Delete:</strong> Select a component; use the Delete button beside the board or the trash button in the Inspector. Clear removes the whole circuit.</li>
                    <li><strong>Measure:</strong> Place a voltmeter in parallel and an ammeter in series. Place the oscilloscope, select CH1 or CH2 probe terminals, then tap the circuit nodes to connect each probe.</li>
                    <li><strong>Use the oscilloscope:</strong> Drag it to move it. Its channels display the differential voltage between each channel’s + and − probe points.</li>
                    <li><strong>Presets and analysis:</strong> Choose a circuit preset, then adjust frequency and inspect the live charts, phasors and measurements.</li>
                  </>
                ) : (
                  <>
                    <li><strong>Construire pe touch:</strong> Atinge o unealtă, apoi atinge două noduri de pe tablă pentru a plasa piesa sau firul. Cu mouse-ul poți și trage unealta pe tablă.</li>
                    <li><strong>Mutare și rotire:</strong> Alege Selectează și trage piesa. Selectează un fir și trage un capăt albastru pentru a-i schimba lungimea. Rotește piesele cu 90° sau 180° din Inspector.</li>
                    <li><strong>Ștergere:</strong> Selectează piesa și folosește butonul Șterge de lângă tablă sau coșul din Inspector. Golește șterge întregul circuit.</li>
                    <li><strong>Măsurare:</strong> Leagă voltmetrul în paralel și ampermetrul în serie. Plasează osciloscopul, alege bornele CH1 sau CH2 și apoi atinge nodurile circuitului pentru a conecta sondele.</li>
                    <li><strong>Osciloscop:</strong> Trage instrumentul pentru a-l muta. Canalele afișează tensiunea dintre punctele sondei + și − ale fiecărui canal.</li>
                    <li><strong>Modele și analiză:</strong> Alege un circuit model, modifică frecvența și urmărește graficele, fazorii și măsurătorile în timp real.</li>
                  </>
                )}
              </ul>
            </div>
            <div className="flex justify-end border-t border-[#E4EAE3] px-4 py-3 sm:px-6">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-11 rounded-[9px] bg-[#103F3B] px-4 text-[13.5px] font-semibold text-[#FFFEFA]"
              >
                {language === 'en' ? 'Got it' : 'Am înțeles'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
