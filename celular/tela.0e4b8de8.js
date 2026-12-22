'use strict';
// As telas do celular. Quem fala com o PC é "app": no Android, a classe Bridge do Main.java; no iPhone, celular/pagina/web.js.
const $ = id => document.getElementById(id);
const TELAS = ['inicio', 'camera', 'recado', 'uso', 'ajustes', 'guardar'];
const ESQ = 0, DIR = 1, CTRL = 1, ALT = 2, SHIFT = 4, WIN = 8;
const lido = (k, padrao) => app.lembrar(k) || padrao;
const cfg = { velocidade: +lido('velocidade', '5'), vibrar: lido('vibrar', '1') === '1', acesa: lido('acesa', '1') === '1', inverter: lido('inverter', '0') === '1', cor: lido('cor', '1') === '1', anima: lido('anima', '1') === '1', tema: lido('tema', 'auto') };
const raiz = document.documentElement, parado = matchMedia('(prefers-reduced-motion: reduce)');
const calma = () => raiz.classList.toggle('calmo', !cfg.anima || parado.matches); calma(); parado.addEventListener('change', calma);

let doSistema = app.escuro(); raiz.classList.toggle('escuro', cfg.tema === 'auto' ? doSistema : cfg.tema === 'escuro'); // antes de aparecer, para nao piscar claro
let atual = 'inicio', sim = null, nao = null;

function mostrar(t) {
  if (atual === 'uso' && t !== 'uso') { largar(); teclado(false); folha(''); escutar(false); }
  atual = t; if (t === 'uso' && aba === 'musica') escutar(true); fundo(); TELAS.forEach(x => { $(x).hidden = x !== t; }); raiz.classList.toggle('vendo', t === 'camera'); if (t === 'uso') pilula();
}
function recado(icone, titulo, texto, a, fazA, b, fazB) {
  $('r-icone').setAttribute('href', '#i-' + icone); $('r-titulo').textContent = titulo; $('r-texto').textContent = texto;
  sim = fazA; nao = fazB; $('r-sim').hidden = !a; $('r-sim').textContent = a || ''; $('r-nao').hidden = !b; $('r-nao').textContent = b || ''; mostrar('recado');
}
const inicio = aviso => { $('aviso').textContent = aviso || ''; mostrar('inicio'); };
const vibrar = () => { if (cfg.vibrar) app.vibrar(); };
const SVG = 'http://www.w3.org/2000/svg';
function desenho(i) { const s = document.createElementNS(SVG, 'svg'), u = document.createElementNS(SVG, 'use'); u.setAttribute('href', '#i-' + i); s.setAttribute('aria-hidden', 'true'); s.append(u); return s; }

// ---------- Chamadas pelo app ----------

/** O tema do aparelho mudou; vale se a pessoa deixou em Automático. */
function tema(escuro) { doSistema = escuro; raiz.classList.toggle('escuro', cfg.tema === 'auto' ? escuro : cfg.tema === 'escuro'); fundo(); }

function estado(s, pc) {
  const ligado = s === 'LIGADO'; $('ponto').className = ligado ? 'ponto ligado' : 'ponto';
  switch (s) {
    case 'INICIO': inicio(); break;
    case 'LIGADO': $('pc').textContent = pc; ouvindo = false; if (atual !== 'ajustes') mostrar('uso'); break;
    // uma queda rápida não tira a pessoa do touchpad: só o ponto muda de cor
    case 'PROCURANDO': if (atual === 'uso' || atual === 'ajustes') $('pc').textContent = 'Procurando ' + pc + '...'; else recado('pc', 'Procurando o PC', pc, '', null, 'Cancelar', () => app.esquecer()); break;
    case 'CONFIRME': recado('pc', 'Confirme no PC', 'O ' + pc + ' está perguntando se pode permitir este celular.'); break;
    case 'PAUSADO': recado('pausa', 'Pausado no PC', 'Só o PC pode continuar. Clique em Continuar no Gust dele.'); break;
    case 'SUMIU': recado('sumiu', 'O PC não responde', 'O ' + pc + ' pode estar desligado, dormindo ou em outro Wi‑Fi. O celular continua tentando sozinho.', 'Tentar de novo', () => app.tentar(), 'Conectar a outro PC', () => app.esquecer()); break;
    case 'VERSAO': recado('versao', 'Versões diferentes', 'O Gust do ' + pc + ' e este app não são da mesma época. Atualize os dois.', 'Tentar de novo', () => app.tentar()); break;
    case 'REMOVIDO': recado('celular', 'Este celular foi removido', 'Para usar de novo, leia um QR code novo no PC.', 'Conectar de novo', () => app.esquecer()); break;
    case 'QR_VENCIDO': inicio('Esse QR code não vale mais. Feche e abra "Adicionar celular" no PC e leia o novo.'); break;
    case 'NEGADO': inicio('O PC não permitiu este celular.'); break;
    case 'OCUPADO': inicio('O PC já está perguntando sobre outro celular. Responda lá e tente de novo.'); break;
  }
}

