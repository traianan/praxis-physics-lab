import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import 'katex/dist/katex.min.css';
import './lesson/lesson.css';
import './integration.css';
import Lesson from './lesson/MiscarilePamantului.jsx';

function App() {
  const [, setLanguage] = useState(() => window.PraxisI18n?.language);
  const [sound, setSound] = useState(() => Boolean(window.PraxisSound?.enabled));
  useEffect(() => {
    const update = event => setSound(event.detail.enabled);
    window.addEventListener('praxis-sound-change', update);
    const updateLanguage = event => setLanguage(event.detail.language);
    window.addEventListener('praxis-language-change', updateLanguage);
    return () => {
      window.removeEventListener('praxis-sound-change', update);
      window.removeEventListener('praxis-language-change', updateLanguage);
    };
  }, []);
  return <Lesson sound={sound} />;
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
