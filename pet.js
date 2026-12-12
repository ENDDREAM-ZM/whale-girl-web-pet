(function () {
  'use strict';
  if (window.__EDP_PET__) return;
  window.__EDP_PET__ = true;

  var HOST = /(^|\.)enddream\.cv$/i;
  if (!HOST.test(location.hostname)) return;

  var self = document.currentScript;
  var BASE = new URL('.', (self && self.src) || location.href).href;
  var LS = 'edp-whale-v4';
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  var LINES = [
    '今天也要好好干活呀～',
    '我是鲸鱼娘，住在你的网页里。',
    '点我一下我就动给你看。',
    '这只鲸鱼不会喷水，只会冒泡泡。',
    '写代码累了吧？摸摸头。',
    '我在这里帮你看着页面。',
    '拖我去别的地方也行哦。',
    '右键可以换表情、换动作。',
    '鱼尾摇摇，心情好好。',
    '你的网页，我承包了。',
    'DeepSeek 在海里也是会思考的。',
    '嗯…今天的字写得很好看。',
    '别一直盯着我，会害羞的。',
    '需要我陪你一会吗？',
    '桌面有点凉，借你的网页待一下。'
  ];

  var state = { x: null, y: null, h: 92, hidden: false, sleeping: false };
  try { Object.assign(state, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) {}
  var save = function () {
    try { localStorage.setItem(LS, JSON.stringify({ x: state.x, y: state.y, h: state.h, hidden: state.hidden })); } catch (e) {}
  };

  var app = null, model = null, core = null, manifest = null, contentBox = null;
  var rig = { face: null, props: [], weight: new Map() };
  var ui = {};
  var lastAct = Date.now();
  var timers = [];

  var CSS = [
    '.edp-root{position:fixed;z-index:2147483000;left:0;top:0;pointer-events:none;will-change:transform;filter:drop-shadow(0 10px 24px rgba(0,0,0,.28));}',
    '.edp-root canvas{display:block;pointer-events:auto;touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;}',
    '.edp-root canvas.edp-drag{cursor:grabbing;}',
    '.edp-bubble{position:absolute;left:50%;bottom:calc(100% + 8px);transform:translate(calc(-50% + var(--bx,0px)),6px);width:max-content;max-width:min(200px,64vw);padding:6px 10px;border-radius:11px;background:rgba(255,255,255,.96);color:#1b2130;font:11.5px/1.45 -apple-system,BlinkMacSystemFont,"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif;box-shadow:0 8px 20px rgba(20,30,60,.18);opacity:0;transition:opacity .18s ease,transform .18s ease;pointer-events:none;white-space:normal;word-break:break-word;}',
    '.edp-bubble::after{content:"";position:absolute;left:50%;top:100%;margin-left:-6px;border:6px solid transparent;border-top-color:rgba(255,255,255,.96);}',
    '.edp-bubble.on{opacity:1;transform:translate(calc(-50% + var(--bx,0px)),0);}',
    '.edp-menu{position:fixed;z-index:2147483001;width:236px;max-height:min(70vh,420px);overflow:auto;padding:10px;border-radius:16px;background:rgba(22,26,38,.96);color:#eef3ff;font:12.5px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif;box-shadow:0 18px 46px rgba(0,0,0,.42);border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(10px);display:none;}',
    '.edp-menu.on{display:block;}',
    '.edp-t{font-size:11px;letter-spacing:.4px;color:rgba(226,236,255,.55);margin:8px 2px 5px;}',
    '.edp-t:first-child{margin-top:0;}',
    '.edp-chips{display:flex;flex-wrap:wrap;gap:5px;}',
    '.edp-chip{padding:3px 8px;border-radius:9px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.1);cursor:pointer;user-select:none;}',
    '.edp-chip:hover{background:rgba(120,170,255,.24);}',
    '.edp-chip.on{background:rgba(96,160,255,.42);border-color:rgba(150,200,255,.6);}',
    '.edp-row{display:flex;gap:6px;align-items:center;}',
    '.edp-btn{flex:1;padding:6px 8px;border-radius:10px;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.12);cursor:pointer;user-select:none;text-align:center;}',
    '.edp-btn:hover{background:rgba(120,170,255,.26);}',
    '.edp-launcher{position:fixed;z-index:2147483000;width:40px;height:40px;border-radius:50%;display:none;place-items:center;cursor:pointer;font-size:19px;background:rgba(24,30,46,.92);box-shadow:0 8px 22px rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.16);}',
    '.edp-launcher.on{display:grid;}',
    '.edp-about{position:fixed;z-index:2147483001;inset:auto 8vw 12vh 8vw;max-width:380px;margin:0 auto;padding:16px 18px;border-radius:16px;background:rgba(22,26,38,.97);color:#e7eeff;font:12.5px/1.7 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.5);display:none;}',
    '.edp-about.on{display:block;}',
    '.edp-about b{color:#9dc6ff;}',
    '.edp-about .x{float:right;cursor:pointer;opacity:.6;padding:0 4px;}',
    '@media (prefers-reduced-motion:reduce){.edp-bubble{transition:none;}}'
  ].join('\n');

  function el(tag, cls, html) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (html != null) d.innerHTML = html;
    return d;
  }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = res; s.onerror = function () { rej(new Error('load fail ' + src)); };
      document.head.appendChild(s);
    });
  }

  function injectStyle() {
    var s = document.createElement('style');
    s.id = 'edp-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  async function loadRuntime() {
    if (!window.Live2DCubismCore) await loadScript(BASE + 'vendor/live2dcubismcore.min.js');
    if (!window.PIXI) await loadScript(BASE + 'vendor/pixi.min.js');
    if (!window.PIXI || !window.PIXI.live2d) await loadScript(BASE + 'vendor/cubism4.min.js');
  }

  function measure() {
    try {
      var core = model.internalModel.coreModel;
      var ci = core._model && core._model.canvasinfo;
      var unitW = ci && ci.PixelsPerUnit ? ci.CanvasWidth / ci.PixelsPerUnit : 1;
      var unitH = ci && ci.PixelsPerUnit ? ci.CanvasHeight / ci.PixelsPerUnit : 1;
      var n = core.getDrawableCount ? core.getDrawableCount() : 0;
      var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
      for (var i = 0; i < n; i++) {
        var op = core.getDrawableOpacity ? core.getDrawableOpacity(i) : 1;
        if (op < 0.02) continue;
        var v = core.getDrawableVertices(i);
        if (!v || !v.length) continue;
        for (var j = 0; j < v.length; j += 2) {
          var x = v[j], y = v[j + 1];
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
      if (maxX > minX && maxY > minY) {
        var pad = 0.05;
        return {
          x0: clamp(minX / unitW + 0.5 - pad, 0, 1),
          x1: clamp(maxX / unitW + 0.5 + pad, 0, 1),
          y0: clamp(0.5 - maxY / unitH - pad, 0, 1),
          y1: clamp(0.5 - minY / unitH + pad, 0, 1)
        };
      }
    } catch (e) {}
    return { x0: 0, y0: 0, x1: 1, y1: 1 };
  }

  function layout() {
    if (!model || !app) return;
    var im = model.internalModel;
    var baseW = im.width || im.originalWidth || 1;
    var baseH = im.height || im.originalHeight || 1;
    var b = contentBox || { x0: 0, y0: 0, x1: 1, y1: 1 };
    var cw = (b.x1 - b.x0) * baseW;
    var ch = (b.y1 - b.y0) * baseH;
    var target = clamp(state.h, 80, 520);
    var scale = target / ch;
    var maxW = Math.max(120, innerWidth * 0.34);
    if (cw * scale > maxW) scale = maxW / cw;
    var w = Math.max(40, Math.round(cw * scale));
    var h = Math.max(40, Math.round(ch * scale));
    model.anchor.set(0, 0);
    model.scale.set(scale);
    model.position.set(
      Math.round(-b.x0 * baseW * scale),
      Math.round(-b.y0 * baseH * scale)
    );
    app.renderer.resize(w, h);
    ui.stage.style.width = w + 'px';
    ui.stage.style.height = h + 'px';
    ui.root.style.width = w + 'px';
    ui.root.style.height = h + 'px';
    clampPos();
  }

  function clampPos() {
    var w = ui.root.offsetWidth || 10, h = ui.root.offsetHeight || 10;
    var maxX = Math.max(0, innerWidth - w), maxY = Math.max(0, innerHeight - h);
    if (state.x == null || state.y == null) {
      state.x = 12;
      state.y = maxY - 150;
    }
    state.x = clamp(state.x, -w * 0.15, maxX + w * 0.15);
    state.y = clamp(state.y, 0, maxY);
    ui.root.style.transform = 'translate3d(' + Math.round(state.x) + 'px,' + Math.round(state.y) + 'px,0)';
    if (ui.launcher) {
      ui.launcher.style.left = Math.round(clamp(state.x, 0, innerWidth - 40)) + 'px';
      ui.launcher.style.top = Math.round(clamp(state.y, 0, innerHeight - 40)) + 'px';
    }
  }

  function setExpression(name, weightTarget) {
    var e = manifest.expressions[name];
    if (!e) return;
    rig.props = rig.props.filter(function (n) { return n !== name; });
    rig.face = name;
    rig.weight.set(name, rig.weight.get(name) || 0);
    rig.mood = name;
  }

  function toggleProp(name) {
    var i = rig.props.indexOf(name);
    if (i >= 0) { rig.props.splice(i, 1); rig.weight.delete(name); }
    else { rig.props.push(name); rig.weight.set(name, 0); }
    return i < 0;
  }

  function applyRig() {
    if (!core) return;
    var now = performance.now();
    var dt = Math.min(64, now - (applyRig._t || now)) / 1000;
    applyRig._t = now;
    var targets = new Map();
    if (rig.face) targets.set(rig.face, 1);
    rig.props.forEach(function (n) { targets.set(n, 1); });
    rig.weight.forEach(function (w, n) {
      var t = targets.get(n) || 0;
      var nw = w + (t - w) * clamp(dt * (t > w ? 7 : 11), 0, 1);
      if (t === 0 && nw < 0.02) rig.weight.delete(n);
      else rig.weight.set(n, nw);
    });
    targets.forEach(function (_, n) { if (!rig.weight.has(n)) rig.weight.set(n, 0); });
    var delta = new Map();
    var claimed = new Set();
    var order = [];
    if (rig.face) order.push(rig.face);
    rig.props.forEach(function (n) { order.push(n); });
    order.forEach(function (name) {
      var w = rig.weight.get(name) || 0;
      if (w <= 0.001) return;
      var e = manifest.expressions[name];
      if (!e) return;
      (e.params || []).forEach(function (p) {
        if (claimed.has(p.id)) return;
        claimed.add(p.id);
        delta.set(p.id, (delta.get(p.id) || 0) + p.value * w);
      });
    });
    delta.forEach(function (v, id) {
      try { core.addParameterValueById(id, v); } catch (e) {}
    });
  }

  function playMotion(key) {
    if (!model) return;
    var m = manifest.motions[key];
    if (!m) return;
    try {
      model.motion(m.group, 0, m.loop ? PIXI.live2d.MotionPriority.IDLE : PIXI.live2d.MotionPriority.NORMAL);
    } catch (e) {}
  }

  function bubble(text, ms) {
    if (!ui.bubble) return;
    ui.bubble.textContent = text;
    ui.bubble.classList.add('on');
    requestAnimationFrame(function () {
      var b = ui.bubble.getBoundingClientRect();
      var dx = 0;
      if (b.left < 8) dx = 8 - b.left;
      else if (b.right > innerWidth - 8) dx = innerWidth - 8 - b.right;
      ui.bubble.style.setProperty('--bx', Math.round(dx) + 'px');
    });
    clearTimeout(bubble._t);
    bubble._t = setTimeout(function () { ui.bubble.classList.remove('on'); }, ms || 3200);
  }

  function say() { bubble(LINES[Math.floor(Math.random() * LINES.length)]); }

  function sleep() {
    if (state.sleeping) return;
    state.sleeping = true;
    setExpression('闭眼口水');
    bubble('zZ', 60000);
  }

  function wake() {
    if (!state.sleeping) return;
    state.sleeping = false;
    rig.face = rig.mood || null;
    ui.bubble && ui.bubble.classList.remove('on');
  }

  function react() {
    lastAct = Date.now();
    wake();
    var moods = ['开心兴奋', '星星眼', '爱心眼', '脸红', '调皮', '喵喵手~喵~动画'];
    var acts = ['aidale', 'selfie', 'ketchup', 'openLid', 'bubble', 'splash'];
    if (Math.random() < 0.7) setExpression(moods[Math.floor(Math.random() * moods.length)]);
    playMotion(acts[Math.floor(Math.random() * acts.length)]);
    say();
    setTimeout(function () {
      if (!state.sleeping && rig.face === rig.mood) setExpression('开心兴奋');
      setTimeout(function () { rig.face = null; }, 6000);
    }, 2600);
  }

  function hide(on) {
    state.hidden = !!on;
    ui.root.style.display = on ? 'none' : 'block';
    if (ui.launcher) ui.launcher.classList.toggle('on', on);
    save();
  }

  function openMenu(x, y) {
    ui.menu.classList.add('on');
    var mw = ui.menu.offsetWidth, mh = ui.menu.offsetHeight;
    ui.menu.style.left = clamp(x, 6, innerWidth - mw - 6) + 'px';
    ui.menu.style.top = clamp(y, 6, innerHeight - mh - 6) + 'px';
  }

  function closeMenu() { ui.menu.classList.remove('on'); }

  function buildMenu() {
    var menu = el('div', 'edp-menu');
    function sec(title) { menu.appendChild(el('div', 'edp-t', title)); }
    function chips(items, onClick) {
      var box = el('div', 'edp-chips');
      items.forEach(function (it) {
        var c = el('div', 'edp-chip', it.label);
        c.dataset.key = it.key;
        c.onclick = function (ev) { ev.stopPropagation(); onClick(it.key, c); };
        box.appendChild(c);
      });
      menu.appendChild(box);
      return box;
    }

    sec('表情');
    var faces = ['开心兴奋', '星星眼', '爱心眼', '脸红', '调皮', '生气', '悲伤', '哭', '晕晕', '得意', '吐舌', '闭眼口水', '无语'].filter(function (n) { return manifest.expressions[n]; });
    chipBoxFace = chips(faces.map(function (n) { return { key: n, label: n }; }), function (k, c) {
      setExpression(k);
      Array.prototype.forEach.call(chipBoxFace.children, function (x) { x.classList.remove('on'); });
      c.classList.add('on');
    });

    sec('装饰道具');
    chipBoxProp = chips(['墨镜', '圆眼镜', '方眼镜', '椭圆眼镜', '头箍', '单边马尾', '蝴蝶结贴纸', '猫猫贴纸', '兔兔贴纸', '双手比耶', '鲸鱼', '鲸鱼放桌上', '蛋包饭', '画笔', '橡皮', '手机换色', '深色桌布', '魔爪'].filter(function (n) { return manifest.expressions[n]; }).map(function (n) { return { key: n, label: n }; }), function (k, c) {
      var on = toggleProp(k);
      c.classList.toggle('on', on);
    });

    sec('动作');
    chips(['aidale', 'selfie', 'ketchup', 'openLid', 'bubble', 'splash'].map(function (k) {
      return { key: k, label: manifest.motions[k] ? manifest.motions[k].label : k };
    }), function (k) { playMotion(k); closeMenu(); });

    sec('大小');
    var row = el('div', 'edp-row');
    var minus = el('div', 'edp-btn', '小一点');
    var plus = el('div', 'edp-btn', '大一点');
    minus.onclick = function (e) { e.stopPropagation(); state.h = clamp(state.h * 0.88, 80, 520); layout(); save(); };
    plus.onclick = function (e) { e.stopPropagation(); state.h = clamp(state.h * 1.12, 80, 520); layout(); save(); };
    row.appendChild(minus); row.appendChild(plus);
    menu.appendChild(row);

    sec('其它');
    var row2 = el('div', 'edp-row');
    var talk = el('div', 'edp-btn', '说句话');
    var sleepBtn = el('div', 'edp-btn', '睡觉');
    var hideBtn = el('div', 'edp-btn', '收起');
    talk.onclick = function (e) { e.stopPropagation(); say(); };
    sleepBtn.onclick = function (e) { e.stopPropagation(); sleep(); closeMenu(); };
    hideBtn.onclick = function (e) { e.stopPropagation(); hide(true); closeMenu(); };
    row2.appendChild(talk); row2.appendChild(sleepBtn); row2.appendChild(hideBtn);
    menu.appendChild(row2);

    var row3 = el('div', 'edp-row');
    var about = el('div', 'edp-btn', '关于 / 署名');
    about.onclick = function (e) { e.stopPropagation(); ui.about.classList.add('on'); closeMenu(); };
    row3.appendChild(about);
    menu.appendChild(row3);

    menu.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    document.body.appendChild(menu);
    ui.menu = menu;
  }

  var chipBoxFace = null, chipBoxProp = null;

  function buildAbout() {
    var box = el('div', 'edp-about');
    box.innerHTML =
      '<span class="x">×</span>' +
      '<div><b>鲸鱼娘桌宠</b> · Live2D</div>' +
      '<div style="margin-top:6px;opacity:.85">角色形象：上善无形「溟月」／ZipZipPipe 女仆鲸鱼娘</div>' +
      '<div style="opacity:.85">Live2D 模型：氵六青（B站 UID 11272072）</div>' +
      '<div style="margin-top:6px;opacity:.7">美术素材 CC BY-NC-SA 4.0（非商业）· 运行时 Live2D Cubism SDK</div>' +
      '<div style="opacity:.7">案例参考：github.com/Andersen216/dsh-whale-girl-live2d</div>';
    box.querySelector('.x').onclick = function () { box.classList.remove('on'); };
    box.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    document.body.appendChild(box);
    ui.about = box;
  }

  var drag = null;

  function onPointerDown(ev) {
    if (!model || state.hidden) return;
    if (ui.menu && ui.menu.classList.contains('on')) closeMenu();
    if (ev.button !== undefined && ev.button > 0) return;
    ev.preventDefault();
    ev.stopPropagation();
    lastAct = Date.now();
    wake();
    try { app.view.setPointerCapture(ev.pointerId); } catch (e) {}
    app.view.classList.add('edp-drag');
    drag = { id: ev.pointerId, sx: ev.clientX, sy: ev.clientY, ox: state.x, oy: state.y, moved: false };
  }

  function onPointerMove(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    var dx = ev.clientX - drag.sx, dy = ev.clientY - drag.sy;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    if (drag.moved) {
      ev.preventDefault();
      state.x = drag.ox + dx;
      state.y = drag.oy + dy;
      clampPos();
    }
  }

  function onPointerUp(ev) {
    if (!drag || (ev && ev.pointerId !== drag.id)) return;
    var moved = drag.moved;
    drag = null;
    app.view.classList.remove('edp-drag');
    try { app.view.releasePointerCapture(ev.pointerId); } catch (e) {}
    if (moved) { clampPos(); save(); }
    else { react(); }
  }

  function onContextMenu(ev) {
    if (state.hidden) return;
    ev.preventDefault();
    ev.stopPropagation();
    lastAct = Date.now();
    openMenu(ev.clientX, ev.clientY);
  }

  async function start() {
    injectStyle();
    manifest = await fetch(BASE + 'model/manifest.json', { cache: 'force-cache' }).then(function (r) { return r.json(); });
    await loadRuntime();

    var root = el('div', 'edp-root');
    var bubbleEl = el('div', 'edp-bubble');
    var stage = el('div', 'edp-stage');
    stage.style.cssText = 'position:relative;line-height:0;pointer-events:none;';
    root.appendChild(bubbleEl);
    root.appendChild(stage);
    document.body.appendChild(root);

    ui.root = root; ui.stage = stage; ui.bubble = bubbleEl;

    app = new PIXI.Application({
      width: 8, height: 8,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      preserveDrawingBuffer: true,
      resolution: Math.min(window.devicePixelRatio || 1, 1.5),
      powerPreference: 'low-power'
    });
    app.ticker.maxFPS = 30;
    stage.appendChild(app.view);

    var Live2DModel = PIXI.live2d.Live2DModel;
    Live2DModel.registerTicker(PIXI.Ticker);
    model = await Live2DModel.from(BASE + 'model/c_0120.model3.json', {
      autoInteract: false,
      autoUpdate: true,
      idleMotionGroup: 'idle'
    });
    model.eventMode = 'none';
    app.stage.addChild(model);
    core = model.internalModel.coreModel;
    model.internalModel.on('beforeModelUpdate', applyRig);
    try { model.internalModel.eyeBlink = undefined; } catch (e) {}

    app.ticker.add(function () {
      if (!model) return;
      var im = model.internalModel;
      var px = (pointerX - (state.x + im.width * 0.5)) / Math.max(200, innerWidth);
      var py = (pointerY - (state.y + im.height * 0.5)) / Math.max(200, innerHeight);
      try { model.focus(clamp(px, -1, 1) * 4, clamp(py, -1, 1) * 4); } catch (e) {}
    });

    contentBox = measure();
    layout();
    hide(state.hidden);

    buildMenu();
    buildAbout();

    var launcher = el('div', 'edp-launcher', '🐋');
    launcher.title = '叫回鲸鱼娘';
    launcher.onclick = function () { hide(false); bubble('我回来啦～'); };
    document.body.appendChild(launcher);
    ui.launcher = launcher;

    app.view.addEventListener('pointerdown', onPointerDown);
    app.view.addEventListener('pointermove', onPointerMove);
    app.view.addEventListener('pointerup', onPointerUp);
    app.view.addEventListener('pointercancel', onPointerUp);
    app.view.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('pointerdown', function (e) {
      if (ui.menu.classList.contains('on') && !ui.menu.contains(e.target)) closeMenu();
    }, true);
    window.addEventListener('resize', clampPos);
    document.addEventListener('visibilitychange', function () {
      if (!app) return;
      if (document.hidden) app.ticker.stop(); else app.ticker.start();
    });

    setTimeout(say, 900);
    timers.push(setInterval(function () {
      if (state.sleeping || state.hidden) return;
      if (Date.now() - lastAct > 170000) { sleep(); return; }
      if (Date.now() - lastAct > 26000 && Math.random() < 0.5) {
        var idleMoods = ['星星眼', '脸红', '调皮', '开心兴奋'];
        if (!rig.face && Math.random() < 0.4) {
          setExpression(idleMoods[Math.floor(Math.random() * idleMoods.length)]);
          setTimeout(function () { rig.face = null; }, 5000);
        }
      }
    }, 9000));
  }

  var pointerX = innerWidth / 2, pointerY = innerHeight / 2;
  window.addEventListener('pointermove', function (e) { pointerX = e.clientX; pointerY = e.clientY; }, { passive: true });

  function boot() {
    start().catch(function (e) { console.warn('[鲸鱼娘] 启动失败', e); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
