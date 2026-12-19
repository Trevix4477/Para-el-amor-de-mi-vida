const pantalla1 = document.getElementById('pantalla1');
const pantalla2 = document.getElementById('pantalla2');
const pantallaRazones = document.getElementById('pantallaRazones');

const btnEmpezar = document.getElementById('btnEmpezar');
const btnAudio = document.getElementById('btnAudio');
const btnZoomMas = document.getElementById('btnZoomMas');
const btnZoomMenos = document.getElementById('btnZoomMenos');
const btnResetVista = document.getElementById('btnResetVista');
const btnRazones = document.getElementById('btnRazones');
const btnRegresar = document.getElementById('btnRegresar');

const musica = document.getElementById('musicaFondo');
const corazonesRafaga = document.getElementById('corazonesRafaga');
const escena3d = document.getElementById('escena3d');
const camara3d = document.getElementById('camara3d');
const corazon3d = document.getElementById('corazon3d');
const items3d = Array.from(document.querySelectorAll('.item-3d'));

let enPantalla2 = false;
let rotY = 0;
let rotX = 12;
let velY = 0;
let velX = 0;
let zoom = 1;
let zoomObjetivo = 1;

let arrastrando = false;
let ultimoX = 0;
let ultimoY = 0;
let distanciaPinchInicial = null;
let zoomPinchInicial = 1;

// --- RÁFAGA CORTA DE CORAZONES AL ENTRAR ---
function lanzarRafagaCorazones() {
  if (!corazonesRafaga) return;
  let creados = 0;
  const total = 22;

  const timer = setInterval(() => {
    const el = document.createElement('span');
    el.className = 'corazon-rafaga';
    el.textContent = Math.random() > 0.3 ? '❤️' : '✨';
    el.style.left = Math.random() * 100 + 'vw';
    el.style.fontSize = (20 + Math.random() * 20) + 'px';
    el.style.animationDuration = (2.2 + Math.random() * 1.4) + 's';
    corazonesRafaga.appendChild(el);
    setTimeout(() => el.remove(), 3800);

    creados++;
    if (creados >= total) clearInterval(timer);
  }, 110);
}

// --- MÚSICA ---
function actualizarBotonAudio() {
  if (!btnAudio || !musica) return;
  btnAudio.textContent = musica.paused ? '▶ Música' : '⏸ Pausar';
}

btnAudio?.addEventListener('click', () => {
  if (!musica) return;
  if (musica.paused) {
    musica.play().catch(() => {});
  } else {
    musica.pause();
  }
  actualizarBotonAudio();
});

document.querySelectorAll('.track-btn').forEach((btnTrack) => {
  btnTrack.addEventListener('click', () => {
    document.querySelectorAll('.track-btn').forEach((b) => b.classList.remove('activa'));
    btnTrack.classList.add('activa');
    if (musica) {
      musica.src = btnTrack.dataset.src;
      musica.play().catch(() => {});
      actualizarBotonAudio();
    }
  });
});

// --- NAVEGACIÓN ---
btnEmpezar?.addEventListener('click', async () => {
  if (musica) {
    musica.volume = 0.65;
    musica.play().catch(() => {});
    actualizarBotonAudio();
  }

  document.body.classList.add('forzar-horizontal');
  try {
    if (screen.orientation?.lock) {
      await screen.orientation.lock('landscape');
    }
  } catch (_) {}

  pantalla1?.classList.add('salir');
  lanzarRafagaCorazones();

  setTimeout(() => {
    pantalla1?.classList.add('oculto');
    pantalla2?.classList.remove('oculto');
    enPantalla2 = true;
    configurarParticulas();
  }, 380);
});

btnRazones?.addEventListener('click', () => {
  pantallaRazones?.classList.remove('oculto');
});

btnRegresar?.addEventListener('click', () => {
  pantallaRazones?.classList.add('oculto');
});

// --- ZOOM Y CONTROLES ---
btnZoomMas?.addEventListener('click', () => {
  zoomObjetivo = Math.min(2.1, zoomObjetivo + 0.22);
});
btnZoomMenos?.addEventListener('click', () => {
  zoomObjetivo = Math.max(0.5, zoomObjetivo - 0.22);
});
btnResetVista?.addEventListener('click', () => {
  zoomObjetivo = 1;
  rotX = 12;
  velX = 0;
  velY = 0;
});

escena3d?.addEventListener('wheel', (e) => {
  e.preventDefault();
  zoomObjetivo = Math.max(0.5, Math.min(2.1, zoomObjetivo - e.deltaY * 0.0012));
}, { passive: false });

// --- ARRASTRAR + PELLIZCO TÁCTIL ---
escena3d?.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) return;
  arrastrando = true;
  ultimoX = e.clientX;
  ultimoY = e.clientY;
  velX = 0;
  velY = 0;
  escena3d.setPointerCapture(e.pointerId);
});

escena3d?.addEventListener('pointermove', (e) => {
  if (!arrastrando) return;
  const dx = e.clientX - ultimoX;
  const dy = e.clientY - ultimoY;
  ultimoX = e.clientX;
  ultimoY = e.clientY;

  velY = dx * 0.5;
  velX = -dy * 0.25;
  rotY += velY;
  rotX = Math.max(-32, Math.min(32, rotX + velX));
});

