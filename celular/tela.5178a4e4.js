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
  if (atual === 'uso' && t !== 'uso') { largar(); teclado(false); folha(''); }
  atual = t; escutar(); fundo(); TELAS.forEach(x => { $(x).hidden = x !== t; }); raiz.classList.toggle('vendo', t === 'camera'); if (t === 'uso') pilula();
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
    case 'LIGADO': $('pc').textContent = pc; ouvindo = 0; if (atual !== 'ajustes') mostrar('uso'); break;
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
  if (atual === 'uso' && edita) { editar(false); return true; }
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

let aba = 'controle', ouvindo = 0, sabe = 0;
const TELA = { controle: 'controle', musica: 'm-tela', botoes: 'grade', painel: 'pan' }, PRECISA = { controle: 0, musica: 1, painel: 32, botoes: 64 };
const tem = a => !PRECISA[a] || !!(sabe & PRECISA[a]);
/** O PC conta o que sabe fazer; um Gust antigo não conta nada e fica só o controle. */
function recursos(r) {
  sabe = r; folha(''); limpaMinis(); limpaBotoes(); conta = null; fontes = []; $('b-saida').hidden = !(r & 8); if (!(r & 4)) { faixa = null; $('m-tocar-i').setAttribute('href', '#i-tocar'); escreve('Música do PC', 'Atualize o Gust do PC para ver a capa e o nome.'); }
  document.querySelectorAll('#abas button').forEach(b => { b.hidden = !tem(b.dataset.aba); }); $('abas').hidden = !(r & 97); if (!tem(aba)) abrir('controle'); pintaConta(); pilula();
}
/** O PC só lê e manda o que a aba aberta mostra. */
function escutar() { const q = atual !== 'uso' ? 0 : aba === 'musica' ? sabe & 16 ? 3 : sabe & 4 ? 2 : 1 : aba === 'painel' ? 4 : aba === 'botoes' ? 5 : 0; if (ouvindo !== q) { ouvindo = q; app.ouvir(q); } }
/** O fundo da aba escolhida desliza de uma para outra. */
function pilula() { const b = document.querySelector('#abas [aria-current]'), p = $('pilula'); if (!b || !b.offsetWidth) return; p.style.left = b.offsetLeft + 4 + 'px'; p.style.top = b.offsetTop + 'px'; p.style.width = b.offsetWidth - 8 + 'px'; p.style.height = b.offsetHeight + 'px'; }
function abrir(a) {
  if (a === aba) return;
  largar(); teclado(false); folha(''); aba = a; $('controle').hidden = $('barra').hidden = a !== 'controle'; ['musica', 'botoes', 'painel'].forEach(x => { $(x).hidden = a !== x; }); editar(false); if (a === 'painel') abriuPainel();
  document.querySelectorAll('#abas button').forEach(b => { if (b.dataset.aba === a) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (a === 'musica' && !$('volumes').childElementCount) $('sem-som').textContent = 'Lendo o som do PC...';
  const e = $(TELA[a]); e.classList.add('entra'); setTimeout(() => e.classList.remove('entra'), 700); pilula(); fundo(); correTitulo(); escutar();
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
const FOLHAS = { fila: 'A seguir', listas: 'Playlists', fontes: 'De onde mostrar', saidas: 'Onde tocar', mixer: 'Volumes', conta: 'Ligar o Spotify', novo: 'Novo botão', botao: 'Mudar o botão', cidade: 'Clima' };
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
  if (assunto === 9) { const id = tudo[0] << 8 | tudo[1]; if (icones.has(id)) URL.revokeObjectURL(icones.get(id)); icones.set(id, URL.createObjectURL(new Blob([tudo.subarray(2)], { type: 'image/png' }))); pintaBotoes(); return; }
  const v = JSON.parse(new TextDecoder().decode(tudo));
  if (assunto === 1) { conta = v; pintaConta(); if (v.e && v.e !== ruimAntes) falar(DEU_RUIM[v.e] || DEU_RUIM.recusou); ruimAntes = v.e; if (v.m && parte === 'conta') { folha(''); falar('Spotify ligado'); } }
  else if (assunto === 2) lista('fila', v, 'Toque para pular direto para a música.', 'A fila está vazia, ou o Spotify não está tocando.');
  else if (assunto === 3) lista('listas', v, '', 'O Spotify não mandou nenhuma playlist. Tente de novo daqui a pouco.');
  else if (assunto === 5) { fontes = v; pintaFontes(); }
  else if (assunto === 6) painel(v);
  else if (assunto === 7) { botoes = v; pintaBotoes(); }
  else if (assunto === 8) { progs = v; pintaProgs(); }
  else if (assunto === 10) pintaCidades(v);
  else if (assunto === 11) aviso(v);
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

// ---------- Botões ----------

// O celular só diz qual botão foi tocado; o que ele faz fica guardado no PC.
const TOQUE = 9, PROGS = 10, TIRA = 11, ANTES = 12, DEPOIS = 13, CIDADE = 14, TROCA = 15, POR = { programa: 1, site: 2, teclas: 3, acao: 4, nome: 5, cidade: 6 };
const ACOES = [[1, 'Bloquear o PC', 'cadeado'], [2, 'Desligar as telas', 'tv'], [3, 'Suspender', 'lua'], [4, 'Mudo no microfone', 'voz'], [5, 'Mudo no som do PC', 'volume'], [6, 'Som do Discord', 'discord'], [7, 'Recortar a tela', 'foto'], [9, 'Tocar ou pausar', 'tocar'], [10, 'Abrir o Spotify e tocar', 'musica'], [8, 'Modo jogo', 'jogo']];
let botoes = null, progs = [], edita = false, tocado = 0, mexendo = 0, tipo = 'programa', trocando = 0, dica = ''; const icones = new Map(), pecas = new Map();
function limpaBotoes() { botoes = null; progs = []; icones.forEach(u => URL.revokeObjectURL(u)); icones.clear(); pecas.clear(); $('grade').replaceChildren(); $('bt-n').textContent = 'Lendo os botões do PC...'; rede = []; $('pan').hidden = true; $('pan-n').textContent = 'Lendo o PC...'; }
const caraBotao = b => b.k === 1 ? 'janela' : b.k === 2 ? 'web' : b.k === 3 ? 'teclado' : (b.a === 4 || b.a === 5) && b.s === 1 ? 'mudo' : (ACOES.find(a => a[0] === b.a) || [0, 0, 'janela'])[2];

function peca(id) {
  const c = document.createElement('div'), b = document.createElement('button'), x = document.createElement('button'), q = document.createElement('i'), n = document.createElement('span');
  c.className = 'cel brota'; b.type = x.type = 'button'; b.className = 'bt press'; x.className = 'tira'; x.textContent = '×'; b.append(q, n); c.append(b, x);
  b.onclick = () => {
    const d = botoes.find(v => v.i === id); if (!d) return; vibrar(); if (edita) { mudar(d); return; }
    tocado = id; app.pedir(TOQUE, id); b.classList.remove('foi'); void b.offsetWidth; b.classList.add('foi'); setTimeout(() => b.classList.remove('foi'), 420); falar(d.t + ' no PC');
  };
  x.onclick = () => { vibrar(); app.pedir(TIRA, id); };
  return { c, b, x, q, n, de: '' };
}
function pintaBotoes() {
  if (!botoes) return; const g = $('grade'); $('bt-n').textContent = '';
  if (!pecas.has(0)) { const p = peca(0); p.b.className = 'bt vaz press'; p.x.remove(); p.q.append(desenho('mais')); p.n.textContent = 'Novo'; p.b.onclick = () => { vibrar(); novo(0); }; pecas.set(0, p); }
  const ids = new Set(botoes.map(b => b.i)); pecas.forEach((p, id) => { if (id && !ids.has(id)) { p.c.remove(); pecas.delete(id); } });
  botoes.forEach((b, k) => {
    let p = pecas.get(b.i); if (!p) { pecas.set(b.i, p = peca(b.i)); p.c.style.animationDelay = Math.min(k, 9) * 35 + 'ms'; }
    const icone = caraBotao(b), figura = b.k === 1 && icones.get(b.i) || '', de = icone + figura;
    if (p.de !== de) { p.de = de; if (figura) { const i = document.createElement('img'); i.alt = ''; i.src = figura; p.q.replaceChildren(i); } else p.q.replaceChildren(desenho(icone)); }
    p.n.textContent = b.t; p.b.setAttribute('aria-label', edita ? 'Mudar ' + b.t : b.t); p.x.setAttribute('aria-label', 'Tirar ' + b.t); if (b.s < 0) p.b.removeAttribute('aria-pressed'); else p.b.setAttribute('aria-pressed', b.s === 1);
    if (g.children[k] !== p.c) g.insertBefore(p.c, g.children[k] || null);
  });
  if (g.lastElementChild !== pecas.get(0).c) g.append(pecas.get(0).c);
}
function editar(sim) { edita = sim; $('grade').classList.toggle('edita', sim); $('b-editar').textContent = sim ? 'Pronto' : 'Editar'; $('b-editar').setAttribute('aria-pressed', sim); pintaBotoes(); }
$('b-editar').onclick = () => { vibrar(); if (botoes) editar(!edita); };

function mudar(b) { mexendo = b.i; $('e-nome').value = b.t; folha('botao'); }
$('renomeia').onsubmit = e => { e.preventDefault(); const t = $('e-nome').value.trim(); if (t) { app.criar(POR.nome, mexendo, t); folha(''); } };
$('e-antes').onclick = () => { vibrar(); app.pedir(ANTES, mexendo); }; $('e-depois').onclick = () => { vibrar(); app.pedir(DEPOIS, mexendo); };
$('e-tira').onclick = () => { vibrar(); app.pedir(TIRA, mexendo); folha(''); }; $('e-troca').onclick = () => { vibrar(); novo(mexendo); };

/** id: o botão que vai dar lugar ao novo, ou 0. */
function novo(id, porque) { trocando = id; dica = porque || ''; folha('novo'); if (id) $('folha-t').textContent = 'O que ele faz'; ['n-site', 'n-nome', 'n-teclas', 'n-acha'].forEach(x => { $(x).value = ''; }); $('site-n').textContent = $('teclas-n').textContent = ''; tipos('programa'); $('prog-n').textContent = progs.length ? dica : 'Lendo os programas do PC...'; pintaProgs(); app.pedir(PROGS, 0); }
function tipos(t) { tipo = t; document.querySelectorAll('[data-tipo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tipo === t)); document.querySelectorAll('[data-t]').forEach(x => { x.hidden = x.dataset.t !== t; }); }
document.querySelectorAll('[data-tipo]').forEach(b => { b.onclick = () => { vibrar(); tipos(b.dataset.tipo); }; });
function cria(k, v, t, nome) { if (trocando) app.pedir(TROCA, trocando); app.criar(k, v, t); const era = trocando; trocando = 0; folha(''); editar(false); falar(era ? 'Botão trocado' : nome + ' criado'); if (!era) setTimeout(() => { const g = $('grade'); g.scrollTop = g.scrollHeight; }, 600); }
const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function pintaProgs() { if (!progs.length) return; const q = semAcento($('n-acha').value.trim()), l = progs.filter(p => semAcento(p.t).includes(q)); $('prog-n').textContent = l.length ? dica : 'Nenhum programa com esse nome.'; $('progs').replaceChildren(...escada(l.map(p => { const b = item(cara(p.t), p.t, '', () => cria(POR.programa, p.i, '', p.t)); b.append(desenho('mais')); return b; }))); }
$('n-acha').oninput = pintaProgs; $('n-site').oninput = () => { $('site-n').textContent = ''; }; $('n-teclas').oninput = () => { $('teclas-n').textContent = ''; };
$('acoes').replaceChildren(...ACOES.map(([a, t, i]) => { const b = item(i, t, '', () => cria(POR.acao, a, '', t)); b.append(desenho('mais')); return b; }));
document.querySelector('form[data-t="site"]').onsubmit = e => {
  e.preventDefault(); const t = $('n-site').value.trim(); let u = null; try { u = new URL(/:\/\//.test(t) ? t : 'https://' + t); } catch { /* cai no aviso */ }
  if (!u || !/^https?:$/.test(u.protocol) || !u.hostname.includes('.') || /\s/.test(t)) { $('site-n').textContent = 'Escreva um endereço como youtube.com.'; return; } cria(POR.site, 0, t, u.hostname.replace(/^www\./, ''));
};
const NOMES = { esc: 1, tab: 2, enter: 3, backspace: 4, apagar: 4, del: 5, delete: 5, cima: 6, baixo: 7, esquerda: 8, direita: 9, home: 10, end: 11, pgup: 12, pgdn: 13, espaco: 14, space: 14 }, JUNTO = { ctrl: CTRL, control: CTRL, alt: ALT, shift: SHIFT, win: WIN, windows: WIN };
/** "Ctrl + S" vira tecla e teclas seguradas; null se não der para entender. */
function leTeclas(s) {
  const p = semAcento(s).split(s.trim().endsWith('++') ? /\s*\+\s*(?!$)/ : /\s*\+\s*/).map(x => x.trim()).filter(Boolean); let m = 0, k = 0;
  for (const x of p) { if (JUNTO[x]) { m |= JUNTO[x]; continue; } if (k) return null; const f = /^f([1-9]|1[0-2])$/.exec(x); k = NOMES[x] || (f ? 19 + +f[1] : /^[a-z]$/.test(x) ? x.charCodeAt(0) - 57 : /^[0-9]$/.test(x) ? 70 + +x : SINAIS[x] || 0); if (!k) return null; }
  return k ? k << 8 | m : null;
}
document.querySelector('form[data-t="teclas"]').onsubmit = e => {
  e.preventDefault(); const v = leTeclas($('n-teclas').value), t = $('n-nome').value.trim() || $('n-teclas').value.trim();
  if (v === null) { $('teclas-n').textContent = 'Use Ctrl, Alt, Shift ou Win com uma letra, número, F1 a F12, Enter, Esc, Tab ou uma seta. Por exemplo, Ctrl + S.'; return; } cria(POR.teclas, v, t, t);
};

/** O PC contou que algo não deu certo. */
function aviso(o) {
  if (o === 'permissao') { $(aba === 'painel' ? 'pan-n' : 'bt-n').textContent = 'O PC não permite isto para este celular.'; return; }
  if (o === 'programa' && tocado && !parte) { novo(tocado, 'Esse programa não está mais no PC. Escolha outro.'); tocado = 0; return; }
  if (o === 'rede' && parte === 'cidade') { $('cid-n').textContent = 'O PC não conseguiu procurar agora. Veja a internet dele.'; return; }
  falar({ cheio: 'Já são 40 botões. Tire um antes.', programa: 'O PC não achou esse programa.', site: 'O PC não abriu esse site.', musica: 'Nada para tocar agora no PC.', jogo: 'O modo jogo precisa de outro PC ligado.' }[o] || 'O PC não conseguiu fazer isso.');
}

// ---------- Painel ----------

let rede = [];
const fuso = Intl.DateTimeFormat().resolvedOptions().timeZone, horaDe = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: fuso }), diaDe = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'short', timeZone: fuso });
const numero = (v, casas) => v.toLocaleString('pt-BR', { maximumFractionDigits: casas });
function relogioGrande() { const d = diaDe.format(Date.now()).replace(/\.|-feira/g, '').replace(/ de /, ' '); $('hora').textContent = horaDe.format(Date.now()); $('dia').textContent = d[0].toUpperCase() + d.slice(1); }
setInterval(() => { if (aba === 'painel' && !document.hidden) relogioGrande(); }, 1000);
function abriuPainel() { rede = []; relogioGrande(); }
function anel(k, v) { $('c-' + k).hidden = v < 0; $('a-' + k).style.strokeDashoffset = 276.5 * (1 - Math.max(0, v) / 100); $('n-' + k).textContent = Math.round(v) + '%'; }
/** O que o PC não informa não aparece. */
function painel(v) {
  $('pan-n').textContent = ''; $('pan').hidden = false; relogioGrande(); anel('cpu', v.c); anel('gpu', v.g); anel('mem', 100 * v.m[0] / (v.m[1] || 1));
  rede = [...rede, v.n[0]].slice(-30); const teto = Math.max(1, ...rede), ponto = (x, k) => ((k + 30 - rede.length) * 300 / 29).toFixed(1) + ' ' + (58 - 52 * x / teto).toFixed(1); $('n-rede').textContent = numero(v.n[0], v.n[0] < 10 ? 1 : 0); $('rede').firstElementChild.setAttribute('d', 'M' + rede.map(ponto).join('L'));
  $('c-disco').hidden = !v.d; if (v.d) { $('d-nome').textContent = 'Disco ' + v.d; $('d-livre').textContent = numero(v.f[0], 0) + ' GB livres de ' + numero(v.f[1], 0); $('d-barra').style.width = 100 * (1 - v.f[0] / (v.f[1] || 1)) + '%'; }
  $('c-pesa').hidden = !v.p.length; const maior = v.p.length ? v.p[0].g || 1 : 1;
  $('pesa').replaceChildren(...v.p.map(p => { const c = document.createElement('div'), l = document.createElement('div'), n = document.createElement('span'), g = document.createElement('small'), b = document.createElement('div'), i = document.createElement('i'); l.className = 'par'; b.className = 'nivel'; n.textContent = p.t; g.textContent = numero(p.g, 1) + ' GB'; i.style.width = 100 * p.g / maior + '%'; l.append(n, g); b.append(i); c.append(l, b); return c; }));
  $('b-clima').hidden = !v.w; $('sem-clima').hidden = !v.l; $('b-clima').setAttribute('aria-label', v.s ? 'Clima em ' + v.l + ': ' + v.s.g + ' graus, ' + v.s.t : 'Escolher a cidade do clima');
  if (v.s) $('graus').textContent = v.s.g + '°'; else $('graus').replaceChildren(desenho('nuvem')); $('ceu').textContent = v.s ? v.s.t + (v.s.h >= 0 ? ', chuva às ' + v.s.h + 'h' : '') : v.l ? 'Lendo o clima...' : 'Escolher a cidade';
}
$('b-clima').onclick = () => { vibrar(); $('n-cidade').value = ''; $('cidades').replaceChildren(); $('cid-n').textContent = 'O PC pergunta o clima dessa cidade ao serviço Open-Meteo.com. Nada mais sai dele.'; folha('cidade'); };
$('acha-cidade').onsubmit = e => { e.preventDefault(); const t = $('n-cidade').value.trim(); if (t.length < 2) return; $('n-cidade').blur(); $('cidades').replaceChildren(); $('cid-n').textContent = 'Procurando...'; app.criar(POR.cidade, 0, t); };
function pintaCidades(v) { $('cid-n').textContent = v.length ? '' : 'Não achei essa cidade. Confira o nome.'; $('cidades').replaceChildren(...escada(v.map(c => item('nuvem', c.t, c.s, () => { app.pedir(CIDADE, c.i); folha(''); })))); }
$('sem-clima').onclick = () => { vibrar(); app.pedir(CIDADE, 0); folha(''); };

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
