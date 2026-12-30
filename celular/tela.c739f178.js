'use strict';
// As telas do celular. Quem fala com o PC é "app": no Android, a classe Bridge do Main.java; no iPhone, celular/pagina/web.js.
const $ = id => document.getElementById(id);
const TELAS = ['inicio', 'camera', 'recado', 'uso', 'ajustes', 'guardar'];
const ESQ = 0, DIR = 1, CTRL = 1, ALT = 2, SHIFT = 4, WIN = 8;
const lido = (k, padrao) => app.lembrar(k) || padrao;
const cfg = { velocidade: +lido('velocidade', '5'), vibrar: lido('vibrar', '1') === '1', acesa: lido('acesa', '1') === '1', inverter: lido('inverter', '0') === '1', cor: lido('cor', '1') === '1', anima: lido('anima', '1') === '1', tema: lido('tema', 'auto'), fundo: lido('fundo', 'suave'), tinta: lido('tinta', 'azul'), forca: lido('forca', 'media') };
if (!FUNDOS[cfg.fundo]) cfg.fundo = 'liso'; if (!CORES[cfg.tinta]) cfg.tinta = 'azul'; if (!(cfg.forca in FORCAS)) cfg.forca = 'media'; document.body.prepend(fundoVivo.tela);
const raiz = document.documentElement, parado = matchMedia('(prefers-reduced-motion: reduce)');
const calma = () => raiz.classList.toggle('calmo', !cfg.anima || parado.matches); calma(); parado.addEventListener('change', () => { calma(); ceu(); fundo(); });

let doSistema = app.escuro(); raiz.classList.toggle('escuro', cfg.tema === 'auto' ? doSistema : cfg.tema === 'escuro'); // antes de aparecer, para nao piscar claro
let atual = 'inicio', sim = null, nao = null;
/** O PC em que o celular mexe agora, se não for só o que está ligado nele (Here); e o que a pessoa escolheu, para voltar a ele se a ligação piscar. */
let aqui = null, quer = 0;

function mostrar(t) {
  if (atual === 'uso' && t !== 'uso') { largar(); teclado(false); folha(''); }
  atual = t; escutar(); fundo(); TELAS.forEach(x => { $(x).hidden = x !== t; }); raiz.classList.toggle('vendo', t === 'camera'); if (t === 'uso') pilula(); ceu();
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
  const ligado = s === 'LIGADO'; if (!ligado) agarrar(false); $('ponto').className = ligado ? 'ponto ligado' : 'ponto';
  switch (s) {
    case 'INICIO': inicio(); break;
    case 'LIGADO': $('pc').textContent = aqui && aqui.i ? aqui.t : pc; ouvindo = 0; if (atual !== 'ajustes') mostrar('uso'); break;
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
  if (atual === 'uso' && edita) { largaPeca(); editar(false); return true; }
  if (atual === 'uso' && aba !== 'controle') { abrir('controle'); return true; }
  return false;
}

const virar = () => { raiz.classList.toggle('deitado', app.pagina ? app.deitado() : screen.width > screen.height); requestAnimationFrame(() => { pilula(); correTitulo(); }); };
window.addEventListener('resize', () => { virar(); if (raiz.classList.contains('calmo')) fundo(); });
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
function largar() { if (segurando) { segurando = false; pad.classList.remove('segurando'); } clearTimeout(clique); clique = 0; dedo = null; agarrar(false); app.soltar(); }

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
  if (segundo && !segurando && !agarrado && andou >= ANDOU) { segurando = true; pad.classList.add('segurando'); app.segurar(ESQ, true); vibrar(); }
  ax += dx * k; ay += dy * k; const x = Math.trunc(ax), y = Math.trunc(ay); if (x || y) { ax -= x; ay -= y; app.mover(x, y); }
}, { passive: false });

function fim(e) {
  e.preventDefault(); if (e.targetTouches.length) { if (!ponto(e.targetTouches)) { const t = e.targetTouches[0]; dedo = t.identifier; lx = t.clientX; ly = t.clientY; } return; }
  dedo = null; if (e.type === 'touchcancel') { largar(); return; }
  if (segurando) { segurando = false; pad.classList.remove('segurando'); app.segurar(ESQ, false); return; }
  if (andou >= ANDOU || agarrado) return;
  vibrar();
  if (dois) app.clicar(DIR, 1); else if (segundo) app.clicar(ESQ, 2); else clique = setTimeout(() => { clique = 0; app.clicar(ESQ, 1); }, ESPERA);
}
pad.addEventListener('touchend', fim, { passive: false });
pad.addEventListener('touchcancel', fim, { passive: false });

// ---------- Barra ----------

// Segurar o Clique e mexer no touchpad com outro dedo também arrasta.
const b = $('b-clique'); let baixo = false;
const cliqueDe = d => e => { e.preventDefault(); if (d === baixo) return; baixo = d; if (d) vibrar(); agarrar(false); app.segurar(ESQ, d); };
b.addEventListener('touchstart', cliqueDe(true), { passive: false }); b.addEventListener('touchend', cliqueDe(false), { passive: false }); b.addEventListener('touchcancel', cliqueDe(false), { passive: false });
b.onclick = () => { app.clicar(ESQ, 1); }; // leitor de tela: vem sem toque
$('b-direito').onclick = () => { vibrar(); app.clicar(DIR, 1); };
$('b-teclado').onclick = () => { vibrar(); teclado($('digitar').hidden); };

// Copiar fica aceso até colar; segurar volta para Copiar sem colar. O que foi copiado fica só no PC.
let copiou = false, agarrado = false, voltando = 0;
const tecla = { a: 40, c: 42, v: 61, z: 65, tab: 2 };
function copiar(sim) { copiou = sim; $('k-copia').classList.toggle('ativo', sim); $('k-copia-t').textContent = sim ? 'Colar' : 'Copiar'; $('k-copia-i').setAttribute('href', sim ? '#i-colar' : '#i-copiar'); }
$('k-copia').onclick = () => { if (voltando === -1) { voltando = 0; return; } vibrar(); app.tecla(copiou ? tecla.v : tecla.c, CTRL); copiar(!copiou); falar(copiou ? 'Copiado. Toque de novo para colar' : 'Colado no PC'); };
$('k-copia').addEventListener('pointerdown', () => { clearTimeout(voltando); voltando = copiou ? setTimeout(() => { voltando = -1; vibrar(); copiar(false); falar('Pronto para copiar'); }, 500) : 0; });
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => $('k-copia').addEventListener(t, () => { if (voltando > 0) { clearTimeout(voltando); voltando = 0; } }));
$('k-desfaz').onclick = () => { vibrar(); app.tecla(tecla.z, CTRL); falar('Desfeito no PC'); };
$('k-janela').onclick = () => { vibrar(); app.tecla(tecla.tab, WIN); falar('Escolha a janela no PC'); };
/** Só a cara do botão; quem aperta ou solta o mouse é quem chama. */
function agarrar(sim) { agarrado = sim; $('k-segura').setAttribute('aria-pressed', sim); $('k-segura-t').textContent = sim ? 'Soltar' : 'Arrastar'; pad.classList.toggle('segurando', sim); }
$('k-segura').onclick = () => { vibrar(); agarrar(!agarrado); app.segurar(ESQ, agarrado); falar(agarrado ? 'Segurando. Deslize para arrastar' : 'Solto'); };

// ---------- Abas ----------

