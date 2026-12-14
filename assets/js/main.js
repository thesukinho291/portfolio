/* =========================================================
   Portfólio Mário Pachelli — scripts
   Todo o conteúdo (experiência, projetos, cursos, contatos)
   fica no index.html. Este arquivo só dá vida à página:
   tema, nome em cartaz, trilha da corrida, filtros e detalhes.
   Se ele não carregar, o site continua completo e legível.
   ========================================================= */
(() => {
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

/* =========================================================
   Tema: D4C atravessa para o "mundo paralelo" (ciano e roxo)
   Como no anime, a bandeira dos EUA passa pela tela e,
   quando ela cobre tudo, a realidade já é outra.
   ========================================================= */
const d4c = $('#d4c');
const metaTheme = $('meta[name="theme-color"]');
function syncThemeUI() {
  const paralelo = root.dataset.theme === 'paralelo';
  d4c.setAttribute('aria-label', paralelo ? 'D4C: voltar ao mundo original, em verde e areia' : 'D4C: atravessar para o mundo paralelo, nas cores do D4C');
  d4c.title = paralelo ? 'D4C: voltar ao mundo original' : 'D4C: atravessar para o mundo paralelo';
  metaTheme.content = paralelo ? '#e4f7f9' : '#10201b';
}
function setTheme(t) {
  root.dataset.theme = t;
  try { localStorage.setItem('tema', t); } catch (e) {}
  syncThemeUI();
  document.dispatchEvent(new Event('tema'));
}

/* Estrela de 5 pontas: o raio de dentro é 0,382 do de fora (1/φ², a proporção áurea de novo) */
function estrela(g, cx, cy, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rr = i % 2 ? r * 0.382 : r;
    g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
}
/* A bandeira com as medidas oficiais (altura 1 : largura 1,9, 13 listras, 50 estrelas) */
function desenhaBandeira(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const listra = h / 13;
  for (let i = 0; i < 13; i++) {
    g.fillStyle = i % 2 ? '#f6f2ea' : '#b22234';
    g.fillRect(0, Math.floor(i * listra), w, Math.ceil(listra) + 1);
  }
  g.fillStyle = '#3c3b6e';
  g.fillRect(0, 0, h * 0.76, listra * 7);
  g.fillStyle = '#f6f2ea';
  for (let fila = 0; fila < 9; fila++) {
    const n = fila % 2 ? 5 : 6;
    for (let j = 0; j < n; j++) {
      estrela(g, h * 0.063 * (fila % 2 ? 2 * j + 2 : 2 * j + 1), h * 0.054 * (fila + 1), h * 0.0308);
    }
  }
  return c;
}

/* A bandeira entra pela direita (do lado do botão), para no meio tremulando
   enquanto a realidade muda por trás dela, e sai pela esquerda. */
function bandeira(trocar) {
  return new Promise(resolve => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const vw = innerWidth, vh = innerHeight;
    const H = Math.max(vh * 1.18, (vw * 1.3) / 1.9);
    const W = H * 1.9;
    const cv = document.createElement('canvas');
    cv.className = 'bandeira';
    cv.setAttribute('aria-hidden', 'true');
    cv.width = Math.round(vw * dpr);
    cv.height = Math.round(vh * dpr);
    document.body.appendChild(cv);
    const g = cv.getContext('2d');
    g.scale(dpr, dpr);
    const tex = desenhaBandeira(Math.round(W * dpr), Math.round(H * dpr));
    const mastro = g.createLinearGradient(0, 0, 14, 0);
    mastro.addColorStop(0, '#5b4318'); mastro.addColorStop(.45, '#f0d699'); mastro.addColorStop(1, '#5b4318');

    const inicio = vw + 30, fim = -W - 30, percurso = inicio - fim;
    // Na pausa do meio, a borda do mastro encosta na esquerda da tela:
    // a bandeira cobre tudo e o azul com as estrelas fica à vista até no celular.
    const pausa = inicio / percurso;
    const deriva = Math.min(0.035, (W - vw) / percurso * 0.8);
    const D = 2100;
    const easeOut = t => 1 - Math.pow(1 - t, 3);
    const easeIn = t => t * t * t;
    const pos = p => {
      if (p < 0.38) return pausa * easeOut(p / 0.38);
      if (p < 0.62) return pausa + deriva * (p - 0.38) / 0.24;
      const a = pausa + deriva;
      return a + (1 - a) * easeIn((p - 0.62) / 0.38);
    };
    const S = 6;                 // largura de cada faixa vertical (px)
    const A = H * 0.035;         // altura das ondas
    const top = (vh - H) / 2;
    const t0 = performance.now();
    let trocou = false;

    function quadro(now) {
      const p = Math.min(1, (now - t0) / D);
      const left = inicio - pos(p) * percurso;
      const tempo = now / 1000;
      g.clearRect(0, 0, vw, vh);
      for (let x = 0; x < W; x += S) {
        const dx = left + x;
        if (dx > vw || dx + S < 0) continue;
        const k = x / W;                       // 0 no mastro, 1 na ponta solta
        const fase = k * 10 - tempo * 7.5;
        const amp = A * (0.2 + k);
        const dy = Math.sin(fase) * amp;
        g.drawImage(tex, x * dpr, 0, S * dpr, H * dpr, dx, top + dy, S + 0.7, H);
        const luz = Math.cos(fase) * (0.12 + k * 0.6);
        g.fillStyle = luz > 0 ? `rgba(255,255,255,${(luz * 0.2).toFixed(3)})` : `rgba(0,0,20,${(-luz * 0.36).toFixed(3)})`;
        g.fillRect(dx, top + dy, S + 0.7, H);
      }
      if (left - 14 < vw) { g.fillStyle = mastro; g.save(); g.translate(left - 14, 0); g.fillRect(0, 0, 14, vh); g.restore(); }
      if (!trocou && p >= 0.5) { trocou = true; trocar(); }
      if (p < 1) requestAnimationFrame(quadro);
      else { cv.remove(); if (!trocou) trocar(); resolve(); }
    }
    requestAnimationFrame(quadro);
  });
}

let atravessando = false;
d4c.addEventListener('click', () => {
  if (atravessando) return;
  const next = root.dataset.theme === 'paralelo' ? 'noite' : 'paralelo';
  if (reduce) return setTheme(next);
  atravessando = true;
  d4c.setAttribute('aria-busy', 'true');
  bandeira(() => setTheme(next)).then(() => { atravessando = false; d4c.removeAttribute('aria-busy'); });
});
syncThemeUI();

/* =========================================================
   Nome em cartaz: cada linha justificada à mesma largura
   (o CSS já deixa quase certo; aqui o ajuste fica exato)
   ========================================================= */
const poster = $('#nome');
function fitPoster() {
  const box = poster.clientWidth;
  if (!box) return;
  $$('.fit', poster).forEach(el => {
    el.style.fontSize = '100px';
    const w = el.getBoundingClientRect().width;
    const max = +el.dataset.max || 200;
    el.style.fontSize = Math.min(max, (box / w) * 100 * 0.995) + 'px';
  });
}
let fitted = false;
function revealPoster() {
  fitPoster();
  if (!fitted) { fitted = true; root.classList.add('encaixado'); }
}
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(revealPoster);
setTimeout(revealPoster, 1500); // garantia caso as fontes demorem
new ResizeObserver(() => fitted && fitPoster()).observe(poster);
poster.addEventListener('click', () => poster.classList.toggle('on'));

/* =========================================================
   Trilha lateral: bola de aço percorre a corrida
   ========================================================= */
const rail = $('#rota');
const railTrack = $('.rail-track', rail);
const railBall = $('.rail-ball', rail);
const railLinks = $$('ol a', rail);
const sections = railLinks.map(a => $(a.getAttribute('href')));
const topBar = $('.top');
let secTops = [], dotYs = [];

function measure() {
  secTops = sections.map(s => s.getBoundingClientRect().top + scrollY);
  const tr = railTrack.getBoundingClientRect();
  dotYs = railLinks.map(a => {
    const d = $('.dot', a).getBoundingClientRect();
    return d.top - tr.top + d.height / 2;
  });
  update();
}

let ticking = false;
function update() {
  ticking = false;
  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  const probe = scrollY + innerHeight * 0.4;
  const atEnd = scrollY >= maxScroll - 4;
  let i = 0;
  secTops.forEach((t, k) => { if (t <= probe) i = k; });
  if (atEnd) i = sections.length - 1;
  railLinks.forEach((a, k) => {
    if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    a.classList.toggle('passou', k < i);
  });
  // A bola anda proporcionalmente à rolagem entre uma parada e a próxima,
  // e sempre chega em "Contato" no fim da página.
  if (dotYs.length) {
    const topH = topBar.offsetHeight;
    const stops = secTops.map(t => Math.min(Math.max(0, t - topH), maxScroll));
    let y = dotYs[0];
    for (let k = 0; k < stops.length - 1; k++) {
      if (scrollY >= stops[k]) {
        const span = stops[k + 1] - stops[k];
        const f = span > 0 ? Math.max(0, Math.min(1, (scrollY - stops[k]) / span)) : 1;
        y = dotYs[k] + (dotYs[k + 1] - dotYs[k]) * f;
      }
    }
    railBall.style.setProperty('--y', y + 'px');
  }
  // A bola rola: a cada 22 px de rolagem, mostra o próximo dos 30 quadros do giro
  railBall.style.setProperty('--f', Math.floor(scrollY / 22) % 30);
  topBar.style.setProperty('--p', maxScroll > 0 ? Math.min(1, scrollY / maxScroll).toFixed(4) : 0);
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
addEventListener('load', measure);
new ResizeObserver(measure).observe(document.body);

/* Menu (telas menores): a mesma trilha vira um painel */
const menuBtn = $('#menu-btn');
function setMenu(open) {
  rail.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.textContent = open ? 'Fechar' : 'Menu';
}
menuBtn.addEventListener('click', () => setMenu(!rail.classList.contains('open')));
rail.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && rail.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
document.addEventListener('click', e => {
  if (rail.classList.contains('open') && !rail.contains(e.target) && e.target !== menuBtn) setMenu(false);
});

/* =========================================================
   Ficha do Stand 「Take On Me」
   A animação fica dentro do SVG e começa quando a imagem carrega.
   Para ela tocar na hora certa, a ficha é recarregada (com um
   endereço novo, a partir do mesmo arquivo) quando aparece na
   tela e de novo quando o D4C troca o tema.
   ========================================================= */
const stand = $('.stand');
const fichas = $$('.ficha', stand);
const svgFicha = {};
let standNaTela = false, temaTocado = null;
async function tocaFicha() {
  const img = fichas.find(i => i.offsetParent !== null);
  const tema = root.dataset.theme;
  if (!img) return;
  if (temaTocado === tema) { stand.classList.add('visto'); return; }
  temaTocado = tema;
  if (!reduce) {
    try {
      const arquivo = img.dataset.arquivo || (img.dataset.arquivo = img.getAttribute('src'));
      svgFicha[arquivo] = svgFicha[arquivo] || await fetch(arquivo).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); });
      const antigo = img.src;
      const novo = URL.createObjectURL(new Blob([svgFicha[arquivo]], { type: 'image/svg+xml' }));
      await new Promise((ok, erro) => { img.onload = ok; img.onerror = erro; img.src = novo; });
      if (antigo.startsWith('blob:')) URL.revokeObjectURL(antigo);
    } catch (e) { /* sem animação nova, fica a imagem normal */ }
  }
  stand.classList.add('visto');
}
new IntersectionObserver(([e]) => {
  standNaTela = e.isIntersecting;
  if (standNaTela) tocaFicha();
}, { threshold: 0.3 }).observe(stand);
// Na troca de tema a ficha some atrás da bandeira e volta, animada, quando a bandeira já passou por ela
document.addEventListener('tema', () => {
  stand.classList.remove('visto');
  if (standNaTela) setTimeout(tocaFicha, atravessando ? 450 : 0);
});

