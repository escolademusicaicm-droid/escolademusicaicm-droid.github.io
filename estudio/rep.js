/* Estúdio ICM · Músicas (tom, letra, link, playback), Playlists (tocar/cantar) e Retrospectiva.
   Tudo fica salvo neste aparelho (localStorage + IndexedDB para os playbacks). */
(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = m => { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => t.style.display = 'none', 3200); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dBR = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const COLORS = ['#4FE03A', '#FFB44D', '#7FB2FF', '#FF8AB3', '#B49BFF', '#5CE1E6', '#FFD84D', '#FF9A6B'];
const colorOf = s => COLORS[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

/* ---------- dados ---------- */
const KEY = 'estudio_rep';
let D = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
D.songs = D.songs || []; D.pls = D.pls || []; D.ev = D.ev || []; D.del = D.del || []; D.desde = D.desde || today();
const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { toast('O celular está sem espaço para salvar.'); } };
const save = () => { D.mod = Date.now(); saveLocal(); queuePush(); };
saveLocal();
const tomb = (...ids) => ids.forEach(i => { if (i && !D.del.includes(i)) D.del.push(i); });
const song = id => D.songs.find(s => s.id === id);
const logEv = (kind, songId, extra = {}) => { D.ev.push({ id: uid(), d: today(), kind, song: songId || null, ...extra }); save(); };

/* playbacks guardados (IndexedDB) */
const idb = () => new Promise((res, rej) => { const r = indexedDB.open('estudio', 1); r.onupgradeneeded = () => r.result.createObjectStore('pb'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function pbPut(id, v) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction('pb', 'readwrite'); v === null ? t.objectStore('pb').delete(id) : t.objectStore('pb').put(v, id); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
async function pbGet(id) { const db = await idb(); return new Promise((res, rej) => { const r = db.transaction('pb').objectStore('pb').get(id); r.onsuccess = () => res(r.result || null); r.onerror = () => rej(r.error); }); }

/* ---------- tons e cifras ---------- */
const SH = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], FL = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, Fb: 4, 'E#': 5, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11, Cb: 11, 'B#': 0 };
const parseKey = k => { const m = /^([A-G][#b]?)(m?)$/.exec(k || ''); return m && NOTE[m[1]] != null ? { n: NOTE[m[1]], min: !!m[2] } : null; };
const useFlats = k => { const p = parseKey(k); if (!p) return false; const maj = p.min ? (p.n + 3) % 12 : p.n; return [5, 10, 3, 8, 1].includes(maj); };
const shift = (from, to) => { const a = parseKey(from), b = parseKey(to); if (!a || !b) return 0; let s = ((b.n - a.n) % 12 + 12) % 12; if (s > 6) s -= 12; return s; };
const trNote = (n, s, fl) => { const i = NOTE[n]; return i == null ? n : (fl ? FL : SH)[((i + s) % 12 + 12) % 12]; };
const trKey = (k, s) => { const p = /^([A-G][#b]?)(m?)$/.exec(k || ''); if (!p) return k; const nk = trNote(p[1], s, false) + p[2]; return trNote(p[1], s, useFlats(nk)) + p[2]; };
const CH = /^\(?([A-G][#b]?)((?:m|maj|min|dim|aug|sus|add|M|º|°|\+|-|[0-9]|\(|\)|#|b)*)(?:\/([A-G][#b]?))?\)?$/;
const isChordLine = l => { const t = l.trim().split(/\s+/).filter(x => x && !/^[|\-–.x]+$/.test(x)); return t.length > 0 && t.every(x => CH.test(x)); };
function renderLyrics(text, s, target) {
  const fl = useFlats(target); let mono = false;
  const lines = String(text || '').split('\n').map(l => {
    if (/^\s*\[[^\]]+\]\s*$/.test(l) && !/^\s*\[[A-G]/.test(l) || /^\s*(Intro|Refrão|Ponte|Verso|Pré|Final|Solo)\b.*:?\s*$/i.test(l)) return `<span class="sec">${esc(l)}</span>`;
    if (isChordLine(l)) { mono = true; return `<span class="ch">${esc(l.replace(/\S+/g, w => { const m = CH.exec(w); if (!m) return w; const out = trNote(m[1], s, fl) + m[2] + (m[3] ? '/' + trNote(m[3], s, fl) : ''); return w.startsWith('(') ? '(' + out + ')' : out; }))}</span>`; }
    return esc(l).replace(/\[([A-G][#b]?[^\]\s]*)\]/g, (all, c) => { const m = CH.exec(c); if (!m) return all; return `<span class="ch">[${trNote(m[1], s, fl) + m[2] + (m[3] ? '/' + trNote(m[3], s, fl) : '')}]</span>`; });
  });
  return { html: lines.join('\n'), mono };
}

/* ---------- abas ---------- */
const TABS = { treinar: '#pTre', gravar: '#pGravar', musicas: '#pMus', playlists: '#pPl', retro: '#pRet' };
function tab(t) {
  Object.entries(TABS).forEach(([k, s]) => $(s).classList.toggle('hide', k !== t));
  $$('.tabbar button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t));
  if (t !== 'treinar') window.TREINO?.stop?.();
  if (t === 'musicas') rMus(); if (t === 'playlists') rPl(); if (t === 'retro') rRet(); if (t === 'treinar') window.TREINO?.render?.();
  window.scrollTo(0, 0);
}
$$('.tabbar button').forEach(b => b.onclick = () => tab(b.dataset.t));

/* ---------- MÚSICAS ---------- */
let q = '';
const songRow = (s, i, k, extra = '') => `<button class="song" data-song="${s.id}"${extra}>${i != null ? `<span class="num">${i}</span>` : ''}<span class="av" style="background:${colorOf(s.titulo)}">${esc((s.titulo || '?').trim()[0]?.toUpperCase())}</span><span class="t"><b>${esc(s.titulo)}</b><span>${esc(s.artista || 'Sem artista')}</span><span class="ic">${s.letra ? '<span title="Tem letra">📝</span>' : ''}${s.temPb ? '<span title="Tem playback">🎧</span>' : ''}${s.link ? '<span title="Tem link">▶</span>' : ''}</span></span>${k || s.tom ? `<span class="key">${esc(k || s.tom)}</span>` : ''}</button>`;
function rMus() {
  const list = D.songs.filter(s => !q || (s.titulo + ' ' + (s.artista || '')).toLowerCase().includes(q)).sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt'));
  $('#musList').innerHTML = list.length ? list.map(s => songRow(s)).join('') : `<p class="empty">${D.songs.length ? 'Nenhuma música com esse nome.' : 'Seu repertório está vazio.<br>Toque em <b>+ Nova música</b> para começar.'}</p>`;
  $('#musCount').textContent = D.songs.length ? D.songs.length + (D.songs.length === 1 ? ' música' : ' músicas') : '';
}
$('#musQ').oninput = e => { q = e.target.value.trim().toLowerCase(); rMus(); };
document.addEventListener('click', e => { const b = e.target.closest('[data-song]'); if (b && !b.closest('#plEdit')) viewSong(b.dataset.song); });

const keyPicker = (id, val) => `<div class="ksel" id="${id}" role="group">${KEYS.map(k => `<button type="button" data-k="${k}" aria-pressed="${parseKey(val)?.n === NOTE[k]}">${k}</button>`).join('')}</div><label class="row small" style="margin-top:6px;min-height:36px"><input type="checkbox" id="${id}m" ${parseKey(val)?.min ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--g)"> Tom menor (m)</label>`;
const readKey = id => { const b = $(`#${id} [aria-pressed=true]`); return b ? b.dataset.k + ($(`#${id}m`).checked ? 'm' : '') : ''; };
document.addEventListener('click', e => { const b = e.target.closest('.ksel button'); if (!b) return; const on = b.getAttribute('aria-pressed') === 'true'; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', String(!on)); });

function openSheet(html) { const sh = $('#sheet'); sh.innerHTML = `<div class="in">${html}</div>`; sh.classList.add('on'); sh.scrollTop = 0; document.body.style.overflow = 'hidden'; }
function closeSheet() { window.TREINO?.stop?.(); $('#sheet').classList.remove('on'); document.body.style.overflow = ''; window.TREINO?.render?.(); }
document.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });

let pbNew = null;
function editSong(id) {
  const s = id ? song(id) : { titulo: '', artista: '', tomOrig: '', tom: '', letra: '', link: '', obs: '' };
  pbNew = undefined;
  openSheet(`<div class="hd"><button class="iconbtn" data-close aria-label="Voltar">←</button><h2 style="font-size:20px;flex:1">${id ? 'Editar música' : 'Nova música'}</h2></div>
    <label class="fld"><span>Nome da música</span><input class="inp" id="eT" value="${esc(s.titulo)}" maxlength="120" placeholder="Ex.: Atos 2"></label>
    <label class="fld"><span>Artista</span><input class="inp" id="eA" value="${esc(s.artista)}" maxlength="80" placeholder="Ex.: Gabriela Rocha"></label>
    <div class="fld"><span>Meu tom <span class="mut" style="font-weight:400">(o tom em que eu canto ou toco)</span></span>${keyPicker('eK', s.tom)}</div>
    <details${s.tomOrig ? ' open' : ''}><summary class="small" style="cursor:pointer;min-height:40px;display:flex;align-items:center;font-weight:600">Tom original da gravação (opcional)</summary>
      <p class="mut small" style="margin:4px 0 8px">Com o tom original, o Estúdio passa as cifras da letra e o playback para o seu tom sozinho.</p>${keyPicker('eO', s.tomOrig)}</details>
    <label class="fld"><span>Letra ou cifra</span><textarea class="ta" id="eL" placeholder="Cole aqui a letra. Pode ter as cifras em cima das linhas.">${esc(s.letra)}</textarea></label>
    <label class="fld"><span>Link para ouvir <span class="mut" style="font-weight:400">(YouTube, Spotify…)</span></span><input class="inp" id="eU" value="${esc(s.link)}" inputmode="url" placeholder="https://"></label>
    <div class="fld"><span>Playback <span class="mut" style="font-weight:400">(arquivo do celular)</span></span>
      <p class="mut small" style="margin:0" id="ePbName">${s.temPb ? '🎧 ' + esc(s.pbNome || 'Playback salvo') : 'Nenhum playback salvo.'}</p>
      <div class="row"><label class="btn btn-o file" style="flex:1">${s.temPb ? 'Trocar playback' : 'Escolher playback'}<input type="file" id="ePb" accept="audio/*,video/*"></label>${s.temPb ? '<button class="btn btn-o" id="ePbX" style="color:var(--mut)">Tirar</button>' : ''}</div></div>
    <label class="fld"><span>Anotações</span><input class="inp" id="eN" value="${esc(s.obs)}" maxlength="200" placeholder="Ex.: respirar antes do refrão"></label>
    <button class="btn btn-g" id="eOk">Salvar música</button>
    ${id ? '<button class="btn btn-o" id="eDel" style="color:#FF8A8A">Apagar música</button>' : ''}`);
  $('#ePb').onchange = ev => { const f = ev.target.files[0]; if (!f) return; pbNew = f; $('#ePbName').textContent = '🎧 ' + f.name + ' (salva ao tocar em Salvar)'; };
  if ($('#ePbX')) $('#ePbX').onclick = () => { pbNew = null; $('#ePbName').textContent = 'O playback vai ser tirado ao salvar.'; };
  $('#eOk').onclick = async () => {
    const t = $('#eT').value.trim(); if (!t) { toast('Escreva o nome da música.'); $('#eT').focus(); return; }
    let link = $('#eU').value.trim(); if (link && !/^https?:\/\//i.test(link)) link = 'https://' + link;
    const v = { titulo: t, artista: $('#eA').value.trim(), tom: readKey('eK'), tomOrig: readKey('eO'), letra: $('#eL').value.replace(/\s+$/, ''), link, obs: $('#eN').value.trim() };
    let s2 = id ? song(id) : null;
    if (s2) Object.assign(s2, v); else { s2 = { id: uid(), criada: today(), ...v }; D.songs.push(s2); }
    if (pbNew !== undefined) {
      try { await pbPut(s2.id, pbNew ? { name: pbNew.name, type: pbNew.type, blob: pbNew } : null); s2.temPb = !!pbNew; s2.pbNome = pbNew ? pbNew.name.replace(/\.[^.]+$/, '') : ''; }
      catch (e) { toast('Não consegui guardar o playback neste aparelho.'); }
    }
    save(); toast('Música salva!'); viewSong(s2.id); rMus();
  };
  if ($('#eDel')) $('#eDel').onclick = async () => {
    if (!confirm('Apagar "' + s.titulo + '" do seu repertório? Ela sai também das playlists.')) return;
    tomb(id); D.songs = D.songs.filter(x => x.id !== id); D.pls.forEach(p => p.itens = p.itens.filter(it => it.song !== id)); save();
    try { await pbPut(id, null); } catch (e) {}
    closeSheet(); rMus(); toast('Música apagada.');
  };
}
$('#musAdd').onclick = () => editSong(null);

let fs = +(localStorage.getItem('estudio_fs') || 18);
function viewSong(id, key) {
  const s = song(id); if (!s) return;
  const target = key || s.tom || s.tomOrig, sh = s.tomOrig && target ? shift(s.tomOrig, target) : 0;
  const L = renderLyrics(s.letra, sh, target);
  const plays = D.ev.filter(e => e.song === id).length;
  openSheet(`<div class="hd"><button class="iconbtn" data-close aria-label="Voltar">←</button><span style="flex:1"></span><button class="btn btn-o" id="vEd" style="min-height:44px">Editar</button></div>
    <div><h1 style="font-size:28px;overflow-wrap:anywhere">${esc(s.titulo)}</h1><p class="mut" style="margin:4px 0 0">${esc(s.artista || '')}</p></div>
    <div class="row" style="flex-wrap:wrap;gap:8px">${target ? `<button class="key g" data-hear="${esc(target)}" aria-label="Ouvir o tom ${esc(target)}">🔊 ${esc(target)}</button><span class="small mut">${s.tom ? 'meu tom' : 'tom original'}${s.tomOrig && s.tom && s.tomOrig !== s.tom ? ' · original ' + esc(s.tomOrig) : ''}</span>` : '<span class="small mut">Sem tom salvo. Toque em Editar para escolher.</span>'}</div>
    ${s.obs ? `<p class="small" style="margin:0;background:#2A1F08;border:1px solid #5A4210;border-radius:12px;padding:10px 12px">📌 ${esc(s.obs)}</p>` : ''}
    <div class="grid2">
      <button class="btn btn-g" id="vRec">🎙 Gravar com ela</button>
      <button class="btn btn-o" id="vDone">✓ Cantei / toquei hoje</button>
    </div>
    <div class="row" style="flex-wrap:wrap">${s.link ? `<a class="btn btn-o" href="${esc(s.link)}" target="_blank" rel="noopener" style="flex:1">▶ Ouvir a música</a>` : ''}<button class="btn btn-o" id="vPl" style="flex:1">+ Pôr numa playlist</button></div>
    <button class="btn btn-o" id="vKey">🎤 Cantar e descobrir o meu tom desta música</button>
    <p class="mut small" style="margin:0">${plays ? `Você já cantou ou tocou esta música ${plays} ${plays === 1 ? 'vez' : 'vezes'}.` : 'Ainda não marcada como cantada ou tocada.'}</p>
    <div class="card"><div class="hd" style="margin-bottom:10px"><b>Letra</b><span class="tools"><button class="chip" data-fs="-1" aria-label="Diminuir letra">A−</button><button class="chip" data-fs="1" aria-label="Aumentar letra">A+</button></span></div>
      ${s.letra ? `<pre class="lyr${L.mono ? ' mono' : ''}" id="vLyr" style="font-size:${fs}px">${L.html}</pre>${sh && L.html.includes('class="ch"') ? `<p class="mut small" style="margin:10px 0 0">Cifras passadas de ${esc(s.tomOrig)} para ${esc(target)}.</p>` : ''}` : '<p class="empty" style="padding:6px 0">Sem letra. Toque em Editar e cole a letra.</p>'}</div>`);
  $('#vEd').onclick = () => editSong(id);
  $('#vDone').onclick = () => { logEv('treino', id, { key: target }); toast('Anotado na sua retrospectiva! 🎶'); viewSong(id, key); };
  $('#vRec').onclick = () => recordWith(id, target);
  $('#vPl').onclick = () => pickPlaylist(id);
  $('#vKey').onclick = () => window.TREINO?.detectKey?.({ songId: id, onSave: k => { s.tom = k; save(); rMus(); toast('Tom ' + k + ' salvo nesta música!'); viewSong(id); } });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-fs]'); if (!b) return; fs = Math.max(13, Math.min(34, fs + 2 * +b.dataset.fs)); localStorage.setItem('estudio_fs', fs); $$('.lyr').forEach(l => l.style.fontSize = fs + 'px'); });

async function recordWith(id, target) {
  const s = song(id); closeSheet(); $('#play').classList.remove('on'); tab('gravar');
  const semis = s.tomOrig && target ? shift(s.tomOrig, target) : 0;
  if (!s.temPb) { window.ESTUDIO.setSong(s, target); toast('Esta música não tem playback salvo. Escolha o playback no passo 2.'); return; }
  try {
    const pb = await pbGet(id); if (!pb) throw 0;
    await window.ESTUDIO.loadPlayback(pb.blob, s.pbNome || s.titulo, semis);
    window.ESTUDIO.setSong(s, target);
  } catch (e) { toast('Não achei o playback salvo. Escolha de novo em Editar.'); }
}

/* ---------- PLAYLISTS ---------- */
const OCAS = ['Ensaio', 'Aula', 'Culto', 'Apresentação', 'Treino em casa', 'Outro'];
function rPl() {
  const ps = D.pls.slice().sort((a, b) => (b.data || '').localeCompare(a.data || '') || (b.criada || '').localeCompare(a.criada || ''));
  $('#plList').innerHTML = ps.length ? ps.map(p => `<button class="song" data-pl="${p.id}"><span class="av" style="background:${colorOf(p.nome)}">${p.feita ? '✓' : '♪'}</span><span class="t"><b>${esc(p.nome)}</b><span>${p.data ? dBR(p.data) + ' · ' : ''}${esc(p.ocasiao || '')}${p.ocasiao ? ' · ' : ''}${p.itens.length} ${p.itens.length === 1 ? 'música' : 'músicas'}</span>${p.feita ? '<span class="ic"><span class="pill2 ok">Feita</span></span>' : ''}</span><span class="mut" aria-hidden="true">›</span></button>`).join('') : '<p class="empty">Nenhuma playlist ainda.<br>Monte a lista do ensaio, da aula ou da apresentação.</p>';
}
document.addEventListener('click', e => { const b = e.target.closest('[data-pl]'); if (b) viewPl(b.dataset.pl); });
$('#plAdd').onclick = () => editPl(null);

function editPl(id) {
  const p = id ? D.pls.find(x => x.id === id) : { nome: '', data: today(), ocasiao: 'Ensaio' };
  openSheet(`<div class="hd"><button class="iconbtn" data-close aria-label="Voltar">←</button><h2 style="font-size:20px;flex:1">${id ? 'Editar playlist' : 'Nova playlist'}</h2></div>
    <label class="fld"><span>Nome</span><input class="inp" id="pN" value="${esc(p.nome)}" maxlength="80" placeholder="Ex.: Culto de domingo"></label>
    <label class="fld"><span>Data</span><input class="inp" id="pD" type="date" value="${esc(p.data || '')}"></label>
    <label class="fld"><span>Para quê</span><select class="inp" id="pO">${OCAS.map(o => `<option${o === p.ocasiao ? ' selected' : ''}>${o}</option>`).join('')}</select></label>
    <button class="btn btn-g" id="pOk">${id ? 'Salvar' : 'Criar e escolher as músicas'}</button>
    ${id ? '<button class="btn btn-o" id="pDel" style="color:#FF8A8A">Apagar playlist</button>' : ''}`);
  $('#pOk').onclick = () => {
    const n = $('#pN').value.trim(); if (!n) { toast('Dê um nome para a playlist.'); return; }
    const v = { nome: n, data: $('#pD').value, ocasiao: $('#pO').value };
    let pl = id ? D.pls.find(x => x.id === id) : null;
    if (pl) Object.assign(pl, v); else { pl = { id: uid(), criada: today(), itens: [], ...v }; D.pls.push(pl); }
    save(); rPl(); id ? viewPl(pl.id) : addSongs(pl.id);
  };
  if ($('#pDel')) $('#pDel').onclick = () => { if (!confirm('Apagar a playlist "' + p.nome + '"?')) return; tomb(id); D.pls = D.pls.filter(x => x.id !== id); save(); closeSheet(); rPl(); toast('Playlist apagada.'); };
}

function addSongs(pid) {
  const p = D.pls.find(x => x.id === pid), inPl = new Set(p.itens.map(i => i.song));
  const list = D.songs.slice().sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt'));
  openSheet(`<div class="hd"><button class="iconbtn" id="asBack" aria-label="Voltar">←</button><h2 style="font-size:20px;flex:1">Escolher músicas</h2></div>
    ${list.length ? `<p class="mut small" style="margin:0">Marque as músicas na ordem em que vão ser cantadas.</p><div class="card" style="padding:4px 14px">${list.map(s => `<label class="row" style="min-height:56px;border-bottom:1px solid var(--line)"><input type="checkbox" data-as="${s.id}" ${inPl.has(s.id) ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--g)"><span style="flex:1"><b style="font-weight:600">${esc(s.titulo)}</b><span class="mut small" style="display:block">${esc(s.artista || '')}</span></span>${s.tom ? `<span class="key">${esc(s.tom)}</span>` : ''}</label>`).join('')}</div>` : '<p class="empty">Você ainda não tem músicas. Cadastre na aba <b>Músicas</b> e volte aqui.</p>'}
    <button class="btn btn-g" id="asOk">Pronto</button>`);
  const back = () => viewPl(pid);
  $('#asBack').onclick = back;
  $$('[data-as]').forEach(c => c.onchange = () => {
    if (c.checked) p.itens.push({ song: c.dataset.as, tom: '' }); else p.itens = p.itens.filter(i => i.song !== c.dataset.as);
    save();
  });
  $('#asOk').onclick = () => { rPl(); back(); };
}

function pickPlaylist(sid) {
  openSheet(`<div class="hd"><button class="iconbtn" id="ppBack" aria-label="Voltar">←</button><h2 style="font-size:20px;flex:1">Pôr numa playlist</h2></div>
    ${D.pls.length ? D.pls.slice().reverse().map(p => `<button class="btn btn-o" data-pp="${p.id}" style="justify-content:flex-start">${esc(p.nome)}${p.data ? ' · ' + dBR(p.data) : ''}</button>`).join('') : '<p class="empty">Nenhuma playlist ainda.</p>'}
    <button class="btn btn-g" id="ppNew">+ Nova playlist</button>`);
  $('#ppBack').onclick = () => viewSong(sid);
  $$('[data-pp]').forEach(b => b.onclick = () => { const p = D.pls.find(x => x.id === b.dataset.pp); if (!p.itens.some(i => i.song === sid)) p.itens.push({ song: sid, tom: '' }); save(); toast('Música colocada em ' + p.nome + '.'); viewSong(sid); });
  $('#ppNew').onclick = () => { const p = { id: uid(), criada: today(), nome: 'Nova playlist', data: today(), ocasiao: 'Ensaio', itens: [{ song: sid, tom: '' }] }; D.pls.push(p); save(); editPl(p.id); };
}

const itemKey = it => { const s = song(it.song); return it.tom || s?.tom || s?.tomOrig || ''; };
function viewPl(id) {
  const p = D.pls.find(x => x.id === id); if (!p) { closeSheet(); return; }
  p.itens = p.itens.filter(i => song(i.song));
  openSheet(`<div class="hd"><button class="iconbtn" data-close aria-label="Voltar">←</button><span style="flex:1"></span><button class="iconbtn" id="plShare" aria-label="Enviar a lista">⤴</button><button class="btn btn-o" id="plEd" style="min-height:44px">Editar</button></div>
    <div><p class="mut small" style="margin:0;text-transform:uppercase;letter-spacing:.08em;font-weight:600">${p.data ? (DIAS[new Date(p.data + 'T12:00').getDay()] + ' · ' + dBR(p.data)) : ''}${p.ocasiao ? ' · ' + esc(p.ocasiao) : ''}</p><h1 style="font-size:30px;margin-top:4px;overflow-wrap:anywhere">${esc(p.nome)}</h1>
    ${p.feita ? `<p style="margin:6px 0 0"><span class="pill2 ok">✓ Feita em ${dBR(p.feitaEm || p.data)}</span></p>` : ''}</div>
    <div class="grid2"><button class="btn btn-g" id="plPlay"${p.itens.length ? '' : ' disabled'}>▶ Tocar / cantar</button><button class="btn btn-o" id="plAddS">+ Músicas</button></div>
    <div class="card" id="plEdit" style="padding:4px 14px">${p.itens.length ? p.itens.map((it, i) => { const s = song(it.song); return `<div class="row" style="border-bottom:1px solid var(--line)">${songRow(s, i + 1, itemKey(it), ` data-plsong="${i}"`).replace('class="song"', 'class="song" style="border:0;flex:1"')}<span style="display:flex;flex-direction:column;gap:2px"><button class="chip" data-up="${i}" aria-label="Subir" ${i ? '' : 'disabled'}>↑</button><button class="chip" data-dn="${i}" aria-label="Descer" ${i < p.itens.length - 1 ? '' : 'disabled'}>↓</button></span></div>`; }).join('') : '<p class="empty">Nenhuma música. Toque em <b>+ Músicas</b>.</p>'}</div>
    ${p.itens.length ? '<p class="mut small" style="margin:0">Toque numa música para trocar o tom só nesta playlist ou tirar da lista.</p>' : ''}
    ${p.itens.length && !p.feita ? '<button class="btn btn-o" id="plDone">✓ Marcar como feita</button>' : ''}`);
  $('#plEd').onclick = () => editPl(id);
  $('#plAddS').onclick = () => addSongs(id);
  $('#plPlay').onclick = () => play(id, 0);
  if ($('#plDone')) $('#plDone').onclick = () => { markDone(p); viewPl(id); };
  $('#plShare').onclick = async () => {
    const txt = `🎵 ${p.nome}${p.data ? ' · ' + dBR(p.data) : ''}\n\n` + p.itens.map((it, i) => { const s = song(it.song); return `${i + 1}. ${s.titulo}${s.artista ? ' (' + s.artista + ')' : ''}${itemKey(it) ? ' · Tom ' + itemKey(it) : ''}`; }).join('\n') + '\n\nEstúdio ICM';
    if (navigator.share) { try { await navigator.share({ text: txt }); } catch (e) {} } else window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener');
  };
  $$('[data-up],[data-dn]').forEach(b => b.onclick = () => { const i = +(b.dataset.up ?? b.dataset.dn), j = b.dataset.up != null ? i - 1 : i + 1; [p.itens[i], p.itens[j]] = [p.itens[j], p.itens[i]]; save(); viewPl(id); });
  $$('[data-plsong]').forEach(b => b.onclick = ev => { ev.stopPropagation(); itemOpts(p, +b.dataset.plsong); });
}
function itemOpts(p, i) {
  const it = p.itens[i], s = song(it.song);
  openSheet(`<div class="hd"><button class="iconbtn" id="ioBack" aria-label="Voltar">←</button><h2 style="font-size:20px;flex:1;overflow-wrap:anywhere">${esc(s.titulo)}</h2></div>
    <div class="fld"><span>Tom nesta playlist</span>${keyPicker('ioK', itemKey(it))}<p class="mut small" style="margin:0">O tom salvo da música é ${esc(s.tom || s.tomOrig || 'nenhum')}. Mudar aqui vale só para esta playlist.</p></div>
    <button class="btn btn-g" id="ioOk">Salvar tom</button>
    <button class="btn btn-o" id="ioSong">Abrir a música</button>
    <button class="btn btn-o" id="ioRm" style="color:#FF8A8A">Tirar da playlist</button>`);
  $('#ioBack').onclick = () => viewPl(p.id);
  $('#ioOk').onclick = () => { const k = readKey('ioK'); it.tom = k && k !== s.tom ? k : ''; save(); viewPl(p.id); };
  $('#ioSong').onclick = () => viewSong(s.id, itemKey(it));
  $('#ioRm').onclick = () => { p.itens.splice(i, 1); save(); viewPl(p.id); rPl(); };
}
function markDone(p) {
  const d = p.data && p.data <= today() ? p.data : today();
  tomb(...D.ev.filter(e => e.pl === p.id).map(e => e.id)); D.ev = D.ev.filter(e => e.pl !== p.id);
  p.itens.forEach(it => D.ev.push({ id: uid(), d, kind: 'playlist', song: it.song, key: itemKey(it), pl: p.id, oc: p.ocasiao }));
  p.feita = true; p.feitaEm = d; save(); rPl(); toast('Playlist feita! Entrou na sua retrospectiva. 🎉');
}

/* modo tocar / cantar */
let P = null, wake = null, scrollSpd = 0, raf = 0;
async function lockScreen(on) { try { if (on && navigator.wakeLock) wake = await navigator.wakeLock.request('screen'); else if (wake) { await wake.release(); wake = null; } } catch (e) {} }
function play(pid, i) {
  const p = D.pls.find(x => x.id === pid); P = { p, i }; closeSheet();
  $('#play').classList.add('on'); document.body.style.overflow = 'hidden'; lockScreen(true); drawPlay();
}
function drawPlay() {
  const { p, i } = P, it = p.itens[i], s = song(it.song), k = itemKey(it), sh = s.tomOrig && k ? shift(s.tomOrig, k) : 0, L = renderLyrics(s.letra, sh, k);
  $('#play').innerHTML = `<div class="ph"><div class="row"><button class="iconbtn" id="pyX" aria-label="Fechar">✕</button><span style="flex:1;min-width:0"><span class="mut small">${i + 1} de ${p.itens.length} · ${esc(p.nome)}</span><b style="display:block;font-size:19px;line-height:1.2;overflow-wrap:anywhere">${esc(s.titulo)}</b></span>${k ? `<button class="key g" data-hear="${esc(k)}" aria-label="Ouvir o tom ${esc(k)}">🔊 ${esc(k)}</button>` : ''}</div>
    <div class="tools"><button class="chip" data-fs="-1">A−</button><button class="chip" data-fs="1">A+</button><button class="chip" id="pySc" aria-pressed="${scrollSpd > 0}">${scrollSpd ? 'Rolando ' + scrollSpd + 'x' : 'Rolar sozinha'}</button>${s.link ? `<a class="chip" href="${esc(s.link)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;text-decoration:none">▶ Ouvir</a>` : ''}<button class="chip" id="pyRec">🎙 Gravar</button></div></div>
    <div class="pb" id="pyBody">${s.obs ? `<p class="small" style="margin:0 0 14px;color:var(--am)">📌 ${esc(s.obs)}</p>` : ''}${s.letra ? `<pre class="lyr${L.mono ? ' mono' : ''}" style="font-size:${fs}px">${L.html}</pre>` : `<p class="empty">Esta música não tem letra salva.</p>`}</div>
    <div class="pf"><button class="btn btn-o" id="pyPrev" ${i ? '' : 'disabled'}>‹ Anterior</button><span class="mut small">${i + 1}/${p.itens.length}</span>${i < p.itens.length - 1 ? '<button class="btn btn-w" id="pyNext">Próxima ›</button>' : `<button class="btn btn-g" id="pyEnd">${p.feita ? 'Terminar' : '✓ Terminei'}</button>`}</div>`;
  $('#pyX').onclick = endPlay;
  $('#pyPrev').onclick = () => { P.i--; drawPlay(); };
  if ($('#pyNext')) $('#pyNext').onclick = () => { P.i++; drawPlay(); };
  if ($('#pyEnd')) $('#pyEnd').onclick = () => { if (!P.p.feita) markDone(P.p); endPlay(); viewPl(P.p.id); };
  $('#pySc').onclick = () => { scrollSpd = (scrollSpd + 1) % 4; drawPlay(); };
  $('#pyRec').onclick = () => { const id = s.id; endPlay(); recordWith(id, k); };
  cancelAnimationFrame(raf); let acc = 0;
  if (scrollSpd) { const b = $('#pyBody'); const step = () => { acc += scrollSpd * 0.35; if (acc >= 1) { b.scrollTop += Math.floor(acc); acc %= 1; } raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }
}
function endPlay() { cancelAnimationFrame(raf); $('#play').classList.remove('on'); document.body.style.overflow = ''; lockScreen(false); }

/* ---------- RETROSPECTIVA ---------- */
let year = new Date().getFullYear();
function stats(y) {
  const ev = D.ev.filter(e => e.d && +e.d.slice(0, 4) === y);
  const sung = ev.filter(e => e.song && song(e.song));
  const cnt = (arr, f) => { const m = new Map(); arr.forEach(x => { const k = f(x); if (k) m.set(k, (m.get(k) || 0) + 1); }); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
  const days = new Set(ev.map(e => e.d));
  const wk = [0, 0, 0, 0, 0, 0, 0]; days.forEach(d => wk[new Date(d + 'T12:00').getDay()]++);
  const mo = cnt([...days], d => d.slice(5, 7));
  return {
    ev, sung, days: days.size, wk, mes: mo[0] ? { m: MESES[+mo[0][0] - 1], n: mo[0][1] } : null,
    pls: D.pls.filter(p => p.feita && +(p.feitaEm || p.data || '').slice(0, 4) === y),
    grav: ev.filter(e => e.kind === 'gravacao').length,
    top: cnt(sung, e => e.song).slice(0, 5).map(([id, n]) => ({ s: song(id), n })),
    keys: cnt(sung, e => e.key).slice(0, 3),
    art: cnt(sung, e => song(e.song)?.artista?.trim()).slice(0, 1)[0],
    oc: cnt(ev.filter(e => e.oc), e => e.oc)[0],
    novas: D.songs.filter(s => +(s.criada || '').slice(0, 4) === y).length,
    distintas: new Set(sung.map(e => e.song)).size,
    maxSeq: maxSeq([...days]), aquec: ev.filter(e => e.kind === 'aquec').length, metro: ev.filter(e => e.kind === 'metro').length, afin: ev.filter(e => e.kind === 'afin').length
  };
}
function maxSeq(ds) { ds = ds.slice().sort(); let best = 0, cur = 0, prev = null; ds.forEach(d => { const t = Date.parse(d + 'T12:00Z'); cur = prev != null && t - prev === 864e5 ? cur + 1 : 1; best = Math.max(best, cur); prev = t; }); return best; }
function curSeq() { const ds = new Set(D.ev.map(e => e.d)); let n = 0; const d = new Date(); if (!ds.has(today())) d.setDate(d.getDate() - 1); for (;;) { const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); if (!ds.has(k)) break; n++; d.setDate(d.getDate() - 1); } return n; }
function rRet() {
  const st = stats(year), yrs = [...new Set([new Date().getFullYear(), ...D.ev.map(e => +e.d.slice(0, 4))])].sort((a, b) => b - a);
  const has = st.ev.length > 0;
  $('#retBox').innerHTML = `<div class="card" style="background:linear-gradient(150deg,#1E3A8A,#3B1E6B);border:0;padding:22px;display:flex;flex-direction:column;gap:10px">
      <span class="small" style="letter-spacing:.12em;font-weight:600;opacity:.85">SUA RETROSPECTIVA</span>
      <b style="font-family:'Space Grotesk',Inter,sans-serif;font-size:64px;line-height:.9">${year}</b>
      <span style="font-size:18px;font-weight:600">Seu ano na música${who() ? ', ' + esc(who()) : ''}</span>
      <span class="small" style="opacity:.85">Contando desde ${dBR(D.desde)}, quando você começou a usar o Estúdio.</span>
      <span class="small" style="opacity:.85">${has ? `${st.sung.length} vezes cantando ou tocando · ${st.pls.length} playlists · ${st.grav} gravações` : 'Ainda não tem nada neste ano.'}</span>
      <button class="btn btn-w" id="retGo" ${has ? '' : 'disabled'} style="margin-top:6px">▶ Ver minha retrospectiva</button>
    </div>
    ${yrs.length > 1 ? `<div class="tools">${yrs.map(y => `<button class="chip" data-yr="${y}" aria-pressed="${y === year}">${y}</button>`).join('')}</div>` : ''}
    <div class="card"><b>Como ela é montada</b><p class="mut small" style="margin:6px 0 0">Conta tudo o que você marca no Estúdio: playlists feitas (✓ Terminei), músicas marcadas com <b>✓ Cantei / toquei hoje</b> e as gravações que você junta no passo 5. Quanto mais você marca, mais bonita ela fica.</p></div>
    <div class="card" id="accCard"></div>
    <div class="card"><b>Cópia em arquivo</b><p class="mut small" style="margin:6px 0 10px">Além da conta, você pode guardar um arquivo com tudo. Os playbacks não vão na cópia.</p>
      <div class="grid2"><button class="btn btn-o" id="bkSave">Salvar cópia</button><label class="btn btn-o file">Restaurar cópia<input type="file" id="bkLoad" accept=".json,application/json"></label></div></div>`;
  rAcc();
  if (has) $('#retGo').onclick = () => story(stats(year));
  $$('[data-yr]').forEach(b => b.onclick = () => { year = +b.dataset.yr; rRet(); });
  $('#bkSave').onclick = async () => {
    const blob = new Blob([JSON.stringify({ app: 'estudio-icm', v: 1, em: today(), songs: D.songs, pls: D.pls, ev: D.ev })], { type: 'application/json' });
    const name = `Estudio ICM copia ${today()}.json`, f = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  $('#bkLoad').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const j = JSON.parse(await f.text()); if (j.app !== 'estudio-icm') throw 0;
      if (!confirm(`Restaurar a cópia de ${dBR(j.em)}? (${j.songs.length} músicas, ${j.pls.length} playlists). Junta com o que já está aqui.`)) return;
      const ids = new Set(D.songs.map(s => s.id)); j.songs.forEach(s => { if (!ids.has(s.id)) D.songs.push({ ...s, temPb: false }); });
      const pids = new Set(D.pls.map(p => p.id)); j.pls.forEach(p => { if (!pids.has(p.id)) D.pls.push(p); });
      const eids = new Set(D.ev.map(x => x.id)); j.ev.forEach(x => { if (!eids.has(x.id)) D.ev.push(x); });
      save(); rRet(); toast('Cópia restaurada!');
    } catch (er) { toast('Esse arquivo não é uma cópia do Estúdio ICM.'); }
  };
}
const who = () => ($('#who')?.value || '').trim().split(' ')[0];

function slides(st) {
  const n = who(), out = [];
  const av = s => `<span class="av" style="background:${colorOf(s.titulo)}">${esc(s.titulo.trim()[0].toUpperCase())}</span>`;
  out.push({ bg: '#1E3A8A', fg: '#fff', h: `<span class="lbl">Sua retrospectiva</span><p class="big" style="font-size:96px">${year}</p><h2 style="font-size:26px">Seu ano na música${n ? ', ' + esc(n) : ''}</h2><p style="opacity:.85;margin:0">Músicas, tons, playlists e gravações desde ${dBR(D.desde)}, quando você começou a usar o Estúdio.</p>` });
  out.push({ bg: '#D6DCFF', fg: '#14183A', h: `<p style="margin:0;font-weight:600">Você cantou ou tocou</p><p class="big" style="font-size:110px;color:#2D3A8C">${st.sung.length}</p><h2 style="font-size:24px">${st.sung.length === 1 ? 'vez' : 'vezes'} em ${year}</h2><p style="margin:0;opacity:.8">${st.distintas} ${st.distintas === 1 ? 'música diferente' : 'músicas diferentes'} em ${st.days} ${st.days === 1 ? 'dia' : 'dias'}.</p>${st.mes ? `<p class="stat" style="margin:6px 0 0;background:rgba(45,58,140,.12)">📅 <b style="display:inline;font-size:16px;font-family:Inter">${st.mes.m[0].toUpperCase() + st.mes.m.slice(1)}</b> foi seu mês mais ativo · ${st.mes.n} ${st.mes.n === 1 ? 'dia' : 'dias'}</p>` : ''}` });
  const mx = Math.max(...st.wk), wi = st.wk.indexOf(mx);
  if (mx > 0) out.push({ bg: '#0B0B0B', fg: '#fff', h: `<h2 style="font-size:32px">${DIAS[wi][0].toUpperCase() + DIAS[wi].slice(1)} foi seu dia</h2><p style="margin:0;opacity:.8">${mx} dos seus ${st.days} dias de música caíram nesse dia da semana.</p><div class="wk" style="margin-top:20px">${st.wk.map((v, i) => `<div><b>${v}</b><i class="${i === wi ? 'top' : ''}" style="height:${Math.max(4, v / mx * 120)}px"></i><span style="opacity:.7">${'DSTQQSS'[i]}</span></div>`).join('')}</div>` });
  if (st.top.length) out.push({ bg: '#111', fg: '#fff', h: `<h2 style="font-size:30px">As músicas que você mais cantou</h2><div style="display:flex;flex-direction:column;gap:14px;margin-top:10px">${st.top.map((t, i) => `<div class="rrow"><span class="n">${i + 1}</span>${av(t.s)}<span style="flex:1;min-width:0"><b style="display:block">${esc(t.s.titulo)}</b><span style="opacity:.7;font-size:13px">${esc(t.s.artista || '')}</span></span><b>${t.n}</b></div>`).join('')}</div><p style="opacity:.6;font-size:13px;margin:6px 0 0">Contadas em tudo o que você marcou em ${year}.</p>` });
  if (st.keys.length) out.push({ bg: '#4A2350', fg: '#fff', h: `<p style="margin:0;font-weight:600;opacity:.85">O tom do seu ano</p><p class="big" style="font-size:120px">${esc(st.keys[0][0])}</p><h2 style="font-size:24px">em ${st.keys[0][1]} ${st.keys[0][1] === 1 ? 'vez' : 'vezes'}</h2>${st.keys.length > 1 ? `<div style="display:flex;gap:10px;margin-top:8px">${st.keys.slice(1).map(k => `<div class="stat" style="flex:1"><b>${esc(k[0])}</b><span style="opacity:.8;font-size:13px">${k[1]} ${k[1] === 1 ? 'vez' : 'vezes'}</span></div>`).join('')}</div>` : ''}` });
  out.push({ bg: '#FFC9EC', fg: '#2A0F22', h: `<span class="lbl" style="opacity:.7">Seus números</span><h2 style="font-size:30px">${year} em resumo</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px"><div class="stat" style="background:rgba(42,15,34,.08)"><b>${st.pls.length}</b>playlists feitas</div><div class="stat" style="background:rgba(42,15,34,.08)"><b>${st.grav}</b>gravações</div><div class="stat" style="background:rgba(42,15,34,.08)"><b>${st.distintas}</b>músicas cantadas</div><div class="stat" style="background:rgba(42,15,34,.08)"><b>${st.novas}</b>novas no repertório</div></div>${st.oc ? `<p style="margin:6px 0 0;font-weight:600">Onde você mais cantou: ${esc(st.oc[0])} (${st.oc[1]})</p>` : ''}` });
  if (st.maxSeq > 1) out.push({ bg: '#3A1A08', fg: '#fff', h: `<span style="font-size:56px">🔥</span><p style="margin:0;font-weight:600;opacity:.85">Sua maior sequência</p><p class="big" style="font-size:110px;color:#FFB44D">${st.maxSeq}</p><h2 style="font-size:24px">dias seguidos treinando</h2><p style="margin:0;opacity:.8">${st.aquec} aquecimentos · ${st.metro} treinos com metrônomo · ${st.afin} vezes no afinador</p>` });
  if (st.art) out.push({ bg: '#0F3D2E', fg: '#fff', h: `<p style="margin:0;font-weight:600;opacity:.85">Artista do ano</p><p class="big" style="font-size:52px;line-height:1.05">${esc(st.art[0])}</p><h2 style="font-size:22px">${st.art[1]} ${st.art[1] === 1 ? 'vez' : 'vezes'} no seu ano</h2>` });
  out.push({ bg: '#D6DCFF', fg: '#14183A', last: true, h: `<span style="font-size:34px">♥</span><h2 style="font-size:32px">Obrigada por fazer música em ${year}${n ? ', ' + esc(n) : ''}</h2><p style="margin:0;opacity:.8;font-weight:500">${st.sung.length} vezes cantando ou tocando, ${st.pls.length} playlists e ${st.grav} gravações. Que ${year + 1} tenha ainda mais música!</p><div style="display:flex;flex-direction:column;gap:10px;margin-top:10px;position:relative;z-index:4"><button class="btn" id="rsCard" style="background:#2D3A8C;color:#fff">📸 Cartão para os stories</button><button class="btn" id="rsAgain" style="background:rgba(20,24,58,.1);color:#14183A">↺ Ver de novo</button></div>` });
  return out;
}
let RS = null;
function story(st) {
  const sl = slides(st), el = $('#retro'); RS = { sl, i: 0, st, t0: 0, paused: false, el };
  el.classList.add('on'); document.body.style.overflow = 'hidden'; showSlide();
}
function showSlide() {
  const { sl, i, el } = RS, s = sl[i];
  el.style.background = s.bg; el.style.color = s.fg;
  el.innerHTML = `<span class="blob" style="width:420px;height:420px;right:-160px;bottom:12%;background:${s.fg}"></span><span class="blob" style="width:300px;height:300px;left:-140px;top:-60px;background:${s.fg};opacity:.08"></span>
    <div class="bars">${sl.map((_, j) => `<i><b style="width:${j < i ? 100 : 0}%;background:${s.fg}"></b></i>`).join('')}</div>
    <div class="rh"><img src="logo-icm.jpg" alt=""><span style="flex:1;line-height:1.2"><b style="font-size:14px">${esc(who() || 'Estúdio ICM')}</b><span style="display:block;font-size:12px;opacity:.75">Sua retrospectiva ${year}</span></span><span style="font-size:12px;opacity:.75">${i + 1} de ${sl.length}</span><button class="iconbtn" id="rsX" aria-label="Fechar" style="background:transparent;border-color:transparent;color:inherit">✕</button></div>
    ${s.last ? '' : '<button class="tap l" id="rsL" aria-label="Voltar" style="background:none;border:0"></button><button class="tap r" id="rsR" aria-label="Próximo" style="background:none;border:0"></button>'}
    <div class="slide">${s.h}</div>
    <div class="rf"><span>${i === 0 ? 'Toque para começar' : ''}</span><span style="font-weight:600">Estúdio ICM</span></div>`;
  $('#rsX').onclick = endStory;
  if ($('#rsL')) $('#rsL').onclick = () => go(-1);
  if ($('#rsR')) $('#rsR').onclick = () => go(1);
  if ($('#rsAgain')) $('#rsAgain').onclick = () => { RS.i = 0; showSlide(); };
  if ($('#rsCard')) $('#rsCard').onclick = () => shareCard(RS.st);
  if (s.last && $('#rsL') == null) el.querySelector('.slide').insertAdjacentHTML('afterbegin', '');
  cancelAnimationFrame(RS.raf); RS.t0 = performance.now();
  const bar = el.querySelectorAll('.bars b')[i];
  const tick = now => { const p = Math.min(1, (now - RS.t0) / 6500); bar.style.width = p * 100 + '%'; if (p >= 1) { if (!s.last) go(1); return; } RS.raf = requestAnimationFrame(tick); };
  RS.raf = requestAnimationFrame(tick);
}
function go(d) { const n = RS.i + d; if (n < 0) { RS.i = 0; showSlide(); return; } if (n >= RS.sl.length) return; RS.i = n; showSlide(); }
function endStory() { if (RS) cancelAnimationFrame(RS.raf); $('#retro').classList.remove('on'); document.body.style.overflow = ''; }
document.addEventListener('keydown', e => { if (!$('#retro').classList.contains('on')) return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); if (e.key === 'Escape') endStory(); });

async function shareCard(st) {
  const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#1E3A8A'); gr.addColorStop(1, '#3B1E6B'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.arc(W - 80, H - 520, 460, 0, 7); g.fill(); g.beginPath(); g.arc(60, 160, 300, 0, 7); g.fill();
  try { await document.fonts.load('700 80px "Space Grotesk"'); } catch (e) {}
  g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  g.font = '600 34px Inter, sans-serif'; g.globalAlpha = .85; g.fillText('SUA RETROSPECTIVA', 90, 260); g.globalAlpha = 1;
  g.font = '700 260px "Space Grotesk", Inter, sans-serif'; g.fillText(String(year), 80, 500);
  g.font = '600 56px Inter, sans-serif'; g.fillText(('Meu ano na música' + (who() ? ', ' + who() : '')).slice(0, 34), 90, 600);
  const box = (x, y, n, l) => { g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(x, y, 430, 230, 36); g.fill(); g.fillStyle = '#fff'; g.font = '700 110px "Space Grotesk", Inter, sans-serif'; g.fillText(String(n), x + 40, y + 135); g.font = '500 36px Inter, sans-serif'; g.fillText(l, x + 42, y + 195); };
  box(90, 680, st.sung.length, 'vezes cantando'); box(560, 680, st.distintas, 'músicas'); box(90, 940, st.pls.length, 'playlists'); box(560, 940, st.grav, 'gravações');
  let y = 1290; g.font = '700 48px Inter, sans-serif'; g.fillText('Mais cantadas', 90, y); y += 30;
  st.top.slice(0, 3).forEach((t, i) => { y += 86; g.font = '700 44px Inter, sans-serif'; g.globalAlpha = .7; g.fillText(String(i + 1), 90, y); g.globalAlpha = 1; let ti = t.s.titulo; g.font = '600 44px Inter, sans-serif'; while (g.measureText(ti).width > 720 && ti.length > 4) ti = ti.slice(0, -2); if (ti !== t.s.titulo) ti += '…'; g.fillText(ti, 150, y); g.textAlign = 'right'; g.fillText(String(t.n), W - 90, y); g.textAlign = 'left'; });
  if (st.keys[0]) { g.font = '600 40px Inter, sans-serif'; g.fillText('Tom do ano: ' + st.keys[0][0], 90, H - 220); }
  g.font = '500 32px Inter, sans-serif'; g.globalAlpha = .8; g.fillText('Estúdio ICM · Escola de Música', 90, H - 130); g.globalAlpha = 1;
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const name = `Retrospectiva ICM ${year}.png`, f = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Imagem baixada. Poste nos stories!');
}

/* ---------- OUVIR O TOM (acorde) ---------- */
const PT = ['Dó', 'Dó#', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Fá#', 'Sol', 'Lá♭', 'Lá', 'Si♭', 'Si'];
const keyName = k => { const p = parseKey(k); return p ? PT[p.n] + (p.min ? ' menor' : ' maior') : k; };
let kctx = null, kMin = false, kOn = '';
let kOut = null;
function actx() {
  try { kctx = kctx || new (window.AudioContext || window.webkitAudioContext)(); if (kctx.state === 'suspended') kctx.resume(); } catch (e) { toast('Este aparelho não conseguiu tocar o som.'); return null; }
  if (!kOut) { const out = kctx.createDynamicsCompressor(); out.connect(kctx.destination); kOut = kctx.createBiquadFilter(); kOut.type = 'lowpass'; kOut.frequency.value = 2600; kOut.connect(out); }
  return kctx;
}
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function piano(m, t, dur, v) {
  const c = actx(); if (!c) return;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(v * 0.35, t + Math.min(0.5, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(kOut);
  [['triangle', 1, 1], ['sine', 2, 0.35], ['sine', 3, 0.12]].forEach(([ty, mul, a]) => { const o = c.createOscillator(), og = c.createGain(); o.type = ty; o.frequency.value = hz(m) * mul; og.gain.value = a; o.connect(og).connect(g); o.start(t); o.stop(t + dur + 0.05); });
}
function playKey(k) {
  const p = parseKey(k); if (!p) return;
  const c = actx(); if (!c) return; const note = piano;
  const r = 60 + p.n - (p.n > 7 ? 12 : 0), third = p.min ? 3 : 4, t = c.currentTime + 0.05;
  note(r, t, 1.0, 0.32);
  [0, third, 7].forEach((iv, i) => note(r + iv, t + 1.0 + i * 0.12, 2.6 - i * 0.12, 0.2));
  note(r - 12, t + 1.0, 2.6, 0.22); note(r + 12, t + 1.36, 2.2, 0.12);
}
function kbar(sel) {
  const el = $(sel); if (!el) return;
  el.innerHTML = `<div class="card" style="display:flex;flex-direction:column;gap:10px"><div class="hd"><b>🎹 Ouvir o tom</b><span class="seg2" role="group" aria-label="Maior ou menor"><button data-kmin="0" aria-pressed="${!kMin}">Maior</button><button data-kmin="1" aria-pressed="${kMin}">Menor</button></span></div>
    <div class="kbar">${KEYS.map((k, i) => { const kk = k + (kMin ? 'm' : ''); return `<button data-hear="${kk}" class="${kOn === kk ? 'on' : ''}" aria-label="${keyName(kk)}"><b>${kk}</b><span>${PT[i]}</span></button>`; }).join('')}</div>
    <button class="btn btn-o" data-kdetect style="min-height:44px">🎤 Cantar e descobrir o tom</button>
    <p class="mut small" style="margin:0" data-know>${kOn ? `🔊 <b style="color:#fff">${keyName(kOn)} (${kOn})</b>: primeiro a nota, depois o acorde.` : 'Toque num tom para ouvir a nota e o acorde em que você vai cantar.'}</p></div>`;
}
const kbars = () => { kbar('#kbGravar'); kbar('#kbMus'); };
document.addEventListener('click', e => {
  if (e.target.closest('[data-kdetect]')) { window.TREINO?.detectKey?.(); return; }
  const m = e.target.closest('[data-kmin]'); if (m) { kMin = m.dataset.kmin === '1'; kbars(); return; }
  const h = e.target.closest('[data-hear]'); if (!h) return;
  playKey(h.dataset.hear); if (h.closest('.kbar')) { kOn = h.dataset.hear; kbars(); }
});
kbars();

/* ---------- CONTA (mesmo login do app ICM) ---------- */
const ON_APP = /^app\./.test(location.hostname) || /[?&]app=1/.test(location.search);
const SB_URL = 'https://adwbsiyfmnkmhrqzgrow.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFkd2JzaXlmbW5rbWhycXpncm93Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMTE5MDQsImV4cCI6MjExMTg4NzkwNH0.kAaOSzjQ-HfSEF6-briG9A49ufFTh5inX9GmOA3Hjn0';
const sb = window.supabase ? window.supabase.createClient(SB_URL, SB_KEY, { auth: Object.assign({ persistSession: true, autoRefreshToken: true }, ON_APP ? {} : { storageKey: 'icm-estudio-auth' }) }) : null;
let user = null, syncAt = null, syncErr = '', pushT = 0;
function queuePush() { if (!user) return; clearTimeout(pushT); pushT = setTimeout(push, 1500); }
async function push() {
  if (!sb || !user) return;
  const { error } = await sb.from('estudio_dados').upsert({ user_id: user.id, dados: D, updated_at: new Date().toISOString() });
  syncErr = error ? (/estudio_dados|relation|schema cache/i.test(error.message) ? 'A escola ainda está ligando o salvamento na conta. Por enquanto fica salvo só neste celular.' : 'Sem internet agora. Salvo neste celular; envio depois.') : '';
  if (!error) syncAt = new Date(); rAccSafe();
}
function merge(R) {
  const del = new Set([...(D.del || []), ...(R.del || [])]), remoteWins = (R.mod || 0) > (D.mod || 0);
  const un = (a = [], b = []) => { const m = new Map(); (remoteWins ? [...a, ...b] : [...b, ...a]).forEach(x => x && x.id && m.set(x.id, x)); return [...m.values()].filter(x => !del.has(x.id)); };
  D.songs = un(D.songs, (R.songs || []).map(s => ({ ...s, temPb: D.songs.find(x => x.id === s.id)?.temPb || false })));
  D.pls = un(D.pls, R.pls); D.ev = un(D.ev, R.ev); D.del = [...del];
  D.desde = [D.desde, R.desde].filter(Boolean).sort()[0] || today();
  D.mod = Math.max(D.mod || 0, R.mod || 0);
}
async function pull() {
  if (!sb || !user) return;
  const { data, error } = await sb.from('estudio_dados').select('dados').eq('user_id', user.id).maybeSingle();
  if (error) { syncErr = /estudio_dados|relation|schema cache/i.test(error.message) ? 'A escola ainda está ligando o salvamento na conta. Por enquanto fica salvo só neste celular.' : 'Sem internet agora. Salvo neste celular.'; rAccSafe(); return; }
  if (data && data.dados) merge(data.dados);
  saveLocal(); await push(); rMus(); rPl(); if (!$('#pRet').classList.contains('hide')) rRet();
}
async function setUser(u) {
  user = u || null;
  if (user && sb) {
    const { data } = await sb.from('profiles').select('nome').eq('id', user.id).maybeSingle();
    if (data?.nome && !$('#who').value.trim()) { $('#who').value = data.nome; try { localStorage.setItem('estudio_who', JSON.stringify(data.nome)); } catch (e) {} }
    await pull();
  }
  rAccSafe(); window.TREINO?.onUser?.(user);
}
const rAccSafe = () => { if ($('#accCard')) rAcc(); };
function rAcc() {
  const el = $('#accCard'); if (!el) return;
  if (!sb) { el.innerHTML = '<b>Sua conta</b><p class="mut small" style="margin:6px 0 0">Sem conexão com a conta agora. Tudo continua salvo neste celular.</p>'; return; }
  el.innerHTML = user ? `<b>☁️ Salvo na sua conta</b><p class="mut small" style="margin:6px 0 10px">${esc(user.email)}<br>${syncErr ? '<span style="color:var(--am)">' + esc(syncErr) + '</span>' : syncAt ? 'Sincronizado às ' + syncAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + '. Entre com o mesmo login em outro celular e está tudo lá.' : 'Sincronizando…'}</p>
      <p class="mut small" style="margin:0 0 10px">Os playbacks ficam só no celular onde você escolheu.</p><button class="btn btn-o" id="accOut" style="width:100%">Sair da conta neste celular</button>`
    : `<b>Guarde tudo na sua conta</b><p class="mut small" style="margin:6px 0 10px">Entre com o mesmo e-mail e senha do app ICM. Suas músicas, playlists e retrospectiva ficam guardadas e aparecem em qualquer celular.</p>
      <form id="accF" style="display:flex;flex-direction:column;gap:10px" novalidate><input class="inp" id="accE" type="email" placeholder="E-mail do app ICM" autocomplete="email" aria-label="E-mail"><input class="inp" id="accP" type="password" placeholder="Senha" autocomplete="current-password" aria-label="Senha"><p class="err" id="accErr" role="alert"></p><button class="btn btn-g" type="submit">Entrar e salvar na conta</button></form>`;
  if ($('#accOut')) $('#accOut').onclick = async () => { if (!confirm('Sair da conta? O que já está neste celular continua aqui.')) return; await sb.auth.signOut(); user = null; rAcc(); };
  if ($('#accF')) $('#accF').onsubmit = async e => { e.preventDefault(); const r = await login($('#accE').value, $('#accP').value); if (r) $('#accErr').textContent = r; };
}
const errPt = m => /Invalid login/i.test(m) ? 'E-mail ou senha incorretos.' : /Email not confirmed/i.test(m) ? 'Confirme seu e-mail pelo link que o app ICM enviou.' : /rate limit/i.test(m) ? 'Muitas tentativas. Espere um minuto.' : /fetch|network/i.test(m) ? 'Sem internet. Tente de novo.' : 'Não deu certo: ' + m;
async function login(email, pass) {
  email = String(email || '').trim(); if (!email || !pass) return 'Escreva o e-mail e a senha.';
  if (!sb) return 'Sem conexão com a conta agora.';
  const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
  if (error) return errPt(error.message);
  await setUser(data.user); toast('Pronto! Agora fica tudo salvo na sua conta.'); return '';
}
function openStudioAcc() { $('#gate').style.display = 'none'; $('#studio').style.display = 'flex'; }
$('#gAcc').onclick = () => { $('#fAcc').classList.toggle('hide'); $('#aEmail').focus(); };
$('#fAcc').onsubmit = async e => { e.preventDefault(); $('#aErr').textContent = ''; const r = await login($('#aEmail').value, $('#aPass').value); if (r) { $('#aErr').textContent = r; return; } openStudioAcc(); };
if (sb) sb.auth.getSession().then(({ data }) => { if (data.session) { openStudioAcc(); setTimeout(() => setUser(data.session.user), 0); } });

/* ---------- ligação com o gravador ---------- */
window.ESTUDIO_REP = { onExport() { const s = window.ESTUDIO?.song; logEv('gravacao', s?.id || null, { key: s?.key || '' }); }, viewSong, recordWith, logEv, D: () => D, save, today, openSheet, closeSheet, toast, piano, actx, playKey, kbar, keyName, curSeq, who, sb: () => sb, user: () => user, onApp: ON_APP, tab };
rMus();
if (ON_APP) { const b = document.querySelector('#backApp'); if (b) b.classList.remove('hide'); $('#fAcc').classList.remove('hide'); $('#gAcc').classList.add('hide'); }
tab('treinar');
})();
