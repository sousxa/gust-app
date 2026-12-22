'use strict';
// Os fundos do app, desenhados pela placa de vídeo do celular em tamanho pequeno e esticados: leve, e suave por natureza.
// Código próprio; a ideia de oferecer fundos assim veio do React Bits. Sem WebGL, o app fica com o fundo liso.
const FUNDOS = { liso: 'Liso', suave: 'Suave', ondas: 'Ondas', calor: 'Calor', aurora: 'Aurora', pontos: 'Pontos' };
const CORES = { azul: ['Azul', '#2f6bff', '#22c3ee', '#7a5cff'], roxo: ['Roxo', '#8b3dff', '#e052d0', '#4a5cff'], rosa: ['Rosa', '#ff4f8b', '#ff9a6b', '#c04dff'], fogo: ['Fogo', '#ff5a1f', '#ffb02e', '#e02850'], verde: ['Verde', '#12b886', '#a3d93b', '#1794c9'], cinza: ['Cinza', '#8a8f98', '#c3c7ce', '#5b616b'] };
const fundoVivo = (() => {
  const VERTICE = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  // u: posição com a largura valendo 1; n: ruído suave. Cada fundo devolve a cor e o quanto ela aparece.
  const PIXEL = `precision highp float;uniform vec2 r;uniform float t,q,e;uniform vec3 a,b,c;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float f(vec2 p){return n(p)*.6+n(p*2.1+7.)*.28+n(p*4.3+3.)*.12;}
vec4 suave(vec2 u,float k){vec2 w=u+.25*vec2(n(u*1.3+t*.12),n(u*1.3-t*.1+9.));float x=smoothstep(.2,.8,n(w*1.1+t*.05)),y=smoothstep(.25,.75,n(w*1.2-t*.04+20.));return vec4(mix(mix(a,b,x),c,y*.7),.35+.65*smoothstep(.2,.8,n(w*.9+t*.06+40.)));}
vec4 ondas(vec2 u,float k){float m=0.;vec3 z=a;for(int i=0;i<4;i++){float j=float(i),y=k*(.28+j*.17)+.085*sin(u.x*(2.4+j*.7)+t*(.35+j*.09)+j*1.9)+.04*sin(u.x*5.1-t*.3+j);float s=smoothstep(.0,.42,y-u.y)*step(u.y,y);float l=exp(-abs(u.y-y)*26.);z=mix(z,j<1.?a:j<2.?b:j<3.?c:a,smoothstep(0.,.02,y-u.y)*.75);m=max(m,max(s*.55,l*.95));}return vec4(z,m);}
vec4 calor(vec2 u,float k){vec2 w=vec2(u.x*1.5,u.y*1.1-t*.13);w+=.55*vec2(f(w*1.4+t*.05),f(w*1.4+31.));float v=f(w*1.7+vec2(0.,-t*.08)),s=.5+.5*sin(v*17.);return vec4(mix(mix(c,a,smoothstep(.25,.55,v)),b,smoothstep(.5,.75,v)),(.3+.7*s)*(1.-.45*u.y/k));}
vec4 aurora(vec2 u,float k){float m=0.;vec3 z=vec3(0.);for(int i=0;i<3;i++){float j=float(i),y=k*(.62+j*.09)+.16*(n(vec2(u.x*1.7+j*5.,t*.13+j*3.))-.5),d=u.y-y;float l=d>0.?exp(-d*5.5):exp(d*15.);l*=.55+.45*n(vec2(u.x*9.+j*4.,t*.35));z+=(j<1.?a:j<2.?b:c)*l;m+=l;}return vec4(z/max(m,.001),min(m,1.)*.95);}
vec4 pontos(vec2 u,float k){vec2 g=u*17.,i=floor(g)+.5,o=fract(g)-.5;float v=.5+.5*sin(i.x*.42+i.y*.31+3.4*n(i*.11+t*.09)-t*.7),R=.07+.33*v*v;return vec4(mix(mix(a,b,v),c,n(i*.09+t*.05)),smoothstep(R+.09,R-.03,length(o))*(.25+.75*v));}
void main(){vec2 u=gl_FragCoord.xy/r.x;float k=r.y/r.x;vec4 z=q<1.5?suave(u,k):q<2.5?ondas(u,k):q<3.5?calor(u,k):q<4.5?aurora(u,k):pontos(u,k);
float alto=smoothstep(1.,.8,u.y/k),o=z.a*alto*mix(.42,.5,e);vec3 f0=vec3(1.-e);gl_FragColor=vec4(mix(f0,z.rgb*mix(1.,.8,e),o)+(h(gl_FragCoord.xy+t)-.5)/200.,1.);}`;
  const tela = document.createElement('canvas'), numero = { suave: 1, ondas: 2, calor: 3, aurora: 4, pontos: 5 };
  tela.id = 'fundo'; tela.setAttribute('aria-hidden', 'true');
  let gl = null, u = {}, vez = 0, agora = null, perdeu = false;
  const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255);

  function liga() {
    if (gl) return true; gl = tela.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power', preserveDrawingBuffer: true }); if (!gl) return false;
    const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, PIXEL]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { gl = null; perdeu = true; return false; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const p = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['r', 't', 'q', 'e', 'a', 'b', 'c']) u[n] = gl.getUniformLocation(pr, n); return true;
  }
  function quadro(qual, cor, escuro, t, w, h) {
    if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }
    const [, a, b, c] = CORES[cor]; gl.viewport(0, 0, w, h); gl.uniform2f(u.r, w, h); gl.uniform1f(u.t, t); gl.uniform1f(u.q, numero[qual]); gl.uniform1f(u.e, escuro ? 1 : 0); gl.uniform3fv(u.a, rgb(a)); gl.uniform3fv(u.b, rgb(b)); gl.uniform3fv(u.c, rgb(c)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Pequeno de propósito; só os pontos precisam de nitidez. */
  function desenha(t) { const k = agora.qual === 'pontos' ? Math.min(2, devicePixelRatio || 1) : .5; quadro(agora.qual, agora.cor, agora.escuro, t, Math.max(2, Math.round(innerWidth * k)), Math.max(2, Math.round(innerHeight * k))); }
  // Entre um quadro e outro o celular descansa: 15 por segundo bastam para um movimento lento, e cada quadro refaz o vidro.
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
    foto(c, qual, cor, escuro) { const g = c.getContext('2d'); c.width = 210; c.height = 270; if (qual === 'liso' || perdeu || !liga()) { g.fillStyle = escuro ? '#000' : '#fff'; g.fillRect(0, 0, 210, 270); return; } quadro(qual, cor, escuro, 47, 210, 270); g.drawImage(tela, 0, 0); if (agora) desenha(performance.now() / 1000 + 40); },
  };
})();