const pararArrastre = () => { arrastrando = false; };
escena3d?.addEventListener('pointerup', pararArrastre);
escena3d?.addEventListener('pointercancel', pararArrastre);

escena3d?.addEventListener('touchstart', (e) => {
  if (e.touches.length === 2) {
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    distanciaPinchInicial = Math.hypot(dx, dy);
    zoomPinchInicial = zoomObjetivo;
  }
}, { passive: true });

escena3d?.addEventListener('touchmove', (e) => {
  if (e.touches.length === 2 && distanciaPinchInicial) {
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const dist = Math.hypot(dx, dy);
    zoomObjetivo = Math.max(0.5, Math.min(2.1, zoomPinchInicial * (dist / distanciaPinchInicial)));
  }
}, { passive: true });

escena3d?.addEventListener('touchend', () => {
  distanciaPinchInicial = null;
});

// --- ÓRBITA 3D ALREDEDOR DEL CORAZÓN ---
function actualizarEscena3D() {
  if (enPantalla2) {
    if (!arrastrando) {
      rotY += 0.32 + velY;
      rotX = Math.max(-32, Math.min(32, rotX + velX));
      velX *= 0.92;
      velY *= 0.92;
    }

    zoom += (zoomObjetivo - zoom) * 0.12;

    if (camara3d) {
      camara3d.style.transform = `scale(${zoom.toFixed(3)}) rotateX(${rotX.toFixed(1)}deg)`;
    }
    if (corazon3d) {
      corazon3d.style.transform = `translate3d(0,0,0) rotateY(${rotY.toFixed(1)}deg) scale(1.35)`;
    }

    items3d.forEach((el) => {
      const anguloBase = Number(el.dataset.angulo || 0);
      const radio = Number(el.dataset.radio || 320);
      const y = Number(el.dataset.y || 0);
      const rad = ((anguloBase + rotY) * Math.PI) / 180;

      const x = Math.sin(rad) * radio;
      const z = Math.cos(rad) * radio;
      const factor = (z + radio) / (radio * 2);
      const escala = 0.72 + factor * 0.48;
      const opacidad = 0.42 + factor * 0.58;

      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y}px, ${z.toFixed(1)}px) scale(${escala.toFixed(2)})`;
      el.style.opacity = opacidad.toFixed(2);
      el.style.zIndex = Math.round(z + radio + 10);
    });
  }
  requestAnimationFrame(actualizarEscena3D);
}
requestAnimationFrame(actualizarEscena3D);

// --- CANVAS DE PARTÍCULAS CON FÍSICA ---
const canvas = document.getElementById('particulasCanvas');
const ctx = canvas?.getContext('2d');
let particulas = [];
let puntero = { x: -9999, y: -9999, activo: false };
let w = 0;
let h = 0;

function configurarParticulas() {
  if (!canvas || !ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  w = window.innerWidth;
  h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const count = enPantalla2 ? 150 : 95;
  particulas = Array.from({ length: count }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    vx: (Math.random() - 0.5) * 0.8,
    vy: (Math.random() - 0.5) * 0.8,
    r: 1.2 + Math.random() * 2.8,
    masa: 0.7 + Math.random() * 1.4
  }));
}

window.addEventListener('pointermove', (e) => {
  puntero.x = e.clientX;
  puntero.y = e.clientY;
  puntero.activo = true;
}, { passive: true });

window.addEventListener('resize', configurarParticulas);
configurarParticulas();

function animarParticulas() {
  if (!ctx) return;

  const fondo = ctx.createRadialGradient(w * 0.5, h * 0.5, 30, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
  if (enPantalla2) {
    fondo.addColorStop(0, '#5a091b');
    fondo.addColorStop(0.5, '#24050d');
    fondo.addColorStop(1, '#090104');
  } else {
    fondo.addColorStop(0, '#1f1242');
    fondo.addColorStop(0.6, '#0b0a1c');
    fondo.addColorStop(1, '#04040b');
  }
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;

  for (const p of particulas) {
    // Física orbital suave hacia el centro en pantalla 2
    const dxC = cx - p.x;
    const dyC = cy - p.y;
    const distC = Math.hypot(dxC, dyC) || 1;
    const fuerzaCentro = enPantalla2 ? 0.00045 : 0.0001;
    p.vx += dxC * fuerzaCentro;
    p.vy += dyC * fuerzaCentro;

    // Repulsión al pasar el dedo
    if (puntero.activo) {
      const dxM = p.x - puntero.x;
      const dyM = p.y - puntero.y;
      const distM = Math.hypot(dxM, dyM);
      if (distM < 110 && distM > 1) {
        const empujon = (110 - distM) / 110 * 0.35 / p.masa;
        p.vx += (dxM / distM) * empujon;
        p.vy += (dyM / distM) * empujon;
      }
    }

    p.vx *= 0.985;
    p.vy *= 0.985;
    p.x += p.vx;
    p.y += p.vy;

    if (p.x < 0) p.x = w;
    if (p.x > w) p.x = 0;
    if (p.y < 0) p.y = h;
    if (p.y > h) p.y = 0;

    ctx.beginPath();
    ctx.fillStyle = enPantalla2
      ? (distC < 190 ? 'rgba(255, 165, 185, 0.9)' : 'rgba(255, 70, 110, 0.72)')
      : 'rgba(210, 195, 255, 0.78)';
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  requestAnimationFrame(animarParticulas);
}
requestAnimationFrame(animarParticulas);