function camera(o) {
  if (o === 'abriu') { $('visto').textContent = ''; mostrar('camera'); }
  else if (o === 'outro') $('visto').textContent = 'Esse QR code não é do Gust.';
  else inicio(o === 'negada' ? 'Sem a câmera não dá para ler o QR code. Permita a câmera para o Gust nas configurações do celular.' : 'A câmera não abriu. Feche outros apps que usam a câmera e tente de novo.');
}

function convite(pc) {
  recado('pc', 'Conectar ao ' + pc + '?', 'O pedido veio de um link. Continue só se você acabou de ler o QR code na tela do seu PC.', 'Conectar', () => app.aceitarConvite(true), 'Cancelar', () => app.aceitarConvite(false));
}

/** Botão voltar do Android. true: já resolvi aqui. */
function voltar() {
  if (atual === 'ajustes') { sairAjustes(); return true; }
  if (atual === 'camera') { cancelarCamera(); return true; }
  if (atual === 'uso' && !$('digitar').hidden) { teclado(false); return true; }
  if (atual === 'uso' && parte) { folha(''); return true; }
  if (atual === 'uso' && aba !== 'controle') { abrir('controle'); return true; }
  return false;
}

const virar = () => { raiz.classList.toggle('deitado', app.pagina ? app.deitado() : screen.width > screen.height); requestAnimationFrame(() => { pilula(); correTitulo(); }); };
window.addEventListener('resize', virar);
// o iPhone avisa que virou antes de saber o tamanho novo: confere de novo logo depois
matchMedia('(orientation: landscape)').addEventListener('change', () => [0, 150, 500].forEach(t => setTimeout(virar, t)));

// ---------- Botões simples ----------

const cancelarCamera = () => { app.fecharCamera(); inicio(); };
$('ler').onclick = () => { $('aviso').textContent = ''; app.lerQr(); };
$('cancelar').onclick = cancelarCamera;
$('r-sim').onclick = () => { if (sim) sim(); };
$('r-nao').onclick = () => { if (nao) nao(); };
document.addEventListener('contextmenu', e => { if (e.target.id !== 'campo') e.preventDefault(); });

// ---------- Touchpad ----------

const pad = $('pad'), ANDOU = 8, ESPERA = 220;
let ax = 0, ay = 0, lx = 0, ly = 0, andou = 0, dois = false, segundo = false, segurando = false, clique = 0, dedo = null;

const ponto = l => { for (const t of l) if (t.identifier === dedo) return t; return null; };
function largar() { if (segurando) { segurando = false; pad.classList.remove('segurando'); } clearTimeout(clique); clique = 0; dedo = null; app.soltar(); }

pad.addEventListener('touchstart', e => {
  e.preventDefault();
  if (dedo !== null) { dois = true; return; }
  const t = e.changedTouches[0], r = pad.getBoundingClientRect(), i = document.createElement('i'); i.style.left = t.clientX - r.left + 'px'; i.style.top = t.clientY - r.top + 'px'; pad.append(i); setTimeout(() => i.remove(), 520);
  dedo = t.identifier; lx = t.clientX; ly = t.clientY; andou = ax = ay = 0; dois = e.targetTouches.length > 1;
  // toque logo depois de outro: é o começo de um arrastar ou de um clique duplo
  segundo = clique !== 0; clearTimeout(clique); clique = 0;
}, { passive: false });

pad.addEventListener('touchmove', e => {
  e.preventDefault(); const t = ponto(e.changedTouches); if (!t) return;
  const dx = t.clientX - lx, dy = t.clientY - ly, k = 1.6 * cfg.velocidade / 5; lx = t.clientX; ly = t.clientY; andou += Math.abs(dx) + Math.abs(dy);
  if (dois) { ay += dy * 6.4 * (cfg.inverter ? -1 : 1); const n = Math.trunc(ay); if (n) { ay -= n; app.rolar(n); } return; }
  if (segundo && !segurando && andou >= ANDOU) { segurando = true; pad.classList.add('segurando'); app.segurar(ESQ, true); vibrar(); }
  ax += dx * k; ay += dy * k; const x = Math.trunc(ax), y = Math.trunc(ay); if (x || y) { ax -= x; ay -= y; app.mover(x, y); }
}, { passive: false });

function fim(e) {
  e.preventDefault(); if (e.targetTouches.length) { if (!ponto(e.targetTouches)) { const t = e.targetTouches[0]; dedo = t.identifier; lx = t.clientX; ly = t.clientY; } return; }
  dedo = null; if (e.type === 'touchcancel') { largar(); return; }
  if (segurando) { segurando = false; pad.classList.remove('segurando'); app.segurar(ESQ, false); return; }
  if (andou >= ANDOU) return;
  vibrar();
  if (dois) app.clicar(DIR, 1); else if (segundo) app.clicar(ESQ, 2); else clique = setTimeout(() => { clique = 0; app.clicar(ESQ, 1); }, ESPERA);
}
pad.addEventListener('touchend', fim, { passive: false });
pad.addEventListener('touchcancel', fim, { passive: false });

// ---------- Barra ----------

