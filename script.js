// ===== helpers & elements =====
const $ = q => document.querySelector(q);

const light     = $('#light');
const pip       = $('#pip');
const swatchBar = $('#swatchBar');

const camBtn    = $('#camBtn');
const camWin    = $('#camWin');
const fsBtn     = $('#fsBtn');

const gradShift = $('#gradShift');   // Gradient: coverage (amount)
const whiteSide = $('#whiteSide');
const blackSide = $('#blackSide');
const flipBtn   = $('#flipBtn');

// Only the three mode tabs (Color / Gradient / Softbox)
const tabs = [...document.querySelectorAll('.modeTabs .tab')];

// ===== presets =====
const presets = {
  // Color tab – 5 solid colors
  color: ['#FF0000', '#FF930F', '#4776E6', '#F936FC', '#FF0F7B'],

  // Gradient tab – 4 two-tone families (we use `left` as the colored side)
  gradient: [
  { left: '#FF930F', right: '#FF95B5' },
  { left: '#FF0F7B', right: '#F89B29' },
  { left: '#F936FC', right: '#3700DB' },
  { left: '#4A6CF7', right: '#C56CF0' },  // Blue–Purple Nebula
  { left: '#FF7E5F', right: '#FEB47B' },  // Sunset Peach
  { left: '#FF5EDF', right: '#04C8DE' },  // Magenta Dream
  { left: '#43C6AC', right: '#F8FFAE' },  // Aqua Fresh
  { left: '#FAD961', right: '#F76B1C' },  // Golden Hour Glow
]
,

  // Softbox tab – 3 flattering screen-softbox whites
  softbox: [
    { id: 'neutral', center: '#F8FAFB', edge: '#E7EDF3' }, // daylight-ish
    { id: 'warm',    center: '#FFF7F2', edge: '#F0E0D6' }, // cozy evening
    { id: 'cool',    center: '#F3F8FF', edge: '#DCE7F7' }  // calm blue bias
  ]
};

// ===== state =====
let mode = 'color';
let gradIdx = 0;
let softboxIdx = 0;
let stream = null;

let bright = 100;     // 0..150
let sat    = 100;     // 0..100

let activeColor = presets.color[0];

// Gradient coverage (amount of color on one side)
let coverage  = 40;       // 0..100 (% of width)
let gradOther = '#FFFFFF';// other side (white/black)
let flip      = false;    // false=color on RIGHT, true=LEFT

// ===== renderers =====
function render() {
  const b = bright / 100;
  const s = sat    / 100;
  let bg = '';

  if (mode === 'color') {
    bg = activeColor;

  } else if (mode === 'gradient') {
    const mainColor  = presets.gradient[gradIdx].left;
    const otherColor = gradOther;

    const amt  = Math.max(0, Math.min(100, coverage));
    const soft = 6; // seam softness in %

    if (amt <= 0) {
      bg = otherColor;
    } else if (amt >= 100) {
      bg = mainColor;
    } else {
      if (flip) {
        // COLOR ON LEFT — fill from 0..amt with a soft seam
        const end = amt;
        const e1  = Math.max(0,  end - soft);
        const e2  = Math.min(100, end + soft);

        bg = `linear-gradient(90deg,
          ${mainColor} 0%,
          ${mainColor} ${e1}%,
          ${otherColor} ${e2}%,
          ${otherColor} 100%)`;
      } else {
        // COLOR ON RIGHT — fill from (100-amt)..100
        const start = 100 - amt;
        const s1    = Math.max(0,  start - soft);
        const s2    = Math.min(100, start + soft);

        bg = `linear-gradient(90deg,
          ${otherColor} 0%,
          ${otherColor} ${s1}%,
          ${mainColor}  ${s2}%,
          ${mainColor}  100%)`;
      }
    }

  } else {
    // Softbox – use selected preset center/edge
    const p = presets.softbox[softboxIdx] || presets.softbox[0];
    bg = `radial-gradient(circle at 50% 40%,
          ${p.center} 0%,
          rgba(255,255,255,0.98) 40%,
          ${p.edge} 100%)`;
  }

  light.style.background = bg;
  light.style.filter = `brightness(${b}) saturate(${s})`;
}