let aba = 'controle', ouvindo = 0, sabe = 0;
const TELA = { controle: 'controle', musica: 'm-tela', botoes: 'grade', painel: 'pan' }, PRECISA = { controle: 0, musica: 1, painel: 32, botoes: 64 };
const tem = a => !PRECISA[a] || !!(sabe & PRECISA[a]);
/** O PC conta o que sabe fazer; um Gust antigo não conta nada e fica só o controle. */
function recursos(r) { aqui = null; podeUsar(r); if (quer && r & 512) app.pedir(USA, quer); }
function podeUsar(r) {
  sabe = r; folha(''); poeTrava(null); if (r & 1024) app.pedir(18, 0); limpaMinis(); limpaBotoes(); conta = null; fontes = []; $('b-saida').hidden = !(r & 8); if (!(r & 4)) { faixa = null; $('m-tocar-i').setAttribute('href', '#i-tocar'); escreve('Música do PC', 'Atualize o Gust do PC para ver a capa e o nome.'); }
  document.querySelectorAll('#abas button').forEach(b => { b.hidden = !tem(b.dataset.aba); }); $('b-pc').disabled = !(r & 512); $('abas').hidden = !(r & 97); $('uso').classList.toggle('soltas', !(r & 97)); $('b-bloco').hidden = $('b-arruma').hidden = !(r & 256); if (!tem(aba)) abrir('controle'); pintaConta(); pilula();
}
/** O PC só lê e manda o que a aba aberta mostra. */
function escutar() { const q = atual !== 'uso' ? 0 : aba === 'musica' ? sabe & 16 ? 3 : sabe & 4 ? 2 : 1 : aba === 'painel' ? sabe & 256 && sabe & 4 && nosBlocos('musica') ? 6 : 4 : aba === 'botoes' ? 5 : 0; if (ouvindo !== q) { ouvindo = q; app.ouvir(q); } }
/** O fundo da aba escolhida desliza de uma para outra. */
function pilula() { const b = document.querySelector('#abas [aria-current]'), p = $('pilula'); if (!b || !b.offsetWidth) return; const l = b.offsetLeft + 'px', t = b.offsetTop + 'px'; if (p.style.left === l && p.style.top === t && p.style.width === b.offsetWidth + 'px') return; p.style.left = l; p.style.top = t; p.style.width = b.offsetWidth + 'px'; p.style.height = b.offsetHeight + 'px'; p.classList.remove('anda'); void p.offsetWidth; p.classList.add('anda'); }
function abrir(a) {
  if (a === aba) return;
  largar(); largaPeca(); teclado(false); folha(''); $('falou').classList.remove('on'); aba = a; $('controle').hidden = $('barra').hidden = a !== 'controle'; ['musica', 'botoes', 'painel'].forEach(x => { $(x).hidden = a !== x; }); editar(false); if (a === 'painel') { linhasDe = {}; pintaPainel(); }
  document.querySelectorAll('#abas button').forEach(b => { if (b.dataset.aba === a) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (a === 'musica' && !$('volumes').childElementCount) $('sem-som').textContent = 'Lendo o som do PC...';
  const e = $(TELA[a]); e.classList.add('entra'); setTimeout(() => e.classList.remove('entra'), 700); pilula(); fundo(); correTitulo(); escutar(); ceu();
}
document.querySelectorAll('#abas button').forEach(b => { b.onclick = () => { vibrar(); abrir(b.dataset.aba); }; }); virar();

// ---------- Música e volume ----------

let lado = 1;
['antes', 'tocar', 'depois'].forEach((x, i) => { $('m-' + x).onclick = () => { vibrar(); if (i !== 1) lado = i ? 1 : -1; app.midia(i); if (i === 1 && faixa) { faixa.em = agora(); faixa.quando = Date.now(); faixa.tocando = !faixa.tocando; pintaTocar(); if (aba === 'painel') pintaPainel(); } }; });

// A música: o PC manda só quando algo muda, e o tempo anda sozinho aqui.
let parte = '', faixa = null, arrasta = false, capaId = 0, capaUrl = '', capaCor = '', pedacos = [], pedacoDe = 0;
const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0)), u32 = (d, o) => ((d[o] << 24) | (d[o + 1] << 16) | (d[o + 2] << 8) | d[o + 3]) >>> 0;
const nomeEm = (d, o) => [new TextDecoder().decode(d.subarray(o + 1, o + 1 + d[o])), o + 1 + d[o]];
const relogio = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
const agora = () => Math.min(faixa.dura, faixa.em + (faixa.tocando ? Date.now() - faixa.quando : 0));
/** Quanto da barra já foi, para pintar. */
const enche = i => i.style.setProperty('--v', 100 * (i.value - i.min) / (i.max - i.min || 1) + '%');

// A folha que sobe com uma lista. '' fecha.
const FOLHAS = { trava: 'Desbloquear o PC', pcs: 'Em qual PC mexer', fila: 'A seguir', listas: 'Playlists', busca: 'Buscar no Spotify', bloco: 'Mudar o bloco', blocos: 'Adicionar ao painel', fontes: 'De onde mostrar', saidas: 'Onde tocar', mixer: 'Volumes', conta: 'Ligar o Spotify', novo: 'Novo botão', botao: 'Mudar o botão', cidade: 'Clima' };
let quemAbriu = null;
function folha(p) {
  if (parte === 'trava' && p !== parte) { $('tr-s').value = ''; setTimeout(trVolta); }
  if (p === parte) return; const era = parte; if (!parte) quemAbriu = document.activeElement; parte = p; $('uso').classList.toggle('aberta', !!p); $('saida-aviso').textContent = ''; if (era === 'bloco') { $('bl-pre').replaceChildren(); ceu(); }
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
  // com a capa colorindo a aba Som, o fundo dá lugar a ela
  raiz.classList.toggle('comfundo', fundoVivo.mostra(cfg.fundo === 'liso' || cor || atual === 'camera' || document.hidden ? null : { qual: cfg.fundo, cor: cfg.tinta, forca: cfg.forca, escuro: !base }, raiz.classList.contains('calmo')));
  if (atual !== 'camera' && !$('intro')) app.barra('#' + alto.map(c => c.toString(16).padStart(2, '0')).join(''));
}

function pintaTocar() { const t = !!(faixa && faixa.tocando); $('m-tocar-i').setAttribute('href', t ? '#i-parar' : '#i-play'); $('m-tocar').setAttribute('aria-label', t ? 'Pausar' : 'Tocar'); $('m-tela').classList.toggle('parada', !!faixa && !t); }
function pintaTempo() { if (!faixa || arrasta || !faixa.dura) return; const a = agora(); $('m-pos').value = a; enche($('m-pos')); $('m-agora').textContent = relogio(a); }
setInterval(() => { if (aba === 'musica' && !document.hidden) pintaTempo(); }, 500);
$('m-pos').oninput = () => { arrasta = true; enche($('m-pos')); $('m-agora').textContent = relogio(+$('m-pos').value); };
$('m-pos').onchange = () => { arrasta = false; if (!faixa) return; faixa.em = +$('m-pos').value; faixa.quando = Date.now(); app.posicao(faixa.em); pintaTempo(); };

function escreve(titulo, artista) { const t = $('m-titulo').firstElementChild; $('m-tela').classList.toggle('solta', !faixa); if (t.textContent !== titulo) { t.textContent = titulo; t.parentNode.classList.remove('novo'); correTitulo(); if (!t.parentNode.classList.contains('corre')) { void t.offsetWidth; t.parentNode.classList.add('novo'); } } $('m-artista').textContent = artista; }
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
/** A capa inclina para o lado do dedo. */
{ const c = $('m-capa').firstElementChild, reto = () => { c.style.transform = ''; }; c.classList.add('toca'); c.addEventListener('pointermove', e => { if (raiz.classList.contains('calmo')) return; const r = $('m-capa').getBoundingClientRect(); c.style.transform = `perspective(600px) rotateY(${((e.clientX - r.left) / r.width - .5) * 16}deg) rotateX(${(.5 - (e.clientY - r.top) / r.height) * 16}deg)`; }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => c.addEventListener(t, reto)); }
function pintaCapa() { $('m-img').hidden = !(faixa && faixa.capa && faixa.capa === capaId); fundo(); if (aba === 'painel') pintaPainel(); }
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
  else if (assunto === 13) pintaPcs(v);
  else if (assunto === 14) mudouPc(v);
  else if (assunto === 15) mudouTrava(v);
  else if (assunto === 16) claudeChamou();
  else if (assunto === 12 && buscando) lista('achou', v, '', 'Nada com esse nome.');
}
function poeMini(m, id) { m.dataset.mini = id; const u = minis.get(id); m.querySelectorAll('img').forEach(i => i.remove()); if (u) { const i = document.createElement('img'); i.alt = ''; i.src = u; m.append(i); } }
function item(icone, titulo, sub, usa) {
  const b = document.createElement('button'), m = document.createElement('span'), t = document.createElement('span'), n = document.createElement('b'), q = document.createElement('small'); b.type = 'button'; b.className = 'it'; m.className = 'mini'; n.textContent = titulo; q.textContent = sub; q.hidden = !sub; t.append(n, q); m.append(desenho(icone)); b.append(m, t); b.onclick = () => { vibrar(); usa(b, q); }; b.mini = m; return b;
}
/** Cada linha entra um pouco depois da de cima, só quando a lista aparece. */
const escada = l => { l.forEach((b, k) => { b.style.animationDelay = Math.min(k, 8) * 35 + 'ms'; }); return l; };
function lista(onde, v, bom, vazio) {
  $(onde === 'achou' ? 'busca-n' : onde + '-n').textContent = v.length ? bom : vazio;
  $(onde).replaceChildren(...escada(v.map(x => { const b = item(onde === 'fila' || /^M/.test(x.s) && onde === 'achou' ? 'musica' : /^A/.test(x.s) && onde === 'achou' ? 'voz' : x.c || onde === 'achou' ? 'lista' : 'amo', x.t, x.s, () => { app.pedir(PEDE.tocar, x.i); lado = 1; folha(''); falar('Tocando ' + x.t); }); if (x.c) poeMini(b.mini, x.i); return b; })));
}
function pedeLista(onde, texto) { vibrar(); $(onde + '-n').textContent = texto; $(onde).replaceChildren(); folha(onde); app.pedir(PEDE[onde], 0); }

