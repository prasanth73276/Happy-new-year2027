const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const COLORS = ['#ff6fa8', '#ffd27a', '#c58cff', '#7ee8ff', '#ffffff'];
const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];
let current = 's1', blown = false;

/* ===== Canvas: stars, confetti, fireworks ===== */
const canvas = $('fx'), ctx = canvas.getContext('2d');
let W, H, stars = [], parts = [];
function resize() {
  const d = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = W * d; canvas.height = H * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  stars = Array.from({ length: 90 }, () => ({ x: rand(0, W), y: rand(0, H), r: rand(.4, 1.6), p: rand(0, 6) }));
}
addEventListener('resize', resize);
resize();

// Burst of particles; confetti falls as little rectangles
function burst(x, y, n, confetti) {
  const color = pick();
  for (let i = 0; i < n; i++) {
    const a = rand(0, 6.28), s = rand(1, confetti ? 9 : 5);
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (confetti ? 4 : 0),
      g: confetti ? .14 : .04, life: rand(60, 110), c: confetti ? pick() : color, confetti });
  }
}

function draw(t) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  stars.forEach(s => {
    ctx.globalAlpha = .35 + .35 * Math.sin(t / 600 + s.p);
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
  });
  parts = parts.filter(p => p.life-- > 0);
  parts.forEach(p => {
    p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= .98; p.vy *= .98;
    ctx.globalAlpha = Math.min(1, p.life / 40);
    ctx.fillStyle = p.c;
    if (p.confetti) ctx.fillRect(p.x, p.y, 8, 4 + 4 * Math.abs(Math.sin(p.life / 6)));
    else { ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, 7); ctx.fill(); }
  });
  ctx.globalAlpha = 1;
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);

// Fireworks on screens 2 and 4
setInterval(() => {
  if ((current === 's2' || current === 's4') && !document.hidden)
    burst(rand(W * .1, W * .9), rand(H * .08, H * .5), 60);
}, 700);

/* ===== Floating hearts and rose petals ===== */
function floater(petal) {
  const el = document.createElement('span');
  if (petal) el.className = 'petal'; else el.textContent = '♥';
  el.style.left = rand(0, 100) + '%';
  el.style.fontSize = rand(14, 30) + 'px';
  el.style.animationDuration = rand(7, 12) + 's';
  el.addEventListener('animationend', () => el.remove());
  $('floaters').appendChild(el);
}
setInterval(() => {
  if (document.hidden) return;
  floater(false);
  if (current === 's4') { floater(true); floater(true); }
}, 900);

/* ===== Original music, generated in the browser ===== */
let audio, master, timer, step = 0, started = false, muted = false;
const CHORDS = [[262, 330, 392, 494], [220, 262, 330, 392], [175, 220, 262, 330], [196, 247, 294, 392]];
function note(freq, length, vol) {
  const o = audio.createOscillator(), g = audio.createGain(), now = audio.currentTime;
  o.type = 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(vol, now + .03);
  g.gain.exponentialRampToValueAtTime(.001, now + length);
  o.connect(g).connect(master);
  o.start(now); o.stop(now + length);
}
function tick() {
  const chord = CHORDS[Math.floor(step / 8) % 4];
  if (step % 8 === 0) note(chord[0] / 2, 3, .12);
  note(chord[[0, 1, 2, 3, 2, 1, 2, 1][step % 8]] * 2, 1.4, .09);
  step++;
}
// Your song: put an MP3 named song.mp3 in the same folder as index.html.
// If it is missing, the original generated music plays instead.
const song = new Audio('song.mp3');
song.loop = true;
let useSong = true, playing = false;

function playMusic() {
  started = playing = true;
  $('play').textContent = '⏸️';
  if (!useSong) return playSynth();
  song.play().catch(err => {
    if (!playing) return;                       // she pressed pause meanwhile
    if (err.name === 'NotSupportedError') {     // no song.mp3 found
      useSong = false;
      playSynth();
    } else {                                    // browser blocked it: retry on next tap
      started = playing = false;
      $('play').textContent = '▶️';
    }
  });
}
function playSynth() {
  if (!audio) {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    master = audio.createGain();
    master.connect(audio.destination);
  }
  audio.resume();
  if (!timer) timer = setInterval(tick, 380);
}
$('play').onclick = () => {
  if (!playing) return playMusic();
  playing = false;
  song.pause();
  clearInterval(timer); timer = null;
  $('play').textContent = '▶️';
};
$('mute').onclick = () => {
  muted = !muted;
  song.muted = muted;
  if (master) master.gain.value = muted ? 0 : 1;
  $('mute').textContent = muted ? '🔇' : '🔊';
};
// Start music on her first tap anywhere (except the music controls)
document.addEventListener('click', e => {
  if (!started && !e.target.closest('#controls')) playMusic();
});

