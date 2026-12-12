/* Conținutul didactic: teorie, exerciții, probleme rezolvate, evaluare.
   Fiecare intrare are varianta română și engleză. */
(function (root) {
  'use strict';

  /* ---------- Figuri SVG ---------- */
  var FIG = {
    incline: [
      '<svg viewBox="0 0 420 220" role="img" aria-label="Descompunerea greutății pe plan înclinat">',
      '<defs><marker id="arG" markerWidth="9" markerHeight="9" refX="7" refY="3" orient="auto"><path d="M0 0 7 3 0 6Z" fill="#0066ff"/></marker>',
      '<marker id="arN" markerWidth="9" markerHeight="9" refX="7" refY="3" orient="auto"><path d="M0 0 7 3 0 6Z" fill="#00a350"/></marker>',
      '<marker id="arA" markerWidth="9" markerHeight="9" refX="7" refY="3" orient="auto"><path d="M0 0 7 3 0 6Z" fill="#586d63"/></marker></defs>',
      '<path d="M40 185 L360 185 L360 60 Z" fill="#eef3ea" stroke="#9fb4a6" stroke-width="2"/>',
      '<path d="M40 185 L360 185" stroke="#6f8579" stroke-width="4"/>',
      '<path d="M96 185 A56 56 0 0 1 78 156" fill="none" stroke="#586d63" stroke-width="1.6"/>',
      '<text x="102" y="172" font-size="12" fill="#586d63">θ</text>',
      '<rect x="196" y="120" width="52" height="36" rx="4" transform="rotate(-22 222 138)" fill="#b98552" stroke="#84552d" stroke-width="2"/>',
      '<text x="214" y="143" font-size="13" font-weight="700" fill="#fff" transform="rotate(-22 222 138)">m</text>',
      '<line x1="224" y1="140" x2="224" y2="206" stroke="#0066ff" stroke-width="2.6" marker-end="url(#arG)"/>',
      '<text x="231" y="205" font-size="12" fill="#0066ff">G = mg</text>',
      '<line x1="224" y1="140" x2="284" y2="164" stroke="#a66a12" stroke-width="2.2" marker-end="url(#arG)" stroke-dasharray="5 3"/>',
      '<text x="266" y="190" font-size="11" fill="#a66a12">Gt = mg sinθ</text>',
      '<line x1="224" y1="140" x2="206" y2="90" stroke="#922de0" stroke-width="2.2" marker-end="url(#arG)" stroke-dasharray="5 3"/>',
      '<text x="120" y="84" font-size="11" fill="#922de0">Gn = mg cosθ</text>',
      '<line x1="224" y1="140" x2="170" y2="165" stroke="#00a350" stroke-width="3" marker-end="url(#arN)"/>',
      '<text x="120" y="160" font-size="12" fill="#00a350">N</text>',
      '<text x="286" y="118" font-size="11" fill="#586d63">N = mg cosθ</text>',
      '</svg>'
    ].join(''),

    friction: [
      '<svg viewBox="0 0 420 200" role="img" aria-label="Frecarea statică și cinetică">',
      '<defs><marker id="frF" markerWidth="9" markerHeight="9" refX="7" refY="3" orient="auto"><path d="M0 0 7 3 0 6Z" fill="#ed2929"/></marker>',
      '<marker id="frf" markerWidth="9" markerHeight="9" refX="7" refY="3" orient="auto"><path d="M0 0 7 3 0 6Z" fill="#ff8a00"/></marker></defs>',
      '<line x1="34" y1="150" x2="388" y2="150" stroke="#6f8579" stroke-width="4"/>',
      '<g stroke="#b7c6bb" stroke-width="1.2">',
      '<line x1="44" y1="158" x2="34" y2="168"/><line x1="64" y1="158" x2="54" y2="168"/><line x1="84" y1="158" x2="74" y2="168"/>',
      '<line x1="104" y1="158" x2="94" y2="168"/><line x1="124" y1="158" x2="114" y2="168"/><line x1="144" y1="158" x2="134" y2="168"/>',
      '<line x1="164" y1="158" x2="154" y2="168"/><line x1="184" y1="158" x2="174" y2="168"/><line x1="204" y1="158" x2="194" y2="168"/>',
      '<line x1="224" y1="158" x2="214" y2="168"/><line x1="244" y1="158" x2="234" y2="168"/><line x1="264" y1="158" x2="254" y2="168"/>',
      '<line x1="284" y1="158" x2="274" y2="168"/><line x1="304" y1="158" x2="294" y2="168"/><line x1="324" y1="158" x2="314" y2="168"/>',
      '<line x1="344" y1="158" x2="334" y2="168"/><line x1="364" y1="158" x2="354" y2="168"/>',
      '</g>',
      '<rect x="170" y="106" width="82" height="44" rx="4" fill="#b98552" stroke="#84552d" stroke-width="2"/>',
      '<text x="200" y="134" font-size="13" font-weight="700" fill="#fff">m</text>',
      '<line x1="170" y1="128" x2="96" y2="128" stroke="#ed2929" stroke-width="3" marker-end="url(#frF)"/>',
      '<text x="76" y="118" font-size="12" fill="#ed2929">F</text>',
      '<line x1="252" y1="128" x2="326" y2="128" stroke="#ff8a00" stroke-width="3" marker-end="url(#frf)"/>',
      '<text x="296" y="116" font-size="12" fill="#a66a12">f</text>',
      '<line x1="211" y1="106" x2="211" y2="62" stroke="#00a350" stroke-width="2.6" marker-end="url(#frF)" stroke-dasharray="1 0"/>',
      '<text x="219" y="70" font-size="12" fill="#00a350">N</text>',
      '<line x1="211" y1="150" x2="211" y2="184" stroke="#0066ff" stroke-width="2.6" marker-end="url(#frF)"/>',
      '<text x="219" y="182" font-size="12" fill="#0066ff">G</text>',
      '<text x="286" y="184" font-size="11" fill="#586d63">fs ≤ μs N · fk = μk N</text>',
      '</svg>'
    ].join(''),

    atwood: [
      '<svg viewBox="0 0 420 230" role="img" aria-label="Mașina Atwood">',
      '<defs><marker id="awT" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 6 3 0 6Z" fill="#922de0"/></marker></defs>',
      '<line x1="60" y1="34" x2="360" y2="34" stroke="#b7c6bb" stroke-width="5" stroke-linecap="round"/>',
      '<line x1="210" y1="34" x2="210" y2="62" stroke="#586d63" stroke-width="2"/>',
      '<circle cx="210" cy="78" r="24" fill="#f5f8f2" stroke="#17685f" stroke-width="3"/>',
      '<circle cx="210" cy="78" r="4" fill="#17685f"/>',
      '<path d="M186 78 A24 24 0 0 1 234 78" fill="none" stroke="#c5e8a5" stroke-width="4"/>',
      '<text x="238" y="66" font-size="12" fill="#17685f">scripete ideal</text>',
      '<line x1="186" y1="78" x2="186" y2="132" stroke="#4a5f56" stroke-width="1.6"/>',
      '<line x1="234" y1="78" x2="234" y2="112" stroke="#4a5f56" stroke-width="1.6"/>',
      '<rect x="162" y="132" width="48" height="42" rx="4" fill="#7a35b8" stroke="#4c1d78" stroke-width="2"/>',
      '<text x="178" y="158" font-size="13" font-weight="700" fill="#fff">m₁</text>',
      '<rect x="210" y="112" width="48" height="36" rx="4" fill="#007f8f" stroke="#00545e" stroke-width="2"/>',
      '<text x="226" y="135" font-size="13" font-weight="700" fill="#fff">m₂</text>',
      '<line x1="186" y1="128" x2="186" y2="96" stroke="#922de0" stroke-width="2.4" marker-end="url(#awT)"/>',
      '<text x="140" y="112" font-size="12" fill="#922de0">T</text>',
      '<line x1="234" y1="108" x2="234" y2="84" stroke="#922de0" stroke-width="2.4" marker-end="url(#awT)"/>',
      '<text x="242" y="104" font-size="12" fill="#922de0">T</text>',
      '<text x="286" y="150" font-size="11" fill="#586d63">a = (m₁−m₂)g / (m₁+m₂)</text>',
      '<text x="286" y="170" font-size="11" fill="#586d63">T = 2m₁m₂g / (m₁+m₂)</text>',
      '</svg>'
    ].join(''),

    inclinePulley: [
      '<svg viewBox="0 0 460 230" role="img" aria-label="Plan înclinat cu scripete și corp suspendat">',
      '<defs><marker id="ipT" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 6 3 0 6Z" fill="#922de0"/></marker></defs>',
      '<path d="M30 190 L320 190 L320 74 Z" fill="#eef3ea" stroke="#9fb4a6" stroke-width="2"/>',
      '<circle cx="330" cy="64" r="20" fill="#f5f8f2" stroke="#17685f" stroke-width="3"/>',
      '<circle cx="330" cy="64" r="3.5" fill="#17685f"/>',
      '<rect x="192" y="112" width="52" height="36" rx="4" transform="rotate(-24 218 130)" fill="#007f8f" stroke="#00545e" stroke-width="2"/>',
      '<text x="208" y="136" font-size="13" font-weight="700" fill="#fff" transform="rotate(-24 218 130)">m₁</text>',
      '<path d="M244 122 L330 84" stroke="#4a5f56" stroke-width="1.6"/>',
      '<path d="M350 64 L350 120" stroke="#4a5f56" stroke-width="1.6"/>',
      '<rect x="326" y="120" width="48" height="46" rx="4" fill="#7a35b8" stroke="#4c1d78" stroke-width="2"/>',
      '<text x="342" y="149" font-size="13" font-weight="700" fill="#fff">m₂</text>',
      '<line x1="244" y1="122" x2="300" y2="100" stroke="#922de0" stroke-width="2.2" marker-end="url(#ipT)"/>',
      '<text x="266" y="94" font-size="12" fill="#922de0">T</text>',
      '<line x1="350" y1="114" x2="350" y2="88" stroke="#922de0" stroke-width="2.2" marker-end="url(#ipT)"/>',
      '<text x="358" y="108" font-size="12" fill="#922de0">T</text>',
      '<text x="30" y="216" font-size="11" fill="#586d63">a = (m₂g − m₁g sinθ − μk m₁g cosθ) / (m₁+m₂)</text>',
      '</svg>'
    ].join(''),

    energy: [
      '<svg viewBox="0 0 420 190" role="img" aria-label="Bilanțul energetic pe plan înclinat">',
      '<rect x="52" y="34" width="46" height="118" rx="4" fill="#dfe9df" stroke="#b7c6bb"/>',
      '<rect x="52" y="92" width="46" height="60" rx="4" fill="#0066ff" opacity=".8"/>',
      '<text x="75" y="166" font-size="10" text-anchor="middle" fill="#586d63">U</text>',
      '<rect x="132" y="34" width="46" height="118" rx="4" fill="#dfe9df" stroke="#b7c6bb"/>',
      '<rect x="132" y="58" width="46" height="94" rx="4" fill="#00a350" opacity=".8"/>',
      '<text x="155" y="166" font-size="10" text-anchor="middle" fill="#586d63">K</text>',
      '<rect x="212" y="34" width="46" height="118" rx="4" fill="#dfe9df" stroke="#b7c6bb"/>',
      '<rect x="212" y="112" width="46" height="40" rx="4" fill="#ff8a00" opacity=".85"/>',
      '<text x="235" y="166" font-size="10" text-anchor="middle" fill="#586d63">Wf</text>',
      '<line x1="300" y1="34" x2="300" y2="152" stroke="#6f8579" stroke-width="2"/>',
      '<rect x="312" y="34" width="46" height="118" rx="4" fill="#dfe9df" stroke="#b7c6bb"/>',
      '<rect x="312" y="34" width="46" height="118" rx="4" fill="#103f3b" opacity=".14"/>',
      '<text x="335" y="166" font-size="10" text-anchor="middle" fill="#586d63">E = K+U</text>',
      '<text x="300" y="26" font-size="10" text-anchor="middle" fill="#586d63">bilanț</text>',
      '<text x="246" y="62" font-size="11" fill="#a66a12">ΔE = Wf &lt; 0</text>',
      '</svg>'
    ].join(''),

    vectorTriangle: [
      '<svg viewBox="0 0 400 200" role="img" aria-label="Triunghiul forțelor pe plan înclinat">',
      '<defs><marker id="vtA" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 6 3 0 6Z" fill="#586d63"/></marker></defs>',
      '<line x1="50" y1="160" x2="350" y2="160" stroke="#b7c6bb" stroke-width="2"/>',
      '<line x1="50" y1="160" x2="300" y2="60" stroke="#9fb4a6" stroke-width="2"/>',
      '<line x1="250" y1="110" x2="250" y2="170" stroke="#0066ff" stroke-width="2.4" marker-end="url(#vtA)"/>',
      '<line x1="250" y1="110" x2="300" y2="130" stroke="#a66a12" stroke-width="2.4" marker-end="url(#vtA)"/>',
      '<line x1="250" y1="110" x2="230" y2="62" stroke="#922de0" stroke-width="2.4" marker-end="url(#vtA)"/>',
      '<text x="258" y="166" font-size="11" fill="#0066ff">G</text>',
      '<text x="292" y="148" font-size="11" fill="#a66a12">Gt</text>',
      '<text x="206" y="66" font-size="11" fill="#922de0">Gn</text>',
      '<text x="140" y="116" font-size="11" fill="#586d63">Gt = G sinθ</text>',
      '<text x="140" y="132" font-size="11" fill="#586d63">Gn = G cosθ</text>',
      '</svg>'
    ].join('')
  };

  /* ---------- Teorie ---------- */
  var THEORY_RO = [
    {
      id: 'plan',
      title: 'Planul înclinat: descompunerea greutății',
      minutes: 6,
      blocks: [
        { type: 'p', html: 'Un corp de masă <em>m</em> așezat pe un plan înclinat cu unghiul <em>θ</em> față de orizontală este apăsat de greutatea <span class="formula"><em>G</em> = <em>m g</em></span>. Planul exercită asupra corpului o reacțiune normală <em>N</em>, perpendiculară pe suprafață. Alegem axa <em>x</em> de-a lungul planului, în sensul coborârii, și axa <em>y</em> perpendiculară pe plan, în sensul ieșirii din plan.' },
        { type: 'p', html: 'Greutatea nu este nici paralelă, nici perpendiculară pe plan. O descompunem în două componente:' },
        { type: 'formula', html: '<span class="formula"><em>G</em><sub>t</sub> = <em>m g</em> sin <em>θ</em></span> — componenta tangențială, care trage corpul în jos pe plan;' },
        { type: 'formula', html: '<span class="formula"><em>G</em><sub>n</sub> = <em>m g</em> cos <em>θ</em></span> — componenta normală, care apasă corpul pe plan.' },
        { type: 'figure', svg: FIG.incline, caption: 'Descompunerea greutății după direcția planului și după normală. Unghiul dintre G și Gn este θ.' },
        { type: 'p', html: 'Pe direcția normalei corpul nu se mișcă, deci rezultanta este nulă. Dacă nu acționează alte forțe pe această direcție:' },
        { type: 'formula', html: '<span class="formula"><em>N</em> = <em>G</em><sub>n</sub> = <em>m g</em> cos <em>θ</em></span>' },
        { type: 'p', html: 'Dacă frecarea este neglijabilă, singura forță pe direcția mișcării este <em>G</em><sub>t</sub>. Din a doua lege a lui Newton:' },
        { type: 'formula', html: '<span class="formula"><em>m a</em> = <em>m g</em> sin <em>θ</em> &nbsp;⇒&nbsp; <em>a</em> = <em>g</em> sin <em>θ</em></span>' },
        { type: 'note', html: '<strong>Observație importantă:</strong> accelerația nu depinde de masa corpului. Două corpuri de mase diferite, lăsate liber pe același plan fără frecare, coboară cu aceeași accelerație. La <em>θ</em> = 0° avem <em>a</em> = 0, iar la <em>θ</em> = 90° regăsim căderea liberă, <em>a</em> = <em>g</em>.' },
        { type: 'p', html: 'Când corpul urcă pe plan, componenta <em>G</em><sub>t</sub> este îndreptată în sens opus mișcării, deci accelerația este negativă dacă axa este orientată în sensul coborârii: <span class="formula"><em>a</em> = −<em>g</em> sin <em>θ</em></span>.' }
      ]
    },
    {
      id: 'frecare',
      title: 'Frecarea: statică și cinetică',
      minutes: 7,
      blocks: [
        { type: 'p', html: 'Frecarea apare la contactul dintre două suprafețe. Forța de frecare este tangentă la suprafață și se opune tendinței de mișcare (frecare statică) sau mișcării efective (frecare cinetică).' },
        { type: 'h3', html: 'Frecarea statică' },
        { type: 'p', html: 'Cât timp corpul nu alunecă, frecarea statică are exact valoarea necesară pentru a echilibra celelalte forțe tangențiale. Ea nu poate depăși însă o valoare maximă:' },
        { type: 'formula', html: '<span class="formula"><em>f</em><sub>s</sub> ≤ <em>μ</em><sub>s</sub> <em>N</em></span>' },
        { type: 'p', html: 'Coeficientul <em>μ</em><sub>s</sub> se numește coeficient de frecare statică. Valoarea maximă <span class="formula"><em>f</em><sub>s,max</sub> = <em>μ</em><sub>s</sub> <em>N</em></span> marchează limita dincolo de care corpul începe să alunece.' },
        { type: 'h3', html: 'Frecarea cinetică' },
        { type: 'p', html: 'După ce corpul începe să alunece, frecarea scade la o valoare aproximativ constantă, orientată împotriva vitezei:' },
        { type: 'formula', html: '<span class="formula"><em>f</em><sub>k</sub> = <em>μ</em><sub>k</sub> <em>N</em></span>' },
        { type: 'p', html: 'În general <span class="formula"><em>μ</em><sub>k</sub> &lt; <em>μ</em><sub>s</sub></span>: este nevoie de o forță mai mare pentru a porni un corp decât pentru a-l menține în mișcare. Frecarea cinetică depinde de perechile de materiale, de starea suprafețelor și, într-o măsură mai mică, de viteză.' },
        { type: 'table', head: ['Pereche de suprafețe', 'μs', 'μk'], rows: [
          ['lemn — lemn', '0,40', '0,20'],
          ['lemn — oțel', '0,40', '0,25'],
          ['oțel — oțel', '0,74', '0,57'],
          ['oțel — aluminiu', '0,61', '0,47'],
          ['cauciuc — asfalt', '0,90', '0,70'],
          ['cauciuc — gheață', '0,15', '0,10'],
          ['oțel — gheață', '0,10', '0,05'],
          ['oțel — teflon', '0,04', '0,04'],
          ['gheață — gheață', '0,10', '0,03']
        ] },
        { type: 'note', html: '<strong>Valori orientative.</strong> Coeficienții reali depind de umiditate, rugozitate, temperatură și de gradul de curățenie al suprafețelor. Tabelul este util pentru calcule didactice, nu pentru proiectarea unui mecanism real.' },
        { type: 'figure', svg: FIG.friction, caption: 'Forța aplicată F, frecarea f, reacțiunea N și greutatea G. La echilibru, f = F.' },
        { type: 'h3', html: 'Unghiul limită' },
        { type: 'p', html: 'Pentru un corp așezat pe un plan înclinat, condiția de echilibru pe direcția planului este <span class="formula"><em>m g</em> sin <em>θ</em> ≤ <em>μ</em><sub>s</sub> <em>m g</em> cos <em>θ</em></span>. Simplificând masa și cosinusul, obținem:' },
        { type: 'formula', html: '<span class="formula">tan <em>θ</em><sub>limită</sub> = <em>μ</em><sub>s</sub></span>' },
        { type: 'p', html: 'Dacă unghiul planului depășește această valoare, corpul pornește singur. De aici se poate măsura experimental coeficientul de frecare statică: înclinăm planul până când corpul începe să alunece.' }
      ]
    },
    {
      id: 'miscare',
      title: 'Mișcarea pe plan cu frecare',
      minutes: 7,
      blocks: [
        { type: 'p', html: 'Pe plan înclinat, frecarea cinetică are modulul <span class="formula"><em>f</em><sub>k</sub> = <em>μ</em><sub>k</sub> <em>m g</em> cos <em>θ</em></span> și este orientată împotriva vitezei. Semnul accelerației depinde de sensul mișcării.' },
        { type: 'h3', html: 'Coborâre' },
        { type: 'p', html: 'Corpul coboară, deci frecarea este orientată în sus pe plan. Cu axa în sensul coborârii:' },
        { type: 'formula', html: '<span class="formula"><em>a</em> = <em>g</em> (sin <em>θ</em> − <em>μ</em><sub>k</sub> cos <em>θ</em>)</span>' },
        { type: 'p', html: 'Corpul pornește singur dacă <span class="formula">tan <em>θ</em> &gt; <em>μ</em><sub>s</sub></span>. Dacă <span class="formula">tan <em>θ</em> ≤ <em>μ</em><sub>s</sub></span>, frecarea statică poate echilibra componenta tangențială și corpul rămâne în repaus.' },
        { type: 'h3', html: 'Urcare' },
        { type: 'p', html: 'Corpul urcă, iar frecarea este orientată în jos pe plan, în același sens cu <em>G</em><sub>t</sub>. Accelerația este negativă dacă axa este orientată în sensul coborârii:' },
        { type: 'formula', html: '<span class="formula"><em>a</em> = −<em>g</em> (sin <em>θ</em> + <em>μ</em><sub>k</sub> cos <em>θ</em>)</span>' },
        { type: 'p', html: 'Mișcarea este uniform încetinită până la oprire. Din ecuația lui Galilei, distanța parcursă până la oprire este:' },
        { type: 'formula', html: '<span class="formula"><em>d</em> = <span class="frac"><span class="num"><em>v</em><sub>0</sub><sup>2</sup></span><span class="den">2 <em>g</em> (sin <em>θ</em> + <em>μ</em><sub>k</sub> cos <em>θ</em>)</span></span></span>' },
        { type: 'p', html: 'După oprire, corpul poate rămâne pe loc sau poate porni înapoi. El coboară din nou numai dacă <span class="formula">tan <em>θ</em> &gt; <em>μ</em><sub>s</sub></span>; altfel frecarea statică îl ține nemișcat.' },
        { type: 'note', html: '<strong>Verificare rapidă:</strong> dacă <em>μ</em><sub>k</sub> = 0, formulele se reduc la <em>a</em> = ±<em>g</em> sin <em>θ</em>, iar la <em>θ</em> = 0° mișcarea este uniformă pe orizontală.' }
      ]
    },
    {
      id: 'scripete',
      title: 'Scripete ideal, fir ideal și legătura dintre corpuri',
      minutes: 8,
      blocks: [
        { type: 'p', html: 'Un fir ideal este inextensibil (lungimea lui nu se schimbă) și fără masă. Un scripete ideal are masă neglijabilă și frecare zero în ax. În aceste condiții, tensiunea din fir are același modul pe toată lungimea lui, iar scripetele schimbă doar direcția forței, nu mărimea ei.' },
        { type: 'h3', html: 'Legătura cinematică' },
        { type: 'p', html: 'Dacă firul trece peste un scripete fix și leagă două corpuri, lungimea totală rămâne constantă:' },
        { type: 'formula', html: '<span class="formula"><em>s</em><sub>1</sub> + <em>s</em><sub>2</sub> = const &nbsp;⇒&nbsp; <em>v</em><sub>1</sub> + <em>v</em><sub>2</sub> = 0 &nbsp;⇒&nbsp; <em>a</em><sub>1</sub> + <em>a</em><sub>2</sub> = 0</span>' },
        { type: 'p', html: 'Aici <em>s</em><sub>1</sub> și <em>s</em><sub>2</sub> se măsoară în sensul depărtării de scripete: pe plan, din vârf în jos pe plan; pentru corpul suspendat, în jos. Când un corp coboară, celălalt urcă, iar accelerațiile au semne opuse.' },
        { type: 'h3', html: 'Mașina Atwood' },
        { type: 'p', html: 'Două corpuri de mase <em>m</em><sub>1</sub> și <em>m</em><sub>2</sub> atârnă de un fir peste un scripete fix. Presupunem <em>m</em><sub>1</sub> &gt; <em>m</em><sub>2</sub>. Scriem a doua lege a lui Newton pentru fiecare corp și eliminăm tensiunea:' },
        { type: 'formula', html: '<span class="formula"><em>a</em> = <span class="frac"><span class="num">(<em>m</em><sub>1</sub> − <em>m</em><sub>2</sub>) <em>g</em></span><span class="den"><em>m</em><sub>1</sub> + <em>m</em><sub>2</sub></span></span></span>' },
        { type: 'formula', html: '<span class="formula"><em>T</em> = <span class="frac"><span class="num">2 <em>m</em><sub>1</sub> <em>m</em><sub>2</sub> <em>g</em></span><span class="den"><em>m</em><sub>1</sub> + <em>m</em><sub>2</sub></span></span></span>' },
        { type: 'figure', svg: FIG.atwood, caption: 'Mașina Atwood. Tensiunea este aceeași pe ambele ramuri ale firului ideal.' },
        { type: 'p', html: 'Tensiunea este mai mică decât greutatea corpului mai greu și mai mare decât greutatea celui mai ușor. Ea nu poate fi niciodată negativă; dacă firul s-ar slăbi, legătura dintre corpuri ar dispărea.' },
        { type: 'h3', html: 'Plan înclinat cu scripete la vârf' },
        { type: 'p', html: 'Un corp de masă <em>m</em><sub>1</sub> stă pe planul înclinat, iar un corp de masă <em>m</em><sub>2</sub> atârnă de firul trecut peste scripetele din vârf. Dacă planul are frecare cinetică <em>μ</em><sub>k</sub> și corpul de pe plan urcă:' },
        { type: 'formula', html: '<span class="formula"><em>a</em> = <span class="frac"><span class="num"><em>m</em><sub>2</sub><em>g</em> − <em>m</em><sub>1</sub><em>g</em> sin <em>θ</em> − <em>μ</em><sub>k</sub> <em>m</em><sub>1</sub><em>g</em> cos <em>θ</em></span><span class="den"><em>m</em><sub>1</sub> + <em>m</em><sub>2</sub></span></span></span>' },
        { type: 'formula', html: '<span class="formula"><em>T</em> = <em>m</em><sub>2</sub>(<em>g</em> − <em>a</em>)</span>' },
        { type: 'figure', svg: FIG.inclinePulley, caption: 'Corp pe plan înclinat legat printr-un fir peste scripete de un corp suspendat.' },
        { type: 'note', html: '<strong>Atenție la sensuri.</strong> Semnul fiecărei forțe se stabilește după sensul pozitiv ales pentru fiecare corp. O greșeală de semn schimbă complet rezultatul, așa că desenează întotdeauna diagrama forțelor înainte de calcule.' }
      ]
    },
    {
      id: 'metoda',
      title: 'Metoda de rezolvare: sistem, izolare, ecuații',
      minutes: 5,
      blocks: [
        { type: 'p', html: 'Problemele de mecanică se rezolvă ordonat. O schemă clară și o alegere consecventă a axelor valorează mai mult decât memoria formulelor.' },
        { type: 'ul', items: [
          '<strong>Desenează sistemul</strong> și marchează unghiurile, scripeții și firele.',
          '<strong>Alege axele</strong> pentru fiecare corp: de obicei pe direcția mișcării și pe normală.',
          '<strong>Desenează forțele</strong> care acționează asupra fiecărui corp, nu unele asupra altora.',
          '<strong>Scrie a doua lege a lui Newton</strong> pe fiecare axă, cu semnele stabilite de sensul pozitiv.',
          '<strong>Adaugă legăturile</strong> dintre corpuri: fir inextensibil, reacțiuni normale, frecare.',
          '<strong>Rezolvă sistemul</strong> de ecuații și verifică unitățile și limitele (μ = 0, θ = 0°, m₂ = 0).'
        ] },
        { type: 'h3', html: 'Sistem sau corp izolat?' },
        { type: 'p', html: 'Când corpurile au aceeași accelerație (în modul), putem trata sistemul ca un singur corp de masă totală și forțe exterioare însumate. Aceasta dă rapid accelerația. Pentru tensiune sau reacțiuni, izolăm un singur corp și scriem ecuația lui.' },
        { type: 'p', html: 'Exemplu: pentru planul înclinat cu scripete, sistemul format din ambele corpuri are masa <span class="formula"><em>m</em><sub>1</sub> + <em>m</em><sub>2</sub></span>, iar forța rezultantă pe direcția mișcării este diferența dintre greutatea corpului suspendat și componentele care se opun.' },
        { type: 'note', html: '<strong>Verificare dimensională:</strong> fiecare termen al unei ecuații trebuie să aibă aceeași unitate. Dacă într-o sumă apar metri și newtoni, ecuația este greșită.' }
      ]
    },
    {
      id: 'energie',
      title: 'Lucru mecanic, energie și putere',
      minutes: 6,
      blocks: [
        { type: 'p', html: 'Lucrul mecanic al unei forțe constante este produsul dintre componenta forței pe direcția deplasării și deplasare:' },
        { type: 'formula', html: '<span class="formula"><em>W</em> = <em>F d</em> cos <em>α</em></span>' },
        { type: 'p', html: 'Lucrul este pozitiv dacă forța are componentă în sensul deplasării, negativ dacă se opune și nul dacă este perpendiculară pe deplasare. Reacțiunea normală nu efectuează lucru pe un plan fix, pentru că este perpendiculară pe deplasare.' },
        { type: 'p', html: 'Teorema variației energiei cinetice spune că lucrul total este egal cu variația energiei cinetice:' },
        { type: 'formula', html: '<span class="formula"><em>W</em><sub>total</sub> = Δ<em>K</em> = <span class="frac"><span class="num">1</span><span class="den">2</span></span> <em>m v</em><sup>2</sup> − <span class="frac"><span class="num">1</span><span class="den">2</span></span> <em>m v</em><sub>0</sub><sup>2</sup></span>' },
        { type: 'p', html: 'Energia potențială gravitațională se măsoară față de un nivel de referință: <span class="formula"><em>U</em> = <em>m g h</em></span>. Energia mecanică este suma dintre energia cinetică și cea potențială:' },
        { type: 'formula', html: '<span class="formula"><em>E</em> = <em>K</em> + <em>U</em></span>' },
        { type: 'p', html: 'Fără frecare, energia mecanică se conservă. Cu frecare, o parte din ea se transformă în căldură. Lucrul frecării cinetice este negativ și are modulul <span class="formula"><em>f</em><sub>k</sub> <em>d</em></span>:' },
        { type: 'formula', html: '<span class="formula">Δ<em>E</em> = <em>W</em><sub>f</sub> = −<em>μ</em><sub>k</sub> <em>N d</em></span>' },
        { type: 'figure', svg: FIG.energy, caption: 'Bilanțul energetic: energia cinetică și potențială scad împreună cu energia disipată prin frecare.' },
        { type: 'p', html: 'Puterea medie este lucrul efectuat în unitatea de timp, iar puterea instantanee este <span class="formula"><em>P</em> = <em>F v</em> cos <em>α</em></span>:' },
        { type: 'formula', html: '<span class="formula"><em>P</em><sub>med</sub> = <span class="frac"><span class="num"><em>W</em></span><span class="den">Δ<em>t</em></span></span></span>' },
        { type: 'note', html: '<strong>Unitatea de lucru și energie:</strong> joule (J). 1 J = 1 N·m. Puterea se măsoară în wați (W); 1 W = 1 J/s.' }
      ]
    },
    {
      id: 'masurare',
      title: 'Măsurarea în laborator și unitățile SI',
      minutes: 5,
      blocks: [
        { type: 'p', html: 'Laboratorul calculează mărimile din modelul newtonian, dar experimentul real are întotdeauna incertitudini. Este important să știi ce măsori direct și ce calculezi.' },
        { type: 'table', head: ['Mărime', 'Simbol', 'Unitate SI', 'Cum se obține'], rows: [
          ['masă', 'm', 'kg', 'cântărire'],
          ['lungime', 's, d', 'm', 'riglă, bandă'],
          ['timp', 't', 's', 'cronometru'],
          ['unghi', 'θ', '° sau rad', 'raportor, aplicație'],
          ['viteză', 'v', 'm/s', 'v = Δs/Δt'],
          ['accelerație', 'a', 'm/s²', 'pantă grafic v(t)'],
          ['forță', 'F', 'N', 'din legea a doua'],
          ['energie', 'E', 'J', 'calcul din m, v, h']
        ] },
        { type: 'h3', html: 'Surse de eroare' },
        { type: 'ul', items: [
          'Frecarea reală nu este perfect constantă; coeficienții variați cu viteza și starea suprafeței.',
          'Planul poate să nu fie perfect drept, iar unghiul măsurat are propria incertitudine.',
          'Firul și scripetele reale au masă și frecare, ceea ce face ca tensiunea să nu fie exact aceeași pe ambele ramuri.',
          'Cronometrarea manuală introduce întârzieri de reacție de ordinul zecimilor de secundă.'
        ] },
        { type: 'p', html: 'Pentru a reduce erorile, repetă măsurătorile, folosește aceleași condiții și compară rezultatul experimental cu predicția teoretică. O diferență mică și sistematică este la fel de informativă ca un rezultat perfect.' },
        { type: 'note', html: '<strong>Bune practici:</strong> scrie unitatea la fiecare rezultat, păstrează un număr rezonabil de cifre semnificative și nu rotunji intermediar mai mult decât permite precizia datelor.' }
      ]
    }
  ];

  var THEORY_EN = [
    {
      id: 'plan',
      title: 'The inclined plane: resolving weight',
      minutes: 6,
      blocks: [
        { type: 'p', html: 'A body of mass <em>m</em> rests on a plane inclined at angle <em>θ</em> to the horizontal and is pressed by its weight <span class="formula"><em>G</em> = <em>m g</em></span>. The plane exerts a normal reaction <em>N</em>, perpendicular to the surface. Take the <em>x</em> axis along the plane, pointing downhill, and the <em>y</em> axis perpendicular to the plane, pointing away from it.' },
        { type: 'p', html: 'Weight is neither parallel nor perpendicular to the plane, so we resolve it into two components:' },
        { type: 'formula', html: '<span class="formula"><em>G</em><sub>t</sub> = <em>m g</em> sin <em>θ</em></span> — the tangential component, pulling the body down the plane;' },
        { type: 'formula', html: '<span class="formula"><em>G</em><sub>n</sub> = <em>m g</em> cos <em>θ</em></span> — the normal component, pressing the body onto the plane.' },
        { type: 'figure', svg: FIG.incline, caption: 'Resolving weight along the plane and along the normal. The angle between G and Gn is θ.' },
        { type: 'p', html: 'There is no motion along the normal, so the resultant there is zero. If no other force acts along that direction:' },
        { type: 'formula', html: '<span class="formula"><em>N</em> = <em>G</em><sub>n</sub> = <em>m g</em> cos <em>θ</em></span>' },
        { type: 'p', html: 'If friction is negligible, the only force along the motion is <em>G</em><sub>t</sub>. Newton’s second law gives:' },
        { type: 'formula', html: '<span class="formula"><em>m a</em> = <em>m g</em> sin <em>θ</em> &nbsp;⇒&nbsp; <em>a</em> = <em>g</em> sin <em>θ</em></span>' },
        { type: 'note', html: '<strong>Important:</strong> the acceleration does not depend on mass. Two bodies of different masses released on the same frictionless plane slide down with the same acceleration. At <em>θ</em> = 0° we get <em>a</em> = 0, and at <em>θ</em> = 90° we recover free fall, <em>a</em> = <em>g</em>.' },
        { type: 'p', html: 'When the body moves up the plane, <em>G</em><sub>t</sub> points against the motion, so the acceleration is negative if the axis points downhill: <span class="formula"><em>a</em> = −<em>g</em> sin <em>θ</em></span>.' }
      ]
    },
    {
      id: 'frecare',
      title: 'Friction: static and kinetic',
      minutes: 7,
      blocks: [
        { type: 'p', html: 'Friction appears at the contact between two surfaces. It is tangent to the surface and opposes the tendency to move (static friction) or the actual motion (kinetic friction).' },
        { type: 'h3', html: 'Static friction' },
        { type: 'p', html: 'While the body does not slide, static friction has exactly the value needed to balance the other tangential forces. It cannot exceed a maximum value, however:' },
        { type: 'formula', html: '<span class="formula"><em>f</em><sub>s</sub> ≤ <em>μ</em><sub>s</sub> <em>N</em></span>' },
        { type: 'p', html: 'The coefficient <em>μ</em><sub>s</sub> is the coefficient of static friction. The maximum value <span class="formula"><em>f</em><sub>s,max</sub> = <em>μ</em><sub>s</sub> <em>N</em></span> marks the limit beyond which the body starts to slide.' },
        { type: 'h3', html: 'Kinetic friction' },
        { type: 'p', html: 'Once the body slides, friction drops to a roughly constant value directed against the velocity:' },
        { type: 'formula', html: '<span class="formula"><em>f</em><sub>k</sub> = <em>μ</em><sub>k</sub> <em>N</em></span>' },
        { type: 'p', html: 'Usually <span class="formula"><em>μ</em><sub>k</sub> &lt; <em>μ</em><sub>s</sub></span>: a larger force is needed to start a body than to keep it moving. Kinetic friction depends on the pair of materials, on surface condition and, to a lesser extent, on speed.' },
        { type: 'table', head: ['Surface pair', 'μs', 'μk'], rows: [
          ['wood — wood', '0.40', '0.20'],
          ['wood — steel', '0.40', '0.25'],
          ['steel — steel', '0.74', '0.57'],
          ['steel — aluminium', '0.61', '0.47'],
          ['rubber — asphalt', '0.90', '0.70'],
          ['rubber — ice', '0.15', '0.10'],
          ['steel — ice', '0.10', '0.05'],
          ['steel — PTFE', '0.04', '0.04'],
          ['ice — ice', '0.10', '0.03']
        ] },
        { type: 'note', html: '<strong>Indicative values.</strong> Real coefficients depend on humidity, roughness, temperature and surface cleanliness. The table is useful for teaching calculations, not for designing real machinery.' },
        { type: 'figure', svg: FIG.friction, caption: 'Applied force F, friction f, normal N and weight G. At equilibrium, f = F.' },
        { type: 'h3', html: 'The limiting angle' },
        { type: 'p', html: 'For a body on an inclined plane, equilibrium along the plane requires <span class="formula"><em>m g</em> sin <em>θ</em> ≤ <em>μ</em><sub>s</sub> <em>m g</em> cos <em>θ</em></span>. Cancelling mass and cosine gives:' },
        { type: 'formula', html: '<span class="formula">tan <em>θ</em><sub>limit</sub> = <em>μ</em><sub>s</sub></span>' },
        { type: 'p', html: 'If the plane angle exceeds this value, the body starts on its own. This is how the coefficient of static friction can be measured: incline the plane until the body begins to slide.' }
      ]
    },
    {
      id: 'miscare',
      title: 'Motion on a plane with friction',
      minutes: 7,
      blocks: [
        { type: 'p', html: 'On an inclined plane, kinetic friction has magnitude <span class="formula"><em>f</em><sub>k</sub> = <em>μ</em><sub>k</sub> <em>m g</em> cos <em>θ</em></span> and points against the velocity. The sign of the acceleration depends on the direction of motion.' },
        { type: 'h3', html: 'Sliding down' },
        { type: 'p', html: 'The body slides down, so friction points up the plane. With the axis pointing downhill:' },
        { type: 'formula', html: '<span class="formula"><em>a</em> = <em>g</em> (sin <em>θ</em> − <em>μ</em><sub>k</sub> cos <em>θ</em>)</span>' },
        { type: 'p', html: 'The body starts by itself if <span class="formula">tan <em>θ</em> &gt; <em>μ</em><sub>s</sub></span>. If <span class="formula">tan <em>θ</em> ≤ <em>μ</em><sub>s</sub></span>, static friction can balance the tangential component and the body stays at rest.' },
        { type: 'h3', html: 'Moving up' },
        { type: 'p', html: 'The body moves up while friction points down the plane, in the same direction as <em>G</em><sub>t</sub>. The acceleration is negative if the axis points downhill:' },
        { type: 'formula', html: '<span class="formula"><em>a</em> = −<em>g</em> (sin <em>θ</em> + <em>μ</em><sub>k</sub> cos <em>θ</em>)</span>' },
        { type: 'p', html: 'The motion is uniformly decelerated until it stops. From Galileo’s equation, the distance travelled before stopping is:' },
        { type: 'formula', html: '<span class="formula"><em>d</em> = <span class="frac"><span class="num"><em>v</em><sub>0</sub><sup>2</sup></span><span class="den">2 <em>g</em> (sin <em>θ</em> + <em>μ</em><sub>k</sub> cos <em>θ</em>)</span></span></span>' },
        { type: 'p', html: 'After stopping, the body may stay in place or start back down. It slides down again only if <span class="formula">tan <em>θ</em> &gt; <em>μ</em><sub>s</sub></span>; otherwise static friction holds it still.' },
        { type: 'note', html: '<strong>Quick check:</strong> with <em>μ</em><sub>k</sub> = 0 the formulas reduce to <em>a</em> = ±<em>g</em> sin <em>θ</em>, and at <em>θ</em> = 0° the motion is uniform on the horizontal.' }
      ]
    },
    {
      id: 'scripete',
      title: 'Ideal pulley, ideal string and the constraint between bodies',
      minutes: 8,
      blocks: [
        { type: 'p', html: 'An ideal string is inextensible (its length does not change) and massless. An ideal pulley has negligible mass and no friction in its axle. Under these conditions the tension has the same magnitude along the whole string, and the pulley changes only the direction of the force, not its magnitude.' },
        { type: 'h3', html: 'The kinematic constraint' },
        { type: 'p', html: 'If the string passes over a fixed pulley and connects two bodies, the total length stays constant:' },
        { type: 'formula', html: '<span class="formula"><em>s</em><sub>1</sub> + <em>s</em><sub>2</sub> = const &nbsp;⇒&nbsp; <em>v</em><sub>1</sub> + <em>v</em><sub>2</sub> = 0 &nbsp;⇒&nbsp; <em>a</em><sub>1</sub> + <em>a</em><sub>2</sub> = 0</span>' },
        { type: 'p', html: 'Here <em>s</em><sub>1</sub> and <em>s</em><sub>2</sub> are measured away from the pulley: along the plane from the top downwards, and downwards for the hanging body. When one body descends, the other rises, and the accelerations have opposite signs.' },
        { type: 'h3', html: 'The Atwood machine' },
        { type: 'p', html: 'Two bodies of masses <em>m</em><sub>1</sub> and <em>m</em><sub>2</sub> hang from a string over a fixed pulley. Assume <em>m</em><sub>1</sub> &gt; <em>m</em><sub>2</sub>. Writing Newton’s second law for each body and eliminating the tension gives:' },
        { type: 'formula', html: '<span class="formula"><em>a</em> = <span class="frac"><span class="num">(<em>m</em><sub>1</sub> − <em>m</em><sub>2</sub>) <em>g</em></span><span class="den"><em>m</em><sub>1</sub> + <em>m</em><sub>2</sub></span></span></span>' },
        { type: 'formula', html: '<span class="formula"><em>T</em> = <span class="frac"><span class="num">2 <em>m</em><sub>1</sub> <em>m</em><sub>2</sub> <em>g</em></span><span class="den"><em>m</em><sub>1</sub> + <em>m</em><sub>2</sub></span></span></span>' },
        { type: 'figure', svg: FIG.atwood, caption: 'The Atwood machine. Tension is the same on both branches of an ideal string.' },
        { type: 'p', html: 'The tension is smaller than the weight of the heavier body and larger than the weight of the lighter one. It can never be negative; if the string went slack, the connection between the bodies would disappear.' },
        { type: 'h3', html: 'Inclined plane with a pulley at the top' },
        { type: 'p', html: 'A body of mass <em>m</em><sub>1</sub> rests on the inclined plane, while a body of mass <em>m</em><sub>2</sub> hangs from the string over the pulley at the top. If the plane has kinetic friction <em>μ</em><sub>k</sub> and the body on the plane moves up:' },
        { type: 'formula', html: '<span class="formula"><em>a</em> = <span class="frac"><span class="num"><em>m</em><sub>2</sub><em>g</em> − <em>m</em><sub>1</sub><em>g</em> sin <em>θ</em> − <em>μ</em><sub>k</sub> <em>m</em><sub>1</sub><em>g</em> cos <em>θ</em></span><span class="den"><em>m</em><sub>1</sub> + <em>m</em><sub>2</sub></span></span></span>' },
        { type: 'formula', html: '<span class="formula"><em>T</em> = <em>m</em><sub>2</sub>(<em>g</em> − <em>a</em>)</span>' },
        { type: 'figure', svg: FIG.inclinePulley, caption: 'A body on the inclined plane connected by a string over a pulley to a hanging body.' },
        { type: 'note', html: '<strong>Mind the directions.</strong> The sign of every force follows the positive direction chosen for each body. A sign error changes the result completely, so always draw the free-body diagram before calculating.' }
      ]
    },
    {
      id: 'metoda',
      title: 'The method: system, free body, equations',
      minutes: 5,
      blocks: [
        { type: 'p', html: 'Mechanics problems are solved in order. A clear diagram and a consistent choice of axes are worth more than memorising formulas.' },
        { type: 'ul', items: [
          '<strong>Draw the system</strong> and mark the angles, pulleys and strings.',
          '<strong>Choose axes</strong> for each body: usually along the motion and along the normal.',
          '<strong>Draw the forces</strong> acting on each body, not those it exerts on others.',
          '<strong>Write Newton’s second law</strong> on each axis, with signs set by the positive direction.',
          '<strong>Add the constraints</strong> between bodies: inextensible string, normal reactions, friction.',
          '<strong>Solve the system</strong> of equations and check units and limits (μ = 0, θ = 0°, m₂ = 0).'
        ] },
        { type: 'h3', html: 'System or single body?' },
        { type: 'p', html: 'When the bodies share the same acceleration (in magnitude), we can treat the system as a single body of total mass and summed external forces. This gives the acceleration quickly. For tension or normal forces, isolate a single body and write its equation.' },
        { type: 'p', html: 'Example: for the inclined plane with a pulley, the system of both bodies has mass <span class="formula"><em>m</em><sub>1</sub> + <em>m</em><sub>2</sub></span>, and the resultant along the motion is the difference between the hanging weight and the components that oppose it.' },
        { type: 'note', html: '<strong>Dimensional check:</strong> every term in an equation must have the same unit. If metres and newtons appear in one sum, the equation is wrong.' }
      ]
    },
    {
      id: 'energie',
      title: 'Mechanical work, energy and power',
      minutes: 6,
      blocks: [
        { type: 'p', html: 'The work done by a constant force is the product of the force component along the displacement and the displacement:' },
        { type: 'formula', html: '<span class="formula"><em>W</em> = <em>F d</em> cos <em>α</em></span>' },
        { type: 'p', html: 'Work is positive if the force has a component along the displacement, negative if it opposes it, and zero if it is perpendicular to the displacement. The normal reaction does no work on a fixed plane, because it is perpendicular to the displacement.' },
        { type: 'p', html: 'The work–kinetic energy theorem states that total work equals the change in kinetic energy:' },
        { type: 'formula', html: '<span class="formula"><em>W</em><sub>total</sub> = Δ<em>K</em> = <span class="frac"><span class="num">1</span><span class="den">2</span></span> <em>m v</em><sup>2</sup> − <span class="frac"><span class="num">1</span><span class="den">2</span></span> <em>m v</em><sub>0</sub><sup>2</sup></span>' },
        { type: 'p', html: 'Gravitational potential energy is measured relative to a reference level: <span class="formula"><em>U</em> = <em>m g h</em></span>. Mechanical energy is the sum of kinetic and potential energy:' },
        { type: 'formula', html: '<span class="formula"><em>E</em> = <em>K</em> + <em>U</em></span>' },
        { type: 'p', html: 'Without friction, mechanical energy is conserved. With friction, part of it turns into heat. The work of kinetic friction is negative and has magnitude <span class="formula"><em>f</em><sub>k</sub> <em>d</em></span>:' },
        { type: 'formula', html: '<span class="formula">Δ<em>E</em> = <em>W</em><sub>f</sub> = −<em>μ</em><sub>k</sub> <em>N d</em></span>' },
        { type: 'figure', svg: FIG.energy, caption: 'Energy balance: kinetic and potential energy decrease together with the energy dissipated by friction.' },
        { type: 'p', html: 'Average power is the work done per unit time, and instantaneous power is <span class="formula"><em>P</em> = <em>F v</em> cos <em>α</em></span>:' },
        { type: 'formula', html: '<span class="formula"><em>P</em><sub>avg</sub> = <span class="frac"><span class="num"><em>W</em></span><span class="den">Δ<em>t</em></span></span></span>' },
        { type: 'note', html: '<strong>Units:</strong> the joule (J) is the unit of work and energy. 1 J = 1 N·m. Power is measured in watts (W); 1 W = 1 J/s.' }
      ]
    },
    {
      id: 'masurare',
      title: 'Measurement in the lab and SI units',
      minutes: 5,
      blocks: [
        { type: 'p', html: 'The lab computes quantities from the Newtonian model, but a real experiment always carries uncertainty. It matters what you measure directly and what you calculate.' },
        { type: 'table', head: ['Quantity', 'Symbol', 'SI unit', 'How it is obtained'], rows: [
          ['mass', 'm', 'kg', 'weighing'],
          ['length', 's, d', 'm', 'ruler, tape'],
          ['time', 't', 's', 'stopwatch'],
          ['angle', 'θ', '° or rad', 'protractor, app'],
          ['speed', 'v', 'm/s', 'v = Δs/Δt'],
          ['acceleration', 'a', 'm/s²', 'slope of v(t)'],
          ['force', 'F', 'N', 'from the second law'],
          ['energy', 'E', 'J', 'from m, v, h']
        ] },
        { type: 'h3', html: 'Sources of error' },
        { type: 'ul', items: [
          'Real friction is not perfectly constant; coefficients vary with speed and surface condition.',
          'The plane may not be perfectly flat, and the measured angle has its own uncertainty.',
          'Real strings and pulleys have mass and friction, so tension is not exactly the same on both sides.',
          'Manual timing introduces reaction delays of the order of tenths of a second.'
        ] },
        { type: 'p', html: 'To reduce errors, repeat the measurements, keep the conditions identical and compare the experimental result with the theoretical prediction. A small systematic difference is as informative as a perfect result.' },
        { type: 'note', html: '<strong>Good practice:</strong> write the unit with every result, keep a reasonable number of significant figures, and do not round intermediate values more than the data precision allows.' }
      ]
    }
  ];

  var EXERCISES = [
    {
      id: 'ex1', preset: 'ideal', unit: 'ms2', answer: 4.905, tolerance: 0.06, decimals: 2,
      ro: {
        title: 'Accelerația pe plan ideal',
        statement: 'Un corp de 2 kg coboară pe un plan înclinat la 30°, fără frecare. Ce accelerație are corpul? (g = 9,81 m/s²)',
        hint: 'Descompune greutatea; masa se simplifică.',
        solution: '<span class="formula"><em>a</em> = <em>g</em> sin <em>θ</em> = 9,81 · sin 30° = 9,81 · 0,5 = 4,905 m/s²</span><br>Accelerația nu depinde de masă. Rezultatul este aproximativ 4,91 m/s².'
      },
      en: {
        title: 'Acceleration on an ideal plane',
        statement: 'A 2 kg body slides down a plane inclined at 30°, without friction. What is its acceleration? (g = 9.81 m/s²)',
        hint: 'Resolve the weight; mass cancels out.',
        solution: '<span class="formula"><em>a</em> = <em>g</em> sin <em>θ</em> = 9.81 · sin 30° = 9.81 · 0.5 = 4.905 m/s²</span><br>The acceleration does not depend on mass. The result is about 4.91 m/s².'
      }
    },
    {
      id: 'ex2', preset: 'incline', unit: 'ms2', answer: 3.206, tolerance: 0.06, decimals: 2,
      ro: {
        title: 'Coborâre cu frecare',
        statement: 'Un corp de 2 kg coboară pe un plan de 30° cu coeficientul de frecare cinetică μk = 0,20. Ce accelerație are? (g = 9,81 m/s²)',
        hint: 'Frecarea cinetică se opune mișcării: a = g(sin θ − μk cos θ).',
        solution: '<span class="formula"><em>a</em> = <em>g</em>(sin <em>θ</em> − <em>μ</em><sub>k</sub> cos <em>θ</em>)</span><br><span class="formula"><em>a</em> = 9,81 · (0,5 − 0,20 · 0,8660) = 9,81 · 0,3268 = 3,206 m/s²</span><br>Frecarea reduce accelerația de la 4,91 m/s² la aproximativ 3,21 m/s².'
      },
      en: {
        title: 'Sliding down with friction',
        statement: 'A 2 kg body slides down a 30° plane with kinetic friction coefficient μk = 0.20. What is its acceleration? (g = 9.81 m/s²)',
        hint: 'Kinetic friction opposes motion: a = g(sin θ − μk cos θ).',
        solution: '<span class="formula"><em>a</em> = <em>g</em>(sin <em>θ</em> − <em>μ</em><sub>k</sub> cos <em>θ</em>)</span><br><span class="formula"><em>a</em> = 9.81 · (0.5 − 0.20 · 0.8660) = 9.81 · 0.3268 = 3.206 m/s²</span><br>Friction reduces the acceleration from 4.91 m/s² to about 3.21 m/s².'
      }
    },
    {
      id: 'ex3', unit: 'deg', answer: 21.8, tolerance: 0.4, decimals: 1,
      ro: {
        title: 'Unghiul limită',
        statement: 'Coeficientul de frecare statică dintre lemn și lemn este μs = 0,40. La ce unghi al planului începe corpul să alunece de la sine?',
        hint: 'La limita echilibrului, tan θ = μs.',
        solution: '<span class="formula">tan <em>θ</em> = <em>μ</em><sub>s</sub> = 0,40</span><br><span class="formula"><em>θ</em> = arctan 0,40 = 21,8°</span><br>Peste aproximativ 21,8°, componenta tangențială a greutății depășește frecarea statică maximă.'
      },
      en: {
        title: 'The limiting angle',
        statement: 'The coefficient of static friction between wood and wood is μs = 0.40. At what plane angle does the body start to slide on its own?',
        hint: 'At the equilibrium limit, tan θ = μs.',
        solution: '<span class="formula">tan <em>θ</em> = <em>μ</em><sub>s</sub> = 0.40</span><br><span class="formula"><em>θ</em> = arctan 0.40 = 21.8°</span><br>Above about 21.8°, the tangential component of weight exceeds the maximum static friction.'
      }
    },
    {
      id: 'ex4', preset: 'atwood', unit: 'ms2', answer: 1.962, tolerance: 0.05, decimals: 2,
      ro: {
        title: 'Accelerația mașinii Atwood',
        statement: 'Două corpuri de 3 kg și 2 kg atârnă de un fir ideal peste un scripete ideal. Ce accelerație au corpurile? (g = 9,81 m/s²)',
        hint: 'a = (m1 − m2)g / (m1 + m2).',
        solution: '<span class="formula"><em>a</em> = <span class="frac"><span class="num">(<em>m</em><sub>1</sub> − <em>m</em><sub>2</sub>)<em>g</em></span><span class="den"><em>m</em><sub>1</sub> + <em>m</em><sub>2</sub></span></span> = <span class="frac"><span class="num">(3 − 2) · 9,81</span><span class="den">3 + 2</span></span></span><br><span class="formula"><em>a</em> = 9,81 / 5 = 1,962 m/s²</span><br>Corpul de 3 kg coboară, cel de 2 kg urcă, cu aceeași accelerație în modul.'
      },
      en: {
        title: 'Atwood machine acceleration',
        statement: 'Two bodies of 3 kg and 2 kg hang from an ideal string over an ideal pulley. What is their acceleration? (g = 9.81 m/s²)',
        hint: 'a = (m1 − m2)g / (m1 + m2).',
        solution: '<span class="formula"><em>a</em> = <span class="frac"><span class="num">(<em>m</em><sub>1</sub> − <em>m</em><sub>2</sub>)<em>g</em></span><span class="den"><em>m</em><sub>1</sub> + <em>m</em><sub>2</sub></span></span> = <span class="frac"><span class="num">(3 − 2) · 9.81</span><span class="den">3 + 2</span></span></span><br><span class="formula"><em>a</em> = 9.81 / 5 = 1.962 m/s²</span><br>The 3 kg body descends and the 2 kg body rises, with the same acceleration in magnitude.'
      }
    },
    {
      id: 'ex5', preset: 'atwood', unit: 'N', answer: 23.544, tolerance: 0.35, decimals: 1,
      ro: {
        title: 'Tensiunea în firul Atwood',
        statement: 'Pentru aceeași mașină Atwood (3 kg și 2 kg), ce tensiune are firul? (g = 9,81 m/s²)',
        hint: 'T = 2m1m2g / (m1 + m2), sau T = m1(g − a) pentru corpul care coboară.',
        solution: '<span class="formula"><em>T</em> = <span class="frac"><span class="num">2 <em>m</em><sub>1</sub><em>m</em><sub>2</sub><em>g</em></span><span class="den"><em>m</em><sub>1</sub> + <em>m</em><sub>2</sub></span></span> = <span class="frac"><span class="num">2 · 3 · 2 · 9,81</span><span class="den">5</span></span></span><br><span class="formula"><em>T</em> = 23,544 N ≈ 23,5 N</span><br>Verificare pe corpul de 3 kg, care coboară: <em>m</em><sub>1</sub><em>g</em> − <em>T</em> = <em>m</em><sub>1</sub><em>a</em>, deci T = 3 · (9,81 − 1,962) = 23,544 N.'
      },
      en: {
        title: 'Tension in the Atwood string',
        statement: 'For the same Atwood machine (3 kg and 2 kg), what is the string tension? (g = 9.81 m/s²)',
        hint: 'T = 2m1m2g / (m1 + m2), or T = m1(g − a) for the descending body.',
        solution: '<span class="formula"><em>T</em> = <span class="frac"><span class="num">2 <em>m</em><sub>1</sub><em>m</em><sub>2</sub><em>g</em></span><span class="den"><em>m</em><sub>1</sub> + <em>m</em><sub>2</sub></span></span> = <span class="frac"><span class="num">2 · 3 · 2 · 9.81</span><span class="den">5</span></span></span><br><span class="formula"><em>T</em> = 23.544 N ≈ 23.5 N</span><br>Check with the descending 3 kg body: <em>m</em><sub>1</sub><em>g</em> − <em>T</em> = <em>m</em><sub>1</sub><em>a</em>, so T = 3 · (9.81 − 1.962) = 23.544 N.'
      }
    },
    {
      id: 'ex6', preset: 'incline-pulley', unit: 'N', answer: 16.414, tolerance: 0.35, decimals: 1,
      ro: {
        title: 'Tensiunea pe plan cu scripete',
        statement: 'Un corp de 2 kg stă pe un plan de 30° cu μk = 0,20 și este legat printr-un fir peste scripete de un corp de 2 kg suspendat. Ce tensiune are firul? (g = 9,81 m/s²)',
        hint: 'Mai întâi afli accelerația întregului sistem, apoi T = m2(g − a).',
        solution: '<span class="formula"><em>a</em> = <span class="frac"><span class="num"><em>m</em><sub>2</sub><em>g</em> − <em>m</em><sub>1</sub><em>g</em> sin <em>θ</em> − <em>μ</em><sub>k</sub><em>m</em><sub>1</sub><em>g</em> cos <em>θ</em></span><span class="den"><em>m</em><sub>1</sub> + <em>m</em><sub>2</sub></span></span></span><br><span class="formula"><em>a</em> = (19,62 − 9,81 − 3,398) / 4 = 1,603 m/s²</span><br><span class="formula"><em>T</em> = <em>m</em><sub>2</sub>(<em>g</em> − <em>a</em>) = 2 · (9,81 − 1,603) = 16,414 N</span>'
      },
      en: {
        title: 'Tension on a plane with a pulley',
        statement: 'A 2 kg body on a 30° plane with μk = 0.20 is connected by a string over a pulley to a hanging 2 kg body. What is the string tension? (g = 9.81 m/s²)',
        hint: 'First find the acceleration of the whole system, then T = m2(g − a).',
        solution: '<span class="formula"><em>a</em> = <span class="frac"><span class="num"><em>m</em><sub>2</sub><em>g</em> − <em>m</em><sub>1</sub><em>g</em> sin <em>θ</em> − <em>μ</em><sub>k</sub><em>m</em><sub>1</sub><em>g</em> cos <em>θ</em></span><span class="den"><em>m</em><sub>1</sub> + <em>m</em><sub>2</sub></span></span></span><br><span class="formula"><em>a</em> = (19.62 − 9.81 − 3.398) / 4 = 1.603 m/s²</span><br><span class="formula"><em>T</em> = <em>m</em><sub>2</sub>(<em>g</em> − <em>a</em>) = 2 · (9.81 − 1.603) = 16.414 N</span>'
      }
    },
    {
      id: 'ex7', unit: 'J', answer: 29.43, tolerance: 0.8, decimals: 1,
      ro: {
        title: 'Lucrul frecării',
        statement: 'Un corp de 4 kg este tras uniform pe o suprafață orizontală pe distanța de 3 m. Coeficientul de frecare cinetică este μk = 0,25. Ce modul are lucrul mecanic al frecării? (g = 9,81 m/s²)',
        hint: 'f = μk N, iar pe orizontală N = mg. Lucrul frecării este negativ.',
        solution: '<span class="formula"><em>N</em> = <em>m g</em> = 4 · 9,81 = 39,24 N</span><br><span class="formula"><em>f</em><sub>k</sub> = <em>μ</em><sub>k</sub><em>N</em> = 0,25 · 39,24 = 9,81 N</span><br><span class="formula"><em>W</em><sub>f</sub> = −<em>f</em><sub>k</sub><em>d</em> = −9,81 · 3 = −29,43 J</span><br>Modulul este 29,4 J; semnul negativ arată că frecarea se opune deplasării.'
      },
      en: {
        title: 'Work of friction',
        statement: 'A 4 kg body is pulled uniformly across a horizontal surface over 3 m. The kinetic friction coefficient is μk = 0.25. What is the magnitude of the work done by friction? (g = 9.81 m/s²)',
        hint: 'f = μk N, and on the horizontal N = mg. Friction work is negative.',
        solution: '<span class="formula"><em>N</em> = <em>m g</em> = 4 · 9.81 = 39.24 N</span><br><span class="formula"><em>f</em><sub>k</sub> = <em>μ</em><sub>k</sub><em>N</em> = 0.25 · 39.24 = 9.81 N</span><br><span class="formula"><em>W</em><sub>f</sub> = −<em>f</em><sub>k</sub><em>d</em> = −9.81 · 3 = −29.43 J</span><br>The magnitude is 29.4 J; the negative sign shows that friction opposes the displacement.'
      }
    },
    {
      id: 'ex8', unit: 'ms', answer: 4.429, tolerance: 0.06, decimals: 2,
      ro: {
        title: 'Viteza la baza planului',
        statement: 'Un corp de 1,5 kg coboară 2 m pe un plan de 30°, fără frecare, pornind din repaus. Ce viteză are la capătul de jos? (g = 9,81 m/s²)',
        hint: 'Înălțimea coborâtă este h = d sin θ; folosește conservarea energiei.',
        solution: '<span class="formula"><em>h</em> = <em>d</em> sin <em>θ</em> = 2 · 0,5 = 1 m</span><br><span class="formula"><em>m g h</em> = <span class="frac"><span class="num">1</span><span class="den">2</span></span><em>m v</em><sup>2</sup> ⇒ <em>v</em> = √(2<em>g h</em>)</span><br><span class="formula"><em>v</em> = √(2 · 9,81 · 1) = 4,429 m/s ≈ 4,43 m/s</span><br>Masa nu apare în rezultat: viteza depinde doar de înălțimea coborâtă.'
      },
      en: {
        title: 'Speed at the bottom of the plane',
        statement: 'A 1.5 kg body slides 2 m down a 30° plane without friction, starting from rest. What is its speed at the bottom? (g = 9.81 m/s²)',
        hint: 'The height descended is h = d sin θ; use energy conservation.',
        solution: '<span class="formula"><em>h</em> = <em>d</em> sin <em>θ</em> = 2 · 0.5 = 1 m</span><br><span class="formula"><em>m g h</em> = <span class="frac"><span class="num">1</span><span class="den">2</span></span><em>m v</em><sup>2</sup> ⇒ <em>v</em> = √(2<em>g h</em>)</span><br><span class="formula"><em>v</em> = √(2 · 9.81 · 1) = 4.429 m/s ≈ 4.43 m/s</span><br>Mass does not appear in the result: the speed depends only on the height descended.'
      }
    },
    {
      id: 'ex9', preset: 'static-hold', unit: 'N', answer: 14.715, tolerance: 0.3, decimals: 1,
      ro: {
        title: 'Repaus datorită frecării statice',
        statement: 'Un corp de 2 kg stă pe un plan de 30° (μs = 0,40) și este legat printr-un fir peste scripete de un corp de 1,5 kg suspendat. Sistemul rămâne în repaus. Ce tensiune are firul? (g = 9,81 m/s²)',
        hint: 'Corpul suspendat este în repaus, deci T = m2g.',
        solution: '<span class="formula"><em>T</em> = <em>m</em><sub>2</sub><em>g</em> = 1,5 · 9,81 = 14,715 N</span><br>Verificare pe plan: <em>m</em><sub>1</sub><em>g</em> sin 30° = 9,81 N, deci frecarea statică necesară este 14,715 − 9,81 = 4,905 N. Maximul este μs·m1g·cos30° = 0,40 · 16,99 = 6,80 N, deci echilibrul este posibil.'
      },
      en: {
        title: 'Rest thanks to static friction',
        statement: 'A 2 kg body rests on a 30° plane (μs = 0.40) and is connected by a string over a pulley to a hanging 1.5 kg body. The system stays at rest. What is the string tension? (g = 9.81 m/s²)',
        hint: 'The hanging body is at rest, so T = m2g.',
        solution: '<span class="formula"><em>T</em> = <em>m</em><sub>2</sub><em>g</em> = 1.5 · 9.81 = 14.715 N</span><br>Check on the plane: <em>m</em><sub>1</sub><em>g</em> sin 30° = 9.81 N, so the required static friction is 14.715 − 9.81 = 4.905 N. The maximum is μs·m1g·cos30° = 0.40 · 16.99 = 6.80 N, so equilibrium is possible.'
      }
    }
  ];

  var PROBLEMS = [
    {
      id: 'pr1', preset: 'uphill',
      ro: {
        title: 'Urcare pe plan înclinat, cu frecare',
        summary: 'Un corp urcă, se oprește și rămâne pe loc. Analiză completă, cu energii.',
        blocks: [
          { type: 'p', html: 'Un corp de 1,5 kg este lansat în sus pe un plan înclinat la 20°, cu viteza inițială de 4 m/s. Coeficienții de frecare dintre corp și plan sunt μs = 0,40 și μk = 0,20. Se ia g = 9,81 m/s².' },
          { type: 'h4', html: 'Date' },
          { type: 'p', html: 'm = 1,5 kg; θ = 20°; v₀ = 4 m/s (spre vârf); μs = 0,40; μk = 0,20.' },
          { type: 'h4', html: 'Ce se cere' },
          { type: 'p', html: 'a) accelerația în timpul urcării; b) distanța parcursă până la oprire; c) dacă după oprire corpul rămâne pe loc; d) bilanțul energetic.' },
          { type: 'h4', html: 'Rezolvare' },
          { type: 'p', html: 'Alegem axa Ox în lungul planului, în sensul coborârii. La urcare, viteza este negativă, iar frecarea cinetică este orientată în jos pe plan, în același sens cu componenta tangențială a greutății.' },
          { type: 'formula', html: '<em>a</em> = −<em>g</em>(sin <em>θ</em> + <em>μ</em><sub>k</sub> cos <em>θ</em>) = −9,81 · (0,3420 + 0,20 · 0,9397) = −5,20 m/s²' },
          { type: 'p', html: 'Mișcarea este uniform încetinită. Din <em>v</em>² = <em>v</em>₀² + 2<em>a d</em>, cu <em>v</em> = 0:' },
          { type: 'formula', html: '<em>d</em> = <em>v</em>₀² / (2|<em>a</em>|) = 16 / (2 · 5,20) = 1,54 m' },
          { type: 'p', html: 'Timpul de urcare este <em>t</em> = <em>v</em>₀/|<em>a</em>| = 4 / 5,20 ≈ 0,77 s.' },
          { type: 'p', html: 'După oprire verificăm dacă poate porni înapoi. Componenta tangențială a greutății este <em>m g</em> sin 20° = 5,03 N. Frecarea statică maximă este:' },
          { type: 'formula', html: '<em>f</em><sub>s,max</sub> = <em>μ</em><sub>s</sub> <em>m g</em> cos <em>θ</em> = 0,40 · 1,5 · 9,81 · 0,9397 = 5,53 N' },
          { type: 'p', html: 'Deoarece 5,03 N &lt; 5,53 N, frecarea statică poate echilibra greutatea tangențială: corpul rămâne în repaus după oprire. Condiția este echivalentă cu tan 20° = 0,364 ≤ μs = 0,40.' },
          { type: 'h4', html: 'Bilanț energetic' },
          { type: 'p', html: 'Energia cinetică inițială este <em>K</em>₀ = ½ · 1,5 · 4² = 12 J. La oprire, toată această energie s-a transformat în energie potențială și în căldură prin frecare.' },
          { type: 'formula', html: 'Δ<em>U</em> = <em>m g d</em> sin <em>θ</em> = 1,5 · 9,81 · 1,54 · 0,3420 = 7,75 J' },
          { type: 'formula', html: '|<em>W</em><sub>f</sub>| = <em>μ</em><sub>k</sub> <em>m g</em> cos <em>θ</em> · <em>d</em> = 2,77 · 1,54 = 4,26 J' },
          { type: 'result', html: '7,75 J + 4,26 J ≈ 12 J — bilanțul se închide. Corpul se oprește după 1,54 m și rămâne acolo.' }
        ]
      },
      en: {
        title: 'Moving up an inclined plane with friction',
        summary: 'A body moves up, stops and stays in place. A complete analysis with energy.',
        blocks: [
          { type: 'p', html: 'A 1.5 kg body is launched up a plane inclined at 20° with an initial speed of 4 m/s. The friction coefficients between body and plane are μs = 0.40 and μk = 0.20. Take g = 9.81 m/s².' },
          { type: 'h4', html: 'Given' },
          { type: 'p', html: 'm = 1.5 kg; θ = 20°; v₀ = 4 m/s (up the plane); μs = 0.40; μk = 0.20.' },
          { type: 'h4', html: 'To find' },
          { type: 'p', html: 'a) the acceleration while moving up; b) the distance travelled before stopping; c) whether the body stays in place after stopping; d) the energy balance.' },
          { type: 'h4', html: 'Solution' },
          { type: 'p', html: 'Take the x axis along the plane, pointing downhill. While moving up, the velocity is negative and kinetic friction points down the plane, in the same direction as the tangential component of weight.' },
          { type: 'formula', html: '<em>a</em> = −<em>g</em>(sin <em>θ</em> + <em>μ</em><sub>k</sub> cos <em>θ</em>) = −9.81 · (0.3420 + 0.20 · 0.9397) = −5.20 m/s²' },
          { type: 'p', html: 'The motion is uniformly decelerated. From <em>v</em>² = <em>v</em>₀² + 2<em>a d</em>, with <em>v</em> = 0:' },
          { type: 'formula', html: '<em>d</em> = <em>v</em>₀² / (2|<em>a</em>|) = 16 / (2 · 5.20) = 1.54 m' },
          { type: 'p', html: 'The ascent time is <em>t</em> = <em>v</em>₀/|<em>a</em>| = 4 / 5.20 ≈ 0.77 s.' },
          { type: 'p', html: 'After stopping, check whether it can start back down. The tangential component of weight is <em>m g</em> sin 20° = 5.03 N. The maximum static friction is:' },
          { type: 'formula', html: '<em>f</em><sub>s,max</sub> = <em>μ</em><sub>s</sub> <em>m g</em> cos <em>θ</em> = 0.40 · 1.5 · 9.81 · 0.9397 = 5.53 N' },
          { type: 'p', html: 'Since 5.03 N &lt; 5.53 N, static friction can balance the tangential weight: the body stays at rest after stopping. The condition is equivalent to tan 20° = 0.364 ≤ μs = 0.40.' },
          { type: 'h4', html: 'Energy balance' },
          { type: 'p', html: 'The initial kinetic energy is <em>K</em>₀ = ½ · 1.5 · 4² = 12 J. At the stopping point all of it has turned into potential energy and heat through friction.' },
          { type: 'formula', html: 'Δ<em>U</em> = <em>m g d</em> sin <em>θ</em> = 1.5 · 9.81 · 1.54 · 0.3420 = 7.75 J' },
          { type: 'formula', html: '|<em>W</em><sub>f</sub>| = <em>μ</em><sub>k</sub> <em>m g</em> cos <em>θ</em> · <em>d</em> = 2.77 · 1.54 = 4.26 J' },
          { type: 'result', html: '7.75 J + 4.26 J ≈ 12 J — the balance closes. The body stops after 1.54 m and stays there.' }
        ]
      }
    },
    {
      id: 'pr2', preset: 'incline-pulley',
      ro: {
        title: 'Plan înclinat cu scripete și frecare',
        summary: 'Două corpuri, un fir, frecare pe plan. Accelerția și tensiunea, pas cu pas.',
        blocks: [
          { type: 'p', html: 'Un corp de 2 kg stă pe un plan înclinat la 30° cu μk = 0,20. El este legat printr-un fir ideal, trecut peste un scripete ideal aflat în vârful planului, de un corp de 3 kg care atârnă liber. Sistemul pornește din repaus. Se ia g = 9,81 m/s².' },
          { type: 'h4', html: 'Date' },
          { type: 'p', html: 'm₁ = 2 kg (pe plan); m₂ = 3 kg (suspendat); θ = 30°; μk = 0,20; μs = 0,40.' },
          { type: 'h4', html: 'Strategie' },
          { type: 'p', html: 'Presupunem că m₂ coboară și m₁ urcă pe plan. Alegem pentru fiecare corp axa pozitivă în sensul mișcării: pentru m₁ în sus pe plan, pentru m₂ în jos. Firul ideal impune ca accelerațiile să aibă același modul.' },
          { type: 'p', html: 'Pentru m₁, forțele în lungul planului sunt tensiunea T (în sus) și componenta greutății m₁g sin θ (în jos), plus frecarea cinetică f = μk N (în jos, fiindcă m₁ urcă). Pentru m₂: greutatea m₂g în jos și tensiunea T în sus.' },
          { type: 'formula', html: '<em>T</em> − <em>m</em><sub>1</sub><em>g</em> sin <em>θ</em> − <em>μ</em><sub>k</sub><em>m</em><sub>1</sub><em>g</em> cos <em>θ</em> = <em>m</em><sub>1</sub><em>a</em>' },
          { type: 'formula', html: '<em>m</em><sub>2</sub><em>g</em> − <em>T</em> = <em>m</em><sub>2</sub><em>a</em>' },
          { type: 'p', html: 'Adunând ecuațiile, tensiunea se elimină:' },
          { type: 'formula', html: '<em>a</em> = [<em>m</em><sub>2</sub><em>g</em> − <em>m</em><sub>1</sub><em>g</em>(sin <em>θ</em> + <em>μ</em><sub>k</sub> cos <em>θ</em>)] / (<em>m</em><sub>1</sub> + <em>m</em><sub>2</sub>)' },
          { type: 'formula', html: '<em>a</em> = [29,43 − 2 · 9,81 · (0,5 + 0,20 · 0,8660)] / 5 = (29,43 − 13,21) / 5 = 3,24 m/s²' },
          { type: 'p', html: 'Accelerația este pozitivă, deci presupunerea noastră este corectă: corpul suspendat coboară. Tensiunea rezultă din a doua ecuație:' },
          { type: 'formula', html: '<em>T</em> = <em>m</em><sub>2</sub>(<em>g</em> − <em>a</em>) = 3 · (9,81 − 3,24) = 19,70 N' },
          { type: 'p', html: 'Verificare pe plan: N = m₁g cos 30° = 16,99 N, frecarea cinetică f = 3,40 N. Suma forțelor pe m₁ este T − m₁g sin 30° − f = 19,70 − 9,81 − 3,40 = 6,49 N, iar m₁a = 2 · 3,24 = 6,48 N. Acordul este bun, cu rotunjiri.' },
          { type: 'result', html: 'a ≈ 3,24 m/s²; T ≈ 19,7 N. Corpul de 3 kg coboară, cel de 2 kg urcă pe plan.' }
        ]
      },
      en: {
        title: 'Inclined plane with a pulley and friction',
        summary: 'Two bodies, one string, friction on the plane. Acceleration and tension, step by step.',
        blocks: [
          { type: 'p', html: 'A 2 kg body rests on a plane inclined at 30° with μk = 0.20. It is connected by an ideal string, passing over an ideal pulley at the top of the plane, to a 3 kg body hanging freely. The system starts from rest. Take g = 9.81 m/s².' },
          { type: 'h4', html: 'Given' },
          { type: 'p', html: 'm₁ = 2 kg (on the plane); m₂ = 3 kg (hanging); θ = 30°; μk = 0.20; μs = 0.40.' },
          { type: 'h4', html: 'Strategy' },
          { type: 'p', html: 'Assume m₂ descends and m₁ moves up the plane. For each body take the positive axis along its motion: up the plane for m₁, downwards for m₂. The ideal string forces the accelerations to have the same magnitude.' },
          { type: 'p', html: 'For m₁, the forces along the plane are tension T (up), the weight component m₁g sin θ (down) and kinetic friction f = μk N (down, because m₁ moves up). For m₂: weight m₂g down and tension T up.' },
          { type: 'formula', html: '<em>T</em> − <em>m</em><sub>1</sub><em>g</em> sin <em>θ</em> − <em>μ</em><sub>k</sub><em>m</em><sub>1</sub><em>g</em> cos <em>θ</em> = <em>m</em><sub>1</sub><em>a</em>' },
          { type: 'formula', html: '<em>m</em><sub>2</sub><em>g</em> − <em>T</em> = <em>m</em><sub>2</sub><em>a</em>' },
          { type: 'p', html: 'Adding the equations eliminates the tension:' },
          { type: 'formula', html: '<em>a</em> = [<em>m</em><sub>2</sub><em>g</em> − <em>m</em><sub>1</sub><em>g</em>(sin <em>θ</em> + <em>μ</em><sub>k</sub> cos <em>θ</em>)] / (<em>m</em><sub>1</sub> + <em>m</em><sub>2</sub>)' },
          { type: 'formula', html: '<em>a</em> = [29.43 − 2 · 9.81 · (0.5 + 0.20 · 0.8660)] / 5 = (29.43 − 13.21) / 5 = 3.24 m/s²' },
          { type: 'p', html: 'The acceleration is positive, so our assumption is correct: the hanging body descends. The tension follows from the second equation:' },
          { type: 'formula', html: '<em>T</em> = <em>m</em><sub>2</sub>(<em>g</em> − <em>a</em>) = 3 · (9.81 − 3.24) = 19.70 N' },
          { type: 'p', html: 'Check on the plane: N = m₁g cos 30° = 16.99 N, kinetic friction f = 3.40 N. The net force on m₁ is T − m₁g sin 30° − f = 19.70 − 9.81 − 3.40 = 6.49 N, while m₁a = 2 · 3.24 = 6.48 N. The agreement is good within rounding.' },
          { type: 'result', html: 'a ≈ 3.24 m/s²; T ≈ 19.7 N. The 3 kg body descends and the 2 kg body moves up the plane.' }
        ]
      }
    },
    {
      id: 'pr3', preset: 'atwood',
      ro: {
        title: 'Mașina Atwood: cinematică și energie',
        summary: '3 kg și 2 kg, după 2 s. Accelerație, tensiune, viteză, distanță și bilanț energetic.',
        blocks: [
          { type: 'p', html: 'Două corpuri de 3 kg și 2 kg atârnă de un fir ideal peste un scripete ideal. Sistemul pornește din repaus. Se ia g = 9,81 m/s². Calculăm accelerația, tensiunea și starea după 2 s.' },
          { type: 'h4', html: 'Accelerația și tensiunea' },
          { type: 'formula', html: '<em>a</em> = (<em>m</em><sub>1</sub> − <em>m</em><sub>2</sub>)<em>g</em> / (<em>m</em><sub>1</sub> + <em>m</em><sub>2</sub>) = (3 − 2) · 9,81 / 5 = 1,962 m/s²' },
          { type: 'formula', html: '<em>T</em> = 2<em>m</em><sub>1</sub><em>m</em><sub>2</sub><em>g</em> / (<em>m</em><sub>1</sub> + <em>m</em><sub>2</sub>) = 2 · 3 · 2 · 9,81 / 5 = 23,544 N' },
          { type: 'h4', html: 'După 2 s' },
          { type: 'p', html: 'Mișcarea este uniform accelerată, cu viteză inițială nulă:' },
          { type: 'formula', html: '<em>v</em> = <em>a t</em> = 1,962 · 2 = 3,924 m/s' },
          { type: 'formula', html: '<em>s</em> = ½ <em>a t</em>² = ½ · 1,962 · 4 = 3,924 m' },
          { type: 'p', html: 'Corpul de 3 kg a coborât 3,924 m, iar cel de 2 kg a urcat aceeași distanță, fiindcă firul este inextensibil.' },
          { type: 'h4', html: 'Bilanț energetic' },
          { type: 'p', html: 'Variația energiei cinetice a sistemului este:' },
          { type: 'formula', html: 'Δ<em>K</em> = ½(<em>m</em><sub>1</sub> + <em>m</em><sub>2</sub>)<em>v</em>² = ½ · 5 · 3,924² = 38,50 J' },
          { type: 'p', html: 'Variația energiei potențiale este:' },
          { type: 'formula', html: 'Δ<em>U</em> = (<em>m</em><sub>2</sub> − <em>m</em><sub>1</sub>)<em>g s</em> = (2 − 3) · 9,81 · 3,924 = −38,50 J' },
          { type: 'result', html: 'ΔK + ΔU ≈ 0. Firul ideal și scripetele ideal nu disipă energie; energia potențială pierdută de corpul care coboară se transformă integral în energie cinetică.' }
        ]
      },
      en: {
        title: 'Atwood machine: kinematics and energy',
        summary: '3 kg and 2 kg, after 2 s. Acceleration, tension, speed, distance and energy balance.',
        blocks: [
          { type: 'p', html: 'Two bodies of 3 kg and 2 kg hang from an ideal string over an ideal pulley. The system starts from rest. Take g = 9.81 m/s². Find the acceleration, tension and the state after 2 s.' },
          { type: 'h4', html: 'Acceleration and tension' },
          { type: 'formula', html: '<em>a</em> = (<em>m</em><sub>1</sub> − <em>m</em><sub>2</sub>)<em>g</em> / (<em>m</em><sub>1</sub> + <em>m</em><sub>2</sub>) = (3 − 2) · 9.81 / 5 = 1.962 m/s²' },
          { type: 'formula', html: '<em>T</em> = 2<em>m</em><sub>1</sub><em>m</em><sub>2</sub><em>g</em> / (<em>m</em><sub>1</sub> + <em>m</em><sub>2</sub>) = 2 · 3 · 2 · 9.81 / 5 = 23.544 N' },
          { type: 'h4', html: 'After 2 s' },
          { type: 'p', html: 'The motion is uniformly accelerated from rest:' },
          { type: 'formula', html: '<em>v</em> = <em>a t</em> = 1.962 · 2 = 3.924 m/s' },
          { type: 'formula', html: '<em>s</em> = ½ <em>a t</em>² = ½ · 1.962 · 4 = 3.924 m' },
          { type: 'p', html: 'The 3 kg body has descended 3.924 m and the 2 kg body has risen the same distance, because the string is inextensible.' },
          { type: 'h4', html: 'Energy balance' },
          { type: 'p', html: 'The change in the system’s kinetic energy is:' },
          { type: 'formula', html: 'Δ<em>K</em> = ½(<em>m</em><sub>1</sub> + <em>m</em><sub>2</sub>)<em>v</em>² = ½ · 5 · 3.924² = 38.50 J' },
          { type: 'p', html: 'The change in potential energy is:' },
          { type: 'formula', html: 'Δ<em>U</em> = (<em>m</em><sub>2</sub> − <em>m</em><sub>1</sub>)<em>g s</em> = (2 − 3) · 9.81 · 3.924 = −38.50 J' },
          { type: 'result', html: 'ΔK + ΔU ≈ 0. The ideal string and pulley dissipate no energy; the potential energy lost by the descending body turns entirely into kinetic energy.' }
        ]
      }
    },
    {
      id: 'pr4',
      ro: {
        title: 'Lucru mecanic și energie pe plan înclinat',
        summary: 'Un corp coboară 3 m pe un plan de 25°, cu frecare. Viteza finală din două metode.',
        blocks: [
          { type: 'p', html: 'Un corp de 2 kg coboară 3 m pe un plan înclinat la 25°, pornind din repaus. Coeficientul de frecare cinetică este μk = 0,25. Se ia g = 9,81 m/s². Determinăm viteza la capătul de jos prin energii și verificăm prin cinematică.' },
          { type: 'h4', html: 'Metoda 1: energii' },
          { type: 'p', html: 'Înălțimea coborâtă este:' },
          { type: 'formula', html: '<em>h</em> = <em>d</em> sin <em>θ</em> = 3 · sin 25° = 1,268 m' },
          { type: 'p', html: 'Energia potențială scade cu <em>m g h</em>, iar frecarea disipă <em>μ</em><sub>k</sub><em>m g</em> cos <em>θ · d</em>:' },
          { type: 'formula', html: '|<em>W</em><sub>f</sub>| = 0,25 · 2 · 9,81 · 0,9063 · 3 = 13,34 J' },
          { type: 'formula', html: '<em>K</em> = <em>m g h</em> − |<em>W</em><sub>f</sub>| = 2 · 9,81 · 1,268 − 13,34 = 24,88 − 13,34 = 11,54 J' },
          { type: 'formula', html: '<em>v</em> = √(2<em>K</em>/<em>m</em>) = √(2 · 11,54 / 2) = 3,40 m/s' },
          { type: 'h4', html: 'Metoda 2: cinematică' },
          { type: 'formula', html: '<em>a</em> = <em>g</em>(sin <em>θ</em> − <em>μ</em><sub>k</sub> cos <em>θ</em>) = 9,81 · (0,4226 − 0,25 · 0,9063) = 1,923 m/s²' },
          { type: 'formula', html: '<em>v</em>² = 2<em>a d</em> = 2 · 1,923 · 3 = 11,54 ⇒ <em>v</em> = 3,40 m/s' },
          { type: 'result', html: 'Cele două metode dau același rezultat: v ≈ 3,40 m/s. Diferența dintre energia potențială inițială și energia cinetică finală, 13,34 J, este exact căldura produsă prin frecare.' }
        ]
      },
      en: {
        title: 'Work and energy on an inclined plane',
        summary: 'A body slides 3 m down a 25° plane with friction. Final speed by two methods.',
        blocks: [
          { type: 'p', html: 'A 2 kg body slides 3 m down a plane inclined at 25°, starting from rest. The kinetic friction coefficient is μk = 0.25. Take g = 9.81 m/s². Find the speed at the bottom using energy and verify it with kinematics.' },
          { type: 'h4', html: 'Method 1: energy' },
          { type: 'p', html: 'The height descended is:' },
          { type: 'formula', html: '<em>h</em> = <em>d</em> sin <em>θ</em> = 3 · sin 25° = 1.268 m' },
          { type: 'p', html: 'Potential energy decreases by <em>m g h</em>, while friction dissipates <em>μ</em><sub>k</sub><em>m g</em> cos <em>θ · d</em>:' },
          { type: 'formula', html: '|<em>W</em><sub>f</sub>| = 0.25 · 2 · 9.81 · 0.9063 · 3 = 13.34 J' },
          { type: 'formula', html: '<em>K</em> = <em>m g h</em> − |<em>W</em><sub>f</sub>| = 2 · 9.81 · 1.268 − 13.34 = 24.88 − 13.34 = 11.54 J' },
          { type: 'formula', html: '<em>v</em> = √(2<em>K</em>/<em>m</em>) = √(2 · 11.54 / 2) = 3.40 m/s' },
          { type: 'h4', html: 'Method 2: kinematics' },
          { type: 'formula', html: '<em>a</em> = <em>g</em>(sin <em>θ</em> − <em>μ</em><sub>k</sub> cos <em>θ</em>) = 9.81 · (0.4226 − 0.25 · 0.9063) = 1.923 m/s²' },
          { type: 'formula', html: '<em>v</em>² = 2<em>a d</em> = 2 · 1.923 · 3 = 11.54 ⇒ <em>v</em> = 3.40 m/s' },
          { type: 'result', html: 'Both methods give the same result: v ≈ 3.40 m/s. The difference between initial potential energy and final kinetic energy, 13.34 J, is exactly the heat produced by friction.' }
        ]
      }
    },
    {
      id: 'pr5', preset: 'table-pulley',
      ro: {
        title: 'Masă orizontală cu scripete și frecare',
        summary: '1,2 kg pe masă, 0,8 kg suspendat. Accelerație, tensiune, putere și energie după 1,5 s.',
        blocks: [
          { type: 'p', html: 'Un corp de 1,2 kg stă pe o masă orizontală cu μk = 0,30 și este legat printr-un fir ideal, peste un scripete ideal aflat la marginea mesei, de un corp de 0,8 kg care atârnă. Sistemul pornește din repaus. Se ia g = 9,81 m/s².' },
          { type: 'h4', html: 'Accelerația' },
          { type: 'p', html: 'Pe masă, reacțiunea normală este N = m₁g, deci frecarea cinetică este f = μk m₁g. Firul trage corpul de pe masă spre scripete, iar corpul suspendat coboară. Ecuațiile sunt:' },
          { type: 'formula', html: '<em>T</em> − <em>μ</em><sub>k</sub><em>m</em><sub>1</sub><em>g</em> = <em>m</em><sub>1</sub><em>a</em>' },
          { type: 'formula', html: '<em>m</em><sub>2</sub><em>g</em> − <em>T</em> = <em>m</em><sub>2</sub><em>a</em>' },
          { type: 'formula', html: '<em>a</em> = (<em>m</em><sub>2</sub> − <em>μ</em><sub>k</sub><em>m</em><sub>1</sub>)<em>g</em> / (<em>m</em><sub>1</sub> + <em>m</em><sub>2</sub>) = (0,8 − 0,30 · 1,2) · 9,81 / 2 = 2,158 m/s²' },
          { type: 'formula', html: '<em>T</em> = <em>m</em><sub>2</sub>(<em>g</em> − <em>a</em>) = 0,8 · (9,81 − 2,158) = 6,12 N' },
          { type: 'h4', html: 'După 1,5 s' },
          { type: 'formula', html: '<em>v</em> = <em>a t</em> = 2,158 · 1,5 = 3,237 m/s' },
          { type: 'formula', html: '<em>s</em> = ½<em>a t</em>² = ½ · 2,158 · 2,25 = 2,428 m' },
          { type: 'p', html: 'Puterea instantanee a tensiunii asupra corpului de pe masă este P = T v = 6,12 · 3,237 = 19,8 W. Energia disipată prin frecare în acest timp este:' },
          { type: 'formula', html: '|<em>W</em><sub>f</sub>| = <em>μ</em><sub>k</sub><em>m</em><sub>1</sub><em>g s</em> = 0,30 · 1,2 · 9,81 · 2,428 = 8,58 J' },
          { type: 'p', html: 'Verificare energetică: energia potențială pierdută de corpul suspendat este m₂g s = 0,8 · 9,81 · 2,428 = 19,05 J. Ea se împarte între energia cinetică a sistemului, ½ · 2 · 3,237² = 10,48 J, și căldura de frecare, 8,58 J. Suma este 19,06 J, în acord cu rotunjirile.' },
          { type: 'result', html: 'a ≈ 2,16 m/s²; T ≈ 6,12 N; după 1,5 s viteza este 3,24 m/s, iar frecarea a disipat circa 8,6 J.' }
        ]
      },
      en: {
        title: 'Horizontal table with a pulley and friction',
        summary: '1.2 kg on the table, 0.8 kg hanging. Acceleration, tension, power and energy after 1.5 s.',
        blocks: [
          { type: 'p', html: 'A 1.2 kg body rests on a horizontal table with μk = 0.30 and is connected by an ideal string, over an ideal pulley at the table edge, to a hanging 0.8 kg body. The system starts from rest. Take g = 9.81 m/s².' },
          { type: 'h4', html: 'Acceleration' },
          { type: 'p', html: 'On the table the normal force is N = m₁g, so kinetic friction is f = μk m₁g. The string pulls the body on the table towards the pulley while the hanging body descends. The equations are:' },
          { type: 'formula', html: '<em>T</em> − <em>μ</em><sub>k</sub><em>m</em><sub>1</sub><em>g</em> = <em>m</em><sub>1</sub><em>a</em>' },
          { type: 'formula', html: '<em>m</em><sub>2</sub><em>g</em> − <em>T</em> = <em>m</em><sub>2</sub><em>a</em>' },
          { type: 'formula', html: '<em>a</em> = (<em>m</em><sub>2</sub> − <em>μ</em><sub>k</sub><em>m</em><sub>1</sub>)<em>g</em> / (<em>m</em><sub>1</sub> + <em>m</em><sub>2</sub>) = (0.8 − 0.30 · 1.2) · 9.81 / 2 = 2.158 m/s²' },
          { type: 'formula', html: '<em>T</em> = <em>m</em><sub>2</sub>(<em>g</em> − <em>a</em>) = 0.8 · (9.81 − 2.158) = 6.12 N' },
          { type: 'h4', html: 'After 1.5 s' },
          { type: 'formula', html: '<em>v</em> = <em>a t</em> = 2.158 · 1.5 = 3.237 m/s' },
          { type: 'formula', html: '<em>s</em> = ½<em>a t</em>² = ½ · 2.158 · 2.25 = 2.428 m' },
          { type: 'p', html: 'The instantaneous power of the tension on the body on the table is P = T v = 6.12 · 3.237 = 19.8 W. The energy dissipated by friction during this time is:' },
          { type: 'formula', html: '|<em>W</em><sub>f</sub>| = <em>μ</em><sub>k</sub><em>m</em><sub>1</sub><em>g s</em> = 0.30 · 1.2 · 9.81 · 2.428 = 8.58 J' },
          { type: 'p', html: 'Energy check: the potential energy lost by the hanging body is m₂g s = 0.8 · 9.81 · 2.428 = 19.05 J. It splits between the system’s kinetic energy, ½ · 2 · 3.237² = 10.48 J, and friction heat, 8.58 J. The sum is 19.06 J, consistent within rounding.' },
          { type: 'result', html: 'a ≈ 2.16 m/s²; T ≈ 6.12 N; after 1.5 s the speed is 3.24 m/s, and friction has dissipated about 8.6 J.' }
        ]
      }
    }
  ];

  var QUIZ = [
    {
      id: 'q1', correct: 0,
      ro: {
        question: 'Care este componenta greutății paralelă cu un plan înclinat la unghiul θ?',
        options: ['m g sin θ', 'm g cos θ', 'm g', 'm g tan θ'],
        explanation: 'Greutatea se descompune în Gt = mg sin θ, de-a lungul planului, și Gn = mg cos θ, perpendicular pe plan.'
      },
      en: {
        question: 'What is the component of weight parallel to a plane inclined at angle θ?',
        options: ['m g sin θ', 'm g cos θ', 'm g', 'm g tan θ'],
        explanation: 'Weight resolves into Gt = mg sin θ along the plane and Gn = mg cos θ perpendicular to it.'
      }
    },
    {
      id: 'q2', correct: 1,
      ro: {
        question: 'Un corp stă pe o suprafață orizontală. Ce valoare are reacțiunea normală, dacă nu acționează alte forțe verticale?',
        options: ['N = m g cos θ', 'N = m g', 'N = m g sin θ', 'N = 0'],
        explanation: 'Pe orizontală, θ = 0°, deci cos θ = 1 și N = mg. Reacțiunea normală echilibrează greutatea.'
      },
      en: {
        question: 'A body rests on a horizontal surface. What is the normal reaction if no other vertical forces act?',
        options: ['N = m g cos θ', 'N = m g', 'N = m g sin θ', 'N = 0'],
        explanation: 'On the horizontal, θ = 0°, so cos θ = 1 and N = mg. The normal reaction balances weight.'
      }
    },
    {
      id: 'q3', correct: 1,
      ro: {
        question: 'Valoarea maximă a frecării statice este:',
        options: ['μk N', 'μs N', 'μs m g sin θ', 'întotdeauna zero'],
        explanation: 'Frecarea statică crește cât este nevoie, dar nu poate depăși fs,max = μs N.'
      },
      en: {
        question: 'The maximum value of static friction is:',
        options: ['μk N', 'μs N', 'μs m g sin θ', 'always zero'],
        explanation: 'Static friction grows as needed but cannot exceed fs,max = μs N.'
      }
    },
    {
      id: 'q4', correct: 2,
      ro: {
        question: 'Condiția ca un corp să înceapă să alunece de la sine pe un plan înclinat este:',
        options: ['sin θ = μs', 'cos θ = μs', 'tan θ = μs', 'tan θ = μk'],
        explanation: 'La limita echilibrului, mg sin θ = μs mg cos θ, deci tan θ = μs. Peste acest unghi, corpul pornește.'
      },
      en: {
        question: 'The condition for a body to start sliding on its own down an inclined plane is:',
        options: ['sin θ = μs', 'cos θ = μs', 'tan θ = μs', 'tan θ = μk'],
        explanation: 'At the equilibrium limit, mg sin θ = μs mg cos θ, so tan θ = μs. Above this angle the body starts.'
      }
    },
    {
      id: 'q5', correct: 2,
      ro: {
        question: 'Într-o mașină Atwood cu masele m1 > m2, accelerația corpurilor este:',
        options: ['(m1 + m2)g / (m1 − m2)', 'm1g / (m1 + m2)', '(m1 − m2)g / (m1 + m2)', 'g'],
        explanation: 'Adunând ecuațiile celor două corpuri, tensiunea se elimină și rezultă a = (m1 − m2)g/(m1 + m2).'
      },
      en: {
        question: 'In an Atwood machine with masses m1 > m2, the acceleration of the bodies is:',
        options: ['(m1 + m2)g / (m1 − m2)', 'm1g / (m1 + m2)', '(m1 − m2)g / (m1 + m2)', 'g'],
        explanation: 'Adding the equations for the two bodies eliminates tension and gives a = (m1 − m2)g/(m1 + m2).'
      }
    },
    {
      id: 'q6', correct: 3,
      ro: {
        question: 'Ce proprietate are tensiunea într-un fir ideal care trece peste un scripete ideal?',
        options: ['Este mai mare pe ramura corpului mai greu', 'Depinde de lungimea firului', 'Este nulă când corpurile se mișcă', 'Are același modul pe ambele ramuri'],
        explanation: 'Firul ideal are masă neglijabilă, iar scripetele ideal nu are frecare, deci tensiunea are același modul pe toată lungimea firului.'
      },
      en: {
        question: 'What property does tension have in an ideal string over an ideal pulley?',
        options: ['It is larger on the heavier body’s side', 'It depends on the string length', 'It is zero while the bodies move', 'It has the same magnitude on both branches'],
        explanation: 'An ideal string is massless and an ideal pulley has no friction, so tension has the same magnitude along the whole string.'
      }
    },
    {
      id: 'q7', correct: 1,
      ro: {
        question: 'Un corp este lăsat liber pe un plan înclinat fără frecare. De ce depinde accelerația lui?',
        options: ['De masa corpului', 'De unghiul planului și de g', 'De lungimea planului', 'De materialul corpului'],
        explanation: 'a = g sin θ. Masa se simplifică, iar lungimea planului nu influențează accelerația.'
      },
      en: {
        question: 'A body is released on a frictionless inclined plane. What does its acceleration depend on?',
        options: ['The mass of the body', 'The plane angle and g', 'The length of the plane', 'The material of the body'],
        explanation: 'a = g sin θ. Mass cancels out, and the length of the plane does not affect acceleration.'
      }
    },
    {
      id: 'q8', correct: 2,
      ro: {
        question: 'Frecarea cinetică acționează:',
        options: ['În sensul vitezei', 'Perpendicular pe suprafață', 'Împotriva vitezei', 'Numai când corpul este în repaus'],
        explanation: 'Frecarea cinetică se opune mișcării relative a suprafețelor, deci este orientată împotriva vitezei.'
      },
      en: {
        question: 'Kinetic friction acts:',
        options: ['Along the velocity', 'Perpendicular to the surface', 'Against the velocity', 'Only when the body is at rest'],
        explanation: 'Kinetic friction opposes the relative motion of the surfaces, so it points against the velocity.'
      }
    },
    {
      id: 'q9', correct: 0,
      ro: {
        question: 'Energia potențială gravitațională a unui corp crește când:',
        options: ['Corpul urcă', 'Corpul coboară', 'Corpul se mișcă orizontal', 'Corpul se oprește'],
        explanation: 'U = mgh, iar h crește când corpul urcă față de nivelul de referință.'
      },
      en: {
        question: 'The gravitational potential energy of a body increases when:',
        options: ['The body rises', 'The body descends', 'The body moves horizontally', 'The body stops'],
        explanation: 'U = mgh, and h increases when the body rises above the reference level.'
      }
    },
    {
      id: 'q10', correct: 3,
      ro: {
        question: 'Ce se întâmplă cu energia mecanică a unui sistem în care acționează frecarea?',
        options: ['Crește', 'Rămâne constantă', 'Devine nulă imediat', 'Scade, transformându-se parțial în căldură'],
        explanation: 'Lucrul frecării este negativ: o parte din energia mecanică se transformă în energie internă (căldură).'
      },
      en: {
        question: 'What happens to the mechanical energy of a system in which friction acts?',
        options: ['It increases', 'It stays constant', 'It becomes zero immediately', 'It decreases, partly turning into heat'],
        explanation: 'Friction does negative work: part of the mechanical energy turns into internal energy (heat).'
      }
    }
  ];

  root.MecanicaContent = {
    fig: FIG,
    theory: { ro: THEORY_RO, en: THEORY_EN },
    exercises: { ro: EXERCISES, en: EXERCISES },
    problems: { ro: PROBLEMS, en: PROBLEMS },
    quiz: QUIZ
  };
})(typeof window !== 'undefined' ? window : globalThis);