// Segurar o Clique e mexer no touchpad com outro dedo também arrasta.
const b = $('b-clique'); let baixo = false;
const cliqueDe = d => e => { e.preventDefault(); if (d === baixo) return; baixo = d; if (d) vibrar(); app.segurar(ESQ, d); };
b.addEventListener('touchstart', cliqueDe(true), { passive: false }); b.addEventListener('touchend', cliqueDe(false), { passive: false }); b.addEventListener('touchcancel', cliqueDe(false), { passive: false });
b.onclick = () => { app.clicar(ESQ, 1); }; // leitor de tela: vem sem toque
$('b-direito').onclick = () => { vibrar(); app.clicar(DIR, 1); };
$('b-discord').onclick = () => { vibrar(); app.tecla(52, CTRL | ALT | SHIFT); };
$('b-teclado').onclick = () => { vibrar(); teclado($('digitar').hidden); };

// ---------- Abas ----------

let aba = 'controle', ouvindo = false, sabe = 0;
/** O PC conta o que sabe fazer; um Gust antigo não conta nada e fica só o controle. */
function recursos(r) {
  sabe = r; const som = !!(r & 1); folha(''); limpaMinis(); conta = null; fontes = []; $('b-saida').hidden = !(r & 8); if (!(r & 4)) { faixa = null; $('m-tocar-i').setAttribute('href', '#i-tocar'); escreve('Música do PC', 'Atualize o Gust do PC para ver a capa e o nome.'); }
  $('abas').hidden = !som; if (!som && aba !== 'controle') abrir('controle'); pintaConta(); pilula();
}
function escutar(sim) { if (ouvindo !== sim) { ouvindo = sim; app.ouvir(!sim ? 0 : sabe & 16 ? 3 : sabe & 4 ? 2 : 1); } }
/** O fundo da aba escolhida desliza de uma para outra. */
function pilula() { const b = document.querySelector('#abas [aria-current]'), p = $('pilula'); if (!b || !b.offsetWidth) return; p.style.left = b.offsetLeft + 4 + 'px'; p.style.top = b.offsetTop + 'px'; p.style.width = b.offsetWidth - 8 + 'px'; p.style.height = b.offsetHeight + 'px'; }
function abrir(a) {
  if (a === aba) return;
  largar(); teclado(false); folha(''); aba = a; $('controle').hidden = $('barra').hidden = a !== 'controle'; $('musica').hidden = a !== 'musica';
  document.querySelectorAll('#abas button').forEach(b => { if (b.dataset.aba === a) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (a === 'musica' && !$('volumes').childElementCount) $('sem-som').textContent = 'Lendo o som do PC...';
  const e = $(a === 'musica' ? 'm-tela' : 'controle'); e.classList.add('entra'); setTimeout(() => e.classList.remove('entra'), 700); pilula(); fundo(); correTitulo(); escutar(a === 'musica' && atual === 'uso');
}
document.querySelectorAll('#abas button').forEach(b => { b.onclick = () => { vibrar(); abrir(b.dataset.aba); }; }); virar();

// ---------- Música e volume ----------

let lado = 1;
['antes', 'tocar', 'depois'].forEach((x, i) => { $('m-' + x).onclick = () => { vibrar(); if (i !== 1) lado = i ? 1 : -1; app.midia(i); if (i === 1 && faixa) { faixa.em = agora(); faixa.quando = Date.now(); faixa.tocando = !faixa.tocando; pintaTocar(); } }; });

// A música: o PC manda só quando algo muda, e o tempo anda sozinho aqui.
let parte = '', faixa = null, arrasta = false, capaId = 0, capaUrl = '', capaCor = '', pedacos = [], pedacoDe = 0;
const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0)), u32 = (d, o) => ((d[o] << 24) | (d[o + 1] << 16) | (d[o + 2] << 8) | d[o + 3]) >>> 0;
const nomeEm = (d, o) => [new TextDecoder().decode(d.subarray(o + 1, o + 1 + d[o])), o + 1 + d[o]];
const relogio = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
const agora = () => Math.min(faixa.dura, faixa.em + (faixa.tocando ? Date.now() - faixa.quando : 0));
/** Quanto da barra já foi, para pintar. */
const enche = i => i.style.setProperty('--v', 100 * (i.value - i.min) / (i.max - i.min || 1) + '%');

// A folha que sobe com uma lista. '' fecha.
const FOLHAS = { fila: 'A seguir', listas: 'Playlists', fontes: 'De onde mostrar', saidas: 'Onde tocar', mixer: 'Volumes', conta: 'Ligar o Spotify' };
let quemAbriu = null;
function folha(p) {
  if (p === parte) return; if (!parte) quemAbriu = document.activeElement; parte = p; $('uso').classList.toggle('aberta', !!p); $('saida-aviso').textContent = '';
  if (!p) { if (quemAbriu && quemAbriu.isConnected) quemAbriu.focus({ preventScroll: true }); return; }
  $('falou').classList.remove('on'); $('folha-t').textContent = FOLHAS[p]; document.querySelectorAll('[data-parte]').forEach(x => { x.hidden = x.dataset.parte !== p; }); $('folha-x').focus({ preventScroll: true });
}
$('sombra').onclick = $('folha-x').onclick = () => folha('');
$('b-mixer').onclick = () => { vibrar(); folha('mixer'); }; $('b-saida').onclick = () => { vibrar(); folha('saidas'); }; $('b-fonte').onclick = () => { vibrar(); folha('fontes'); };
let calou = 0;
function falar(t) { $('falou').textContent = t; $('falou').classList.add('on'); clearTimeout(calou); calou = setTimeout(() => $('falou').classList.remove('on'), 3500); }

