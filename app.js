(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const phaseEl = $("phase"), repsEl = $("reps"), elapsedEl = $("elapsed");
  const intervalEl = $("interval"), intervalValue = $("intervalValue");
  const startBtn = $("start"), resetBtn = $("reset"), statusEl = $("status");
  let running = false, phase = 0, reps = 0, elapsed = 0, interval = 1;
  let timer = null, startedAt = 0, audio = null, wakeLock = null;

  function formatTime(seconds) {
    const s = Math.floor(seconds);
    return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  }
  function render() {
    repsEl.textContent = reps;
    elapsedEl.textContent = formatTime(elapsed);
    phaseEl.className = "phase " + (phase === 1 ? "down" : phase === 2 ? "up" : "ready");
    phaseEl.textContent = phase === 1 ? "🔽 BAJA" : phase === 2 ? "🔼 SUBE" : "PREPARADO";
    $("tempo").textContent = interval.toLocaleString("es-ES", {minimumFractionDigits:1, maximumFractionDigits:1}) + " + " +
      interval.toLocaleString("es-ES", {minimumFractionDigits:1, maximumFractionDigits:1}) + " S";
  }
  function beep() {
    if ($("sound").checked) {
      try {
        audio = audio || new (window.AudioContext || window.webkitAudioContext)();
        if (audio.state === "suspended") audio.resume();
        const osc = audio.createOscillator(), gain = audio.createGain();
        osc.type = "sine";
        osc.frequency.value = phase === 1 ? 660 : 880;
        gain.gain.setValueAtTime(0.0001, audio.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.17, audio.currentTime + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.16);
        osc.connect(gain); gain.connect(audio.destination);
        osc.start(); osc.stop(audio.currentTime + 0.17);
      } catch (_) { statusEl.textContent = "EL SONIDO NO ESTÁ DISPONIBLE. COMPRUEBA EL MODO SILENCIO Y EL VOLUMEN."; }
    }
    if ($("vibration").checked && navigator.vibrate) navigator.vibrate(45);
  }
  function step() {
    if (phase === 1) phase = 2;
    else { phase = 1; reps += 1; }
    beep(); render();
  }
  function updateClock() {
    if (!running) return;
    elapsed = (Date.now() - startedAt) / 1000;
    elapsedEl.textContent = formatTime(elapsed);
  }
  async function requestWakeLock() {
    try {
      if ("wakeLock" in navigator) wakeLock = await navigator.wakeLock.request("screen");
    } catch (_) {}
  }
  async function releaseWakeLock() {
    try { if (wakeLock) await wakeLock.release(); } catch (_) {}
    wakeLock = null;
  }
  let phaseStartedAt = 0;
  function start() {
    if (running) {
      running = false; clearInterval(timer); timer = null;
      elapsed = (Date.now() - startedAt) / 1000;
      startBtn.textContent = "▶ CONTINUAR";
      statusEl.textContent = "PAUSADO. CUANDO QUIERAS, CONTINÚA.";
      releaseWakeLock(); render(); return;
    }
    interval = Number(intervalEl.value);
    if (phase === 0) { phase = 1; beep(); }
    running = true;
    startedAt = Date.now() - elapsed * 1000;
    phaseStartedAt = Date.now();
    startBtn.textContent = "Ⅱ PAUSAR";
    statusEl.textContent = "EN MARCHA. SIGUE LOS PITIDOS: BAJA, SUBE.";
    requestWakeLock();
    timer = setInterval(() => {
      updateClock();
      const now = Date.now();
      while (now - phaseStartedAt >= interval * 1000) {
        phaseStartedAt += interval * 1000;
        step();
      }
    }, 25);
  }
  startBtn.addEventListener("click", start);
  resetBtn.addEventListener("click", () => {
    running = false; clearInterval(timer); timer = null;
    phase = 0; reps = 0; elapsed = 0; stepCount = 0;
    startBtn.textContent = "▶ EMPEZAR";
    statusEl.textContent = "LISTO. PULSA EMPEZAR CUANDO ESTÉS PREPARADO.";
    releaseWakeLock(); render();
  });
  intervalEl.addEventListener("input", () => {
    intervalValue.textContent = Number(intervalEl.value).toLocaleString("es-ES", {minimumFractionDigits:1}) + " s";
    if (!running) interval = Number(intervalEl.value);
    render();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && running) requestWakeLock();
  });
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }
  intervalValue.textContent = "1,0 s";
  render();
})();