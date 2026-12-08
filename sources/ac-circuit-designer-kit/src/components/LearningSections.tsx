import { useState } from 'react'
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  FlaskConical,
  Lightbulb,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import type { PresetId } from '../lib/physics'
import { sound } from '../lib/audio'

const THEORY_CARDS = [
  {
    title: '1. Mărimi caracteristice în curent alternativ',
    body: 'În regim sinusoidal, tensiunea și curentul variază periodic: u(t) = U_max·sin(ωt). Aparatele de măsură (voltmetrul, ampermetrul) afișează valorile efective (RMS), care produc același efect termic ca un curent continuu echivalent.',
    formulas: ['u(t) = U√2 · sin(ωt)', 'U = U_max / √2', 'ω = 2πf = 2π / T'],
  },
  {
    title: '2. Rezistorul, bobina și condensatorul în AC',
    body: 'Rezistorul nu introduce defazaj (φ = 0°). Bobina se opune variației curentului: tensiunea este în avans față de curent cu 90° (+π/2). Condensatorul se opune variației tensiunii: curentul este în avans față de tensiune cu 90° (−π/2).',
    formulas: ['U_R = I · R (φ = 0°)', 'X_L = ωL = 2πfL (φ = +90°)', 'X_C = 1/(ωC) = 1/(2πfC) (φ = −90°)'],
  },
  {
    title: '3. Impedanța și defazajul în circuitul RLC serie',
    body: 'În circuitul RLC serie, același curent I trece prin toate elementele, iar tensiunile se compun fazorial (vectorial). Impedanța Z măsoară opoziția totală la trecerea curentului alternativ.',
    formulas: ['Z = √(R² + (X_L − X_C)²)', 'I = U / Z', 'tan φ = (X_L − X_C) / R', 'cos φ = R / Z'],
  },
  {
    title: '4. Rezonanța în circuitul RLC serie (rezonanță de tensiune)',
    body: 'La frecvența de rezonanță f₀, reactanțele devin egale (X_L = X_C) și se anulează reciproc. Impedanța este minimă (Z = R), curentul devine maxim (I_max = U/R), iar defazajul este zero (φ = 0°). Tensiunile pe bobină și condensator pot depăși tensiunea sursei!',
    formulas: ['f₀ = 1 / (2π√(LC))', 'X_L = X_C ⇒ Z_min = R', 'I_max = U / R, φ = 0°'],
  },
  {
    title: '5. Rezonanța în circuitul RLC paralel (rezonanță de curent)',
    body: 'În circuitul RLC paralel, tensiunea U este comună tuturor ramurilor. La frecvența f₀, curentul prin bobină și cel prin condensator sunt egali și în opoziție de fază (180°), compensându-se reciproc. Curentul total absorbit de la sursă este minim (I_min = U/R), iar impedanța echivalentă este maximă.',
    formulas: ['1/Z = √((1/R)² + (1/X_L − 1/X_C)²)', 'I_tot = √(I_R² + (I_L − I_C)²)', 'La f₀: I_L = I_C, I_min = U/R'],
  },
  {
    title: '6. Puteri în curent alternativ',
    body: 'Puterea activă P se transformă în lucru mecanic sau căldură pe rezistor. Puterea reactivă Q reprezintă schimbul oscilant de energie cu câmpul magnetic al bobinei și cel electric al condensatorului. Factorul de putere cos φ arată eficiența energetică.',
    formulas: ['P = U·I·cos φ [W]', 'Q = U·I·sin φ [var]', 'S = U·I = √(P² + Q²) [VA]'],
  },
]

export function TheorySection() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {THEORY_CARDS.map(card => (
        <article
          key={card.title}
          className="bg-[#FFFEFA] border border-[#DCE3DC] rounded-[14px] p-5 shadow-sm flex flex-col justify-between gap-3"
        >
          <div className="space-y-2">
            <h3 className="text-[16px] font-bold text-[#103F3B] flex items-center gap-2">
              <BookOpen className="w-4 h-4 shrink-0 text-[#00a350]" />
              {card.title}
            </h3>
            <p className="text-[14px] text-[#18332F] leading-relaxed">{card.body}</p>
          </div>
          <div className="flex flex-wrap gap-2 pt-2 border-t border-[#EDF2EC]">
            {card.formulas.map(f => (
              <code
                key={f}
                className="px-2.5 py-1 rounded-[8px] bg-[#F2F5EF] text-[#103F3B] text-[12.5px] font-semibold font-mono"
              >
                {f}
              </code>
            ))}
          </div>
        </article>
      ))}
    </div>
  )
}

interface ExerciseItem {
  id: string
  question: string
  hint: string
  answer: number
  tolerance: number
  unit: string
  solution: string
}

