// Camada de transição. A página continua responsável pelo tema e por salvá-lo.
(() => {
  'use strict';
  const here = document.currentScript?.src || document.baseURI;
  const DEFAULT_BASE = new URL('./', here).href;
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)');
  let nextId = 0;
  // Duas fendas mostram o fundo em cores invertidas. O deslocamento SVG
  // acrescenta uma segunda imagem nos navegadores com suporte ao filtro.
  function createRift(box) {
    const ns = 'http://www.w3.org/2000/svg';
    const svgNode = (name, attrs, parent) => {
      const node = document.createElementNS(ns, name);
      for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
      parent.appendChild(node);
      return node;
    };
    const svg = svgNode('svg', {width:0,height:0,'aria-hidden':'true'}, box);
    svg.style.cssText = 'position:absolute;pointer-events:none;';
    const defs = svgNode('defs', {}, svg);
    const strips = [false,true].map(thin => {
      const id = 'd4c-echo-' + (++nextId);
      const filter = svgNode('filter', {id, x:'-20%', width:'140%', 'color-interpolation-filters':'sRGB'}, defs);
      const offset = svgNode('feOffset', {in:'SourceGraphic', dx:0, result:'shift'}, filter);
      svgNode('feComposite', {in:'shift', in2:'SourceGraphic', operator:'arithmetic', k2:.72, k3:.28}, filter);
      const pane = document.createElement('div');
      pane.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;display:none;';
      const effect = 'invert(.96) hue-rotate(164deg) saturate(1.18)';
      pane.style.webkitBackdropFilter = effect;
      pane.style.backdropFilter = effect;
      // Funciona mesmo quando só os filtros CSS são aceitos.
      if (window.CSS?.supports('backdrop-filter', effect + ' url(#' + id + ')')) {
        pane.style.backdropFilter = effect + ' url(#' + id + ')';
      }
      box.appendChild(pane);
      return {thin,pane,offset};
    });
    return t => {
      const p = t < 1 ? t / .335 : (t - 2.065) / .57;
      const w = box.clientWidth || innerWidth, h = box.clientHeight || innerHeight;
      const mid = ((t < 1 ? 1-p : p)*1.8-.4)*w;
      for (const {thin,pane,offset} of strips) {
        if (p <= 0 || p >= 1) { pane.style.display = 'none'; continue; }
        const c = mid - (thin ? .156*w : 0);
        const r = w * (thin ? .013 : .117), shift = .105*w;
        const a = c-r, b = c+r;
        const angle = Math.atan2(h,2*shift)*180/Math.PI;
        const cos = Math.sin(angle*Math.PI/180);
        const A = (a-w/2)*cos + (w*cos + h*Math.cos(angle*Math.PI/180))/2;
        const B = A+2*r*cos;
        offset.setAttribute('dx', Math.round(w*(thin ? .024 : -.035)));
        pane.style.clipPath = 'polygon('+(a+shift)+'px 0,'+(b+shift)+'px 0,'+(b-shift)+'px 100%,'+(a-shift)+'px 100%)';
        pane.style.background = 'linear-gradient('+(180-angle)+'deg,#fffbdc '+(A+1)+'px,#77edff88 '+(A+3)+'px,#70eafa0a '+(A+7)+'px,#ff7aab0a '+(B-7)+'px,#ff7abb88 '+(B-3)+'px,#fffbdc '+(B-1)+'px)';
        pane.style.opacity = String(Math.sin(p*Math.PI)*(thin ? .62 : .86));
        pane.style.display = 'block';
      }
    };
  }
  const create = ({ base = DEFAULT_BASE, sound = true, rift = true } = {}) => {
    const url = file => new URL(file, new URL(base, document.baseURI)).href;
    const shape = () => innerWidth < innerHeight ? 'tall' : 'wide';
    let cache, active = null, disposed = false, muted = !sound;
    function free(c) {
      if (!c) return;
      c.released = true;
      c.video.pause();
      c.video.removeAttribute('src');
      c.video.load();
      c.video.remove();
    }
    function prepare() {
      if (disposed || REDUCE.matches || active) return;
      const size = shape();
      if (cache?.size === size && !cache.video.error) return;
      free(cache);
      const video = document.createElement('video');
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.disablePictureInPicture = true;
      video.setAttribute('aria-hidden', 'true');
      video.setAttribute('playsinline', '');
      if (!url('d4c-wide.webm').startsWith('file:')) video.crossOrigin = 'anonymous';
      const c = cache = { video, size, released: false, mp4: false };
      function mp4() {
        if (c.released || c.mp4) return;
        c.mp4 = true;
        video.src = url('d4c-' + size + '.mp4');
        if (active?.entry === c) active.start();
      }
      // O primeiro quadro do WebM é transparente. Alguns decodificadores o exibem preto.
      video.addEventListener('loadeddata', () => {
        if (c.released || c.mp4) return;
        try {
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = 1;
          const context = canvas.getContext('2d');
          context.drawImage(video, 0, 0, 1, 1);
          if (context.getImageData(0, 0, 1, 1).data[3] > 200) mp4();
        } catch (_) { mp4(); }
      });
      video.addEventListener('error', () => {
        if (c.released) return;
        if (!c.mp4) mp4();
        else if (active?.entry === c) active.finish();
      });
      if (video.canPlayType('video/webm; codecs="vp9, opus"')) video.src = url('d4c-' + size + '.webm');
      else mp4();
    }
    function play(swap) {
      if (active) return active.promise;
      if (typeof swap !== 'function') throw TypeError('Informe a função que troca o tema.');
      if (disposed || REDUCE.matches || document.hidden) {
        swap();
        return Promise.resolve();
      }
      prepare();
      const entry = cache, v = entry.video;
      const box = document.createElement('div');
      box.setAttribute('aria-hidden', 'true');
      box.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:2147483647;display:block;';
      v.style.cssText = 'position:absolute;display:block;top:50%;left:50%;margin:0;max-width:none;max-height:none;object-fit:fill;opacity:0;border:0;pointer-events:none;transition:none;transform-origin:center;';
      const riftFrame = rift ? createRift(box) : null;
      box.appendChild(v);
      document.body.appendChild(box);
      let resolve, reject;
      const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
      let changed = false, finished = false, started = false, error, raf, watchdog, token = 0;
      let scale = 1, lastTime = 0, lastProgress = performance.now();
      const abort = new AbortController();
      const opt = {signal:abort.signal};
      const state = active = { entry, promise, finish, start };
      const clamp = x => Math.min(1, Math.max(0, x));
      function fit() {
        const width = box.clientWidth || innerWidth, height = box.clientHeight || innerHeight;
        const ratio = entry.size === 'wide' ? 16/9 : 9/16;
        const vw = Math.min(width, height * ratio);
        const vh = vw / ratio;
        scale = Math.max(width / vw, height / vh);
        v.style.width = vw + 'px';
        v.style.height = vh + 'px';
      }
      function applyOnce() {
        if (changed) return;
        changed = true;
        try { swap(); } catch (ex) { error = ex; }
      }
      function finish() {
        if (finished) return;
        finished = true;
        applyOnce();
        clearTimeout(watchdog);
        cancelAnimationFrame(raf);
        abort.abort();
        v.pause();
        box.remove();
        active = null;
        if (!disposed && !v.error) {
          try { v.currentTime = 0; } catch (_) { free(entry); cache = null; }
        } else { free(entry); cache = null; }
        if (error) reject(error);
        else resolve();
      }
      function draw() {
        if (finished) return;
        const t = v.currentTime;
        if (t > lastTime) { lastProgress = performance.now(); lastTime = t; }
        else if (performance.now() - lastProgress > 1200) return finish();
        // Ampliar só na chegada da bandeira mantém os dois rostos no quadro.
        const p = clamp((t - 1.16) / .54);
        const zoom = 1 + (scale - 1) * p * p * (3 - 2*p);
        const fade = Math.min(clamp(t / .15), clamp((2.67 - t) / .26));
        v.style.opacity = entry.mp4 ? String(fade) : '1';
        v.style.transform = 'translate(-50%,-50%) scale(' + zoom + ')';
        box.style.backgroundColor = 'rgba(17,10,34,' + (scale > 1.025 ? fade*clamp((t-.12)/.24)*clamp((2.10-t)/.18) : 0) + ')';
        riftFrame?.(t);
        if (t >= 1.80) applyOnce();
        raf = requestAnimationFrame(draw);
      }
      function start(silent = muted) {
        if (finished) return;
        const current = ++token;
        v.defaultMuted = silent;
        v.muted = silent;
        function blocked(e) {
          if (finished || current !== token) return;
          if (!silent && e?.name === 'NotAllowedError') return start(true);
          finish();
        }
        try { v.play().catch(blocked); } catch (e) { blocked(e); }
      }
      function playing() {
        if (finished || started) return;
        started = true;
        clearTimeout(watchdog);
        watchdog = setTimeout(finish, 4800);
        lastProgress = performance.now();
        draw();
      }
      fit();
      window.addEventListener('resize', fit, opt);
      document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); }, opt);
      REDUCE.addEventListener?.('change', () => { if (REDUCE.matches) finish(); }, opt);
      v.addEventListener('playing', playing, opt);
      v.addEventListener('ended', finish, opt);
      watchdog = setTimeout(finish, 1800);
      start();
      return promise;
    }
    return {
      prepare, play,
      get busy(){return !!active;},
      setMuted(flag) {
        muted = !!flag;
        if (active) active.entry.video.muted = muted;
      },
      destroy() {
        disposed = true;
        active?.finish();
        free(cache); cache = null;
      }
    };
  };
  window.D4CTransition = { create };
})();
