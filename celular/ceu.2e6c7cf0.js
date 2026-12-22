'use strict';
// O céu do bloco do clima, desenhado quadro a quadro. Só anda com o Painel na frente, no compasso abaixo.
// Cada cena: as três cores do fundo, a luz e a sombra das nuvens, quantas nuvens e quanto elas aparecem.
const CENAS = {
  sol: [['#0f56ae', '#2f8adb', '#6cbcf0'], '#ffffff', '#b9d6ee', 3, .9], tarde: [['#2a2657', '#a8436b', '#f59a57'], '#ffc7a6', '#8b3f66', 4, .75],
  nublado: [['#40566a', '#67808f', '#90a4ae'], '#e4ebef', '#8496a3', 8, .9], chuva: [['#141f2d', '#2a3c4e', '#4a6072'], '#8d9ead', '#45576a', 8, .9],
  noite: [['#050a1f', '#13204b', '#35457f'], '#9fb0e0', '#38467c', 2, .4], breu: [['#0a0f1e', '#1b2438', '#333f58'], '#76839c', '#2c374c', 8, .85],
};
// Céu e fundo andam no mesmo compasso, 24 vezes por segundo: um redesenho serve aos dois.
const compasso = () => 41 - performance.now() % 41;
const ceuAndando = (() => {
  const acaso = s => () => (s = (s * 16807) % 2147483647) / 2147483647, guarda = {};
  let telas = [], vez = 0;

  function nuvem(luz, som, k) {
    const id = luz + k; if (guarda[id]) return guarda[id];
    const c = document.createElement('canvas'); c.width = 320; c.height = 170; const g = c.getContext('2d'), a = acaso(97 + k * 131);
    const bolas = Array.from({ length: 34 }, () => { const x = a(), m = Math.sin(x * Math.PI); return [50 + x * 220, 112 - a() * 62 * m, 16 + 30 * m * (.5 + a() * .6)]; });
    for (const [cor, dy, al] of [[som, 13, .5], [luz, 0, .42], [luz, -6, .3]]) for (const [x, y, r] of bolas) {
      const q = g.createRadialGradient(x, y + dy, 0, x, y + dy, r); q.addColorStop(0, cor); q.addColorStop(1, cor + '00'); g.globalAlpha = al; g.fillStyle = q; g.beginPath(); g.arc(x, y + dy, r, 0, 7); g.fill();
    }
    return guarda[id] = c;
  }

  function pinta(c, t) {
    const cena = CENAS[c.dataset.cena] ? c.dataset.cena : 'nublado', w = c.clientWidth, h = c.clientHeight; if (!w) return;
    const d = Math.min(2, devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = c.getContext('2d'), [cores, luz, som, quantas, al] = CENAS[cena], peq = w < 200, a = acaso(4242), sx = w - (peq ? 40 : 46), sy = peq ? 46 : 38;
    const bola = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const halo = (x, y, r, cor, o) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, cor); q.addColorStop(1, cor + '00'); g.globalAlpha = o; g.fillStyle = q; g.fillRect(0, 0, w, h); g.globalAlpha = 1; };
    g.setTransform(d, 0, 0, d, 0, 0); const f = g.createLinearGradient(0, 0, 0, h); cores.forEach((x, i) => f.addColorStop(i / 2, x)); g.fillStyle = f; g.fillRect(0, 0, w, h);
    if (cena === 'sol') {
      halo(sx, sy, 150, '#fff1b8', .75); halo(sx, sy, 60, '#fff6d5', .9); g.save(); g.translate(sx, sy); g.rotate(t * .05); g.globalCompositeOperation = 'screen';
      for (let i = 0; i < 9; i++) { g.rotate(Math.PI * 2 / 9); const l = 95 + 22 * Math.sin(t * .7 + i * 2), q = g.createLinearGradient(0, 0, l, 0); q.addColorStop(0, '#fff4c855'); q.addColorStop(1, '#fff4c800'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -5); g.lineTo(l, -15); g.lineTo(l, 15); g.lineTo(0, 5); g.fill(); }
      g.restore(); g.fillStyle = '#fffbe9'; bola(sx, sy, 19);
    }
    if (cena === 'tarde') { const y = h * .62; halo(w * .74, y, w * .62, '#ffcf7d', .8); halo(w * .74, y, 70, '#fff0c0', .9); g.fillStyle = '#fff1c9'; bola(w * .74, y, 25); }
    if (cena === 'noite') {
      g.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { const x = a() * w, y = a() * h * .8, r = .4 + a() * 1.1, p = a() * 6; g.globalAlpha = (.35 + .65 * Math.abs(Math.sin(t * (.4 + a()) + p))) * (1 - y / h * .8); bola(x, y, r); }
      g.globalAlpha = 1; halo(sx, sy, 95, '#cfdcff', .5); g.fillStyle = '#f3efdf'; bola(sx, sy, 20); g.fillStyle = '#d8d2bd'; for (const [x, y, r] of [[-7, -5, 4.5], [6, 3, 6], [-3, 9, 3], [8, -9, 2.5]]) bola(sx + x, sy + y, r);
      const e = t % 7; if (e < .9) { const x = w * .15 + e * w * .6, y = 12 + e * 46, q = g.createLinearGradient(x - 54, y - 22, x, y); q.addColorStop(0, '#ffffff00'); q.addColorStop(1, '#ffffff'); g.strokeStyle = q; g.lineWidth = 1.6; g.globalAlpha = 1 - e; g.beginPath(); g.moveTo(x - 54, y - 22); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1; }
    }
    const limpo = cena === 'sol' || cena === 'tarde';
    for (let i = 0; i < quantas; i++) { const k = .45 + a() * .6, vel = 3 + k * 6, nw = 320 * k * (peq ? .6 : .85), nh = nw * .53, x = ((a() * (w + nw) + t * vel) % (w + nw)) - nw, y = (cena === 'sol' ? h * .16 : -nh * .42) + a() * h * (limpo ? .3 : .26); g.globalAlpha = al * (.65 + k * .35); g.drawImage(nuvem(luz, som, i % 4), x, y, nw, nh); }
    g.globalAlpha = 1;
    if (cena === 'chuva') {
      g.strokeStyle = '#cfe6fa'; for (let i = 0; i < (peq ? 38 : 80); i++) { const z = .4 + a() * .6, x = a() * (w + 40), y = ((a() * h + t * (260 + z * 330)) % (h + 30)) - 15; g.globalAlpha = .16 + z * .3; g.lineWidth = z * 1.3; g.beginPath(); g.moveTo(x - y * .12, y); g.lineTo(x - y * .12 - z * 3, y + z * 17); g.stroke(); }
      for (let i = 0; i < (peq ? 11 : 24); i++) { const r = 1.6 + a() * 3.4, v = r > 3.6 ? 5 + a() * 9 : 0, x = a() * w, y = (a() * h + t * v) % (h + 8), q = g.createLinearGradient(x, y - r, x, y + r * 1.3); g.globalAlpha = .85; q.addColorStop(0, '#0b1622aa'); q.addColorStop(1, '#e8f4ffcc'); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, r * .86, r * 1.12, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; bola(x - r * .28, y - r * .4, r * .2); }
      g.globalAlpha = 1;
    }
  }

  function volta() { const esta = vez = setTimeout(() => requestAnimationFrame(t => { if (vez !== esta || !telas.length) return; telas.forEach(c => pinta(c, t / 1000 + 20)); volta(); }), compasso()); }

  /** quais: os canvas com a cena em data-cena; vazio para parar. Com calma, desenha uma vez e fica parado. */
  return (quais, calma) => {
    telas = quais;
    if (!quais.length || calma) { clearTimeout(vez); vez = 0; if (quais.length) requestAnimationFrame(() => telas.forEach(c => pinta(c, 23))); }
    else if (!vez) volta();
  };
})();