/** Os botões da conta só aparecem com ela ligada, e os da música só se quem toca é o Spotify. */
function pintaConta() {
  const pode = !!(sabe & 16) && !!conta, ligada = pode && !!conta.m, dele = ligada && !!faixa && /spotify/i.test(faixa.prog), igual = dele && conta.t === faixa.titulo;
  $('b-amei').hidden = !(igual && conta.l >= 0); $('b-amei').setAttribute('aria-pressed', !!conta && conta.l === 1);
  $('b-mistura').hidden = $('b-repete').hidden = !dele; $('tocador').classList.toggle('conta', dele); $('b-listas').hidden = !ligada; $('b-busca').hidden = !(ligada && sabe & 256);
  if (dele) { $('b-mistura').setAttribute('aria-pressed', conta.s === 1); $('b-repete').setAttribute('aria-pressed', conta.r > 0); $('b-repete').setAttribute('aria-label', ['Repetir', 'Repetindo a lista', 'Repetindo a música'][conta.r]); $('rep-um').hidden = conta.r !== 2; }
  const s = $('b-seguir'), m = $('seguir-mini'); s.hidden = !(pode && (!ligada || dele && conta.n));
  if (!s.hidden) { const n = ligada ? conta.n : null; $('seguir-s').textContent = n ? 'A seguir' : 'Para ver a fila e as playlists'; $('seguir-t').textContent = n ? n.t : 'Ligar minha conta do Spotify'; if (m.dataset.de !== String(n ? n.i : 0)) { m.dataset.de = n ? n.i : 0; delete m.dataset.mini; m.replaceChildren(desenho(n ? 'musica' : 'lista')); if (n && n.c) poeMini(m, n.i); } }
  $('b-fonte').hidden = !(faixa && faixa.prog); if (faixa) { $('fonte-t').textContent = faixa.prog; $('fonte-i').setAttribute('href', '#i-' + cara(faixa.prog)); }
}
function pintaFontes() { $('fontes').replaceChildren(...fontes.map(f => { const b = item(cara(f.t), f.t, f.p ? 'Tocando' : 'Parado', () => { app.pedir(PEDE.fonte, f.i); folha(''); }); b.setAttribute('aria-pressed', f.a === 1); if (f.a) b.append(desenho('certo')); return b; })); }
$('b-seguir').onclick = () => { if (conta && conta.m) pedeLista('fila', 'Lendo a fila...'); else { vibrar(); folha('conta'); } };
$('b-listas').onclick = () => pedeLista('listas', 'Lendo as playlists...');
// A busca sai meio segundo depois da última letra: o Spotify limita quantos pedidos aceita.
let achando = 0, acha = 0, buscando = false;
function busca() { clearTimeout(achando); const t = $('q').value.trim(); buscando = !!t; if (!t) { $('achou').replaceChildren(); $('busca-n').textContent = ''; return; } $('busca-n').textContent = 'Procurando...'; achando = setTimeout(() => app.criar(POR.acha, acha, t), 450); }
$('q').oninput = busca; $('q').onkeydown = e => { if (e.key === 'Enter') $('q').blur(); };
document.querySelectorAll('[data-acha]').forEach(b => { b.onclick = () => { vibrar(); acha = +b.dataset.acha; document.querySelectorAll('[data-acha]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('achou').replaceChildren(); busca(); }; });
$('b-busca').onclick = () => { vibrar(); folha('busca'); $('q').focus(); $('q').select(); };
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

/** Uma escolha entre poucas opções, lado a lado. */
const opcoes = (onde, l, qual, usa) => $(onde).replaceChildren(...l.map(([v, t]) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = t; x.setAttribute('aria-pressed', v === qual); x.onclick = () => { vibrar(); usa(v); }; return x; }));

// ---------- Em qual PC mexer ----------

const PCS = 16, USA = 17, PC_DIZ = ['Desligado ou fora da rede', 'Pronto', 'Precisa da versão nova do Gust', 'Em pausa'];
$('b-pc').onclick = () => { vibrar(); $('pcs').replaceChildren(); $('pcs-n').textContent = 'Procurando os PCs...'; folha('pcs'); app.pedir(PCS, 0); };
function pintaPcs(v) {
  $('pcs-n').textContent = '';
  $('pcs').replaceChildren(...escada(v.map(p => {
    const b = item('pc', p.t, p.i || p.e !== 1 ? PC_DIZ[p.e] : 'Ligado direto no celular', (b, q) => {
      if (p.a) { folha(''); return; } if (p.e !== 1) return;
      q.textContent = 'Ligando...'; if (p.i) $('pcs-n').textContent = 'Na primeira vez, o ' + p.t + ' pergunta na tela dele. Clique em Permitir.'; app.pedir(USA, p.i);
    });
    b.disabled = p.e !== 1; b.setAttribute('aria-pressed', p.a === 1); if (p.a) b.append(desenho('certo')); return b;
  })));
}
/** O PC confirmou onde o celular está mexendo. Nada do PC de antes pode ficar na tela. */
function mudouPc(v) {
  const antes = quer, novo = (aqui ? aqui.i : 0) !== v.i; aqui = v; quer = v.i; if (viagem) { if (v.i !== viagem) viagem = 0; else if (!(v.f & 1024)) { viagem = 0; app.pedir(USA, 0); setTimeout(() => falar('O ' + v.t + ' precisa da versão nova do Gust.'), 600); } } if (!novo && antes === quer) { if (parte === 'pcs') folha(''); return; }
  largar(); linhas.forEach(l => l.caixa.remove()); linhas.clear(); capaId = 0; pedacoDe = 0; faixa = null; $('m-tempo').hidden = true; podeUsar(v.f); escreve('Nada tocando', 'Lendo o PC...'); pintaTocar(); pintaCapa();
  $('pc').textContent = v.t; ouvindo = -1; escutar(); if (novo) falar('Agora no ' + v.t);
}
const PC_RUIM = { 'pc-fora': 'Esse PC não respondeu. Veja se ele está ligado.', 'pc-antigo': 'Esse PC precisa da versão nova do Gust.', 'pc-pausado': 'O Gust está em pausa nesse PC.', 'pc-negou': 'O outro PC não permitiu este celular.', 'pc-ocupado': 'O outro PC já está perguntando sobre um celular. Responda lá.', 'pc-caiu': 'O outro PC saiu. Voltei para este.', 'pc-novo': 'Para o mouse passar para lá, escolha esse PC uma vez no nome do PC, no alto.', 'so-este': 'Só este PC foi bloqueado. O outro não está ligado ao Gust.', outro: 'O outro PC não está ligado ao Gust.' };

// ---------- PC bloqueado ----------

/** O que o PC contou: b bloqueado, u o que este celular pode, r como foi a última senha, n tentativas, s segundos de pausa. */
let tranca = null, trEspera = 0, trRelogio = 0, trFim = 0;
const TR_NAO = { 0: 'Para digitar a senha por aqui, ligue no Gust do {pc}: Configurações, Segurança, "Desbloquear este PC pelo celular".', 2: 'A parte do Gust que alcança a tela de bloqueio não está respondendo. Desbloqueie no PC desta vez e abra as Configurações do Gust.', 3: 'Falta uma opção no Gust do {pc}: Configurações, Segurança, "Digitar a senha deste PC pelo outro". Desbloqueie nele desta vez e ligue.' };
const TR_RUIM = { 2: 'A tela da senha não abriu no PC. Nada foi digitado. Tente de novo.', 3: 'O teclado desse PC não tem uma das letras da senha. Digite no PC desta vez.', 4: 'O PC ainda está digitando a senha anterior.' };
/** PC para onde o celular foi só para desbloquear; depois volta. */
let viagem = 0;
const pcNome = () => $('pc').textContent || 'PC', trOutro = () => tranca && !tranca.b && tranca.o && tranca.o[0];
/** O Claude chamou no PC em que o celular está ligado. O aviso fica 20 segundos, ou até um toque. */
let claudeSai = 0;
function claudeChamou() { if (atual !== 'uso' && atual !== 'ajustes') return; vibrar(); $('claude').hidden = false; clearTimeout(claudeSai); claudeSai = setTimeout(claudeSome, 20000); }
function claudeSome() { clearTimeout(claudeSai); $('claude').hidden = true; }
$('claude').onclick = () => { vibrar(); claudeSome(); if (tranca && tranca.b && !(aqui && aqui.i)) { falar('Desbloqueie o PC para abrir o Claude'); return; } app.pedir(19, 0); falar('Abrindo o Claude no PC'); };
function trVolta() { if (!viagem || !aqui || aqui.i !== viagem) return; viagem = 0; app.pedir(USA, 0); }
/** Vai ao outro PC bloqueado; chegando lá, abre o campo da senha dele. */
function trVai() { const o = trOutro(); if (viagem || !o) return; viagem = o.i; falar('Indo para o ' + o.t + '...'); app.pedir(USA, o.i); }
function trAbre() {
  const v = tranca; if (v.e === 1 && v.u === 1 && !v.s) { if (trEspera) return; trOcupa(true); app.pedir(18, 1); return; }
  folha('trava'); pintaTrava(0); if (v.u === 1) $('tr-s').focus();
}
function poeTrava(v) { tranca = v; const outro = trOutro(), on = !!(v && v.b) || !!outro; $('trava-t').textContent = (outro ? outro.t : pcNome()) + ' bloqueado'; $('trava').hidden = !on; $('uso').classList.toggle('travado', on); if (!(v && v.b) && parte === 'trava') folha(''); }
function mudouTrava(v) {
  const era = tranca && tranca.b, pedi = trEspera, cheguei = !tranca && viagem && aqui && aqui.i === viagem; if (v.r || !v.b) trOcupa(false); poeTrava(v);
  if (!v.b) { if (era) falar(pcNome() + ' desbloqueado'); if (era && pedi && !viagem && trOutro()) trVai(); else trVolta(); return; }
  if (cheguei) { trAbre(); return; }
  if (parte !== 'trava') { if (!v.r || !pedi) return; folha('trava'); } pintaTrava(v.r);
}
function pintaTrava(r) {
  const v = tranca, pode = v.u === 1; $('tr-t').textContent = pode ? 'A senha vai direto para a tela de bloqueio do ' + pcNome() + ' e não fica guardada.' + (v.e === undefined ? '' : ' Se ele não tem senha, deixe vazio.') : (TR_NAO[v.u] || TR_NAO[0]).replace('{pc}', pcNome()); $('tr-f').hidden = !pode; clearInterval(trRelogio);
  if (!pode) { $('tr-n').textContent = ''; return; }
  if (v.s > 0) { trFim = performance.now() + v.s * 1000; trConta(); trRelogio = setInterval(trConta, 1000); return; }
  $('tr-b').disabled = !!trEspera; $('tr-n').textContent = r === 1 ? 'O PC não desbloqueou. Confira a senha. ' + (v.n === 1 ? 'Resta 1 tentativa.' : 'Restam ' + v.n + ' tentativas.') : TR_RUIM[r] || (trEspera ? $('tr-n').textContent : '');
}
function trConta() {
  const s = Math.ceil((trFim - performance.now()) / 1000); $('tr-b').disabled = s > 0; if (s <= 0) { clearInterval(trRelogio); $('tr-n').textContent = ''; if (parte === 'trava') app.pedir(18, 0); return; }
  $('tr-n').textContent = 'Três erros seguidos. Tente de novo em ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ', ou digite no PC.';
}
function trOcupa(on) { clearTimeout(trEspera); trEspera = on ? setTimeout(() => { trEspera = 0; $('tr-b').textContent = $('trava-b').textContent = 'Desbloquear'; $('tr-b').disabled = false; $('tr-n').textContent = 'O PC não respondeu. Tente de novo.'; }, 30000) : 0; $('tr-b').textContent = on ? 'Digitando no PC...' : 'Desbloquear'; $('tr-b').disabled = on; $('trava-b').textContent = on ? 'Abrindo...' : 'Desbloquear'; }
$('trava').onclick = () => { vibrar(); if (trOutro()) { trVai(); return; } trAbre(); if (!trEspera) app.pedir(18, 0); };
$('tr-f').onsubmit = e => { e.preventDefault(); const s = $('tr-s').value; $('tr-s').value = ''; if (trEspera || !s && tranca.e === undefined) return; $('tr-s').blur(); $('tr-n').textContent = ''; trOcupa(true); if (s) app.senha(s); else app.pedir(18, 1); };
document.addEventListener('visibilitychange', () => { if (document.hidden) $('tr-s').value = ''; });

// ---------- Botões ----------

// O celular só diz qual botão foi tocado; o que ele faz fica guardado no PC.
const TOQUE = 9, PROGS = 10, TIRA = 11, ANTES = 12, DEPOIS = 13, CIDADE = 14, TROCA = 15, POR = { programa: 1, site: 2, teclas: 3, acao: 4, nome: 5, cidade: 6, icone: 7, ordem: 8, blocos: 9, acha: 10, onde: 11, lugar: 12 };
const ACOES = [[1, 'Bloquear o PC', 'cadeado'], [2, 'Desligar as telas', 'tv'], [3, 'Suspender', 'lua'], [4, 'Mudo no microfone', 'voz'], [5, 'Mudo no som do PC', 'volume'], [6, 'Som do Discord', 'discord'], [7, 'Recortar a tela', 'foto'], [9, 'Tocar ou pausar', 'tocar'], [10, 'Abrir o Spotify e tocar', 'musica'], [8, 'Fixar o mouse', 'pino']];
let botoes = null, progs = [], edita = false, tocado = 0, mexendo = 0, tipo = 'programa', trocando = 0, dica = '', levaProgs = 0; const icones = new Map(), pecas = new Map();
function limpaBotoes() { botoes = null; progs = []; icones.forEach(u => URL.revokeObjectURL(u)); icones.clear(); pecas.clear(); $('gr-app').replaceChildren(); $('gr-acao').replaceChildren(); $('bt-n').textContent = 'Lendo os botões do PC...'; medida = null; quadro = PADRAO; montado = ''; linhasDe = {}; espera = 0; $('pan').replaceChildren(); $('pan').hidden = true; $('pan-n').textContent = 'Lendo o PC...'; }
const DESENHOS = ['', 'musica', 'web', 'jogo', 'cadeado', 'foto', 'raio', 'codigo', 'pasta', 'voz', 'lua', 'volume'];
// o que o PC lê de verdade. O Discord não conta se está mudo: o botão dele só fica aceso conforme o último toque daqui, sem afirmar nada
const ESTADO = { 4: ['Ligado', 'Mudo'], 5: ['Com som', 'Mudo'], 8: ['Desligado', 'Ligado'] };
const ehApp = b => b.k === 1 || b.k === 2, escolhido = b => b.d && DESENHOS.includes(b.d) ? b.d : '';
const caraBotao = b => escolhido(b) || padrao(b), padrao = b => b.k === 1 ? 'janela' : b.k === 2 ? 'web' : b.k === 3 ? 'teclado' : (b.a === 4 || b.a === 5) && b.s === 1 ? 'mudo' : (ACOES.find(a => a[0] === b.a) || [0, 0, 'janela'])[2];

/** O desenho do botão: o ícone do programa, o escolhido pela pessoa ou o de sempre. */
function faceDe(b) {
  const q = document.createElement('i'), figura = b.k === 1 && !escolhido(b) && icones.get(b.i);
  if (figura) { const i = document.createElement('img'); i.alt = ''; i.src = figura; q.append(i); return q; }
  q.append(desenho(caraBotao(b))); return q;
}
const ONDE = ['Este PC', 'Os dois', 'O outro'], trava = b => b.k === 4 && b.a === 1 && !!(sabe & 512);
const diz = b => trava(b) && b.w ? ONDE[b.w] : b.k === 4 && b.s >= 0 && ESTADO[b.a] ? ESTADO[b.a][b.s] : '';
function usar(d) { vibrar(); tocado = d.i; app.pedir(TOQUE, d.i); falar(d.t + (trava(d) && d.w ? d.w === 1 ? ' nos dois PCs' : ' no outro PC' : ' no PC')); }
function peca(id) {
  const c = document.createElement('div'), b = document.createElement('button'), x = document.createElement('button'), q = document.createElement('i'), n = document.createElement('span'), e = document.createElement('small'), xi = document.createElement('i');
  c.className = 'cel brota'; b.type = x.type = 'button'; b.className = 'bt press'; x.className = 'tira'; xi.append(desenho('x')); x.append(xi); b.append(q, n, e); c.append(b, x);
  // animacao que fica pendurada faz o Android esquecer de pintar o botao quando a aba volta
  c.addEventListener('animationend', e => { if (e.target === c) { c.classList.remove('brota'); c.style.animationDelay = ''; } });
  b.onclick = () => {
    const d = botoes.find(v => v.i === id); if (!d) return; if (edita) { vibrar(); mudar(d); return; }
    usar(d); b.classList.remove('foi'); void b.offsetWidth; b.classList.add('foi'); setTimeout(() => b.classList.remove('foi'), 420);
  };
  x.onclick = () => { vibrar(); some(c, () => { c.hidden = true; app.pedir(TIRA, id); }); };
  if (id > 0) c.dataset.b = id;
  return { c, b, x, q, n, e, de: '' };
}
function pintaBotoes() {
  if (!botoes || arr) return; $('bt-n').textContent = '';
  [[-1, 'gr-app', 'Novo', 'programa'], [-2, 'gr-acao', 'Nova', 'acao']].forEach(([k, g, t, tipo]) => { if (pecas.has(k)) return; const p = peca(k); p.b.className = 'bt vaz press'; p.x.remove(); p.e.remove(); p.q.append(desenho('mais')); p.n.textContent = t; p.b.setAttribute('aria-label', k === -1 ? 'Novo aplicativo ou site' : 'Nova ação'); p.b.onclick = () => { vibrar(); novo(0, '', tipo); }; pecas.set(k, p); $(g).append(p.c); });
  const ids = new Set(botoes.map(b => b.i)); pecas.forEach((p, id) => { if (id > 0 && !ids.has(id)) { p.c.remove(); pecas.delete(id); } });
  const vez = { 'gr-app': 0, 'gr-acao': 0 };
  botoes.forEach((b, k) => {
    const g = $(ehApp(b) ? 'gr-app' : 'gr-acao'), lugar = vez[g.id]++; let p = pecas.get(b.i); if (!p) { pecas.set(b.i, p = peca(b.i)); p.c.style.animationDelay = Math.min(k, 9) * 35 + 'ms'; }
    const face = [caraBotao(b), icones.get(b.i), b.s, b.w].join(); if (p.de !== face) { p.de = face; const q = faceDe(b); p.q.replaceWith(q); p.q = q; }
    p.e.textContent = diz(b); p.e.hidden = !diz(b);
    p.n.textContent = b.t; p.b.setAttribute('aria-label', edita ? 'Mudar ' + b.t : b.t + (diz(b) ? '. ' + diz(b) : '')); p.x.setAttribute('aria-label', 'Tirar ' + b.t); if (b.s < 0) p.b.removeAttribute('aria-pressed'); else p.b.setAttribute('aria-pressed', b.s === 1);
    if (g.children[lugar] !== p.c) g.insertBefore(p.c, g.children[lugar] || null);
  });
  if (aba === 'painel') pintaPainel(); if (parte === 'botao') preBotao();
}
function editar(sim) { edita = sim; $('grade').classList.toggle('edita', sim && aba === 'botoes'); $('pan').classList.toggle('edita', sim && aba === 'painel'); ['b-editar', 'b-arruma'].forEach(x => { $(x).textContent = sim ? 'Pronto' : 'Editar'; $(x).setAttribute('aria-pressed', sim); }); pintaBotoes(); }
$('b-editar').onclick = () => { vibrar(); if (botoes) editar(!edita); };

function mudar(b) { mexendo = b.i; $('e-nome').value = b.t; folha('botao'); $('e-lugar').hidden = !!(sabe & 256); $('e-desenho').hidden = !(sabe & 256); preBotao(); }
/** A prévia e o ícone marcado, sempre do jeito que o PC guardou. */
function preBotao() {
  const b = botoes.find(x => x.i === mexendo); if (!b) return; const n = document.createElement('span'); n.textContent = b.t; $('e-pre').replaceChildren(faceDe(b), n);
  $('e-onde').hidden = !trava(b); if (trava(b)) opcoes('e-pc', [0, 2, 1].map(w => [String(w), ONDE[w]]), String(b.w || 0), w => { b.w = +w; app.criar(POR.onde, b.i, w); pintaBotoes(); });
  $('icos').replaceChildren(...DESENHOS.map(d => { const x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', d ? 'Ícone ' + d : 'Ícone de sempre'); x.setAttribute('aria-pressed', escolhido(b) === d); x.append(faceDe({ ...b, d, s: -1 })); x.onclick = () => { vibrar(); b.d = d; app.criar(POR.icone, b.i, d); pintaBotoes(); }; return x; }));
}
$('renomeia').onsubmit = e => { e.preventDefault(); const t = $('e-nome').value.trim(); if (t) { app.criar(POR.nome, mexendo, t); folha(''); } };
$('e-antes').onclick = () => { vibrar(); app.pedir(ANTES, mexendo); }; $('e-depois').onclick = () => { vibrar(); app.pedir(DEPOIS, mexendo); };
$('e-tira').onclick = () => { vibrar(); app.pedir(TIRA, mexendo); folha(''); }; $('e-troca').onclick = () => { vibrar(); novo(mexendo); };

/** id: o botão que vai dar lugar ao novo, ou 0. */
function novo(id, porque, tipo) { trocando = id; dica = porque || ''; folha('novo'); if (id) $('folha-t').textContent = 'O que ele faz'; ['n-site', 'n-nome', 'n-teclas', 'n-acha'].forEach(x => { $(x).value = ''; }); $('site-n').textContent = $('teclas-n').textContent = ''; tipos(tipo || 'programa'); $('prog-n').textContent = progs.length ? dica : 'Lendo os programas do PC...'; pintaProgs(); app.pedir(PROGS, 0); }
function tipos(t) { tipo = t; document.querySelectorAll('[data-tipo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tipo === t)); document.querySelectorAll('[data-t]').forEach(x => { x.hidden = x.dataset.t !== t; }); }
document.querySelectorAll('[data-tipo]').forEach(b => { b.onclick = () => { vibrar(); tipos(b.dataset.tipo); }; });
function cria(k, v, t, nome) { if (trocando) app.pedir(TROCA, trocando); app.criar(k, v, t); const era = trocando; trocando = 0; folha(''); editar(false); falar(era ? 'Botão trocado' : nome + ' criado'); if (!era) setTimeout(() => { const n = pecas.get(ehApp({ k }) ? -1 : -2); if (n) n.c.scrollIntoView({ block: 'nearest' }); }, 600); }
const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function pintaProgs() { if (!progs.length) return; const q = semAcento($('n-acha').value.trim()), l = progs.filter(p => semAcento(p.t).includes(q)); $('prog-n').textContent = l.length ? dica : 'Nenhum programa com esse nome.'; const faz = p => { const b = item(cara(p.t), p.t, '', () => cria(POR.programa, p.i, '', p.t)); b.append(desenho('mais')); return b; }, vez = ++levaProgs;
  // primeiro o que cabe na tela; o resto entra logo depois, sem travar o celular
  $('progs').replaceChildren(...escada(l.slice(0, 12).map(faz))); let k = 12; const mais = () => { if (vez !== levaProgs || k >= l.length) return; $('progs').append(...l.slice(k, k += 25).map(p => { const b = faz(p); b.style.animation = 'none'; return b; })); setTimeout(mais, 30); }; setTimeout(mais, 350); }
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
  if (PC_RUIM[o]) { const ia = viagem; if (o !== 'so-este') viagem = 0; falar(ia && o === 'pc-negou' ? 'Esse PC ainda não conhece este celular. Desbloqueie nele e escolha-o uma vez no alto.' : PC_RUIM[o]); return; }
  if (o === 'painel') { espera = 0; falar('O PC não aceitou essa arrumação.'); return; }
  if (o === 'permissao') { $(aba === 'painel' ? 'pan-n' : 'bt-n').textContent = 'O PC não permite isto para este celular.'; return; }
  if (o === 'programa' && tocado && !parte) { novo(tocado, 'Esse programa não está mais no PC. Escolha outro.'); tocado = 0; return; }
  if (o === 'rede' && parte === 'cidade') { $('cid-n').textContent = 'O PC não conseguiu procurar agora. Veja a internet dele.'; return; }
  falar({ cheio: 'Já são 40 botões. Tire um antes.', programa: 'O PC não achou esse programa.', site: 'O PC não abriu esse site.', musica: 'Nada para tocar agora no PC.', jogo: 'Para fixar o mouse é preciso ter outro PC ligado.' }[o] || 'O PC não conseguiu fazer isso.');
}

// ---------- Painel ----------

// Os blocos: nome, ícone e tamanhos. A ordem fica guardada no PC (PhoneLayout); quem nunca mexeu vê PADRAO.
const PADRAO = 'hora-P,clima-P,tres-M,rede-M-linha,disco-M-barra,pesa-M', TAMANHOS = { P: 'Pequeno', M: 'Médio', G: 'Grande' }, JEITOS = { anel: 'Círculo', arco: 'Ponteiro', barra: 'Barra', linha: 'Gráfico' };
const BLOCOS = { hora: ['Relógio', 'relogio', 'PM'], clima: ['Clima', 'nuvem', 'PMG'], musica: ['Tocando agora', 'musica', 'PM'], tres: ['Processador, vídeo e memória', 'painel', 'M'], cpu: ['Processador', 'painel', 'PMG', 1], gpu: ['Placa de vídeo', 'tv', 'PMG', 1], mem: ['Memória', 'grade', 'PMG', 1], rede: ['Internet', 'web', 'PMG', 1], disco: ['Disco', 'pasta', 'PM', 1], pesa: ['Pesando mais', 'lista', 'PM'], apps: ['Botões favoritos', 'raio', 'M'] };
let quadro = PADRAO, montado = '', medida = null, linhasDe = {}, espera = 0, bloco = '';
const fuso = Intl.DateTimeFormat().resolvedOptions().timeZone, horaDe = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: fuso }), diaDe = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'short', timeZone: fuso });
const numero = (v, casas) => v.toLocaleString('pt-BR', { maximumFractionDigits: casas }), gb = v => numero(v, 0) + ' GB';
const el = (t, c, ...f) => { const e = document.createElement(t); if (c) e.className = c; e.append(...f); return e; };
const risco = (t, a, ...f) => { const e = document.createElementNS(SVG, t); for (const k in a) e.setAttribute(k, a[k]); e.append(...f); return e; };
const topo = (i, t) => el('div', 'cab2', desenho(i), el('span', '', t));
const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const nosBlocos = k => quadro.split(',').some(b => b.split('-')[0] === k);

/** Quanto encher (0 a 100), o número e a frase de cada medida. null: o PC não informa. */
function leitura(k) {
  const v = medida; if (!v) return null;
  if (k === 'cpu' || k === 'gpu') { const x = k === 'cpu' ? v.c : v.g; return x < 0 ? null : [x, Math.round(x) + '%', 'agora']; }
  if (k === 'mem') { const x = 100 * v.m[0] / (v.m[1] || 1); return [x, Math.round(x) + '%', numero(v.m[0], 1) + ' de ' + gb(v.m[1])]; }
  if (k === 'disco') return v.d ? [100 * (1 - v.f[0] / (v.f[1] || 1)), Math.round(100 * (1 - v.f[0] / (v.f[1] || 1))) + '%', gb(v.f[0]) + ' livres de ' + gb(v.f[1])] : null;
  return [100 * v.n[0] / Math.max(1, ...linhasDe.rede || []), numero(v.n[0], v.n[0] < 10 ? 1 : 0), 'Mb/s'];
}
function circulo(k) {
  const c = risco('circle', { cx: 52, cy: 52, r: 44, 'stroke-dasharray': 276.5, 'stroke-dashoffset': 276.5 }), n = el('b'), e = el('div', 'anel', risco('svg', { viewBox: '0 0 104 104', 'aria-hidden': 'true' }, risco('circle', { cx: 52, cy: 52, r: 44 }), c), n);
  return [e, l => { c.style.strokeDashoffset = 276.5 * (1 - l[0] / 100); poe(n, l[1]); }];
}
/** Uma medida nos quatro jeitos. Devolve o desenho e a função que atualiza; ela responde false quando não há o que mostrar. */
function medidor(k, s, jeito) {
  const n = el('span'), uni = el('small', '', k === 'rede' ? ' Mb/s' : ''), num = el('div', 'num', n, uni), frase = el('small'), cx = el('div', 'cx', topo(BLOCOS[k][1], BLOCOS[k][0])); let anda = () => {};
  if (jeito === 'anel') { const [c, f] = circulo(k); anda = f; cx.append(s === 'P' ? c : el('div', 'junto', c, el('div', '', num, frase))); }
  else if (jeito === 'arco') { const p = risco('path', { d: 'M10 60a50 50 0 0 1 100 0', pathLength: 100, 'stroke-dasharray': 100, 'stroke-dashoffset': 100 }), t = risco('text', { x: 60, y: 58, 'text-anchor': 'middle' }); anda = l => { p.style.strokeDashoffset = 100 - l[0]; poe(t, l[1]); }; cx.append(risco('svg', { class: 'arco', viewBox: '0 0 120 66', 'aria-hidden': 'true' }, risco('path', { d: 'M10 60a50 50 0 0 1 100 0' }), p, t)); if (s !== 'P') cx.append(frase); }
  else if (jeito === 'linha') { const p = risco('path', {}); anda = () => { const l = linhasDe[k] || [], teto = k === 'rede' ? Math.max(1, ...l) : 100; p.setAttribute('d', l.length && 'M' + l.map((x, i) => ((i + 30 - l.length) * 300 / 29).toFixed(1) + ' ' + (60 - 56 * x / teto).toFixed(1)).join('L') || ''); }; cx.append(num, risco('svg', { class: 'traco', viewBox: '0 0 300 62', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, p)); }
  else { const i = el('i'); anda = l => { i.style.width = l[0] + '%'; }; cx.append(num, el('div', '', el('div', 'nivel', i), frase)); }
  return [cx, () => { const l = leitura(k); if (!l) return false; if (k === 'disco') poe(cx.firstChild.lastChild, 'Disco ' + medida.d); poe(n, l[1]); poe(frase, l[2]); anda(l); return true; }];
}
const ICONE_CEU = { sol: 'sol', tarde: 'sol', solnuvem: 'solnuvem', nublado: 'nuvem', chuva: 'chuva', noite: 'lua', breu: 'nuvem' };
const tempo = c => el('i', 'k-' + c, desenho(ICONE_CEU[c] || 'nuvem'));
const FAZ = {
  hora() { const h = el('div', 'hora'), d = el('small'); return [el('div', 'cx inv', h, d), () => { const t = horaDe.format(Date.now()), x = diaDe.format(Date.now()).replace(/\.|-feira/g, '').replace(/ de /, ' '); if (h.textContent !== t) h.replaceChildren(el('span', 'troca-n', t)); poe(d, x[0].toUpperCase() + x.slice(1)); return true; }]; },
  clima(s) {
    const cx = el('button', 'cx'); cx.type = 'button'; let era; cx.onclick = () => { vibrar(); abreCidade(); };
    return [cx, () => {
      const v = medida; if (!v || !v.w) return false; const de = JSON.stringify([v.l, v.s, mudei]); if (de === era) return true; era = de;
      const c = v.s; cx.setAttribute('aria-label', c ? 'Clima em ' + v.l + ': ' + c.g + ' graus, ' + c.t : 'Escolher a cidade do clima'); cx.classList.toggle('ceu', !!(c && c.c));
      if (!c) { cx.replaceChildren(topo('nuvem', 'Clima'), el('small', '', v.l ? 'Lendo o clima...' : 'Escolher a cidade')); return true; }
      const frase = c.t + (c.h >= 0 ? ', chuva às ' + c.h + 'h' : ''), alto = el('div', '', el('div', 'num', c.g + '°'), el('small', '', mudei ? 'Está em ' + mudei[0].t + '? Toque para trocar' : frase)); if (!c.c) { cx.replaceChildren(alto); return true; }
      const tela = el('canvas'); tela.dataset.cena = c.c === 'solnuvem' ? 'sol' : c.c; cx.replaceChildren(tela, alto);
      if (s !== 'P' && c.hs.length) cx.append(el('div', 'vid horas', ...c.hs.map(h => el('span', '', h.h + 'h', tempo(h.i), el('b', '', h.g + '°')))));
      if (s === 'G' && c.ds.length) { const lo = Math.min(...c.ds.map(d => d.a)), vao = Math.max(...c.ds.map(d => d.b)) - lo || 1; cx.append(el('div', 'vid dias', ...c.ds.map(d => { const i = el('i'); i.style.left = 100 * (d.a - lo) / vao + '%'; i.style.right = 100 - 100 * (d.b - lo) / vao + '%'; return el('div', '', el('span', '', d.d), tempo(d.i), el('small', '', d.p + '%'), el('span', '', d.a + '°'), el('u', '', i), el('span', '', d.b + '°')); }))); }
      ceu(); return true;
    }];
  },
  musica() {
    const mini = el('span', 'mini', desenho('musica')), t = el('b'), a = el('small'), leva = el('button', 'mus', mini, el('span', '', t, a)), b = [0, 1, 2].map(i => { const x = el('button', i ? '' : 'so-m', desenho(['antes', 'tocar', 'depois'][i])); x.type = 'button'; x.setAttribute('aria-label', ['Música anterior', 'Tocar ou pausar', 'Próxima música'][i]); x.onclick = () => $('m-' + ['antes', 'tocar', 'depois'][i]).click(); return x; }); let era;
    leva.type = 'button'; leva.setAttribute('aria-label', 'Abrir a aba Som'); leva.onclick = () => { vibrar(); abrir('musica'); };
    return [el('div', 'cx', leva, el('div', 'bots', ...b)), () => { if (!(sabe & 4)) return false; poe(t, faixa ? faixa.titulo : 'Nada tocando'); poe(a, faixa ? $('m-artista').textContent : 'Abra uma música no PC'); b[1].firstChild.firstChild.setAttribute('href', '#i-' + (faixa && faixa.tocando ? 'parar' : 'play')); const u = faixa && faixa.capa === capaId ? capaUrl : ''; if (u !== era) { era = u; mini.replaceChildren(desenho('musica')); if (u) { const i = el('img'); i.alt = ''; i.src = u; mini.append(i); } } return true; }];
  },
  tres() { const t = [['cpu', 'Processador'], ['gpu', 'Vídeo'], ['mem', 'Memória']].map(([k, nome]) => { const [c, f] = circulo(k); return [k, el('div', '', c, nome), f]; }); return [el('div', 'cx', topo('painel', 'Este PC'), el('div', 'tresr', ...t.map(x => x[1]))), () => { t.forEach(([k, e, f]) => { const l = leitura(k); e.hidden = !l; if (l) f(l); }); return !!medida; }]; },
  pesa(s) { const l = el('div'), cx = el('div', 'cx', topo('lista', 'Pesando mais'), l); return [cx, () => { const p = medida ? medida.p : []; if (!p.length) return false; l.replaceChildren(...p.slice(0, 3).map(x => { const i = el('i'); i.style.width = 100 * x.g / (p[0].g || 1) + '%'; const e = el('div', '', el('div', 'par', el('span', '', x.t), el('small', '', numero(x.g, 1) + ' GB'))); if (s === 'M') e.append(el('div', 'nivel', i)); return e; })); return true; }]; },
  apps() { const l = el('div', 'bots'); let era; return [el('div', 'cx', topo('raio', 'Favoritos'), l), () => { if (!(sabe & 64)) return false; const b = (botoes || []).slice(0, 4), de = JSON.stringify(b.map(x => [x, icones.get(x.i)])); if (de !== era) { era = de; l.replaceChildren(...b.map(x => { const c = el('button', '', faceDe(x)); c.type = 'button'; c.setAttribute('aria-label', x.t); c.onclick = () => usar(x); return c; })); if (!b.length) l.append(el('small', '', 'Crie botões na aba Botões.')); } return true; }]; },
};
function fazBloco(b) {
  const [k, s, j] = b.split('-'), p = el('div', 'pos t-' + s), [cx, f] = BLOCOS[k][3] ? medidor(k, s, j) : FAZ[k](s), x = el('button', 'tira', el('i', '', desenho('x')));
  p.dataset.b = b; x.type = 'button'; x.setAttribute('aria-label', 'Tirar ' + BLOCOS[k][0]); x.onclick = () => { vibrar(); some(p, () => guardaBlocos(quadro.split(',').filter(y => y !== b).join(','))); }; p.append(cx, x); p.anda = f; return p;
}
/** Monta de novo só quando a arrumação muda; o resto é trocar números. O que o PC não informa não aparece. */
function pintaPainel() {
  const g = $('pan'); if (!medida || arr) return;
  if (montado !== quadro) { const ja = new Map([...g.querySelectorAll('.pos')].map(p => [p.dataset.b, p])); montado = quadro; g.replaceChildren(...(quadro ? quadro.split(',').map(b => ja.get(b) || fazBloco(b)) : [el('p', 'vago', 'O painel está vazio. Toque em Adicionar.')])); }
  g.querySelectorAll('.pos').forEach(p => { p.hidden = !p.anda(); });
  const pre = $('bl-pre').firstElementChild; if (parte === 'bloco' && pre) pre.anda(); ceu();
}
/** O céu só anda com o Painel na frente. */
function ceu() { ceuAndando(aba === 'painel' && atual === 'uso' && !document.hidden ? [...document.querySelectorAll('#pan .pos:not([hidden]) canvas, #bl-pre canvas')] : [], raiz.classList.contains('calmo')); }
document.addEventListener('visibilitychange', () => { ceu(); fundo(); });
setInterval(() => { if (aba === 'painel' && !document.hidden && nosBlocos('hora')) $('pan').querySelectorAll('.pos[data-b^="hora"]').forEach(p => p.anda()); }, 1000);
const serve = t => typeof t === 'string' && (!t || t.split(',').every(b => { const [k, s, j] = b.split('-'), x = BLOCOS[k]; return x && s && x[2].includes(s) && (x[3] ? !!JEITOS[j] : !j); }));
function painel(v) {
  $('pan-n').textContent = ''; $('pan').hidden = false; medida = v;
  linhasDe.rede = [...linhasDe.rede || [], v.n[0]].slice(-30); ['cpu', 'gpu', 'mem', 'disco'].forEach(k => { const l = leitura(k); if (l) linhasDe[k] = [...linhasDe[k] || [], l[0]].slice(-30); });
  // logo depois de mexer aqui, a resposta atrasada do PC não desfaz o que a pessoa arrumou
  if (Date.now() > espera && !arr) { const q = serve(v.b) ? v.b : PADRAO; if (q !== quadro) { quadro = q; escutar(); } }
  $('sem-clima').hidden = !v.l; pintaPainel(); confereLugar();
}
function guardaBlocos(t) { quadro = t; espera = Date.now() + 2500; app.criar(POR.blocos, 0, t); pintaPainel(); escutar(); }
function abreBloco(b) {
  bloco = b; const [k, s, j] = b.split('-'), [nome, , tams, mede] = BLOCOS[k], troca = (s2, j2) => { const n = [k, s2, j2].filter(Boolean).join('-'); if (n === bloco) return; guardaBlocos(quadro.split(',').map(x => x === bloco ? n : x).join(',')); abreBloco(n); };
  folha('bloco'); $('folha-t').textContent = nome; opcoes('bl-tam', [...tams].map(x => [x, TAMANHOS[x]]), s, v => troca(v, j)); $('bl-jeito').hidden = !mede; if (mede) opcoes('bl-est', Object.entries(JEITOS), j, v => troca(s, v));
  const p = fazBloco(b); p.lastChild.remove(); p.classList.remove('pos'); p.inert = true; $('bl-pre').replaceChildren(p); p.anda(); ceu();
}
$('bl-tira').onclick = () => { vibrar(); folha(''); guardaBlocos(quadro.split(',').filter(x => x !== bloco).join(',')); };
$('b-bloco').onclick = () => {
  vibrar(); const faltam = Object.keys(BLOCOS).filter(k => !nosBlocos(k) && !(k === 'musica' && !(sabe & 4)) && !(k === 'apps' && !(sabe & 64)) && !(k === 'clima' && medida && !medida.w) && !((k === 'gpu' || k === 'disco') && !leitura(k)));
  $('blocos-n').textContent = faltam.length ? '' : 'Tudo já está no painel.'; folha('blocos');
  $('blocos').replaceChildren(...escada(faltam.map(k => { const [t, i, s, mede] = BLOCOS[k], b = item(i, t, '', () => { folha(''); guardaBlocos([quadro, k + '-' + s[0] + (mede ? k === 'rede' ? '-linha' : '-anel' : '')].filter(Boolean).join(',')); const p = $('pan').lastElementChild; if (p) p.scrollIntoView({ block: 'nearest' }); }); b.append(desenho('mais')); return b; })));
};
$('b-arruma').onclick = () => { vibrar(); if (medida) editar(!edita); };
function abreCidade() { $('n-cidade').value = ''; $('cidades').replaceChildren(); $('cid-n').textContent = 'O PC pergunta o clima dessa cidade ao serviço Open-Meteo.com. Nada mais sai dele.'; const l = medida && medida.l; $('usa-local').hidden = !(sabe & 2048); $('cid-n').textContent = (l ? 'Agora: ' + l + '. ' : '') + $('cid-n').textContent; folha('cidade'); if (mudei) { achou = '1'; pintaCidades(mudei); $('cid-n').textContent = 'Agora: ' + l + '. Você parece estar perto destas.'; mudei = null; pintaPainel(); } }
// ---------- Onde estou ----------

/** mudei: as cidades de perto, quando a escolhida não está entre elas. quieto: conferência sem a pessoa pedir, só com a permissão já dada. */
let mudei = null, quieto = false, conferi = 0, achou = '0';
const LUGAR_RUIM = { negada: 'Sem a permissão de localização. Escreva a cidade aqui.', desligada: 'A localização do celular está desligada. Ligue, ou escreva a cidade aqui.', falhou: 'O celular não achou onde está. Tente de novo ou escreva a cidade.' };
$('usa-local').onclick = () => { vibrar(); quieto = false; $('cidades').replaceChildren(); $('cid-n').textContent = 'Procurando onde você está...'; app.local(false); };
/** O celular achou a posição. Ela sai daqui arredondada em cerca de 10 km. */
function lugar(a, b) {
  if (typeof a !== 'number') { if (!quieto && parte === 'cidade') $('cid-n').textContent = LUGAR_RUIM[a] || LUGAR_RUIM.falhou; return; }
  if (!(sabe & 2048)) return; const um = x => (Math.round(x * 10) / 10 || 0).toFixed(1); if (!quieto) achou = '1'; app.criar(POR.lugar, 0, um(a) + ',' + um(b));
}
/** Uma vez a cada 6 horas com o Painel aberto, para quem escolheu a cidade pela localização. Quem escreveu o nome não é incomodado. */
function confereLugar() {
  if (!(sabe & 2048) || !medida || !medida.l || parte || lido('local', '') !== '1' || conferi && Date.now() - conferi < 216e5) return;
  conferi = Date.now(); quieto = true; app.local(true);
}
$('acha-cidade').onsubmit = e => { e.preventDefault(); const t = $('n-cidade').value.trim(); if (t.length < 2) return; $('n-cidade').blur(); $('cidades').replaceChildren(); $('cid-n').textContent = 'Procurando...'; quieto = false; achou = '0'; app.criar(POR.cidade, 0, t); };
function pintaCidades(v) {
  if (quieto) { quieto = false; mudei = v.length && medida && medida.l && !v.some(c => c.t === medida.l) ? v : null; pintaPainel(); return; }
  $('cid-n').textContent = v.length ? 'Toque na sua cidade.' : 'Não achei essa cidade. Confira o nome.'; $('cidades').replaceChildren(...escada(v.map(c => item('nuvem', c.t, c.s, () => { mudei = null; app.guardar('local', achou); conferi = Date.now(); app.pedir(CIDADE, c.i); folha(''); })))); }
$('sem-clima').onclick = () => { vibrar(); app.pedir(CIDADE, 0); folha(''); };

// ---------- Arrumar: segurar, tremer e arrastar ----------

// Vale para os Botões e para os blocos do Painel. Rolar a tela não entra aqui: mexeu antes do tempo, não é segurar.
let arr = null, seguro = 0, de = null, solto = 0;
const SEGURA = 450, SEGURA_EDITANDO = 130;
function some(p, depois) { if (raiz.classList.contains('calmo')) { depois(); return; } p.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.3)', opacity: 0 }], { duration: 170 }).finished.then(depois, depois); }
const dentroDe = (x, y, g) => { const r = g.getBoundingClientRect(); return [x - r.left, y - r.top]; };
function pegar() {
  seguro = 0; if (!de || !de.p.isConnected) return; if (!edita) { vibrar(); editar(true); } solto = Infinity; if (!(sabe & 256)) return;
  const { p, x, y, id } = de, g = p.parentNode, [lx, ly] = dentroDe(x, y, g), rola = g.id === 'pan' ? $('painel') : $('grade'); arr = { p, g, id, x, y, dx: lx - p.offsetLeft, dy: ly - p.offsetTop, mexeu: false, rola, vai: setInterval(() => { const r = rola.getBoundingClientRect(), d = arr.y < r.top + 50 ? -9 : arr.y > r.bottom - 130 ? 9 : 0; if (d && arr.mexeu) { const antes = rola.scrollTop; rola.scrollTop += d; if (rola.scrollTop !== antes) leva(); } }, 16) }; p.classList.add('pega');
}
function leva() {
  const { p, g } = arr, [x, y] = dentroDe(arr.x, arr.y, g), l = x - arr.dx, t = y - arr.dy, cx = l + p.offsetWidth / 2, cy = t + p.offsetHeight / 2;
  const alvo = [...g.querySelectorAll(':scope>[data-b]')].find(o => o !== p && !o.andando && cx > o.offsetLeft && cx < o.offsetLeft + o.offsetWidth && cy > o.offsetTop && cy < o.offsetTop + o.offsetHeight);
  if (alvo) {
    const os = [...g.children], antes = os.map(o => [o, o.offsetLeft, o.offsetTop]); if (os.indexOf(p) < os.indexOf(alvo)) alvo.after(p); else alvo.before(p);
    for (const [o, ol, ot] of antes) { const a = ol - o.offsetLeft, b = ot - o.offsetTop; if (o === p || !a && !b) continue; o.andando = true; const pronto = () => { o.andando = false; }; o.animate([{ transform: `translate(${a}px,${b}px)` }, { transform: 'none' }], { duration: raiz.classList.contains('calmo') ? 1 : 260, easing: 'cubic-bezier(.2,1.1,.3,1)' }).finished.then(pronto, pronto); }
  }
  p.style.transform = `translate(${l - p.offsetLeft}px,${t - p.offsetTop}px)`;
}
function largaPeca() {
  clearTimeout(seguro); seguro = 0; de = null; if (solto === Infinity) solto = Date.now() + 350; if (!arr) return;
  const { p, g, mexeu, vai } = arr, onde = p.style.transform; clearInterval(vai); arr = null; p.style.transform = ''; p.classList.remove('pega'); if (!mexeu) return;
  if (!raiz.classList.contains('calmo')) p.animate([{ transform: onde }, { transform: 'none' }], { duration: 230, easing: 'cubic-bezier(.2,1.2,.3,1)' });
  if (g.id === 'pan') { const t = [...g.querySelectorAll('.pos')].map(x => x.dataset.b).join(','); montado = t; if (t !== quadro) guardaBlocos(t); return; }
  const ids = [...$('grade').querySelectorAll('.cel[data-b]')].map(x => +x.dataset.b), agora = ids.map(i => botoes.find(b => b.i === i)).filter(Boolean); botoes = [...agora, ...botoes.filter(b => !ids.includes(b.i))]; app.criar(POR.ordem, 0, ids.join(',')); pintaBotoes();
}
['grade', 'pan'].forEach(x => {
  $(x).addEventListener('pointerdown', e => { const p = e.target.closest('[data-b]'); if (de || !p || e.button || e.target.closest('.tira') || x === 'pan' && !(sabe & 256)) return; de = { p, x: e.clientX, y: e.clientY, id: e.pointerId }; clearTimeout(seguro); seguro = setTimeout(pegar, edita ? SEGURA_EDITANDO : SEGURA); });
  // o toque que termina um arrasto não pode apertar o botão; e, arrumando, tocar num bloco abre as opções dele
  $(x).addEventListener('click', e => { const p = e.target.closest('[data-b]'); if (!p) return; const pare = () => { e.stopPropagation(); e.preventDefault(); }; if (Date.now() < solto) pare(); else if (x === 'pan' && edita && !e.target.closest('.tira')) { pare(); vibrar(); abreBloco(p.dataset.b); } }, true);
});
addEventListener('pointermove', e => {
  if (!de || e.pointerId !== de.id) return; if (seguro) { if (Math.hypot(e.clientX - de.x, e.clientY - de.y) > 9) { clearTimeout(seguro); seguro = 0; } return; }
  if (!arr || !arr.mexeu && Math.hypot(e.clientX - arr.x, e.clientY - arr.y) < 6) return; arr.mexeu = true; arr.x = e.clientX; arr.y = e.clientY; leva();
});
['pointerup', 'pointercancel'].forEach(t => addEventListener(t, e => { if (de && e.pointerId === de.id) largaPeca(); }));
document.addEventListener('touchmove', e => { if (arr && e.cancelable) e.preventDefault(); }, { passive: false }); // com a peça na mão, a tela não rola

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
/** As miniaturas são feitas ao abrir as Configurações e quando o tema ou a cor muda. */
function pintaFundos() {
  const e = raiz.classList.contains('escuro'), faz = (b, nome, sim, usa) => { b.type = 'button'; b.setAttribute('aria-pressed', sim); b.onclick = () => { vibrar(); usa(); app.guardar('fundo', cfg.fundo); app.guardar('tinta', cfg.tinta); app.guardar('forca', cfg.forca); fundo(); pintaFundos(); }; return b; };
  $('fundos').replaceChildren(...Object.entries(FUNDOS).map(([k, nome]) => { const c = document.createElement('canvas'), b = document.createElement('button'); fundoVivo.foto(c, k, cfg.tinta, cfg.forca, e); b.append(c, nome); return faz(b, nome, cfg.fundo === k, () => { cfg.fundo = k; }); }));
  $('cores').hidden = cfg.fundo === 'liso'; $('cores').replaceChildren(...Object.entries(CORES).map(([k, [nome, a, b1]]) => { const b = document.createElement('button'), i = document.createElement('i'); i.style.background = k === 'rgb' ? 'conic-gradient(#ff3b3b,#ffc02e,#3ddc68,#22c3ee,#6a5cff,#ff3bd0,#ff3b3b)' : `linear-gradient(135deg,${a},${b1})`; b.append(i); b.setAttribute('aria-label', nome); return faz(b, nome, cfg.tinta === k, () => { cfg.tinta = k; }); }));
  $('forcas').hidden = cfg.fundo === 'liso'; $('forcas').querySelectorAll('button').forEach(b => { b.textContent = b.dataset.forca === 'pouca' ? (e ? 'Escurinho' : 'Clarinho') : b.textContent; faz(b, '', cfg.forca === b.dataset.forca, () => { cfg.forca = b.dataset.forca; }); });
}
$('abrir-ajustes').onclick = () => { mostrar('ajustes'); pintaFundos(); };
$('fechar-ajustes').onclick = sairAjustes;
$('velocidade').value = cfg.velocidade; enche($('velocidade'));
$('velocidade').oninput = e => { cfg.velocidade = +e.target.value; enche(e.target); app.guardar('velocidade', e.target.value); };
document.querySelectorAll('.troca').forEach(t => {
  const k = t.dataset.chave, pinta = () => t.setAttribute('aria-checked', cfg[k]); pinta();
  t.onclick = () => { cfg[k] = !cfg[k]; app.guardar(k, cfg[k] ? '1' : '0'); pinta(); if (k === 'acesa') app.acesa(cfg.acesa); if (k === 'vibrar') vibrar(); if (k === 'anima') { calma(); ceu(); fundo(); } if (k === 'cor') fundo(); };
});
const pintaTema = () => document.querySelectorAll('[data-tema]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tema === cfg.tema)); pintaTema();
document.querySelectorAll('[data-tema]').forEach(b => { b.onclick = () => { vibrar(); cfg.tema = b.dataset.tema; app.guardar('tema', cfg.tema); tema(doSistema); pintaTema(); pintaFundos(); }; });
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