/** A cor da capa desce do alto da tela, junto com a barra do relógio. */
function fundo() {
  const cor = cfg.cor && capaCor && faixa && faixa.capa === capaId && aba === 'musica' && atual === 'uso' ? capaCor : '', base = raiz.classList.contains('escuro') ? 0 : 255;
  document.body.style.backgroundImage = cor ? `linear-gradient(rgba(${cor},.6),rgba(${cor},.16) 58%,rgba(${cor},0))` : '';
  const alto = cor ? cor.split(',').map(c => Math.round(c * .6 + base * .4)) : [base, base, base];
  if (atual !== 'camera' && !$('intro')) app.barra('#' + alto.map(c => c.toString(16).padStart(2, '0')).join(''));
}

function pintaTocar() { const t = !!(faixa && faixa.tocando); $('m-tocar-i').setAttribute('href', t ? '#i-parar' : '#i-play'); $('m-tocar').setAttribute('aria-label', t ? 'Pausar' : 'Tocar'); $('m-tela').classList.toggle('parada', !!faixa && !t); }
function pintaTempo() { if (!faixa || arrasta || !faixa.dura) return; const a = agora(); $('m-pos').value = a; enche($('m-pos')); $('m-agora').textContent = relogio(a); }
setInterval(() => { if (aba === 'musica' && !document.hidden) pintaTempo(); }, 500);
$('m-pos').oninput = () => { arrasta = true; enche($('m-pos')); $('m-agora').textContent = relogio(+$('m-pos').value); };
$('m-pos').onchange = () => { arrasta = false; if (!faixa) return; faixa.em = +$('m-pos').value; faixa.quando = Date.now(); app.posicao(faixa.em); pintaTempo(); };

function escreve(titulo, artista) { const t = $('m-titulo').firstElementChild; $('m-tela').classList.toggle('solta', !faixa); if (t.textContent !== titulo) { t.textContent = titulo; correTitulo(); } $('m-artista').textContent = artista; }
/** Nome que não cabe anda de um lado para o outro. */
function correTitulo() { const h = $('m-titulo'), falta = h.firstElementChild.offsetWidth - h.parentNode.clientWidth; h.classList.toggle('corre', falta > 4 && h.parentNode.clientWidth > 0); h.style.setProperty('--anda', -falta + 'px'); h.style.setProperty('--dura', Math.max(4, falta / 22) + 's'); }

/** O quadro da música (PhoneMusic.Pack): estado, tocando, pode avançar, posição, duração, capa e três nomes. */
function tocando(b64) {
  const d = bytes(b64);
  if (d[0] !== 2) { faixa = null; escreve(d[0] === 1 ? 'Sem permissão' : 'Nada tocando', d[0] === 1 ? 'Este celular não pode mexer no som do PC.' : conta && conta.m ? 'Escolha uma playlist para começar no PC.' : 'Abra uma música no PC, e ela aparece aqui.'); $('m-tempo').hidden = true; }
  else {
    const [titulo, a] = nomeEm(d, 15), [artista, p] = nomeEm(d, a), [prog] = nomeEm(d, p);
    faixa = { tocando: d[1] === 1, em: u32(d, 3), dura: u32(d, 7), capa: u32(d, 11), quando: Date.now(), titulo, prog }; escreve(titulo, artista);
    $('m-tempo').hidden = !faixa.dura; $('m-pos').max = faixa.dura; $('m-pos').disabled = d[2] !== 1; $('m-total').textContent = relogio(faixa.dura); pintaTempo();
  }
  pintaTocar(); pintaCapa(); pintaConta();
}
function pintaCapa() { $('m-img').hidden = !(faixa && faixa.capa && faixa.capa === capaId); fundo(); }
/** Um pedaço da capa: número, cor, qual pedaço, de quantos, e os dados. */
function capa(b64) {
  const d = bytes(b64), id = u32(d, 0); if (id !== pedacoDe || d[7] === 0) { pedacoDe = id; pedacos = []; }
  pedacos[d[7]] = d.subarray(9); if (pedacos.length !== d[8] || pedacos.includes(undefined)) return;
  const url = URL.createObjectURL(new Blob(pedacos, { type: 'image/jpeg' })), img = $('m-img'), velha = capaUrl; capaUrl = url; pedacos = [];
  img.onload = () => { if (velha) URL.revokeObjectURL(velha); img.className = ''; void img.offsetWidth; img.className = lado > 0 ? 'vem' : 'volta'; lado = 1; capaId = id; capaCor = d[4] + ',' + d[5] + ',' + d[6]; pintaCapa(); }; img.src = url;
}