const EXERCISES: ExerciseItem[] = [
  {
    id: 'ex1',
    question: 'Un circuit RLC serie are R = 30 Ω, X_L = 70 Ω și X_C = 30 Ω. Calculează impedanța totală Z.',
    hint: 'Reactanța totală este X = X_L − X_C, apoi aplică Z = √(R² + X²).',
    answer: 50,
    tolerance: 0.8,
    unit: 'Ω',
    solution: 'X = 70 − 30 = 40 Ω. Z = √(30² + 40²) = √(900 + 1600) = 50 Ω.',
  },
  {
    id: 'ex2',
    question: 'Un circuit conține L = 100 mH (0,1 H) și C = 100 µF. Calculează frecvența de rezonanță f₀.',
    hint: 'Folosește f₀ = 1 / (2π√(LC)). Transformă 100 µF = 10⁻⁴ F.',
    answer: 50.33,
    tolerance: 1.0,
    unit: 'Hz',
    solution: 'LC = 0,1 · 10⁻⁴ = 10⁻⁵ s². √(LC) ≈ 3,162·10⁻³ s. f₀ = 1 / (2π · 3,162·10⁻³) ≈ 50,33 Hz.',
  },
  {
    id: 'ex3',
    question: 'Un circuit RLC serie alimentat cu U = 12 V are R = 50 Ω și se află la rezonanță. Care este curentul I prin circuit?',
    hint: 'La rezonanța serie, Z = R.',
    answer: 0.24,
    tolerance: 0.01,
    unit: 'A',
    solution: 'La rezonanță X_L = X_C, deci Z = R = 50 Ω. I = U / R = 12 / 50 = 0,24 A.',
  },
  {
    id: 'ex4',
    question: 'O bobină cu L = 0,2 H este alimentată la frecvența f = 50 Hz. Calculează reactanța inductivă X_L.',
    hint: 'X_L = 2πfL.',
    answer: 62.83,
    tolerance: 1.0,
    unit: 'Ω',
    solution: 'X_L = 2 · π · 50 · 0,2 = 20π ≈ 62,83 Ω.',
  },
  {
    id: 'ex5',
    question: 'Un circuit RLC paralel are U = 12 V, R = 60 Ω și este la rezonanță (I_L = I_C). Ce curent total I absoarbe de la sursă?',
    hint: 'La rezonanța paralel, curenții reactivi se compensează, deci I_tot = I_R = U / R.',
    answer: 0.2,
    tolerance: 0.01,
    unit: 'A',
    solution: 'I_L și I_C sunt egali și în antifază, deci I_tot = U / R = 12 / 60 = 0,2 A.',
  },
  {
    id: 'ex6',
    question: 'Un circuit are U = 20 V, I = 0,5 A și factorul de putere cos φ = 0,8. Calculează puterea activă P.',
    hint: 'P = U · I · cos φ.',
    answer: 8,
    tolerance: 0.2,
    unit: 'W',
    solution: 'P = 20 · 0,5 · 0,8 = 8 W.',
  },
]

