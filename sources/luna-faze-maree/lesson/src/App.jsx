import { useState } from 'react';
import { FlaskConical, ChevronRight, Type, Presentation, Volume2, VolumeX } from 'lucide-react';
import LunaFazeMaree from './lesson/LunaFazeMaree.jsx';

// Cadru demonstrativ care imită aplicația praxis SCIENCE LAB.
// La integrare se folosește doar <LunaFazeMaree sound={...} />.
const SIZES = [14, 15, 17];

export default function App() {
  const [sound, setSound] = useState(true);
  const [size, setSize] = useState(1);
  const [board, setBoard] = useState(false);

  return (
    <div className={`px-app ${board ? 'is-board' : ''}`} style={{ '--px-font': `${SIZES[size]}px` }}>
      <header className="px-header">
        <div className="px-brand">
          <span className="px-logo"><FlaskConical size={18} /></span>
          <b>praxis</b> <span>SCIENCE LAB</span>
        </div>
        <nav className="px-crumbs" aria-label="breadcrumb">
          <span>Geografie</span><ChevronRight size={14} />
          <span>Pământul în Univers</span><ChevronRight size={14} />
          <b>Luna: faze și maree</b>
        </nav>
        <div className="px-actions">
          <button onClick={() => setSize((s) => (s + 1) % SIZES.length)} title="Mărimea textului">
            <Type size={15} /> Text/afișare: {['mic', 'normal', 'mare'][size]}
          </button>
          <button className={board ? 'is-on' : ''} onClick={() => setBoard((b) => !b)} title="Mod tablă interactivă">
            <Presentation size={15} /> Mod tablă
          </button>
          <button className={sound ? 'is-on' : ''} onClick={() => setSound((s) => !s)}>
            {sound ? <Volume2 size={15} /> : <VolumeX size={15} />} {sound ? 'Sunet activ' : 'Sunet oprit'}
          </button>
        </div>
      </header>
      <main className="px-main">
        <LunaFazeMaree sound={sound} />
      </main>
      <footer className="px-footer">
        praxis SCIENCE LAB · Lecție realizată cu instrumente gratuite (React, KaTeX, Web Audio API) · Date: NASA, NOAA, IERS
      </footer>
    </div>
  );
}