// ---------- Spotify: fila, playlists e curtir ----------

const PEDE = { fila: 1, listas: 2, tocar: 3, mistura: 4, repete: 5, amei: 6, conta: 7, fonte: 8 };
const DEU_RUIM = { premium: 'O Spotify só deixa controlar com uma conta Premium.', aberto: 'Abra o Spotify no PC e tente de novo.', limite: 'O Spotify pediu para esperar um pouco.', rede: 'O PC não conseguiu falar com o Spotify.', recusou: 'O Spotify não aceitou esse pedido.' };
let conta = null, fontes = [], juntando = {}, minis = new Map(), ruimAntes = '';
const limpaMinis = () => { minis.forEach(u => URL.revokeObjectURL(u)); minis.clear(); juntando = {}; };

/** Quadro de dados do PC (PhoneData.Frames): assunto, pedaço, total e o resto. */
function dados(b64) {
  const d = bytes(b64), [assunto, n, total] = d; if (n === 0) juntando[assunto] = []; const l = juntando[assunto]; if (!l || l.length !== n) return; l.push(d.subarray(3)); if (l.length !== total) return; delete juntando[assunto];
  const tudo = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let o = 0; l.forEach(x => { tudo.set(x, o); o += x.length; });
  if (assunto === 4) { const id = tudo[0] << 8 | tudo[1]; if (!minis.has(id)) minis.set(id, URL.createObjectURL(new Blob([tudo.subarray(2)], { type: 'image/jpeg' }))); document.querySelectorAll(`[data-mini="${id}"]`).forEach(m => poeMini(m, id)); return; }
  const v = JSON.parse(new TextDecoder().decode(tudo));
  if (assunto === 1) { conta = v; pintaConta(); if (v.e && v.e !== ruimAntes) falar(DEU_RUIM[v.e] || DEU_RUIM.recusou); ruimAntes = v.e; if (v.m && parte === 'conta') { folha(''); falar('Spotify ligado'); } }
  else if (assunto === 2) lista('fila', v, 'Toque para pular direto para a música.', 'A fila está vazia, ou o Spotify não está tocando.');
  else if (assunto === 3) lista('listas', v, '', 'O Spotify não mandou nenhuma playlist. Tente de novo daqui a pouco.');
  else if (assunto === 5) { fontes = v; pintaFontes(); }
}
function poeMini(m, id) { m.dataset.mini = id; const u = minis.get(id); m.querySelectorAll('img').forEach(i => i.remove()); if (u) { const i = document.createElement('img'); i.alt = ''; i.src = u; m.append(i); } }
function item(icone, titulo, sub, usa) {
  const b = document.createElement('button'), m = document.createElement('span'), t = document.createElement('span'), n = document.createElement('b'), q = document.createElement('small'); b.type = 'button'; b.className = 'it'; m.className = 'mini'; n.textContent = titulo; q.textContent = sub; q.hidden = !sub; t.append(n, q); m.append(desenho(icone)); b.append(m, t); b.onclick = () => { vibrar(); usa(b, q); }; b.mini = m; return b;
}
/** Cada linha entra um pouco depois da de cima, só quando a lista aparece. */
const escada = l => { l.forEach((b, k) => { b.style.animationDelay = Math.min(k, 8) * 35 + 'ms'; }); return l; };
function lista(onde, v, bom, vazio) {
  $(onde + '-n').textContent = v.length ? bom : vazio;
  $(onde).replaceChildren(...escada(v.map(x => { const b = item(onde === 'fila' ? 'musica' : x.c ? 'lista' : 'amo', x.t, x.s, () => { app.pedir(PEDE.tocar, x.i); lado = 1; folha(''); falar('Tocando ' + x.t); }); if (x.c) poeMini(b.mini, x.i); return b; })));
}
function pedeLista(onde, texto) { vibrar(); $(onde + '-n').textContent = texto; $(onde).replaceChildren(); folha(onde); app.pedir(PEDE[onde], 0); }