/* =========================================================
   Projetos: filtros por área (lidos do data-c de cada projeto)
   ========================================================= */
const CATS = [['todos', 'Todos'], ['web', 'Sites e sistemas web'], ['dados', 'Dados e automação'], ['visao', 'Visão computacional'], ['infra', 'Sistemas e infra']];
const fEl = $('#filters');
const projs = $$('#proj .prow');
fEl.innerHTML = CATS.map(([v, l]) => {
  const q = v === 'todos' ? projs.length : projs.filter(p => p.dataset.c === v).length;
  return q ? `<button type="button" data-c="${v}" aria-pressed="${v === 'todos'}">${esc(l)}<span class="qtd">${q}</span></button>` : '';
}).join('');
fEl.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const cur = b.dataset.c;
  $$('button', fEl).forEach(x => x.setAttribute('aria-pressed', x === b));
  projs.forEach(p => { p.hidden = cur !== 'todos' && p.dataset.c !== cur; });
  measure();
});

/* =========================================================
   Contato: copiar o usuário do Discord
   ========================================================= */
$('#links').addEventListener('click', async e => {
  const b = e.target.closest('button.go');
  if (!b) return;
  const label = b.dataset.label || (b.dataset.label = b.textContent);
  try { await navigator.clipboard.writeText(b.dataset.v); b.textContent = 'Usuário copiado'; }
  catch { b.textContent = 'Usuário: ' + b.dataset.v; }
  setTimeout(() => { b.textContent = label; }, 2200);
});

