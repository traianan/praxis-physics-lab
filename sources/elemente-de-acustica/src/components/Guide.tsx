import { HelpCircle, SlidersHorizontal, Volume2 } from 'lucide-react';

export function Guide() {
  return (
    <details className="acoustics-guide rounded-xl bg-white px-4">
      <summary>Cum folosești laboratorul · Resurse</summary>
      <div className="pb-4">
        <div>
              <div>
                <h2 id="guide-title" className="text-lg font-bold text-[#142019] dark:text-white">
                  Cum folosești laboratorul de acustică
                </h2>
                <p className="text-xs text-[#5c6d63] dark:text-[#96a89e] mt-1">
                  Flux optimizat de învățare: Teorie vizuală → Simulare audio-vizuală → Practică → Testare
                </p>
              </div>

            </div>

            <div className="mt-5 space-y-3 text-sm text-[#2c3c33] dark:text-[#d0ddd5]">
              <div className="p-3 rounded-xl bg-[#f5f7f3] dark:bg-[#1a2821] flex gap-3">
                <SlidersHorizontal className="w-5 h-5 text-[#0f3f31] dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">1. Controlează parametrii în timp real</div>
                  <p className="text-xs text-[#55675c] dark:text-[#9ab0a3] mt-0.5">
                    Folosește glisoarele sau butoanele + / - optimizate pentru touch pentru a modifica frecvența, amplitudinea, mediul sau nivelul în decibeli.
                  </p>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#f5f7f3] dark:bg-[#1a2821] flex gap-3">
                <Volume2 className="w-5 h-5 text-[#0f3f31] dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">2. Ascultă fenomenele acustice reale</div>
                  <p className="text-xs text-[#55675c] dark:text-[#9ab0a3] mt-0.5">
                    Sintetizatorul integrat generează sunete pure, armonice (timbru), bătăi acustice și ecouri. În testul final primești feedback audio la fiecare răspuns corect.
                  </p>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#f5f7f3] dark:bg-[#1a2821] flex gap-3">
                <HelpCircle className="w-5 h-5 text-[#0f3f31] dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">3. Înregistrează și exportă datele</div>
                  <p className="text-xs text-[#55675c] dark:text-[#9ab0a3] mt-0.5">
                    Orice experiment poate fi salvat în jurnalul de măsurători și exportat în format CSV sau JSON pentru fișe de laborator.
                  </p>
                </div>
              </div>
            </div>


        <ul className="mt-3 space-y-2">
          <li><a href="./assets/aistudio/11-garabet-mantea-47-52-acustica_a2cbb256.pdf" target="_blank" rel="noopener">Acustica — Garabet și Mantea (PDF)</a></li>
          <li><a href="./assets/aistudio/image_35bb5f30.png" target="_blank" rel="noopener">Imaginea din arhivă</a></li>
        </ul>
      </div>
    </details>
  );
}