/** Os botões da conta só aparecem com ela ligada, e os da música só se quem toca é o Spotify. */
function pintaConta() {
  const pode = !!(sabe & 16) && !!conta, ligada = pode && !!conta.m, dele = ligada && !!faixa && /spotify/i.test(faixa.prog), igual = dele && conta.t === faixa.titulo;
  $('b-amei').hidden = !(igual && conta.l >= 0); $('b-amei').setAttribute('aria-pressed', !!conta && conta.l === 1);
  $('b-mistura').hidden = $('b-repete').hidden = !dele; $('tocador').classList.toggle('conta', dele); $('b-listas').hidden = !ligada;
  if (dele) { $('b-mistura').setAttribute('aria-pressed', conta.s === 1); $('b-repete').setAttribute('aria-pressed', conta.r > 0); $('b-repete').setAttribute('aria-label', ['Repetir', 'Repetindo a lista', 'Repetindo a música'][conta.r]); $('rep-um').hidden = conta.r !== 2; }
  const s = $('b-seguir'), m = $('seguir-mini'); s.hidden = !(pode && (!ligada || dele && conta.n));
  if (!s.hidden) { const n = ligada ? conta.n : null; $('seguir-s').textContent = n ? 'A seguir' : 'Para ver a fila e as playlists'; $('seguir-t').textContent = n ? n.t : 'Ligar minha conta do Spotify'; if (m.dataset.de !== String(n ? n.i : 0)) { m.dataset.de = n ? n.i : 0; delete m.dataset.mini; m.replaceChildren(desenho(n ? 'musica' : 'lista')); if (n && n.c) poeMini(m, n.i); } }
  $('b-fonte').hidden = !(faixa && faixa.prog); if (faixa) { $('fonte-t').textContent = faixa.prog; $('fonte-i').setAttribute('href', '#i-' + cara(faixa.prog)); }
}
function pintaFontes() { $('fontes').replaceChildren(...fontes.map(f => { const b = item(cara(f.t), f.t, f.p ? 'Tocando' : 'Parado', () => { app.pedir(PEDE.fonte, f.i); folha(''); }); b.setAttribute('aria-pressed', f.a === 1); if (f.a) b.append(desenho('certo')); return b; })); }
$('b-seguir').onclick = () => { if (conta && conta.m) pedeLista('fila', 'Lendo a fila...'); else { vibrar(); folha('conta'); } };
$('b-listas').onclick = () => pedeLista('listas', 'Lendo as playlists...');
$('ligar-conta').onclick = () => { vibrar(); app.pedir(PEDE.conta, 0); falar('Continue na tela do PC'); };
$('b-amei').onclick = () => { vibrar(); conta.l = conta.l === 1 ? 0 : 1; app.pedir(PEDE.amei, conta.l); pintaConta(); };
$('b-mistura').onclick = () => { vibrar(); conta.s = conta.s ? 0 : 1; app.pedir(PEDE.mistura, conta.s); pintaConta(); };
$('b-repete').onclick = () => { vibrar(); conta.r = (conta.r + 1) % 3; app.pedir(PEDE.repete, conta.r); pintaConta(); };

// Por onde o som do PC sai
const SAIDA_ICONE = ['caixa', 'fone', 'tv', 'cabo', 'bt'], SAIDA_DIZ = ['Pronto', 'Tocando aqui', 'Desconectado. Toque para conectar.', 'Conectando...', 'Não conectou']; let falhou = 0;
function saidas(b64) {
  const d = bytes(b64), lista = []; for (let o = 1; d[0] === 0 && o + 5 <= d.length;) { const [nome, fim] = nomeEm(d, o + 4); lista.push({ id: d[o] << 8 | d[o + 1], tipo: d[o + 2], como: d[o + 3], nome }); o = fim; }
  const ja = lista.find(s => s.como === 1); $('saida-t').textContent = ja ? ja.nome : 'Onde tocar'; $('b-saida').setAttribute('aria-label', ja ? 'Onde tocar. Agora em ' + ja.nome : 'Onde tocar'); $('saida-i').setAttribute('href', '#i-' + (SAIDA_ICONE[ja ? ja.tipo : 0] || 'caixa'));
  $('saidas').replaceChildren(...lista.map(s => {
    const b = item(SAIDA_ICONE[s.tipo] || 'caixa', s.nome, SAIDA_DIZ[s.como] || '', (b, q) => { $('saida-aviso').textContent = ''; if (s.como !== 1 && s.como !== 3) { q.textContent = s.como === 0 ? 'Trocando...' : 'Conectando...'; app.saida(s.id); } });
    b.setAttribute('aria-pressed', s.como === 1); if (s.como === 1) b.append(desenho('certo')); if (s.como === 3) { const g = document.createElement('i'); g.className = 'gira'; b.append(g); } return b;
  }));
  const ruim = lista.find(s => s.como === 4); if (ruim && falhou !== ruim.id) $('saida-aviso').textContent = 'Não consegui usar ' + ruim.nome + '. Veja se está ligado e perto do PC. O som continua onde estava.'; else if (!ruim && falhou) $('saida-aviso').textContent = ''; falhou = ruim ? ruim.id : 0;
  if (d[0] === 1) $('saida-aviso').textContent = 'Este celular não tem permissão para mexer no som do PC.'; else if (!lista.length) $('saida-aviso').textContent = 'O PC está sem saída de som. Ligue uma caixa ou um fone nele.';
}
const CARAS = [[/^tudo$/i, 'volume'], [/discord/i, 'discord'], [/spotify|music|música|deezer|tidal/i, 'musica'], [/chrome|edge|firefox|opera|brave|vivaldi/i, 'web']];
const cara = nome => (CARAS.find(c => c[0].test(nome)) || [0, 'janela'])[1];
const linhas = new Map(); let ultimo = '', depois = 0;