/* =========================================================
   Chegada: o vídeo da bola de aço (steel-ball.webm, ~4 MB)
   Só baixa quando a seção de contato está perto. Não baixa com
   "reduzir movimento" ou economia de dados. Se o navegador não
   mostrar o fundo transparente (Safari), fica a bola desenhada.
   ========================================================= */
const chegada = $('.chegada');
const bolaVideo = chegada && $('.bola-video', chegada);
const economia = navigator.connection && navigator.connection.saveData;
if (bolaVideo && !reduce && !economia) {
  const fundoTransparente = () => {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 8;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(bolaVideo, 0, 0, 8, 8);
      return g.getImageData(0, 0, 1, 1).data[3] < 16; // canto do vídeo precisa ser transparente
    } catch { return false; }
  };
  bolaVideo.addEventListener('playing', () => {
    if (fundoTransparente()) chegada.classList.add('tocando');
    else { bolaVideo.pause(); bolaVideo.removeAttribute('src'); bolaVideo.load(); bolaVideo.remove(); }
  }, { once: true });
  // Se o vídeo falhar, volta para a bola desenhada
  bolaVideo.addEventListener('error', () => { chegada.classList.remove('tocando'); bolaVideo.remove(); });
  new IntersectionObserver((entries, obs) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      bolaVideo.src = bolaVideo.dataset.src;
      bolaVideo.play().catch(() => {});
    });
  }, { rootMargin: '400px 0px' }).observe(chegada);
  // Pausa fora da tela para não gastar bateria
  new IntersectionObserver(([e]) => {
    if (!bolaVideo.src) return;
    if (e.isIntersecting) bolaVideo.play().catch(() => {}); else bolaVideo.pause();
  }).observe(chegada);
}

/* =========================================================
   Easter egg: girar a bola de aço
   ========================================================= */
const ball = $('#ball');
ball.addEventListener('click', () => ball.setAttribute('aria-pressed', ball.classList.toggle('rapido')));

window.portfolioPronto = true;
})();
