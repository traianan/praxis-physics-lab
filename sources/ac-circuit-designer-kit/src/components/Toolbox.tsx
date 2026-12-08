import {
  Activity,
  AudioWaveform,
  CircleDot,
  Gauge,
  Minus,
  MousePointer,
  PauseCircle,
  Radio,
  ToggleLeft,
  Zap,
} from 'lucide-react'
import type { ToolKind } from '../lib/physics'
import { sound } from '../lib/audio'

interface ToolItem {
  id: ToolKind
  name: string
  subtitle: string
  draggable: boolean
  icon: React.ReactNode
}

const TOOLS: ToolItem[] = [
  {
    id: 'select',
    name: 'Selectează',
    subtitle: 'Inspectează sau comută K',
    draggable: false,
    icon: <MousePointer className="w-4 h-4" />,
  },
  {
    id: 'wire',
    name: 'Conductor',
    subtitle: 'Fir de legătură',
    draggable: true,
    icon: <Minus className="w-4 h-4" />,
  },
  {
    id: 'ac_source',
    name: 'Sursă AC',
    subtitle: 'Generator (U, f)',
    draggable: true,
    icon: <AudioWaveform className="w-4 h-4" />,
  },
  {
    id: 'resistor',
    name: 'Rezistor',
    subtitle: 'Rezistență R [Ω]',
    draggable: true,
    icon: <Activity className="w-4 h-4" />,
  },
  {
    id: 'inductor',
    name: 'Bobină',
    subtitle: 'Inductanță L [mH]',
    draggable: true,
    icon: <Radio className="w-4 h-4" />,
  },
  {
    id: 'capacitor',
    name: 'Condensator',
    subtitle: 'Capacitate C [µF]',
    draggable: true,
    icon: <PauseCircle className="w-4 h-4" />,
  },
  {
    id: 'switch',
    name: 'Întrerupător',
    subtitle: 'Comutator K',
    draggable: true,
    icon: <ToggleLeft className="w-4 h-4" />,
  },
  {
    id: 'ammeter',
    name: 'Ampermetru',
    subtitle: 'În serie (I_ef)',
    draggable: true,
    icon: <Gauge className="w-4 h-4" />,
  },
  {
    id: 'voltmeter',
    name: 'Voltmetru',
    subtitle: 'În paralel (U_ef)',
    draggable: true,
    icon: <CircleDot className="w-4 h-4" />,
  },
  {
    id: 'oscilloscope',
    name: 'Osciloscop',
    subtitle: 'Instrument cu sonde CH1, CH2',
    draggable: true,
    icon: <Zap className="w-4 h-4" />,
  },
]

interface ToolboxProps {
  activeTool: ToolKind
  onSelectTool: (tool: ToolKind) => void
  onFocusOscilloscope: () => void
}

export function Toolbox({ activeTool, onSelectTool, onFocusOscilloscope }: ToolboxProps) {
  return (
    <aside className="bg-[#FFFEFA] border border-[#DCE3DC] rounded-[14px] p-3.5 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[15px] font-bold text-[#18332F]">Trusa de scule</h2>
        <span className="text-[11px] font-medium text-[#586D63] bg-[#F2F5EF] px-2 py-0.5 rounded-full">
          Click / Trage
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
        {TOOLS.map(tool => {
          const isActive = activeTool === tool.id
          return (
            <button
              key={tool.id}
              type="button"
              draggable={tool.draggable}
              aria-pressed={isActive}
              title={tool.id === 'oscilloscope' ? 'Plasează osciloscopul pe tablă și conectează sondele din Inspector.' : undefined}
              onDragStart={e => {
                if (!tool.draggable) return
                e.dataTransfer.setData('application/praxis-tool', tool.id)
                e.dataTransfer.effectAllowed = 'copy'
                onSelectTool(tool.id)
              }}
              onClick={() => {
                sound.playSelect()
                if (tool.id === 'oscilloscope') {
                  onFocusOscilloscope()
                } else {
                  onSelectTool(tool.id)
                }
              }}
              className={`group flex items-center gap-2.5 w-full text-left px-3 py-2.5 rounded-[10px] border transition-all min-h-[46px] ${
                isActive
                  ? 'bg-[#EFF6EC] border-[#103F3B] text-[#103F3B] shadow-xs ring-1 ring-[#103F3B]/15'
                  : 'bg-[#FFFEFA] border-[#E4EAE3] text-[#18332F] hover:border-[#9EB7A8] hover:bg-[#F7F9F5]'
              }`}
            >
              <span
                className={`flex items-center justify-center w-8 h-8 rounded-[8px] shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[#103F3B] text-[#C5E8A5]'
                    : 'bg-[#F2F5EF] text-[#103F3B] group-hover:bg-[#E4EDE2]'
                }`}
              >
                {tool.icon}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold leading-tight truncate">{tool.name}</div>
                <div className="text-[11px] text-[#586D63] leading-tight truncate mt-0.5">
                  {tool.subtitle}
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </aside>
  )
}
