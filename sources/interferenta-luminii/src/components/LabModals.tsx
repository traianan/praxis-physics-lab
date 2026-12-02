import React from 'react';
import { BookOpen, Sliders, X } from 'lucide-react';
import { GlossaryEntry, LESSON_SECTIONS, LESSON_TOPICS } from '../data/lessonContent';
import { soundEngine } from '../utils/audio';

export interface LabPreferences {
  textScale: 'normal' | 'large';
  highContrast: boolean;
  animationSpeed: number;
  boardMode: boolean;
}

interface ModalShellProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({ title, onClose, children }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
    onClick={onClose}
    role="dialog"
    aria-modal="true"
    aria-label={title}
  >
    <div
      className="w-full max-w-lg rounded-2xl border border-[#DCE3DE] bg-white p-5 shadow-xl max-h-[88vh] overflow-y-auto"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between border-b border-[#E6ECE8] pb-3 mb-4">
        <h3 className="text-base font-bold text-[#0D3B2E]">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCE3DE] text-[#4A5952] hover:bg-[#F4F7F5]"
          aria-label="Închide fereastra"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      {children}
    </div>
  </div>
);

export const PreferencesModal: React.FC<{
  prefs: LabPreferences;
  soundEnabled: boolean;
  soundVolume: number;
  onUpdatePrefs: (next: LabPreferences) => void;
  onToggleSound: () => void;
  onChangeVolume: (v: number) => void;
  onClose: () => void;
}> = ({
  prefs,
  soundEnabled,
  soundVolume,
  onUpdatePrefs,
  onToggleSound,
  onChangeVolume,
  onClose,
}) => (
  <ModalShell title="Preferințe laborator & afișare" onClose={onClose}>
    <div className="space-y-4 text-sm">
      <div>
        <div className="text-xs font-semibold text-[#4A5952] mb-2">Dimensiune text</div>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { id: 'normal', label: 'Standard (100%)' },
              { id: 'large', label: 'Mărit (lizibilitate sporită)' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onUpdatePrefs({ ...prefs, textScale: opt.id });
              }}
              className={`min-h-[40px] rounded-lg border px-3 py-2 text-xs font-medium ${
                prefs.textScale === opt.id
                  ? 'border-[#0D3B2E] bg-[#0D3B2E] text-white'
                  : 'border-[#DCE3DE] bg-[#F8FAF8] text-[#1F2D27]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3">
        <div>
          <div className="text-xs font-semibold text-[#111C18]">Mod tablă interactivă</div>
          <div className="text-[11px] text-[#55665E]">Ascunde antetul și extinde zona de lucru pentru proiector</div>
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onUpdatePrefs({ ...prefs, boardMode: !prefs.boardMode });
          }}
          className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium ${
            prefs.boardMode ? 'bg-[#0D3B2E] text-white' : 'border border-[#DCE3DE] bg-white text-[#2A3932]'
          }`}
        >
          {prefs.boardMode ? 'Activ' : 'Inactiv'}
        </button>
      </div>

      <div>
        <div className="flex justify-between text-xs font-medium text-[#1F2D27] mb-1.5">
          <span>Viteză animații unde</span>
          <span className="font-mono-tabular font-semibold text-[#0D3B2E]">{prefs.animationSpeed.toFixed(1)}×</span>
        </div>
        <input
          type="range"
          min={0.4}
          max={2.0}
          step={0.2}
          value={prefs.animationSpeed}
          onChange={(e) => onUpdatePrefs({ ...prefs, animationSpeed: parseFloat(e.target.value) })}
          className="lab-slider"
          aria-label="Viteză animații"
        />
      </div>

      <div className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#111C18]">Feedback audio &amp; sonificare</span>
          <button
            type="button"
            onClick={onToggleSound}
            className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium ${
              soundEnabled ? 'bg-[#0D3B2E] text-white' : 'border border-[#DCE3DE] bg-white text-[#2A3932]'
            }`}
          >
            {soundEnabled ? 'Sunet activ' : 'Sunet inactiv'}
          </button>
        </div>
        {soundEnabled && (
          <div>
            <div className="flex justify-between text-[11px] text-[#55665E] mb-1">
              <span>Volum sinteză audio</span>
              <span className="font-mono-tabular">{Math.round(soundVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.05}
              max={0.8}
              step={0.05}
              value={soundVolume}
              onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
              className="lab-slider"
              aria-label="Volum audio"
            />
          </div>
        )}
      </div>
    </div>
  </ModalShell>
);

export const GuideModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <ModalShell title="Cum folosești laboratorul interactiv" onClose={onClose}>
    <div className="space-y-3 text-xs sm:text-sm text-[#2A3932] leading-relaxed">
      <div className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3">
        <div className="font-semibold text-[#0D3B2E] mb-1">1. Navigare structurată pe secțiuni și activități</div>
        Folosește selectorul <strong>Secțiune</strong> și taburile <strong>Temă</strong> pentru a parcurge lecția pas cu pas. În fiecare temă poți comuta între <em>Teorie</em>, <em>Diagramă interactivă</em>, <em>Simulare în timp real</em> și <em>Exemplu practic</em>.
      </div>
      <div className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3">
        <div className="font-semibold text-[#0D3B2E] mb-1">2. Sondare tactilă și vizualizare în timp real</div>
        În simulator, atinge sau trage sonda <strong>P</strong> pe ecranul franjelor (funcționează cu mouse-ul sau degetul pe telefon/tabletă) pentru a citi instantaneu diferența de drum δ și intensitatea pe graficul I(x). Activează <em>Sonificare P</em> pentru a auzi maximele și minimele.
      </div>
      <div className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3">
        <div className="font-semibold text-[#0D3B2E] mb-1">3. Calculator optic, Export CSV/JSON și Test final</div>
        Poți salva configurații experimentale și exporta datele în <strong>CSV</strong> sau <strong>JSON</strong>. La final, verifică-ți cunoștințele în testul interactiv cu feedback audio imediat.
      </div>
    </div>
  </ModalShell>
);

export const LessonOutlineModal: React.FC<{
  activeTopicId: string;
  onSelectTopic: (topicId: string) => void;
  onClose: () => void;
}> = ({ activeTopicId, onSelectTopic, onClose }) => (
  <ModalShell title="Structura lecției — Interferența luminii" onClose={onClose}>
    <div className="space-y-4">
      {LESSON_SECTIONS.map((sec) => (
        <div key={sec.id}>
          <div className="text-xs font-semibold text-[#55665E] mb-1.5">{sec.title}</div>
          <div className="space-y-1.5">
            {LESSON_TOPICS.filter((t) => t.sectionId === sec.id).map((topic) => (
              <button
                key={topic.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onSelectTopic(topic.id);
                  onClose();
                }}
                className={`w-full min-h-[40px] flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                  topic.id === activeTopicId
                    ? 'border-[#0D3B2E] bg-[#0D3B2E] text-white font-semibold'
                    : 'border-[#DCE3DE] bg-[#F8FAF8] text-[#111C18] hover:border-[#0D3B2E]'
                }`}
              >
                <span>
                  {topic.index}. {topic.title}
                </span>
                <span className="font-mono-tabular opacity-75">{topic.index}/12</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  </ModalShell>
);

export const GlossaryModal: React.FC<{
  entry: GlossaryEntry;
  onJumpTopic: (topicId: string) => void;
  onClose: () => void;
}> = ({ entry, onJumpTopic, onClose }) => (
  <ModalShell title={entry.term} onClose={onClose}>
    <div className="space-y-3 text-sm text-[#2A3932]">
      {entry.symbol && (
        <div className="inline-block rounded-lg border border-[#DCE3DE] bg-[#F8FAF8] px-3 py-1 font-math text-sm font-semibold text-[#0D3B2E]">
          {entry.symbol}
        </div>
      )}
      <p className="leading-relaxed">{entry.definition}</p>
      {entry.formula && (
        <div className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3 text-center font-math text-base font-semibold text-[#111C18]">
          {entry.formula}
        </div>
      )}
      {entry.jumpTopicId && (
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onJumpTopic(entry.jumpTopicId!);
              onClose();
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0D3B2E] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#145341]"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Deschide tema dedicată →
          </button>
        </div>
      )}
    </div>
  </ModalShell>
);

export const MobileQuickBarIcon = Sliders;
