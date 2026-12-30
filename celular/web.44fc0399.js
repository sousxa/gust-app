'use strict';
// O "app" das telas quando elas abrem como página (iPhone): o mesmo que o Main.java e o Pc.java fazem no Android.
// Fala direto com o PC da casa por WebRTC. Nada passa por servidor: esta página só é baixada do GitHub, e o que vem
// depois do # do endereço nunca sai do aparelho. O PC é conferido pela impressão digital do QR code, e esta página por
// uma chave que mora no navegador e não pode ser copiada dele.
(() => {
  const VERSAO = '0.6.11', PROTO = 'gust-celular/1', T = { HELLO: 1, SECRET: 63, TICKET: 2, ALLOWED: 3, REFUSED: 4, PING: 5, BYE: 7, PAUSED: 8, ICON: 9, KEY: 10, MOVE: 20, BUTTON: 21, CLICK: 22, WHEEL: 23, TEXT: 24, TECLA: 25, RELEASE: 26, WATCH: 40, VOLUMES: 41, VOLUME: 42, MEDIA: 43, NOW: 44, COVER: 45, SEEK: 46, SPEAKERS: 47, CHOOSE: 48, DATA: 60, ASK: 61, MAKE: 62 };
  const CHAMA = 7000, SILENCIO = 10000, texto = new TextEncoder(), icone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const ler = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, por = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* navegação privada: vale só enquanto a página está aberta */ } };
  let vez = 0, rtc = null, canal = null, ligado = false, alvo = null, convidado = null, luz = null, querLuz = false, mx = 0, my = 0;

  // ---------- Endereço e chave ----------

  const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), url64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
  /** O que o QR code (s) ou o ícone (i) trouxe no endereço, ou null se algo não bate. */
  function doEndereco() {
    const q = new URLSearchParams(location.hash.slice(1).replace(/\+/g, '%2B')); // no endereço o + é letra, não espaço
    try {
      const ips = (q.get('a') || '').split(',').filter(x => /^\d{1,3}(\.\d{1,3}){3}$/.test(x)).slice(0, 3), porta = +q.get('p'), f = b64(q.get('f') || ''), s = q.get('s') || '', i = q.get('i') || '';
      if (!ips.length || !(porta > 0 && porta < 65536) || f.length !== 32 || (s && b64(s).length !== 16) || (i && b64(i).length !== 16)) return null;
      return { ips, porta, f: hex(f), nome: (q.get('n') || 'PC').replace(/[\u0000-\u001f]/g, '').slice(0, 40), s, i };
    } catch { return null; }
  }
  const guardado = () => { try { const p = JSON.parse(ler('pc')); return p && p.f ? p : null; } catch { return null; } };

  const banco = () => new Promise((ok, erro) => { const r = indexedDB.open('gust', 1); r.onupgradeneeded = () => r.result.createObjectStore('chave'); r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error); });
  const pedido = r => new Promise((ok, erro) => { r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error); });
  let par = null;
  async function chave() {
    if (par) return par;
    let db = null; try { db = await banco(); par = await pedido(db.transaction('chave').objectStore('chave').get('par')); } catch { /* navegação privada */ }
    if (!par) { par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']); try { await pedido(db.transaction('chave', 'readwrite').objectStore('chave').put(par, 'par')); } catch { /* idem */ } }
    return par;
  }

  // ---------- Quadros ----------

  const quadro = (tipo, ...p) => { const b = new Uint8Array(3 + p.length); b[0] = (p.length + 1) >> 8; b[1] = (p.length + 1) & 255; b[2] = tipo; b.set(p, 3); return b; };
  const manda = b => { if (canal && canal.readyState === 'open') try { canal.send(b); } catch { /* fechando */ } };
  const pede = b => { if (ligado) manda(b); };
  const curto = v => [(v >> 8) & 255, v & 255], teto = (v, m) => Math.max(-m, Math.min(m, Math.trunc(v)));
  /** Com a rede lenta os movimentos se juntam num só, em vez de fazer fila. */
  function escoa() {
    if (!ligado || !canal || canal.bufferedAmount > 1500) { if (mx || my) setTimeout(escoa, 8); return; }
    for (let n = 0; n < 8 && (mx || my); n++) { const x = teto(mx, 2000), y = teto(my, 2000); mx -= x; my -= y; manda(quadro(T.MOVE, ...curto(x), ...curto(y))); }
  }

  // ---------- Ligação ----------

  const diz = s => estado(s, alvo ? alvo.nome : '');
  function fecha() { ligado = false; mx = my = 0; const r = rtc, c = canal; rtc = canal = null; if (c) c.onclose = c.onmessage = null; if (r) r.close(); }

  /** A volta que não para: cada começo ou parada muda o número, e quem rodava com o anterior desiste. */
  async function roda(segredo) {
    const minha = ++vez; fecha(); if (!alvo) { diz('INICIO'); return; } diz('PROCURANDO');
    while (minha === vez) {
      let fim = null; try { fim = await sessao(minha, segredo); } catch (e) { fim = 'CAIU'; }
      if (minha !== vez) return; fecha();
      if (fim === 'SUMIU') { diz('SUMIU'); await new Promise(r => setTimeout(r, 1500)); continue; }
      if (fim !== 'CAIU') { if (fim === 'REMOVIDO') por('pc', null); diz(fim); return; }
      if (segredo) segredo = ''; // o QR code vale uma vez só; se já entrou, a chave basta
      diz('PROCURANDO'); await new Promise(r => setTimeout(r, 500));
    }
  }

  async function sessao(minha, segredo) {
    const k = await chave(), pub = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)), eu = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', pub)));
    const pc = rtc = new RTCPeerConnection(), dc = canal = pc.createDataChannel('gust'); dc.binaryType = 'arraybuffer';
    const oferta = await pc.createOffer(); await pc.setLocalDescription(oferta);
    const mid = (/a=mid:(\S+)/.exec(oferta.sdp) || [0, '0'])[1], digital = /a=fingerprint:sha-256 ([0-9A-F:]+)/i.exec(oferta.sdp)[1].replace(/:/g, '').toUpperCase();
    const prova = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k.privateKey, texto.encode(`gust-celular-web/1|${alvo.f}|${digital}`)));
    const { ips, porta, f } = alvo, cands = ips.map((ip, i) => `a=candidate:${i + 1} 1 udp ${2130706431 - i} ${ip} ${porta} typ host\r\n`).join('');
    return await new Promise((fim, erro) => {
      let ouviu = Date.now(), aberto = false, dentro = false;
      const relogio = setInterval(() => {
        if (minha !== vez) { acaba('CAIU'); return; }
        const calado = Date.now() - ouviu;
        if (!aberto) { if (calado > CHAMA) acaba('SUMIU'); return; }
        if (dentro) { if (calado > SILENCIO) acaba('CAIU'); else manda(quadro(T.PING)); }
        else if (calado > 75000) acaba('CAIU');
      }, 3000), acaba = x => { clearInterval(relogio); fim(x); };
      pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') acaba(aberto ? 'CAIU' : 'SUMIU'); };
      dc.onclose = () => acaba(aberto ? 'CAIU' : 'SUMIU');
      dc.onopen = async () => {
        aberto = true; ouviu = Date.now(); manda(quadro(T.KEY, ...pub, ...prova));
        let id = ler('id'); if (!id) por('id', id = crypto.randomUUID());
        manda(quadro(T.HELLO, ...texto.encode(id + '\n' + (/iPad/.test(navigator.userAgent) ? 'iPad' : /iPhone/.test(navigator.userAgent) ? 'iPhone' : 'Navegador'))));
        if (!segredo) { manda(quadro(T.PING)); return; }
        const h = await crypto.subtle.importKey('raw', b64(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        manda(quadro(T.TICKET, ...new Uint8Array(await crypto.subtle.sign('HMAC', h, texto.encode(PROTO + '|' + eu))))); por('usado', segredo); if (!icone) diz('CONFIRME');
      };
      dc.onmessage = e => {
        ouviu = Date.now(); const d = new Uint8Array(e.data);
        switch (d[2]) {
          case T.ALLOWED: {
            dentro = ligado = true; por('pc', JSON.stringify({ ips, porta, f, nome: alvo.nome })); recursos((d[4] || 0) | (d[5] || 0) << 8); diz(d[3] === 1 ? 'PAUSADO' : 'LIGADO');
            if (!icone && d[4] & 2) manda(quadro(T.ICON)); break;
          }
          case T.ICON: {
            // o endereço passa a levar um segredo só para o ícone: o iOS dá ao ícone uma memória separada da do Safari
            history.replaceState(null, '', `#a=${ips}&p=${porta}&f=${url64(Uint8Array.from(f.match(/../g), x => parseInt(x, 16)))}&i=${url64(d.subarray(3))}&n=${encodeURIComponent(alvo.nome)}`);
            if (!ler('icone') && /iPhone|iPad/.test(navigator.userAgent) && atual === 'uso') mostrar('guardar'); break;
          }
          case T.PAUSED: if (dentro) diz(d[3] === 1 ? 'PAUSADO' : 'LIGADO'); break;
          case T.VOLUMES: case T.NOW: case T.COVER: case T.SPEAKERS: case T.DATA: ({ [T.VOLUMES]: volumes, [T.NOW]: tocando, [T.COVER]: capa, [T.SPEAKERS]: saidas, [T.DATA]: dados })[d[2]](btoa(String.fromCharCode(...d.subarray(3)))); break;
          case T.REFUSED: acaba(d[3] === 1 ? 'REMOVIDO' : d[3] === 2 ? 'QR_VENCIDO' : d[3] === 4 ? 'OCUPADO' : 'NEGADO'); break;
          case T.BYE: acaba('CAIU'); break;
        }
      };
      pc.setRemoteDescription({ type: 'answer', sdp: `v=0\r\no=- 1 1 IN IP4 0.0.0.0\r\ns=-\r\nt=0 0\r\na=ice-lite\r\na=group:BUNDLE ${mid}\r\nm=application ${porta} UDP/DTLS/SCTP webrtc-datachannel\r\nc=IN IP4 ${ips[0]}\r\na=mid:${mid}\r\na=ice-ufrag:${f.slice(0, 8)}\r\na=ice-pwd:${f.slice(8, 40)}\r\na=fingerprint:sha-256 ${f.match(/../g).join(':')}\r\na=setup:passive\r\na=sctp-port:5000\r\na=max-message-size:2050\r\n${cands}a=end-of-candidates\r\n` }).catch(e => { clearInterval(relogio); erro(e); });
    });
  }

  // ---------- O que as telas pedem ----------

  async function acende() { if (!querLuz || luz || !navigator.wakeLock || document.hidden) return; try { luz = await navigator.wakeLock.request('screen'); luz.addEventListener('release', () => { luz = null; }); } catch { /* bateria fraca */ } }

  window.app = {
    pagina: true,
    deitado: () => innerWidth > 500 && innerWidth > innerHeight,
    mover(x, y) { if (!ligado) return; mx += x; my += y; escoa(); },
    rolar: d => pede(quadro(T.WHEEL, ...curto(teto(d, 1200)), 0)),
    clicar: (b, n) => pede(quadro(T.CLICK, b, n)),
    segurar: (b, d) => pede(quadro(T.BUTTON, b, d ? 1 : 0)),
    tecla: (k, m) => pede(quadro(T.TECLA, k, m)),
    texto(s) {
      let parte = [];
      for (const c of s.normalize('NFC')) { if (/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]|[\ud800-\udfff]$/.test(c) && c.length === 1) continue; const b = texto.encode(c); if (parte.length + b.length > 1024) { pede(quadro(T.TEXT, ...parte)); parte = []; } parte.push(...b); }
      if (parte.length) pede(quadro(T.TEXT, ...parte));
    },
    soltar: () => pede(quadro(T.RELEASE)),
    ouvir: quanto => pede(quadro(T.WATCH, quanto)),
    posicao: ms => pede(quadro(T.SEEK, ...curto(ms >>> 16), ...curto(ms))),
    saida: id => pede(quadro(T.CHOOSE, ...curto(id))),
    volume: (id, v, mudo) => pede(quadro(T.VOLUME, ...curto(id), v, mudo ? 1 : 0)),
    pedir: (o, v) => pede(quadro(T.ASK, o, ...curto(v))),
    senha(s) { const b = texto.encode(s); if (b.length <= 256) pede(quadro(T.SECRET, ...b)); b.fill(0); },
    /** quieto: só se a permissão já foi dada, para nunca perguntar sem um toque. */
    async local(quieto) {
      const g = navigator.geolocation; if (!g) { lugar('falhou'); return; }
      if (quieto) try { if ((await navigator.permissions.query({ name: 'geolocation' })).state !== 'granted') return; } catch { return; }
      g.getCurrentPosition(p => lugar(p.coords.latitude, p.coords.longitude), e => lugar(e.code === 1 ? 'negada' : 'falhou'), { enableHighAccuracy: false, timeout: 15000, maximumAge: quieto ? 36e5 : 6e4 });
    },
    criar: (o, v, t) => pede(quadro(T.MAKE, o, ...curto(v), ...texto.encode(t))),
    barra: cor => document.querySelectorAll('meta[name=theme-color]').forEach(m => { m.content = cor; }),
    midia: k => pede(quadro(T.MEDIA, k)),
    vibrar() { /* o Safari não deixa */ },
    acesa(sim) { querLuz = sim; if (sim) acende(); else if (luz) luz.release(); },
    lerQr() { }, fecharCamera() { },
    tentar: () => roda(''),
    esquecer() { vez++; manda(quadro(T.BYE)); fecha(); alvo = null; por('pc', null); history.replaceState(null, '', location.pathname); estado('INICIO', ''); },
    aceitarConvite(sim) { const c = convidado; convidado = null; if (sim) { alvo = c; roda(c.s); } else { alvo = guardado(); roda(''); } },
    lembrar: k => ler('t.' + k), guardar: (k, v) => { por('t.' + k, v); if (k === 'icone') por('icone', v); },
    escuro: () => matchMedia('(prefers-color-scheme: dark)').matches,
    versao: () => VERSAO,
    comecar() {
      if (/Android/i.test(navigator.userAgent)) { recado('celular', 'No Android, use o app', 'Abra o app do Gust no celular, toque em "Ler o QR code do PC" e aponte para o mesmo código.'); return; }
      const e = doEndereco(), g = guardado();
      if (e && icone && e.i && ler('usado') !== e.i) { alvo = e; roda(e.i); return; }          // primeira vez pelo ícone
      if (e && e.s && ler('usado') !== e.s) {                                                  // QR code novo
        if (g && g.f === e.f) { alvo = e; roda(e.s); return; }
        convidado = e; convite(e.nome); return;                                                // PC novo: um link pode vir de qualquer um
      }
      alvo = g; roda('');
    },
  };

  // ---------- O iPhone ----------

  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => tema(e.matches));
  addEventListener('gesturestart', e => e.preventDefault());
  // o teclado do iPhone cobre a página em vez de empurrar: a altura passa a ser só a parte que sobra
  const cabe = () => { document.body.style.height = visualViewport.height + 'px'; scrollTo(0, 0); };
  if (window.visualViewport) { visualViewport.addEventListener('resize', cabe); visualViewport.addEventListener('scroll', cabe); cabe(); }
  addEventListener('hashchange', () => location.reload()); // QR code lido com a página já aberta
  // fora da tela o celular solta o PC, igual ao app; de volta, religa sozinho
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (rtc && !convidado) { manda(quadro(T.BYE)); vez++; fecha(); } }
    else { acende(); if (alvo && !rtc && !convidado && !['inicio'].includes(atual)) roda(''); }
  });
})();