/* ===== Cake and candles ===== */
let micStream, micContext;
function stopMic() {
  if (micStream) micStream.getTracks().forEach(t => t.stop());
  if (micContext) micContext.close();
  micStream = micContext = null;
  song.muted = muted;          // bring the song back after listening
}
function blowOut() {
  if (blown) return;
  blown = true;
  stopMic();
  $('cake').classList.add('out');
  document.querySelectorAll('.candle').forEach(c => {
    for (let i = 0; i < 4; i++) {
      const s = document.createElement('i');
      s.className = 'smoke';
      s.style.animationDelay = .3 + i * .35 + 's';
      c.appendChild(s);
    }
  });
  const box = $('cake').getBoundingClientRect();
  burst(box.left + box.width / 2, box.top + 50, 180, true);
  burst(box.left + box.width / 2, box.top + 50, 60);
  $('wish').textContent = 'Your wish has been sent to the stars! ✨💗';
  $('mic').classList.add('hidden');
  $('next1').classList.remove('hidden');
}
$('cake').onclick = blowOut;

// Optional: blow into the microphone (needs localhost or https)
$('mic').onclick = async () => {
  if (micStream) return;
  song.muted = true;           // so the song can't blow out the candles
  try {
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    if (blown) return stopMic();
    micContext = new (window.AudioContext || window.webkitAudioContext)();
    await micContext.resume();
    const analyser = micContext.createAnalyser();
    micContext.createMediaStreamSource(micStream).connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    let loud = 0;
    $('wish').textContent = 'Now blow gently… 🌬️';
    (function listen() {
      if (!micContext) return;
      analyser.getByteTimeDomainData(data);
      const level = Math.sqrt(data.reduce((s, v) => s + ((v - 128) / 128) ** 2, 0) / data.length);
      loud = level > .18 ? loud + 1 : 0;
      if (loud > 8) return blowOut();
      requestAnimationFrame(listen);
    })();
  } catch (err) {
    stopMic();
    $('wish').textContent = 'Mic not available. Just tap the cake 🕯️';
  }
};

/* ===== Heart blast ===== */
let heartTimer;
function blastHeart() {
  const heart = document.querySelector('.heart');
  const box = heart.getBoundingClientRect();
  const x = box.left + box.width / 2, y = box.top + box.height / 2;
  heart.classList.add('gone');
  burst(x, y, 90);
  for (let i = 0; i < 70; i++) {
    const h = document.createElement('span');
    h.className = 'mini';
    h.textContent = '♥';
    const angle = rand(0, 6.28), far = rand(60, Math.max(innerWidth, innerHeight) * .55);
    h.style.left = x + 'px';
    h.style.top = y + 'px';
    h.style.color = ['#ff6fa8', '#ff3d7f', '#ffb3d4', '#ffd27a'][i % 4];
    h.style.fontSize = rand(14, 38) + 'px';
    h.style.setProperty('--x', Math.cos(angle) * far + 'px');
    h.style.setProperty('--y', Math.sin(angle) * far + 'px');
    h.style.animationDuration = rand(1.6, 3) + 's';
    h.addEventListener('animationend', () => h.remove());
    document.body.appendChild(h);
  }
}

/* ===== Screen navigation ===== */
function show(id) {
  stopMic();
  document.querySelector('.screen.active').classList.remove('active');
  $(id).classList.add('active');
  $(id).scrollTop = 0;
  current = id;
  // big heart: beat for a moment on the last screen, then blast
  clearTimeout(heartTimer);
  document.querySelector('.heart').classList.remove('gone');
  if (id === 's4') heartTimer = setTimeout(blastHeart, 1800);
  if (id === 's1') { // reset the cake for a replay
    blown = false;
    $('cake').classList.remove('out');
    document.querySelectorAll('.smoke').forEach(s => s.remove());
    $('wish').textContent = 'Make a wish and tap the cake 🕯️';
    $('mic').classList.remove('hidden');
    $('next1').classList.add('hidden');
  }
}
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => show(b.dataset.go));