function linha(id, nome) {
  const icone = cara(nome), l = { id, nome, nivel: 0, mudo: false, mexeu: 0, envio: 0 };
  l.caixa = document.createElement('div'); l.caixa.className = 'volume';
  l.bt = document.createElement('button'); l.bt.type = 'button'; const i = document.createElement('i'), s = document.createElementNS(SVG, 'svg'); l.uso = document.createElementNS(SVG, 'use'); s.append(l.uso); i.append(s); l.bt.append(i);
  const meio = document.createElement('div'), n = document.createElement('span'); n.textContent = nome; l.barra = document.createElement('input'); l.barra.type = 'range'; l.barra.className = 'fio'; l.barra.min = 0; l.barra.max = 100; l.barra.setAttribute('aria-label', 'Volume: ' + nome); meio.append(n, l.barra); l.num = document.createElement('output');
  l.caixa.append(l.bt, meio, l.num); l.icone = icone;
  const manda = () => { l.envio = 0; app.volume(id, l.nivel, l.mudo); };
  // o dedo gera dezenas de valores por segundo: vai um a cada 50 ms, e o último sempre vai
  l.barra.oninput = () => { l.nivel = +l.barra.value; l.mudo = false; l.mexeu = Date.now(); pintaLinha(l); if (!l.envio) l.envio = setTimeout(manda, 50); };
  l.bt.onclick = () => { vibrar(); l.mudo = !l.mudo; l.mexeu = Date.now(); pintaLinha(l); manda(); };
  return l;
}
function pintaLinha(l) {
  l.caixa.classList.toggle('mudo', l.mudo); l.uso.setAttribute('href', '#i-' + (l.mudo ? 'mudo' : l.icone)); l.bt.setAttribute('aria-label', (l.mudo ? 'Voltar o som: ' : 'Tirar o som: ') + l.nome); l.bt.setAttribute('aria-pressed', l.mudo);
  if (+l.barra.value !== l.nivel) l.barra.value = l.nivel; l.num.textContent = l.nivel; enche(l.barra);
}
/** O quadro do PC em base64: estado e, para cada som, número (2), volume, mudo, tamanho do nome e nome. */
function volumes(b64) {
  const d = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), vistos = new Set(); ultimo = b64; clearTimeout(depois);
  $('sem-som').textContent = d[0] === 1 ? 'Este celular não tem permissão para mexer no som do PC.' : d[0] === 2 ? 'O PC está sem saída de som. Ligue uma caixa ou um fone nele.' : '';
  for (let o = 1; d[0] === 0 && o + 5 <= d.length;) {
    const id = d[o] << 8 | d[o + 1], n = d[o + 4], nome = new TextDecoder().decode(d.subarray(o + 5, o + 5 + n)); let l = linhas.get(id); if (!l) linhas.set(id, l = linha(id, nome));
    // enquanto o dedo está na barra, a resposta atrasada do PC não puxa ela de volta
    if (Date.now() - l.mexeu > 700) { l.nivel = d[o + 2]; l.mudo = d[o + 3] === 1; pintaLinha(l); } else depois = setTimeout(() => volumes(ultimo), 750);
    const v = $('volumes'); if (v.children[vistos.size] !== l.caixa) v.insertBefore(l.caixa, v.children[vistos.size] || null);
    vistos.add(id); o += 5 + n;
  }
  linhas.forEach((l, id) => { if (!vistos.has(id)) { l.caixa.remove(); linhas.delete(id); } });
}

// ---------- Teclado ----------

const campo = $('campo'), TECLAS = [['Esc', 'Escape', 1], ['Tab', 'Tab', 2], ['Shift', 'Shift', 0, SHIFT], ['Ctrl', 'Control', 0, CTRL], ['Alt', 'Alt', 0, ALT], ['Win', 'Tecla Windows. Toque duas vezes para abrir o Iniciar.', 0, WIN], ['Del', 'Delete', 5],
  ['←', 'Seta para a esquerda', 8], ['↑', 'Seta para cima', 6], ['↓', 'Seta para baixo', 7], ['→', 'Seta para a direita', 9], ['Mais', 'Mais teclas: F1 a F12, Home, End e print', -1]];
const MAIS = [...Array(12)].map((_, i) => ['F' + (i + 1), 'F' + (i + 1), 20 + i]).concat([['Home', 'Home', 10], ['End', 'End', 11], ['PgUp', 'Página acima', 12], ['PgDn', 'Página abaixo', 13], ['Print', 'Recortar um pedaço da tela do PC', 58, 0, SHIFT | WIN], ['Voltar', 'Voltar às teclas principais', -2]]);
const SINAIS = { ' ': 14, '-': 80, '_': 80, '=': 81, '+': 81, ',': 82, '.': 83 };
// presos: tocou duas vezes no Shift, Ctrl ou Alt; vale para várias teclas, até tocar de novo
let mods = 0, presos = 0, antes = '', efes = false;
const usou = () => { mods = presos; };

