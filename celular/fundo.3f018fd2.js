'use strict';
// Os fundos do app, desenhados pela placa de vídeo do celular em tamanho pequeno e esticados: leve, e suave por natureza.
// Código próprio; a ideia de oferecer fundos assim veio do React Bits. Sem WebGL, o app fica com o fundo liso.
const FUNDOS = { liso: 'Liso', suave: 'Suave', ondas: 'Ondas', calor: 'Calor', aurora: 'Aurora', horizonte: 'Horizonte', seda: 'Seda', bolhas: 'Bolhas', raios: 'Raios', estrelas: 'Estrelas', chuva: 'Chuva', pontos: 'Pontos' };
// rgb não tem cor fixa: as três giram pelo arco-íris com o tempo
const CORES = { rgb: ['RGB, muda sozinha'], azul: ['Azul', '#2f6bff', '#22c3ee', '#7a5cff'], roxo: ['Roxo', '#8b3dff', '#e052d0', '#4a5cff'], rosa: ['Rosa', '#ff4f8b', '#ff9a6b', '#c04dff'], fogo: ['Fogo', '#ff5a1f', '#ffb02e', '#e02850'], verde: ['Verde', '#12b886', '#a3d93b', '#1794c9'], neon: ['Neon', '#00e5ff', '#ff2bd6', '#6a3dff'], cinza: ['Cinza', '#8a8f98', '#c3c7ce', '#5b616b'] };
const FORCAS = { pouca: 0, media: 1, muita: 2 };
const fundoVivo = (() => {
  const VERTICE = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  // u: posição com a largura valendo 1; n: ruído suave. Cada fundo devolve a cor e o quanto ela aparece.
  const PIXEL = `precision highp float;uniform vec2 r;uniform float t,q,e,d;uniform vec3 a,b,c;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float f(vec2 p){return n(p)*.6+n(p*2.1+7.)*.28+n(p*4.3+3.)*.12;}
vec4 suave(vec2 u,float k){vec2 w=u+.55*vec2(n(u*1.3+t*.12),n(u*1.3-t*.1+9.));float x=smoothstep(.2,.8,n(w*1.1+t*.05)),y=smoothstep(.25,.75,n(w*1.2-t*.04+20.));return vec4(mix(mix(a,b,x),c,y*.7),.35+.65*smoothstep(.2,.8,n(w*.9+t*.06+40.)));}
vec4 ondas(vec2 u,float k){float m=0.;vec3 z=a;for(int i=0;i<4;i++){float j=float(i),y=k*(.28+j*.17)+.115*sin(u.x*(2.4+j*.7)+t*(.35+j*.09)+j*1.9)+.04*sin(u.x*5.1-t*.3+j);float s=smoothstep(.0,.42,y-u.y)*step(u.y,y);float l=exp(-abs(u.y-y)*26.);z=mix(z,j<1.?a:j<2.?b:j<3.?c:a,smoothstep(0.,.02,y-u.y)*.75);m=max(m,max(s*.55,l*.95));}return vec4(mix(z,mix(b,c,u.y/k),.55*smoothstep(.1,.9,n(u*1.3+t*.1))),m);}
vec4 calor(vec2 u,float k){vec2 w=vec2(u.x*1.5,u.y*1.1-t*.13);w+=.55*vec2(f(w*1.4+t*.05),f(w*1.4+31.));float v=f(w*1.7+vec2(0.,-t*.08)),s=.5+.5*sin(v*17.);return vec4(mix(mix(c,a,smoothstep(.25,.55,v)),b,smoothstep(.5,.75,v)),(.3+.7*s)*(1.-.45*u.y/k));}
vec4 aurora(vec2 u,float k){float m=0.;vec3 z=vec3(0.);for(int i=0;i<3;i++){float j=float(i),y=k*(.62+j*.09)+.26*(n(vec2(u.x*1.7+j*5.,t*.13+j*3.))-.5),d=u.y-y;float l=d>0.?exp(-d*5.5):exp(d*15.);l*=.55+.45*n(vec2(u.x*9.+j*4.,t*.35));z+=(j<1.?a:j<2.?b:c)*l;m+=l;}return vec4(z/max(m,.001),min(m,1.)*.95);}
vec4 pontos(vec2 u,float k){vec2 g=u*17.,i=floor(g)+.5,o=fract(g)-.5;float v=.5+.5*sin(i.x*.42+i.y*.31+3.4*n(i*.11+t*.09)-t*.7),R=.07+.33*v*v;return vec4(mix(mix(a,b,v),c,n(i*.09+t*.05)),smoothstep(R+.09,R-.03,length(o))*(.25+.75*v));}
vec4 horizonte(vec2 u,float k){vec2 o=u-vec2(.5,k*.2-1.15);float r=length(o)-1.15,g=atan(o.x,o.y),w=.55+.45*n(vec2(g*4.+t*.3,t*.22)),x=n(vec2(g*2.2-t*.2,3.));float l=r>0.?exp(-r*(3.2+2.*w))*w:exp(r*16.)*.75;l=max(l,exp(-abs(r)*70.));return vec4(mix(mix(a,b,smoothstep(.25,.75,x)),c,smoothstep(0.,.75,r*1.3)),l);}
vec4 seda(vec2 u,float k){vec2 p=u*2.1;for(int i=0;i<4;i++){float j=float(i)+1.;p+=vec2(.62/j*sin(j*p.y*1.35+t*.42+j),.55/j*cos(j*p.x*1.25-t*.35+j*2.));}float v=.5+.5*sin(p.x*2.3+p.y*1.7);return vec4(mix(mix(a,b,.5+.5*sin(p.x*1.6)),c,.5+.5*cos(p.y*1.3+1.)),.16+.84*v*v);}
vec4 bolhas(vec2 u,float k){float m=0.;vec3 z=vec3(0.);for(int i=0;i<6;i++){float j=float(i);vec2 o=u-vec2(.5+.44*sin(t*(.21+j*.05)+j*2.4),k*(.45+.42*sin(t*(.17+j*.043)+j*1.7)));float w=(.012+.006*sin(j*3.))/(dot(o,o)+.002);z+=(j<2.?a:j<4.?b:c)*w;m+=w;}return vec4(z/m,smoothstep(.42,1.,m)*.6+smoothstep(.85,1.15,m)*.35);}
vec4 raios(vec2 u,float k){vec2 o=u-vec2(.5,-.12);float g=atan(o.x,o.y),r=length(o)/k,v=n(vec2(g*5.+t*.28,t*.15))*n(vec2(g*11.-t*.4,5.+t*.1));return vec4(mix(mix(b,a,smoothstep(0.,.45,r)),c,n(vec2(g*3.-t*.2,9.))),min(1.,smoothstep(.1,.5,v)*(1.15-r)+exp(-r*7.)*.8));}
vec4 estrelas(vec2 u,float k){float m=0.;vec3 z=vec3(0.);for(int i=0;i<3;i++){float j=float(i);vec2 g=u*(7.+j*5.)+vec2(j*7.3,-t*(.5-j*.13)),y=floor(g);float x=h(y+j*17.);vec2 o=fract(g)-.5-.32*vec2(sin(x*40.),cos(x*57.));float l=step(.45,x)*smoothstep(.13+.1*fract(x*9.),.0,length(o))*(.45+.55*sin(t*(.8+2.*x)+x*30.));l=max(l,0.);z+=mix(b,vec3(1.),.45*e)*l;m+=l;}float v=.6*smoothstep(.35,.85,f(u*1.5+vec2(t*.05,-t*.04)));z+=mix(a,c,n(u*1.2+t*.06))*v;m+=v;return vec4(z/max(m,.001),min(m,1.));}
vec4 chuva(vec2 u,float k){float m=0.;vec3 z=vec3(0.);for(int i=0;i<2;i++){float j=float(i),g=u.x*(16.+j*11.),x=h(vec2(floor(g),j*9.+1.)),y=fract((u.y/k)*(.7+.3*x)+t*(.13+.2*x)+x*13.);float l=pow(1.-y,5.)*smoothstep(0.,.012,y)*smoothstep(.5,.12,abs(fract(g)-.5))*(1.-.45*j);z+=(x<.33?a:x<.66?b:c)*l;m+=l;}return vec4(z/max(m,.001),min(m*1.15,1.));}
void main(){vec2 u=gl_FragCoord.xy/r.x;float k=r.y/r.x;vec4 z=q<1.5?suave(u,k):q<2.5?ondas(u,k):q<3.5?calor(u,k):q<4.5?aurora(u,k):q<5.5?pontos(u,k):q<6.5?horizonte(u,k):q<7.5?seda(u,k):q<8.5?bolhas(u,k):q<9.5?raios(u,k):q<10.5?estrelas(u,k):chuva(u,k);
// d: pouca, média ou muita cor. Com pouca, ela fica no pé da tela. O alto some para o relógio continuar legível.
float alto=smoothstep(1.,mix(.15,.8,min(d,1.)),u.y/k),o=z.a*alto*mix(d<.5?.3:d<1.5?.5:.72,d<.5?.6:d<1.5?.8:1.,e);
vec3 s=mix(vec3(1.-e),z.rgb,o);float l=dot(s,vec3(.3,.59,.11));
// nunca tão claro (ou escuro, no tema branco) a ponto de atrapalhar a leitura
s=e>.5?s*min(1.,(d<.5?.2:d<1.5?.29:.4)/max(l,.001)):mix(vec3(1.),s,min(1.,(d<.5?.18:d<1.5?.25:.33)/max(1.-l,.001)));
gl_FragColor=vec4(s+(h(gl_FragCoord.xy+fract(t))-.5)/200.,1.);}`;
  const tela = document.createElement('canvas'), numero = { suave: 1, ondas: 2, calor: 3, aurora: 4, pontos: 5, horizonte: 6, seda: 7, bolhas: 8, raios: 9, estrelas: 10, chuva: 11 };
  // o passo de cada um: o mesmo tempo, andando mais depressa
  const passo = { suave: 2.6, ondas: 2.4, calor: 1.7, aurora: 2.2, pontos: 1.7, horizonte: 1.8, seda: 1.5, bolhas: 2.4, raios: 2, estrelas: 1.3, chuva: 1.2 }, nitidez = { pontos: 2, estrelas: 1.5, chuva: 1 };
  tela.id = 'fundo'; tela.setAttribute('aria-hidden', 'true');
  let gl = null, u = {}, vez = 0, agora = null, perdeu = false;
  /** Uma cor do arco-íris; g em graus. */
  const arco = g => [0, 8, 4].map(n => { const k = (n + g / 30) % 12; return .55 - .45 * Math.max(-1, Math.min(k - 3, 9 - k, 1)); });
  /** Passa depressa pelo amarelo, que escurecido vira verde-oliva. */
  const pula = g => g < 30 ? g * 1.3 : g < 38 ? 39 + (g - 30) * 7 : 95 + (g - 38) * 265 / 322;
  const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255);

  function liga() {
    if (gl) return true; gl = tela.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power', preserveDrawingBuffer: true }); if (!gl) return false;
    const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, PIXEL]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { gl = null; perdeu = true; return false; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const p = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['r', 't', 'q', 'e', 'd', 'a', 'b', 'c']) u[n] = gl.getUniformLocation(pr, n); return true;
  }
  function quadro(qual, cor, forca, escuro, t, w, h) {
    if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }
    const [a, b, c] = cor === 'rgb' ? [0, 80, 160].map(x => arco(pula((t * 14 + x) % 360))) : CORES[cor].slice(1).map(rgb); gl.viewport(0, 0, w, h); gl.uniform2f(u.r, w, h); gl.uniform1f(u.t, t * passo[qual]); gl.uniform1f(u.d, FORCAS[forca]); gl.uniform1f(u.q, numero[qual]); gl.uniform1f(u.e, escuro ? 1 : 0); gl.uniform3fv(u.a, a); gl.uniform3fv(u.b, b); gl.uniform3fv(u.c, c); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Pequeno de propósito; só o que tem borda precisa de nitidez. */
  function desenha(t) { const k = nitidez[agora.qual] ? Math.min(nitidez[agora.qual], devicePixelRatio || 1) : .5; quadro(agora.qual, agora.cor, agora.forca, agora.escuro, t, Math.max(2, Math.round(innerWidth * k)), Math.max(2, Math.round(innerHeight * k))); }
  // Entre um quadro e outro o celular descansa: 24 por segundo já parecem lisos, e cada quadro refaz o vidro.
  function volta() { const esta = vez = setTimeout(() => requestAnimationFrame(t => { if (vez !== esta || !agora || perdeu) return; desenha(t / 1000 + 40); volta(); }), compasso()); }
  // o celular pode tomar a placa de vídeo de volta: some sem erro e volta na próxima vez
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); perdeu = true; clearTimeout(vez); vez = 0; document.documentElement.classList.remove('comfundo'); });
  tela.addEventListener('webglcontextrestored', () => { perdeu = false; gl = null; u = {}; fundo(); });

  return {
    tela,
    /** null: some e para. calmo: um quadro só. Devolve se há fundo na tela. */
    mostra(o, calmo) {
      if (o && (perdeu || !liga())) o = null; agora = o; tela.hidden = !o; if (!o || calmo) { clearTimeout(vez); vez = 0; if (o) desenha(47); } else if (!vez) { desenha(performance.now() / 1000 + 40); volta(); } return !!o;
    },
    /** Uma miniatura, para a pessoa escolher. */
    foto(c, qual, cor, forca, escuro) { const g = c.getContext('2d'); c.width = 210; c.height = 270; if (qual === 'liso' || perdeu || !liga()) { g.fillStyle = escuro ? '#000' : '#fff'; g.fillRect(0, 0, 210, 270); return; } quadro(qual, cor, forca, escuro, 47, 210, 270); g.drawImage(tela, 0, 0); if (agora) desenha(performance.now() / 1000 + 40); },
  };
})();
