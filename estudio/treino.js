/* Estúdio ICM · Treinar: visão geral, sequência de dias, aquecimento guiado por curso, afinador e metrônomo */
(() => {
const R = window.ESTUDIO_REP; if (!R) return;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PT = ['Dó', 'Dó#', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Fá#', 'Sol', 'Lá♭', 'Lá', 'Si♭', 'Si'];
const LT = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const CURSOS = ['Canto', 'Violão', 'Guitarra', 'Baixo', 'Bateria', 'Saxofone', 'Teclado'];
const ICON = { Canto: '🎤', Violão: '🎸', Guitarra: '🎸', Baixo: '🎸', Bateria: '🥁', Saxofone: '🎷', Teclado: '🎹' };
let curso = (() => { try { return JSON.parse(localStorage.getItem('estudio_curso')); } catch (e) { return null; } })();
const setCurso = c => { curso = c; try { localStorage.setItem('estudio_curso', JSON.stringify(c)); } catch (e) {} };

/* ---------- aquecimentos ---------- */
const S5 = [0, 2, 4, 5, 7, 5, 4, 2, 0], ARP = [0, 4, 7, 4, 0], S3 = [0, 2, 4, 2, 0];
const resp = { tipo: 'resp', t: 'Respiração', d: 'Inspire pelo nariz enchendo a barriga, segure o ar e solte bem devagar fazendo "sss".', ciclos: 4 };
const along = (o = '') => ({ tipo: 'timer', s: 60, t: 'Alongar mãos e punhos', d: 'Abra e feche as mãos, gire os punhos para os dois lados e alongue cada dedo com cuidado.' + o });
const AQ = {
  Canto: [resp,
    { tipo: 'piano', t: 'Vibração de lábios "brrr"', d: 'Lábios soltos fazendo "brrr", seguindo as notas do piano. Sem forçar.', pat: S5, passos: 5 },
    { tipo: 'piano', t: 'Humming "mmm"', d: 'Boca fechada, sinta a vibração no rosto. Siga o piano.', pat: S3, passos: 5 },
    { tipo: 'piano', t: 'Arpejo "mi-mê-má-mô-mu"', d: 'Uma vogal por rodada, boca bem aberta no "má".', pat: ARP, passos: 6 },
    { tipo: 'timer', s: 45, t: 'Sirene "uuu"', d: 'Deslize a voz do grave ao agudo e volte, como uma sirene. Leve e sem apertar a garganta.' }],
  Violão: [along(),
    { tipo: 'timer', s: 90, bpm: 60, t: 'Cromático 1-2-3-4', d: 'Em cada corda, dedos 1, 2, 3 e 4 nas casas 1 a 4. Uma nota por clique. Desça e suba as 6 cordas.' },
    { tipo: 'timer', s: 90, bpm: 70, t: 'Troca de acordes', d: 'G → C → D → Em, um acorde a cada 4 cliques. Troque sem perder o tempo.' },
    { tipo: 'timer', s: 90, bpm: 80, t: 'Escala maior', d: 'Escala de Dó maior (ou a que o professor passou), subindo e descendo, uma nota por clique.' },
    { tipo: 'timer', s: 60, bpm: 90, t: 'Batida ou dedilhado', d: 'Faça a batida da música que você está estudando, junto com o metrônomo.' }],
  Baixo: [along(),
    { tipo: 'timer', s: 90, bpm: 60, t: 'Cromático 1-2-3-4', d: 'Dedos 1, 2, 3 e 4 nas casas 1 a 4, nas 4 cordas. Uma nota por clique, som igual em todas.' },
    { tipo: 'timer', s: 90, bpm: 70, t: 'Escala maior', d: 'Escala maior a partir do Lá (corda E, casa 5), subindo e descendo.' },
    { tipo: 'timer', s: 90, bpm: 80, t: 'Groove em semínimas', d: 'Toque E, A, D e G quatro vezes cada, bem em cima do clique, com som curto e firme.' },
    { tipo: 'timer', s: 60, bpm: 80, t: 'Oitavas', d: 'Toque a nota e a oitava (2 casas à frente, 2 cordas acima), alternando no clique.' }],
  Bateria: [{ tipo: 'timer', s: 60, t: 'Alongar punhos e braços', d: 'Gire punhos e ombros, alongue os braços e solte os dedos antes de pegar as baquetas.' },
    { tipo: 'timer', s: 90, bpm: 60, t: 'Toques simples', d: 'D E D E (direita, esquerda), duas batidas por clique. Mesma altura e mesmo volume nas duas mãos.' },
    { tipo: 'timer', s: 90, bpm: 60, t: 'Toques duplos', d: 'D D E E, bem iguais. Deixe a baqueta quicar no segundo toque.' },
    { tipo: 'timer', s: 90, bpm: 70, t: 'Paradiddle', d: 'D E D D · E D E E. Acento no primeiro toque de cada grupo.' },
    { tipo: 'timer', s: 90, bpm: 80, t: 'Groove básico', d: 'Bumbo no 1 e no 3, caixa no 2 e no 4, chimbal em colcheias (dois por clique).' }],
  Saxofone: [resp,
    { tipo: 'timer', s: 120, bpm: 60, t: 'Notas longas', d: 'Sustente cada nota por 8 cliques com som cheio e estável. Desça uma nota e repita.' },
    { tipo: 'timer', s: 90, bpm: 70, t: 'Escala maior', d: 'Escala que o professor passou, subindo e descendo, com o som igual em todas as notas.' },
    { tipo: 'timer', s: 90, bpm: 80, t: 'Legato e staccato', d: 'Toque a escala ligada (legato) e depois separada com a língua (staccato).' },
    { tipo: 'timer', s: 60, t: 'Afinação', d: 'Toque um Sol e um Ré longos e confira no afinador do Estúdio.' }],
  Teclado: [along(),
    { tipo: 'timer', s: 90, bpm: 70, t: 'Cinco dedos', d: 'Dedos 1-2-3-4-5 em Dó-Ré-Mi-Fá-Sol, mão direita, esquerda e depois juntas.' },
    { tipo: 'timer', s: 90, bpm: 70, t: 'Escala de Dó maior', d: 'Uma oitava subindo e descendo, passando o polegar por baixo no Fá.' },
    { tipo: 'timer', s: 90, bpm: 70, t: 'Arpejos', d: 'Dó-Mi-Sol subindo e descendo pelas oitavas, uma nota por clique.' },
    { tipo: 'timer', s: 60, bpm: 60, t: 'Acordes', d: 'C → F → G → C, um acorde a cada 4 cliques, mão esquerda no baixo.' }]
};
AQ.Guitarra = AQ.Violão.map(x => x.t === 'Batida ou dedilhado' ? { ...x, t: 'Palhetada alternada', d: 'Uma corda só, palheta para baixo e para cima, duas notas por clique. Depois mude de corda.' } : x);
const VOZ = [['Grave', 45], ['Média', 50], ['Aguda', 57]];
let voz = (() => { try { return JSON.parse(localStorage.getItem('estudio_voz')) ?? 1; } catch (e) { return 1; } })();
const pianoDur = st => st.passos * 2 * (0.9 + st.pat.length * 0.36 + 0.3);
const stepDur = st => st.tipo === 'resp' ? st.ciclos * 16 : st.tipo === 'piano' ? pianoDur(st) : st.s;

/* ---------- visão geral ---------- */
function render() {
  const el = $('#pTre'); if (!el) return;
  const D = R.D(), ev = D.ev, days = new Set(ev.map(e => e.d)), seq = R.curSeq(), hoje = R.today(), feitoHoje = days.has(hoje);
  const now = new Date(), sun = new Date(now); sun.setDate(now.getDate() - now.getDay());
  const week = [...Array(7)].map((_, i) => { const d = new Date(sun); d.setDate(sun.getDate() + i); return { k: ymd(d), l: 'DSTQQSS'[i], fut: ymd(d) > hoje }; });
  const mes = hoje.slice(0, 7), evm = ev.filter(e => e.d.startsWith(mes));
  const n = R.who(), c = curso || 'Canto';
  el.innerHTML = `<div><p class="mut small" style="margin:0">${esc(now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, x => x.toUpperCase()))}</p><h1 style="font-size:28px">${n ? 'Olá, ' + esc(n) : 'Bora treinar?'}</h1></div>
    <div class="card" style="background:linear-gradient(150deg,#2A1405,#140B02);border-color:#5A3410;display:flex;flex-direction:column;gap:14px">
      <div class="row"><span style="font-size:44px;line-height:1">${seq ? '🔥' : '✨'}</span><span style="flex:1"><b style="font-family:'Space Grotesk',Inter,sans-serif;font-size:30px;line-height:1">${seq ? seq + (seq === 1 ? ' dia' : ' dias') : 'Comece hoje'}</b><span class="small" style="display:block;color:#F2D3AE">${seq ? (feitoHoje ? 'seguidos treinando. Hoje já contou! 💪' : 'seguidos. Treine hoje para não perder!') : 'Treine hoje e comece sua sequência de dias.'}</span></span></div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;text-align:center">${week.map(w => `<div><span class="small" style="color:#C9A57E">${w.l}</span><div style="margin:4px auto 0;width:34px;height:34px;border-radius:17px;display:flex;align-items:center;justify-content:center;font-size:15px;${days.has(w.k) ? 'background:#FFB44D;color:#000;font-weight:700' : w.k === hoje ? 'border:2px dashed #FFB44D' : 'background:#2E1D0C;opacity:' + (w.fut ? '.4' : '1')}">${days.has(w.k) ? '✓' : ''}</div></div>`).join('')}</div>
      ${feitoHoje ? '' : '<button class="btn" id="trHoje" style="background:#FFB44D;color:#000">✓ Treinei hoje</button>'}
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${[[new Set(evm.map(e => e.d)).size, 'dias no mês'], [evm.filter(e => e.kind === 'aquec').length, 'aqueci­mentos'], [evm.filter(e => e.song).length, 'músicas'], [evm.filter(e => e.kind === 'gravacao').length, 'gravações']].map(([v, l]) => `<div class="card" style="padding:10px 6px;text-align:center"><b style="display:block;font-family:'Space Grotesk',Inter,sans-serif;font-size:22px;color:var(--g)">${v}</b><span class="mut" style="font-size:11px;line-height:1.2;display:block">${l}</span></div>`).join('')}</div>
    <button class="card" id="trAq" style="display:flex;gap:14px;align-items:center;text-align:left;width:100%;color:#fff;background:linear-gradient(135deg,#123A16,#0B200D);border-color:#2F7A2A"><span style="font-size:36px" aria-hidden="true">${ICON[c] || '🔥'}</span><span style="flex:1"><b style="display:block;font-size:18px">Aquecimento de ${esc(c.toLowerCase())}</b><span class="small" style="color:#B9E8B4">${(AQ[c] || []).length} exercícios guiados · uns ${Math.round((AQ[c] || []).reduce((a, s) => a + stepDur(s), 0) / 60)} min</span></span><span style="font-size:22px;color:var(--g)">▶</span></button>
    <div class="grid2">
      <button class="card" id="trAf" style="text-align:left;color:#fff;display:flex;flex-direction:column;gap:6px"><span style="font-size:28px">🎯</span><b>Afinador</b><span class="mut small">Voz ou instrumento</span></button>
      <button class="card" id="trMe" style="text-align:left;color:#fff;display:flex;flex-direction:column;gap:6px"><span style="font-size:28px">⏱️</span><b>Metrônomo</b><span class="mut small">${metro.bpm} bpm</span></button>
      <button class="card" id="trTom" style="text-align:left;color:#fff;display:flex;flex-direction:column;gap:6px"><span style="font-size:28px">🎹</span><b>Ouvir o tom</b><span class="mut small">Nota e acorde</span></button>
      <button class="card" data-gotab="retro" style="text-align:left;color:#fff;display:flex;flex-direction:column;gap:6px"><span style="font-size:28px">✨</span><b>Retrospectiva</b><span class="mut small">Seu ano na música</span></button>
    </div>
    <div class="grid2"><button class="btn btn-o" data-gotab="gravar">🎙 Gravar</button><button class="btn btn-o" data-gotab="musicas">🎵 Minhas músicas</button></div>`;
  if ($('#trHoje')) $('#trHoje').onclick = () => { R.logEv('treino', null); R.toast('Treino de hoje marcado! 🔥'); render(); };
  $('#trAq').onclick = aqList; $('#trAf').onclick = afinador; $('#trMe').onclick = metroSheet;
  $('#trTom').onclick = () => { R.openSheet(`<div class="hd"><button class="iconbtn" data-close aria-label="Voltar">←</button><h2 style="font-size:20px;flex:1">Ouvir o tom</h2></div><div id="kbSheet"></div>`); R.kbar('#kbSheet'); };
  $$('[data-gotab]').forEach(b => b.onclick = () => R.tab(b.dataset.gotab));
}

/* ---------- aquecimento ---------- */
function aqList() {
  const c = curso || 'Canto', st = AQ[c];
  R.openSheet(`<div class="hd"><button class="iconbtn" data-close aria-label="Voltar">←</button><h2 style="font-size:20px;flex:1">Aquecimento</h2></div>
    <div class="tools">${CURSOS.map(k => `<button class="chip" data-cur="${k}" aria-pressed="${k === c}">${ICON[k]} ${k}</button>`).join('')}</div>
    ${c === 'Canto' ? `<div class="fld"><span>Sua voz</span><span class="seg2" style="display:grid;grid-template-columns:repeat(3,1fr)">${VOZ.map(([l], i) => `<button data-voz="${i}" aria-pressed="${i === voz}">${l}</button>`).join('')}</span><span class="mut small">Grave: a maioria dos homens. Aguda: a maioria das mulheres e crianças. Na dúvida, use Média.</span></div>` : ''}
    <div class="card" style="padding:4px 14px">${st.map((s, i) => `<div class="row" style="padding:12px 0;border-bottom:1px solid var(--line);align-items:flex-start"><b class="key" style="min-width:32px;height:32px">${i + 1}</b><span style="flex:1"><b style="display:block">${esc(s.t)}</b><span class="mut small">${esc(s.d)}</span></span><span class="mut small" style="flex:none">${mmss(stepDur(s))}${s.bpm ? '<br>' + s.bpm + ' bpm' : ''}</span></div>`).join('')}</div>
    <p class="mut small" style="margin:0">${c === 'Canto' ? 'O piano toca e você repete. Use fone ou deixe o som alto.' : 'O metrônomo toca sozinho nos exercícios com bpm. Se estiver rápido, faça mais devagar: o importante é ficar no tempo.'}</p>
    <button class="btn btn-g" id="aqGo">▶ Começar aquecimento (${Math.round(st.reduce((a, s) => a + stepDur(s), 0) / 60)} min)</button>`);
  $$('[data-cur]').forEach(b => b.onclick = () => { setCurso(b.dataset.cur); aqList(); });
  $$('[data-voz]').forEach(b => b.onclick = () => { voz = +b.dataset.voz; try { localStorage.setItem('estudio_voz', voz); } catch (e) {} aqList(); });
  $('#aqGo').onclick = () => runAq(c, 0);
}
let RUN = null;
function stopRun() { if (!RUN) return; cancelAnimationFrame(RUN.raf); (RUN.nodes || []).forEach(n => { try { n.stop(); } catch (e) {} }); metroStop(); if (R.actx()?.state === 'suspended') R.actx().resume(); RUN = null; }
function runAq(c, i) {
  stopRun(); const steps = AQ[c], st = steps[i], ctx = R.actx(); if (!ctx || !st) return;
  const dur = stepDur(st), t0 = ctx.currentTime + 0.4;
  RUN = { c, i, t0, dur, paused: false, raf: 0 };
  R.openSheet(`<div class="hd"><button class="iconbtn" id="rnX" aria-label="Sair">✕</button><span class="mut small" style="flex:1;text-align:center">${i + 1} de ${steps.length} · ${esc(c)}</span><span style="width:44px"></span></div>
    <div class="bar"><i id="rnAll" style="width:${i / steps.length * 100}%"></i></div>
    <h1 style="font-size:28px;text-align:center;margin-top:8px">${esc(st.t)}</h1>
    <p style="text-align:center;margin:0;color:#D6D6DC">${esc(st.d)}</p>
    <div style="display:flex;flex-direction:column;align-items:center;gap:12px;padding:18px 0">
      <div id="rnVis" style="width:220px;height:220px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle,#1F4D1A,#0B200D);border:3px solid var(--g);transition:transform .9s ease-in-out;text-align:center"><b id="rnBig" style="font-family:'Space Grotesk',Inter,sans-serif;font-size:44px;line-height:1.05"></b><span id="rnSm" class="small" style="color:#B9E8B4;margin-top:4px"></span></div>
      ${st.bpm ? `<div class="row"><span class="mut small">Metrônomo</span><button class="chip" id="rnBm">−</button><b id="rnBpm">${st.bpm}</b><button class="chip" id="rnBp">+</button><span class="mut small">bpm</span></div>` : ''}
    </div>
    <div class="bar"><i id="rnBar"></i></div><p class="mut small" style="margin:-6px 0 0;text-align:center" id="rnT"></p>
    <div style="display:grid;grid-template-columns:1fr 1.3fr 1fr;gap:8px"><button class="btn btn-o" id="rnPrev" ${i ? '' : 'disabled'}>‹ Voltar</button><button class="btn btn-w" id="rnP">⏸ Pausar</button><button class="btn btn-o" id="rnN">Pular ›</button></div>`);
  const vis = $('#rnVis'), big = $('#rnBig'), sm = $('#rnSm');
  RUN.nodes = [];
  if (st.tipo === 'piano') {
    const base = VOZ[voz][1]; let t = t0; const marks = [];
    const seq = [...Array(st.passos).keys(), ...[...Array(st.passos).keys()].reverse()];
    seq.forEach(k => { const r = base + k; marks.push({ t, r }); [0, 4, 7].forEach(iv => R.piano(r + iv - 12 + 12, t, 0.8, 0.14)); R.piano(r - 12, t, 0.8, 0.16); t += 0.9; st.pat.forEach(iv => { R.piano(r + iv, t, 0.42, 0.26); t += 0.36; }); t += 0.3; });
    RUN.marks = marks;
  }
  if (st.bpm) metroStart(st.bpm, 4, t0);
  const tick = () => {
    if (!RUN) return; const el = ctx.currentTime - t0, left = dur - el;
    $('#rnBar').style.width = Math.max(0, Math.min(100, el / dur * 100)) + '%'; $('#rnAll').style.width = ((i + Math.max(0, Math.min(1, el / dur))) / steps.length * 100) + '%';
    $('#rnT').textContent = el < 0 ? 'Prepare-se…' : mmss(left) + ' restantes';
    if (st.tipo === 'resp') { const ph = ((el % 16) + 16) % 16; const [l, s2] = el < 0 ? ['Prepare-se', ''] : ph < 4 ? ['Inspire', mmss(4 - ph)] : ph < 8 ? ['Segure', mmss(8 - ph)] : ['Solte "sss"', mmss(16 - ph)]; big.textContent = l; sm.textContent = el < 0 ? '' : s2 + ' · ciclo ' + Math.min(st.ciclos, Math.floor(el / 16) + 1) + ' de ' + st.ciclos; vis.style.transform = `scale(${el < 0 ? .8 : ph < 4 ? .8 + .3 * ph / 4 : ph < 8 ? 1.1 : 1.1 - .3 * (ph - 8) / 8})`; }
    else if (st.tipo === 'piano') { const m = RUN.marks.filter(x => x.t <= ctx.currentTime).pop() || RUN.marks[0]; big.textContent = PT[m.r % 12]; sm.textContent = LT[m.r % 12] + ' · repita depois do acorde'; }
    else { big.textContent = mmss(left); sm.textContent = st.bpm ? 'siga o clique' : 'no seu ritmo'; }
    if (left <= 0) { metroStop(); if (i + 1 < steps.length) runAq(c, i + 1); else doneAq(c); return; }
    RUN.raf = requestAnimationFrame(tick);
  };
  RUN.raf = requestAnimationFrame(tick);
  $('#rnX').onclick = () => { stopRun(); R.closeSheet(); };
  $('#rnN').onclick = () => { if (i + 1 < steps.length) runAq(c, i + 1); else doneAq(c); };
  $('#rnPrev').onclick = () => runAq(c, i - 1);
  $('#rnP').onclick = async () => { if (ctx.state === 'running') { await ctx.suspend(); $('#rnP').textContent = '▶ Continuar'; } else { await ctx.resume(); $('#rnP').textContent = '⏸ Pausar'; } };
  if ($("#rnBm")) { const ch = d => { metro.bpm = Math.max(30, Math.min(240, metro.bpm + d)); $('#rnBpm').textContent = metro.bpm; }; $("#rnBm").onclick = () => ch(-5); $("#rnBp").onclick = () => ch(5); }
}
function doneAq(c) {
  stopRun(); R.logEv('aquec', null, { curso: c });
  R.openSheet(`<div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px;padding-top:12vh"><span style="font-size:72px">🔥</span><h1 style="font-size:30px">Aquecimento feito!</h1><p class="mut" style="margin:0">${R.curSeq()} ${R.curSeq() === 1 ? 'dia' : 'dias'} seguidos treinando. Agora é hora da música!</p>
    <button class="btn btn-g" id="dnMus" style="width:100%;max-width:340px">🎵 Ir para minhas músicas</button><button class="btn btn-o" data-close style="width:100%;max-width:340px">Fechar</button></div>`);
  $('#dnMus').onclick = () => { R.closeSheet(); R.tab('musicas'); };
}

/* ---------- metrônomo ---------- */
const metro = { bpm: (() => { try { return JSON.parse(localStorage.getItem('estudio_bpm')) || 80; } catch (e) { return 80; } })(), beats: 4, on: false, next: 0, n: 0, timer: 0, q: [], t0: 0 };
function click(t, acc) { const c = R.actx(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = acc ? 1600 : 1000; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(acc ? 0.6 : 0.35, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.06); }
function metroStart(bpm, beats, at) {
  metroStop(); const c = R.actx(); if (!c) return;
  metro.bpm = bpm || metro.bpm; metro.beats = beats || metro.beats; metro.on = true; metro.next = at || c.currentTime + 0.1; metro.n = 0; metro.q = []; metro.t0 = c.currentTime;
  const sched = () => { while (metro.next < c.currentTime + 0.12) { const acc = metro.beats > 1 && metro.n % metro.beats === 0; click(metro.next, acc); metro.q.push({ t: metro.next, b: metro.n % metro.beats }); metro.next += 60 / metro.bpm; metro.n++; } metro.q = metro.q.filter(x => x.t > c.currentTime - 1); };
  sched(); metro.timer = setInterval(sched, 25);
}
function metroStop() { if (metro.on && metro.t0 && R.actx() && R.actx().currentTime - metro.t0 >= 60 && !RUN) R.logEv('metro', null, { bpm: metro.bpm }); metro.on = false; clearInterval(metro.timer); metro.t0 = 0; }
let taps = [];
function metroSheet() {
  const nm = b => b < 60 ? 'Lento' : b < 76 ? 'Adagio' : b < 108 ? 'Andante / Moderato' : b < 132 ? 'Allegro' : b < 168 ? 'Vivace' : 'Presto';
  R.openSheet(`<div class="hd"><button class="iconbtn" data-close aria-label="Voltar">←</button><h2 style="font-size:20px;flex:1">Metrônomo</h2></div>
    <div style="display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 0"><b id="mBpm" style="font-family:'Space Grotesk',Inter,sans-serif;font-size:88px;line-height:1">${metro.bpm}</b><span class="mut">bpm · <span id="mNm">${nm(metro.bpm)}</span></span></div>
    <div id="mDots" style="display:flex;justify-content:center;gap:12px;min-height:34px"></div>
    <div class="row"><button class="btn btn-o" data-mb="-5" style="flex:none;width:60px">−5</button><button class="btn btn-o" data-mb="-1" style="flex:none;width:52px">−</button><input type="range" id="mR" min="30" max="240" value="${metro.bpm}" aria-label="Velocidade" style="flex:1"><button class="btn btn-o" data-mb="1" style="flex:none;width:52px">+</button><button class="btn btn-o" data-mb="5" style="flex:none;width:60px">+5</button></div>
    <div class="fld"><span>Compasso</span><span class="seg2" style="display:grid;grid-template-columns:repeat(5,1fr)">${[[1, 'Sem'], [2, '2/4'], [3, '3/4'], [4, '4/4'], [6, '6/8']].map(([b, l]) => `<button data-mbt="${b}" aria-pressed="${metro.beats === b}">${l}</button>`).join('')}</span></div>
    <div class="grid2"><button class="btn btn-g" id="mGo" style="min-height:60px;font-size:18px">${metro.on ? '■ Parar' : '▶ Tocar'}</button><button class="btn btn-o" id="mTap" style="min-height:60px">👆 Bater o tempo</button></div>
    <p class="mut small" style="margin:0">Bater o tempo: toque no botão no ritmo da música e o metrônomo descobre a velocidade. Dica: comece devagar e suba 5 bpm quando estiver fácil.</p>`);
  const upd = () => { $('#mBpm').textContent = metro.bpm; $('#mR').value = metro.bpm; $('#mNm').textContent = nm(metro.bpm); try { localStorage.setItem('estudio_bpm', metro.bpm); } catch (e) {} };
  const setB = b => { metro.bpm = Math.max(30, Math.min(240, Math.round(b))); upd(); };
  $$('[data-mb]').forEach(b => b.onclick = () => setB(metro.bpm + +b.dataset.mb));
  $('#mR').oninput = e => setB(+e.target.value);
  $$('[data-mbt]').forEach(b => b.onclick = () => { metro.beats = +b.dataset.mbt; $$('[data-mbt]').forEach(x => x.setAttribute('aria-pressed', x === b)); dots(); });
  $('#mGo').onclick = () => { if (metro.on) { metroStop(); $('#mGo').textContent = '▶ Tocar'; } else { metroStart(metro.bpm, metro.beats); $('#mGo').textContent = '■ Parar'; anim(); } };
  $('#mTap').onclick = () => { const t = performance.now(); taps = taps.filter(x => t - x < 2500); taps.push(t); if (taps.length >= 3) { const iv = (taps[taps.length - 1] - taps[0]) / (taps.length - 1); setB(60000 / iv); } };
  const dots = () => { $('#mDots').innerHTML = [...Array(Math.max(1, metro.beats))].map((_, i) => `<i data-dot="${i}" style="width:${i ? 22 : 30}px;height:${i ? 22 : 30}px;border-radius:50%;background:#262626;display:block;align-self:center"></i>`).join(''); };
  dots();
  const anim = () => { if (!metro.on || !$('#mDots')) return; const c = R.actx(), cur = metro.q.filter(x => x.t <= c.currentTime).pop(); $$('[data-dot]').forEach(d => d.style.background = cur && +d.dataset.dot === cur.b % Math.max(1, metro.beats) && c.currentTime - cur.t < 0.15 ? (cur.b === 0 ? 'var(--am)' : 'var(--g)') : '#262626'); requestAnimationFrame(anim); };
  if (metro.on) anim();
}

/* ---------- afinador ---------- */
const AF = { stream: null, an: null, raf: 0, buf: null, hist: [], used: 0, logged: false };
const CORDAS = { Violão: [40, 45, 50, 55, 59, 64], Guitarra: [40, 45, 50, 55, 59, 64], Baixo: [28, 33, 38, 43] };
function detect(buf, sr) {
  let rms = 0; for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i]; rms = Math.sqrt(rms / buf.length); if (rms < 0.012) return -1;
  let r1 = 0, r2 = buf.length - 1; const th = 0.2;
  for (let i = 0; i < buf.length / 2; i++) if (Math.abs(buf[i]) < th) { r1 = i; break; }
  for (let i = 1; i < buf.length / 2; i++) if (Math.abs(buf[buf.length - i]) < th) { r2 = buf.length - i; break; }
  const b = buf.slice(r1, r2), n = b.length, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < n - i; j++) s += b[j] * b[j + i]; c[i] = s; }
  let d = 0; while (d < n - 1 && c[d] > c[d + 1]) d++;
  let mx = -1, mp = -1; for (let i = d; i < n; i++) if (c[i] > mx) { mx = c[i]; mp = i; }
  if (mp <= 0) return -1;
  const x1 = c[mp - 1] || 0, x2 = c[mp], x3 = c[mp + 1] || 0, a = (x1 + x3 - 2 * x2) / 2, bb = (x3 - x1) / 2;
  const T = a ? mp - bb / (2 * a) : mp, f = sr / T; return f > 50 && f < 1400 ? f : -1;
}
async function afinador() {
  const inst = CORDAS[curso] ? curso : null;
  R.openSheet(`<div class="hd"><button class="iconbtn" data-close aria-label="Voltar">←</button><h2 style="font-size:20px;flex:1">Afinador</h2></div>
    <div class="card" style="display:flex;flex-direction:column;align-items:center;gap:8px;padding:24px 16px;text-align:center">
      <b id="afN" style="font-family:'Space Grotesk',Inter,sans-serif;font-size:96px;line-height:1">–</b>
      <span id="afPt" class="mut" style="font-size:18px">Cante ou toque uma nota</span>
      <div style="position:relative;width:100%;height:56px;margin-top:10px"><div style="position:absolute;left:0;right:0;top:24px;height:8px;border-radius:4px;background:linear-gradient(90deg,#5A2020,#5A4210 30%,#1F5A1A 45%,#1F5A1A 55%,#5A4210 70%,#5A2020)"></div><div style="position:absolute;left:50%;top:10px;width:2px;height:36px;background:#fff;opacity:.5"></div><div id="afNd" style="position:absolute;left:50%;top:4px;width:6px;height:48px;margin-left:-3px;border-radius:3px;background:#fff;transition:left .12s"></div></div>
      <div style="display:flex;justify-content:space-between;width:100%" class="mut small"><span>baixo ♭</span><span>certo</span><span>alto ♯</span></div>
      <b id="afMsg" style="font-size:18px;min-height:27px"></b><span id="afHz" class="mut small"></span>
    </div>
    ${inst ? `<div class="card"><b>Cordas do ${esc(inst.toLowerCase())}</b><p class="mut small" style="margin:4px 0 10px">Toque a corda solta. Para ouvir a nota certa, toque no botão.</p><div style="display:grid;grid-template-columns:repeat(${CORDAS[inst].length},1fr);gap:6px">${CORDAS[inst].map((m, i) => `<button class="chip" data-corda="${m}" style="min-height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center"><b style="font-size:17px">${LT[m % 12]}</b><span class="mut" style="font-size:11px">${CORDAS[inst].length - i}ª</span></button>`).join('')}</div></div>` : ''}
    <p class="err" id="afErr" role="alert"></p>
    <p class="mut small" style="margin:0">Fique num lugar silencioso e segure a nota firme por alguns segundos. ${inst ? '' : 'Para ver as cordas do violão, guitarra ou baixo, escolha o curso no Aquecimento.'}</p>`);
  $$('[data-corda]').forEach(b => b.onclick = () => { const c = R.actx(); R.piano(+b.dataset.corda + 12, c.currentTime + 0.02, 2.2, 0.3); });
  try {
    AF.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch (e) { $('#afErr').textContent = 'O navegador não liberou o microfone. Toque no cadeado ao lado do endereço e permita.'; return; }
  const c = R.actx(), src = c.createMediaStreamSource(AF.stream); AF.an = c.createAnalyser(); AF.an.fftSize = 2048; src.connect(AF.an); AF.buf = new Float32Array(2048); AF.hist = []; AF.used = 0; AF.logged = false;
  let last = performance.now();
  const loop = () => {
    if (!AF.an || !$('#afN')) return;
    AF.an.getFloatTimeDomainData(AF.buf); const f = detect(AF.buf, c.sampleRate), now = performance.now();
    if (f > 0) {
      AF.used += now - last; if (!AF.logged && AF.used > 20000) { AF.logged = true; R.logEv('afin', null); }
      const m = 69 + 12 * Math.log2(f / 440); AF.hist.push(m); if (AF.hist.length > 7) AF.hist.shift();
      const sm = AF.hist.slice().sort((a, b) => a - b)[AF.hist.length >> 1], nn = Math.round(sm), cents = Math.round((sm - nn) * 100), ok = Math.abs(cents) <= 8;
      $('#afN').textContent = LT[(nn % 12 + 12) % 12]; $('#afN').style.color = ok ? 'var(--g)' : Math.abs(cents) <= 25 ? 'var(--am)' : '#FF8A8A';
      $('#afPt').textContent = PT[(nn % 12 + 12) % 12] + ' ' + (Math.floor(nn / 12) - 1);
      $('#afNd').style.left = (50 + Math.max(-50, Math.min(50, cents))) + '%'; $('#afNd').style.background = ok ? 'var(--g)' : '#fff';
      $('#afMsg').textContent = ok ? 'Afinado! ✓' : cents < 0 ? 'Um pouco baixo, suba ↑' : 'Um pouco alto, desça ↓'; $('#afMsg').style.color = ok ? 'var(--g)' : '#fff';
      $('#afHz').textContent = f.toFixed(1) + ' Hz · ' + (cents > 0 ? '+' : '') + cents + ' cents';
      $$('[data-corda]').forEach(b => b.style.borderColor = Math.round(sm) === +b.dataset.corda ? 'var(--g)' : '');
    }
    last = now; AF.raf = requestAnimationFrame(loop);
  };
  loop();
}
function stopAf() { cancelAnimationFrame(AF.raf); if (AF.stream) AF.stream.getTracks().forEach(t => t.stop()); AF.stream = null; AF.an = null; }

/* ---------- curso pelo contrato (login do app) ---------- */
async function onUser(u) {
  const sb = R.sb(); if (!u || !sb) { render(); return; }
  try { const { data } = await sb.from('contracts').select('curso,status').eq('student_id', u.id).order('created_at', { ascending: false }).limit(1); const c = data?.[0]?.curso; if (c && AQ[c] && !localStorage.getItem('estudio_curso_manual')) setCurso(c); } catch (e) {}
  render();
}
document.addEventListener('click', e => { if (e.target.closest('[data-cur]')) try { localStorage.setItem('estudio_curso_manual', '1'); } catch (er) {} }, true);

window.TREINO = { render, stop() { stopRun(); metroStop(); stopAf(); }, onUser };
render();
})();