function teclado(abre) {
  $('digitar').hidden = !abre; $('uso').classList.toggle('escrevendo', abre); $('b-teclado').setAttribute('aria-pressed', abre); mods = presos = 0; efes = false; pintar();
  campo.value = antes = ''; if (abre) campo.focus(); else campo.blur();
}
function pintar() {
  const lista = efes ? MAIS : TECLAS;
  $('teclas').textContent = '';
  lista.forEach(([t, diz, k, m, com]) => {
    const x = document.createElement('button'); x.type = 'button'; x.textContent = t; x.setAttribute('aria-label', diz + (presos & m ? ', preso' : '')); if (m) x.setAttribute('aria-pressed', !!(mods & m)); x.classList.toggle('preso', !!(presos & m));
    x.addEventListener('mousedown', e => e.preventDefault()); // não tira o foco do campo: o teclado do celular continua aberto
    x.onclick = () => {
      vibrar();
      if (m === WIN && mods & WIN) { app.tecla(90, 0); usou(); }
      else if (m) { if (presos & m) { presos &= ~m; mods &= ~m; } else if (mods & m) presos |= m; else mods |= m; }
      else if (k < 0) efes = k === -1;
      else { app.tecla(k, com || mods); usou(); if (com) efes = false; }
      pintar();
    };
    $('teclas').append(x);
  });
}

const letras = s => Array.from(s);
/** Compara o que estava escrito com o que está agora: corretor, acento, ditado e emoji chegam certos ao PC. */
campo.addEventListener('input', () => {
  const novo = campo.value.normalize('NFC'), a = letras(antes), n = letras(novo);
  let i = 0; while (i < a.length && i < n.length && a[i] === n[i]) i++;
  const entrou = n.slice(i).join('');
  if (mods && n.length === a.length + 1 && (/^[a-z0-9]$/i.test(entrou) || SINAIS[entrou])) {
    const c = entrou.toLowerCase().charCodeAt(0); app.tecla(SINAIS[entrou] || (c >= 97 ? 40 + c - 97 : 70 + c - 48), mods); usou(); pintar(); campo.value = antes; return;
  }
  for (let k = a.length; k > i; k--) app.tecla(4, 0);
  if (entrou) app.texto(entrou);
  antes = novo;
});
// com o campo vazio não há o que comparar, mas a pessoa pode querer apagar no PC
campo.addEventListener('keydown', e => { if (e.key === 'Backspace' && !campo.value) { app.tecla(4, mods); usou(); pintar(); } });
$('form').addEventListener('submit', e => { e.preventDefault(); app.tecla(3, mods); usou(); campo.value = antes = ''; pintar(); });
$('fechar-teclado').onclick = () => teclado(false);

// ---------- Configurações ----------

let certeza = 0;
const pintarEsquecer = () => { $('esquecer').textContent = certeza ? 'Toque de novo para esquecer' : 'Esquecer este PC'; };
const sairAjustes = () => { clearTimeout(certeza); certeza = 0; pintarEsquecer(); mostrar('uso'); };
$('abrir-ajustes').onclick = () => mostrar('ajustes');
$('fechar-ajustes').onclick = sairAjustes;
$('velocidade').value = cfg.velocidade; enche($('velocidade'));
$('velocidade').oninput = e => { cfg.velocidade = +e.target.value; enche(e.target); app.guardar('velocidade', e.target.value); };
document.querySelectorAll('.troca').forEach(t => {
  const k = t.dataset.chave, pinta = () => t.setAttribute('aria-checked', cfg[k]); pinta();
  t.onclick = () => { cfg[k] = !cfg[k]; app.guardar(k, cfg[k] ? '1' : '0'); pinta(); if (k === 'acesa') app.acesa(cfg.acesa); if (k === 'vibrar') vibrar(); if (k === 'anima') calma(); if (k === 'cor') fundo(); };
});
const pintaTema = () => document.querySelectorAll('[data-tema]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tema === cfg.tema)); pintaTema();
document.querySelectorAll('[data-tema]').forEach(b => { b.onclick = () => { vibrar(); cfg.tema = b.dataset.tema; app.guardar('tema', cfg.tema); tema(doSistema); pintaTema(); }; });
$('esquecer').onclick = () => { if (certeza) { clearTimeout(certeza); certeza = 0; pintarEsquecer(); app.esquecer(); return; } certeza = setTimeout(() => { certeza = 0; pintarEsquecer(); }, 4000); pintarEsquecer(); };
$('versao').textContent = (app.pagina ? 'Gust no navegador ' : 'Gust para Android ') + app.versao();
app.acesa(cfg.acesa); pintar();
// só na página: guardar o ícone na Tela de Início
$('g-sim').onclick = $('g-nao').onclick = () => { app.guardar('icone', '1'); mostrar('uso'); };
if (app.pagina) { document.documentElement.classList.add('pagina'); app.comecar(); }

// ---------- Introdução ----------

// uma vez por abertura; um toque pula. Por trás dela o app já vai ligando ao PC.
{
  const i = $('intro'), acaba = () => { if (i.classList.contains('fim')) return; i.classList.add('fim'); setTimeout(() => { i.remove(); fundo(); }, 650); };
  if (raiz.classList.contains('calmo')) { i.remove(); fundo(); } else { i.onclick = acaba; setTimeout(acaba, 2100); }
}