export function ExercisesSection() {
  const [inputs, setInputs] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<Record<string, 'correct' | 'wrong' | null>>({})
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({})

  const check = (ex: ExerciseItem) => {
    const raw = (inputs[ex.id] ?? '').replace(',', '.').trim()
    const num = Number(raw)
    if (!raw || !Number.isFinite(num)) return
    const ok = Math.abs(num - ex.answer) <= ex.tolerance
    setStatus(prev => ({ ...prev, [ex.id]: ok ? 'correct' : 'wrong' }))
    if (ok) sound.playSuccess()
    else sound.playError()
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {EXERCISES.map((ex, idx) => {
        const st = status[ex.id]
        return (
          <div
            key={ex.id}
            className="bg-[#FFFEFA] border border-[#DCE3DC] rounded-[14px] p-5 shadow-sm space-y-3"
          >
            <div className="text-[14.5px] font-semibold text-[#18332F]">
              <span className="text-[#103F3B] font-bold mr-1.5">Ex. {idx + 1}.</span>
              {ex.question}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Răspuns..."
                value={inputs[ex.id] ?? ''}
                onChange={e => setInputs(prev => ({ ...prev, [ex.id]: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && check(ex)}
                className="w-36 px-3 py-1.5 rounded-[9px] border border-[#DCE3DC] bg-[#FFFEFA] text-[14px] font-semibold text-[#18332F]"
              />
              <span className="text-[13.5px] font-semibold text-[#586D63]">{ex.unit}</span>
              <button
                type="button"
                onClick={() => check(ex)}
                className="px-3.5 py-1.5 rounded-[9px] bg-[#103F3B] text-[#FFFEFA] text-[13px] font-semibold hover:bg-[#17544E] transition-colors"
              >
                Verifică
              </button>
              <button
                type="button"
                onClick={() => setOpenHints(prev => ({ ...prev, [ex.id]: !prev[ex.id] }))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[9px] border border-[#DCE3DC] text-[12.5px] text-[#586D63] hover:bg-[#F2F5EF]"
              >
                <Lightbulb className="w-3.5 h-3.5 text-[#D4941A]" />
                Indiciu
              </button>
            </div>

            {openHints[ex.id] && (
              <p className="text-[12.5px] text-[#586D63] bg-[#F7F9F5] border border-[#E4EAE3] rounded-[8px] px-3 py-2">
                {ex.hint}
              </p>
            )}

            {st === 'correct' && (
              <div className="flex items-start gap-2 text-[13px] text-[#027A48] bg-[#ECFDF3] border border-[#ABEFC6] rounded-[9px] p-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Corect!</strong> {ex.solution}
                </div>
              </div>
            )}
            {st === 'wrong' && (
              <div className="flex items-start gap-2 text-[13px] text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-[9px] p-2.5">
                <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>Mai încearcă! Verifică unitățile de măsură (mH → H, µF → F).</div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

const SOLVED_PROBLEMS: {
  id: string
  title: string
  statement: string
  steps: string[]
  preset: PresetId
}[] = [
  {
    id: 'p1',
    title: 'Problema 1: Supratensiunea la rezonanță într-un circuit RLC serie',
    statement:
      'Un circuit RLC serie cu R = 50 Ω, L = 100 mH și C = 100 µF este alimentat de o sursă cu U = 12 V. Să se afle frecvența de rezonanță f₀, curentul la rezonanță I₀ și tensiunile pe bobină și condensator (U_L, U_C).',
    steps: [
      '1. Frecvența de rezonanță: f₀ = 1 / (2π√(0,1 · 10⁻⁴)) ≈ 50,33 Hz.',
      '2. La rezonanță X_L = X_C = 2π · 50,33 · 0,1 ≈ 31,62 Ω, deci Z = R = 50 Ω.',
      '3. Curentul maxim: I₀ = U / R = 12 / 50 = 0,24 A.',
      '4. Tensiunile reactive: U_L = U_C = I₀ · X_L = 0,24 · 31,62 ≈ 7,59 V (la rezistențe R mai mici, de ex. 20 Ω, U_L și U_C depășesc U_sursă!).',
    ],
    preset: 'rlc-series',
  },
  {
    id: 'p2',
    title: 'Problema 2: Curenții pe ramuri în circuitul RLC paralel',
    statement:
      'Un circuit RLC paralel cu R = 60 Ω, L = 100 mH și C = 100 µF este alimentat la U = 12 V și f = 65 Hz. Determinați curenții pe fiecare ramură și curentul total.',
    steps: [
      '1. Reactanțele la 65 Hz: X_L = 2π·65·0,1 ≈ 40,84 Ω; X_C = 1/(2π·65·10⁻⁴) ≈ 24,49 Ω.',
      '2. Curenții pe ramuri: I_R = 12/60 = 0,20 A; I_L = 12/40,84 ≈ 0,29 A; I_C = 12/24,49 ≈ 0,49 A.',
      '3. Curentul total: I_tot = √(I_R² + (I_C − I_L)²) = √(0,20² + 0,20²) ≈ 0,28 A (capacitiv, I_C > I_L).',
    ],
    preset: 'rlc-parallel',
  },
]

export function SolvedProblemsSection({
  onLoadPreset,
}: {
  onLoadPreset: (preset: PresetId) => void
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ p1: true })

  return (
    <div className="space-y-4">
      {SOLVED_PROBLEMS.map(prob => {
        const isOpen = !!expanded[prob.id]
        return (
          <div
            key={prob.id}
            className="bg-[#FFFEFA] border border-[#DCE3DC] rounded-[14px] p-5 shadow-sm space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-bold text-[#103F3B]">{prob.title}</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.playPlace()
                    onLoadPreset(prob.preset)
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-[12.5px] font-semibold bg-[#EFF6EC] text-[#103F3B] border border-[#C5E8A5] hover:bg-[#E1F0DA]"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  Încarcă în Laborator
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded(p => ({ ...p, [prob.id]: !isOpen }))}
                  className="p-1.5 rounded-[8px] border border-[#DCE3DC] text-[#586D63]"
                >
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
              </div>
            </div>
            <p className="text-[14px] text-[#18332F] leading-relaxed">{prob.statement}</p>
            {isOpen && (
              <div className="bg-[#F7F9F5] border border-[#E4EAE3] rounded-[10px] p-3.5 space-y-1.5">
                {prob.steps.map(step => (
                  <p key={step} className="text-[13.5px] text-[#18332F]">
                    {step}
                  </p>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

interface QuizQuestion {
  id: string
  question: string
  options: string[]
  correctIndex: number
  explanation: string
}

const QUIZ: QuizQuestion[] = [
  {
    id: 'q1',
    question: 'Într-un circuit pur inductiv (doar o bobină ideală), care este defazajul dintre tensiune și curent?',
    options: [
      'Tensiunea și curentul sunt în fază (0°)',
      'Tensiunea este în avans cu 90° față de curent',
      'Curentul este în avans cu 90° față de tensiune',
    ],
    correctIndex: 1,
    explanation: 'Bobina se opune variației curentului, deci tensiunea precede curentul cu +90° (π/2).',
  },
  {
    id: 'q2',
    question: 'Ce se întâmplă cu curentul total într-un circuit RLC SERIE la frecvența de rezonanță f₀?',
    options: [
      'Curentul devine minim',
      'Curentul devine maxim (I = U/R)',
      'Curentul devine zero',
    ],
    correctIndex: 1,
    explanation: 'La rezonanță serie X_L = X_C, impedanța scade la valoarea minimă Z = R, deci curentul este maxim.',
  },
  {
    id: 'q3',
    question: 'Ce se întâmplă cu impedanța echivalentă a unui circuit RLC PARALEL la rezonanță?',
    options: [
      'Impedanța este maximă (Z = R), iar curentul total este minim',
      'Impedanța este minimă (Z = 0)',
      'Impedanța nu depinde de frecvență',
    ],
    correctIndex: 0,
    explanation: 'La rezonanță paralel, I_L și I_C se compensează, curentul absorbit de la sursă este minim, iar Z este maxim.',
  },
  {
    id: 'q4',
    question: 'Cum variază reactanța capacitivă X_C atunci când frecvența f crește?',
    options: ['Crește proporțional cu f', 'Rămâne constantă', 'Scade invers proporțional cu f'],
    correctIndex: 2,
    explanation: 'X_C = 1 / (2πfC), deci la frecvențe înalte X_C devine foarte mică.',
  },
  {
    id: 'q5',
    question: 'Care este valoarea factorului de putere cos φ la rezonanță?',
    options: ['cos φ = 0', 'cos φ = 0,5', 'cos φ = 1'],
    correctIndex: 2,
    explanation: 'La rezonanță, defazajul φ = 0°, deci cos 0° = 1 (toată puterea aparentă este putere activă).',
  },
]

export function QuizSection() {
  const [answers, setAnswers] = useState<Record<string, number>>({})

  const score = QUIZ.reduce(
    (acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0),
    0
  )
  const answeredCount = Object.keys(answers).length

  return (
    <div className="space-y-4">
      <div className="bg-[#FFFEFA] border border-[#DCE3DC] rounded-[14px] p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Award className="w-5 h-5 text-[#D4941A]" />
          <div>
            <div className="text-[15px] font-bold text-[#18332F]">
              Autoevaluare — Circuite de curent alternativ
            </div>
            <div className="text-[12.5px] text-[#586D63]">
              Răspunsuri corecte: {score} / {QUIZ.length} ({answeredCount} completate)
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            sound.playSelect()
            setAnswers({})
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] border border-[#DCE3DC] text-[12.5px] font-semibold text-[#586D63] hover:bg-[#F2F5EF]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reia testul
        </button>
      </div>

      <div className="space-y-3.5">
        {QUIZ.map((q, idx) => {
          const chosen = answers[q.id]
          return (
            <div
              key={q.id}
              className="bg-[#FFFEFA] border border-[#DCE3DC] rounded-[14px] p-5 shadow-sm space-y-3"
            >
              <div className="text-[14.5px] font-semibold text-[#18332F]">
                {idx + 1}. {q.question}
              </div>
              <div className="grid grid-cols-1 gap-2">
                {q.options.map((opt, optIdx) => {
                  const isChosen = chosen === optIdx
                  const isCorrect = q.correctIndex === optIdx
                  let cls =
                    'border-[#DCE3DC] bg-[#FFFEFA] text-[#18332F] hover:bg-[#F7F9F5]'
                  if (chosen !== undefined) {
                    if (isCorrect) {
                      cls = 'border-[#027A48] bg-[#ECFDF3] text-[#027A48] font-semibold'
                    } else if (isChosen) {
                      cls = 'border-[#B42318] bg-[#FEF3F2] text-[#B42318]'
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        if (chosen !== undefined) return
                        setAnswers(prev => ({ ...prev, [q.id]: optIdx }))
                        if (optIdx === q.correctIndex) sound.playSuccess()
                        else sound.playError()
                      }}
                      className={`text-left px-3.5 py-2.5 rounded-[10px] border text-[13.5px] transition-colors ${cls}`}
                    >
                      {opt}
                    </button>
                  )
                })}
              </div>
              {chosen !== undefined && (
                <p className="text-[12.5px] text-[#586D63] bg-[#F7F9F5] border border-[#E4EAE3] rounded-[8px] px-3 py-2">
                  {q.explanation}
                </p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