function renderSwatches() {
  swatchBar.innerHTML = '';

  if (mode === 'color') {
    presets.color.forEach((c) => {
      const d = document.createElement('div');
      d.className = 'swatch';
      d.style.background = c;
      if (c === activeColor) d.classList.add('active');
      d.onclick = () => {
        // reset brightness/saturation to defaults
        bright = 100;
        sat = 100;
        $('#bright').value = 100;
        $('#sat').value = 100;

        swatchBar.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
        d.classList.add('active');
        activeColor = c;
        render();
      };
      swatchBar.appendChild(d);
    });
  }

  if (mode === 'gradient') {
    presets.gradient.forEach((g, i) => {
      const d = document.createElement('div');
      d.className = 'grad';
      d.style.background = `linear-gradient(90deg, ${g.left}, ${g.right})`;
      if (i === gradIdx) d.classList.add('active');
      d.onclick = () => {
        // reset brightness/saturation/coverage to defaults
        bright = 100;
        sat = 100;
        coverage = 40;
        $('#bright').value = 100;
        $('#sat').value = 100;
        $('#gradShift').value = 40;

        swatchBar.querySelectorAll('.grad').forEach(s => s.classList.remove('active'));
        d.classList.add('active');
        gradIdx = i;
        render();
      };
      swatchBar.appendChild(d);
    });
  }

  if (mode === 'softbox') {
    presets.softbox.forEach((p, i) => {
      const d = document.createElement('div');
      d.className = 'soft';
      d.title = p.id;
      d.style.background = `radial-gradient(circle at 50% 50%, ${p.center} 0%, ${p.edge} 100%)`;
      if (i === softboxIdx) d.classList.add('active');
      d.onclick = () => {
        // reset controls for softbox
        bright = 100;
        sat = 100;
        $('#bright').value = 100;
        $('#sat').value = 100;

        swatchBar.querySelectorAll('.soft').forEach(s => s.classList.remove('active'));
        d.classList.add('active');
        softboxIdx = i;
        render();
      };
      swatchBar.appendChild(d);
    });
  }
}


function updateMode() {
  tabs.forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
  const gc = document.getElementById('gradControls');
  if (gc) gc.style.display = (mode === 'gradient') ? 'flex' : 'none';
  renderSwatches();
  render();
}

// ===== controls =====
document.getElementById('bright').addEventListener('input', e => { bright = +e.target.value; render(); });
document.getElementById('sat').addEventListener('input',    e => { sat    = +e.target.value; render(); });

// Gradient amount/coverage
gradShift.addEventListener('input', e => {
  coverage = Math.max(0, Math.min(100, +e.target.value));
  render();
});

// White/Black side (gradient)
whiteSide.addEventListener('click', () => {
  gradOther = '#FFFFFF';
  whiteSide.classList.add('active'); blackSide.classList.remove('active');
  render();
});
blackSide.addEventListener('click', () => {
  gradOther = '#000000';
  blackSide.classList.add('active'); whiteSide.classList.remove('active');
  render();
});

// Flip gradient side
flipBtn.addEventListener('click', () => { flip = !flip; render(); });

// Tabs
tabs.forEach(t => t.addEventListener('click', () => {
  mode = t.dataset.mode;
  updateMode();
}));

// ===== camera & drag =====
let drag = false, startX = 0, startY = 0, initX = 0, initY = 0;

camBtn.addEventListener('click', async () => {
  if (stream) {
    stream.getTracks().forEach(t => t.stop());
    stream = null;
    pip.srcObject = null;
    camWin.style.display = 'none';
    camBtn.classList.add('off');
    camBtn.textContent = 'Camera';
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
    pip.muted = true; pip.setAttribute('muted','');
    pip.playsInline = true; pip.setAttribute('playsinline','');
    pip.autoplay = true;
    pip.srcObject = stream;
    await pip.play();

    camWin.style.display = 'block';
    camBtn.classList.remove('off');
    camBtn.textContent = 'Stop';
  } catch (err) {
    console.error('Camera error:', err);
    alert('Open via http(s) (e.g., Live Server) and allow camera permissions.');
  }
});

camWin.addEventListener('mousedown', e => {
  drag = true; startX = e.clientX; startY = e.clientY;
  camWin.style.cursor = 'grabbing';
});
window.addEventListener('mousemove', e => {
  if (!drag) return;
  const nx = initX + e.clientX - startX;
  const ny = initY + e.clientY - startY;
  camWin.style.left = nx + 'px';
  camWin.style.top  = ny + 'px';
  camWin.style.transform = 'none';
});
window.addEventListener('mouseup', () => {
  if (!drag) return;
  drag = false;
  initX = parseInt(camWin.style.left) || 0;
  initY = parseInt(camWin.style.top)  || 0;
  camWin.style.cursor = 'grab';
});

// ===== fullscreen =====
fsBtn.addEventListener('click', () => {
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
});

// ===== init =====
updateMode();   // builds correct palette for current tab
render();       // paints the light
// --- Parallax tilt for 3D pop effect (subtle) ---
(() => {
  const el = document.querySelector('.light');
  if (!el) return;

  const maxTilt = 6; // degrees; keep subtle
  let raf = null;

  function handle(e){
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top  + rect.height / 2;
    const dx = (e.clientX - cx) / (rect.width / 2);
    const dy = (e.clientY - cy) / (rect.height / 2);
    const rx = (+dy * maxTilt).toFixed(2);  // rotateX (invert because screen coords)
    const ry = (-dx * maxTilt).toFixed(2);  // rotateY

    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(()=>{
      el.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) translateZ(0)`;
    });
  }

  function reset(){
    cancelAnimationFrame(raf);
    el.style.transform = 'rotateX(0deg) rotateY(0deg) translateZ(0)';
  }

  // Only tilt when pointer is over the light
  el.addEventListener('mousemove', handle);
  el.addEventListener('mouseleave', reset);
})();


