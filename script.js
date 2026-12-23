(() => {
  // ===== DOM References =====
  const stages = {
    intro: document.getElementById("stageIntro"),
    birthday: document.getElementById("stageBirthday"),
    letter: document.getElementById("stageLetter"),
    accepted: document.getElementById("stageAccepted"),
  };

  const redGiftBtn = document.getElementById("redGiftBtn");
  const secondGiftWrap = document.getElementById("secondGiftWrap");
  const secondGiftBtn = document.getElementById("secondGiftBtn");
  const popAgainBtn = document.getElementById("popAgainBtn");
  const hbTitle = document.getElementById("hbTitle");

  const popperLeft = document.getElementById("popperLeft");
  const popperRight = document.getElementById("popperRight");
  const balloonsContainer = document.getElementById("balloonsContainer");
  const floatingLayer = document.getElementById("floatingLayer");

  const acceptBtn = document.getElementById("acceptBtn");
  const rejectBtn = document.getElementById("rejectBtn");
  const rejectPlaceholder = document.getElementById("rejectPlaceholder");
  const dodgeMsg = document.getElementById("dodgeMsg");
  const backToBirthdayBtn = document.getElementById("backToBirthdayBtn");
  const celebrateMoreBtn = document.getElementById("celebrateMoreBtn");
  const rereadLetterBtn = document.getElementById("rereadLetterBtn");

  const soundToggle = document.getElementById("soundToggle");
  const soundIcon = document.getElementById("soundIcon");
  const replayBtn = document.getElementById("replayBtn");

  const canvas = document.getElementById("confettiCanvas");
  const ctx = canvas.getContext("2d");

  let soundEnabled = true;
  let audioCtx = null;
  let dodgeCount = 0;
  let lastDodgeTime = 0;
  let lastRejectPos = { left: 0, top: 0 };
  let isRejectEscaping = false;
  let particles = [];
  let rafId = null;

  const dodgeMessages = [
    "Oops! Too slow, Komal 🤭",
    "Hey, that button is shy! 🙈",
    "Wrong choice, Komal! 💗",
    "Nice try! Try the Accept one instead ✨",
    "You really can't catch me! 😜",
    "Reject is on vacation today! 🌸",
    "Come on, you know you want to say Yes 🥺",
    "Still running away! 🏃‍♀️💨",
  ];

  function getViewportSize() {
    const vv = window.visualViewport;
    return {
      width: vv ? vv.width : window.innerWidth,
      height: vv ? vv.height : window.innerHeight,
    };
  }

  // ===== Canvas Sizing =====
  function resizeCanvas() {
    const { width, height } = getViewportSize();
    // Use dpr 1 on mobile so full-screen confetti stays silky smooth
    const dpr = width < 640 ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener("resize", () => {
    resizeCanvas();
    if (isRejectEscaping) {
      keepRejectInBounds();
    }
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", () => {
      resizeCanvas();
      if (isRejectEscaping) {
        keepRejectInBounds();
      }
    });
  }

  // ===== Ambient Floating Baby Pink Hearts & Petals =====
  function seedFloatingDecor() {
    const symbols = ["♡", "♥", "✦", "❀", "✿", "·"];
    const colors = ["#ff8fb1", "#ff5c8a", "#ffb3cb", "#fff", "#f4b942"];
    const count = window.innerWidth < 640 ? 10 : 18;

    floatingLayer.innerHTML = "";
    for (let i = 0; i < count; i++) {
      const el = document.createElement("span");
      el.className = "float-item";
      el.textContent = symbols[i % symbols.length];
      el.style.left = `${Math.random() * 100}%`;
      el.style.fontSize = `${12 + Math.random() * 16}px`;
      el.style.color = colors[i % colors.length];
      el.style.animationDuration = `${9 + Math.random() * 11}s`;
      el.style.animationDelay = `${Math.random() * 10}s`;
      floatingLayer.appendChild(el);
    }
  }
  seedFloatingDecor();

  // ===== Web Audio Celebratory Sounds (Zero External Assets) =====
  function ensureAudio() {
    if (!soundEnabled) return null;
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playPartyPopSound() {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;

    // Crisp pop noise burst
    const bufferSize = ac.sampleRate * 0.14;
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.2);
    }
    const noise = ac.createBufferSource();
    noise.buffer = buffer;

    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.12);

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    noise.connect(filter).connect(gain).connect(ac.destination);
    noise.start(now);

    // Sparkling birthday chime arpeggio
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ac.createOscillator();
      const noteGain = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + 0.08 + idx * 0.075);
      noteGain.gain.setValueAtTime(0.001, now + 0.08 + idx * 0.075);
      noteGain.gain.linearRampToValueAtTime(0.11, now + 0.11 + idx * 0.075);
      noteGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55 + idx * 0.075);
      osc.connect(noteGain).connect(ac.destination);
      osc.start(now + 0.08 + idx * 0.075);
      osc.stop(now + 0.6 + idx * 0.075);
    });
  }

  function playSparkleChime() {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const notes = [659.25, 783.99, 987.77, 1318.51];
    notes.forEach((freq, i) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      g.gain.setValueAtTime(0.001, now + i * 0.06);
      g.gain.linearRampToValueAtTime(0.09, now + i * 0.06 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.5);
      osc.connect(g).connect(ac.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.55);
    });
  }

  function playBoopSound() {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.09);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  soundToggle.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundIcon.textContent = soundEnabled ? "🔊" : "🔇";
  });

  // ===== Confetti & Heart Burst Engine =====
  const confettiPalette = [
    "#ff4d7d",
    "#ff8fb1",
    "#ffd166",
    "#ffffff",
    "#ff2a5f",
    "#c77dff",
    "#ffc2d8",
    "#f4b942",
  ];

  function createConfettiBurst({ x, y, count = 80, spread = Math.PI * 0.75, baseAngle = -Math.PI / 2, power = 13, heartRatio = 0.2 }) {
    const maxParticles = window.innerWidth < 640 ? 110 : 280;
    const allowed = Math.max(0, maxParticles - particles.length);
    const spawnCount = Math.min(count, allowed);

    for (let i = 0; i < spawnCount; i++) {
      const angle = baseAngle + (Math.random() - 0.5) * spread;
      const speed = power * (0.45 + Math.random() * 0.85);
      const isHeart = Math.random() < heartRatio;
      const isRibbon = !isHeart && Math.random() < 0.35;

      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - Math.random() * 2.5,
        size: isHeart ? 10 + Math.random() * 8 : isRibbon ? 14 + Math.random() * 8 : 6 + Math.random() * 6,
        width: isRibbon ? 4 + Math.random() * 2 : 6 + Math.random() * 5,
        color: confettiPalette[Math.floor(Math.random() * confettiPalette.length)],
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.26,
        tilt: Math.random() * Math.PI,
        tiltSpeed: 0.08 + Math.random() * 0.14,
        gravity: isHeart ? 0.15 : 0.24 + Math.random() * 0.08,
        drag: 0.985,
        life: 1,
        decay: 0.0045 + Math.random() * 0.0045,
        shape: isHeart ? "heart" : isRibbon ? "ribbon" : "rect",
      });
    }

    if (!rafId) {
      rafId = requestAnimationFrame(updateConfetti);
    }
  }

  function drawHeart(x, y, size, color, rotation, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    const s = size * 0.5;
    ctx.moveTo(0, s * 0.6);
    ctx.bezierCurveTo(-s, -s * 0.2, -s * 0.9, -s * 1.1, 0, -s * 0.35);
    ctx.bezierCurveTo(s * 0.9, -s * 1.1, s, -s * 0.2, 0, s * 0.6);
    ctx.fill();
    ctx.restore();
  }

  function updateConfetti() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.rotSpeed;
      p.tilt += p.tiltSpeed;
      p.life -= p.decay;

      if (p.life <= 0 || p.y > window.innerHeight + 60) {
        particles.splice(i, 1);
        continue;
      }

      const alpha = Math.max(0, Math.min(1, p.life * 1.3));
      if (p.shape === "heart") {
        drawHeart(p.x, p.y, p.size, p.color, p.rotation, alpha);
      } else {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(1, Math.cos(p.tilt));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.width / 2, -p.size / 2, p.width, p.size);
        ctx.restore();
      }
    }

    if (particles.length > 0) {
      rafId = requestAnimationFrame(updateConfetti);
    } else {
      rafId = null;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  function firePartyPoppers() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const isMobile = w < 640;
    const sideCount = isMobile ? 38 : 95;
    const centerCount = isMobile ? 32 : 85;
    const coneOffset = isMobile ? 32 : 56;

    popperLeft.classList.add("pop-show");
    popperRight.classList.add("pop-show");
    popperLeft.classList.remove("pop-recoil");
    popperRight.classList.remove("pop-recoil");

    playPartyPopSound();

    // First wave from bottom-left & bottom-right popper cones
    createConfettiBurst({
      x: coneOffset,
      y: h - coneOffset,
      count: sideCount,
      baseAngle: -Math.PI * 0.3,
      spread: Math.PI * 0.42,
      power: isMobile ? 13 : Math.min(20, 12 + w * 0.008),
      heartRatio: 0.24,
    });
    createConfettiBurst({
      x: w - coneOffset,
      y: h - coneOffset,
      count: sideCount,
      baseAngle: -Math.PI * 0.7,
      spread: Math.PI * 0.42,
      power: isMobile ? 13 : Math.min(20, 12 + w * 0.008),
      heartRatio: 0.24,
    });

    // Subtle recoil animation on cones
    setTimeout(() => {
      popperLeft.classList.add("pop-recoil");
      popperRight.classList.add("pop-recoil");
    }, 120);

    // Center shower right on the face of the website
    setTimeout(() => {
      popperLeft.classList.remove("pop-recoil");
      popperRight.classList.remove("pop-recoil");
      createConfettiBurst({
        x: w / 2,
        y: h * 0.28,
        count: centerCount,
        baseAngle: -Math.PI / 2,
        spread: Math.PI * 1.4,
        power: isMobile ? 10 : 12,
        heartRatio: 0.3,
      });
    }, 280);

    // Hide popper cones gracefully after burst
    setTimeout(() => {
      popperLeft.classList.remove("pop-show", "pop-recoil");
      popperRight.classList.remove("pop-show", "pop-recoil");
    }, 2400);
  }

  function launchBalloons() {
    const colors = [
      "linear-gradient(145deg, #ffb3cb, #ff5c8a)",
      "linear-gradient(145deg, #ffe5ec, #ff8fb1)",
      "linear-gradient(145deg, #fff0b8, #f4b942)",
      "linear-gradient(145deg, #e5c6ff, #c77dff)",
      "linear-gradient(145deg, #ff9ab8, #e62e5c)",
    ];
    const balloonCount = window.innerWidth < 640 ? 7 : 12;
    for (let i = 0; i < balloonCount; i++) {
      const b = document.createElement("div");
      b.className = "balloon";
      b.style.left = `${4 + Math.random() * 90}%`;
      b.style.background = colors[i % colors.length];
      b.style.animationDuration = `${6.5 + Math.random() * 4.5}s`;
      b.style.animationDelay = `${Math.random() * 1.8}s`;
      b.style.transform = `scale(${0.75 + Math.random() * 0.45})`;
      balloonsContainer.appendChild(b);
      setTimeout(() => b.remove(), 13000);
    }
  }

  function animateBirthdayTitle() {
    hbTitle.innerHTML = "";
    const lines = ["Happy", "Birthday", "Komal!"];

    lines.forEach((word, lineIdx) => {
      const lineSpan = document.createElement("span");
      lineSpan.className = lineIdx === 2 ? "hb-line hb-line-3" : lineIdx === 1 ? "hb-line hb-line-2" : "hb-line";
      lineSpan.textContent = word;
      hbTitle.appendChild(lineSpan);
    });
  }

  // ===== Stage Transitions =====
  function showStage(name) {
    Object.entries(stages).forEach(([key, el]) => {
      el.classList.toggle("stage-active", key === name);
    });
    if (name !== "letter") {
      resetRejectButton();
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ===== Stage 1 -> Stage 2: Open Red Gift Box =====
  redGiftBtn.addEventListener("click", () => {
    if (redGiftBtn.classList.contains("opening")) return;
    redGiftBtn.classList.add("opening");
    replayBtn.classList.remove("hidden");

    const rect = redGiftBtn.getBoundingClientRect();
    createConfettiBurst({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      count: 65,
      baseAngle: -Math.PI / 2,
      spread: Math.PI * 1.2,
      power: 13,
      heartRatio: 0.3,
    });

    setTimeout(() => {
      showStage("birthday");
      animateBirthdayTitle();
      firePartyPoppers();
      launchBalloons();

      setTimeout(() => {
        secondGiftWrap.classList.add("reveal");
      }, 650);
    }, 520);
  });

  popAgainBtn.addEventListener("click", () => {
    firePartyPoppers();
    launchBalloons();
  });

  // ===== Stage 2 -> Stage 3: Open Second Gift Box =====
  secondGiftBtn.addEventListener("click", () => {
    if (secondGiftBtn.classList.contains("opening")) return;
    secondGiftBtn.classList.add("opening");
    playSparkleChime();

    const rect = secondGiftBtn.getBoundingClientRect();
    createConfettiBurst({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      count: 55,
      baseAngle: -Math.PI / 2,
      spread: Math.PI * 1.4,
      power: 10,
      heartRatio: 0.65,
    });

    setTimeout(() => {
      showStage("letter");
      secondGiftBtn.classList.remove("opening");
    }, 480);
  });

  // ===== Stage 3: Runaway Reject Button (Accept stays rock-solid!) =====
  function rectsOverlap(a, b, margin = 18) {
    return !(
      a.right + margin < b.left ||
      a.left - margin > b.right ||
      a.bottom + margin < b.top ||
      a.top - margin > b.bottom
    );
  }

  function keepRejectInBounds() {
    const padX = 14;
    const padTop = 68;
    const padBottom = 22;
    const { width, height } = getViewportSize();
    const btnRect = rejectBtn.getBoundingClientRect();
    const maxLeft = Math.max(padX, width - btnRect.width - padX);
    const maxTop = Math.max(padTop, height - btnRect.height - padBottom);
    const clampedLeft = Math.min(maxLeft, Math.max(padX, lastRejectPos.left));
    const clampedTop = Math.min(maxTop, Math.max(padTop, lastRejectPos.top));
    lastRejectPos = { left: clampedLeft, top: clampedTop };
    rejectBtn.style.transform = `translate3d(${Math.round(clampedLeft)}px, ${Math.round(clampedTop)}px, 0)`;
  }

  function moveRejectRandomly(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    // Prevent double-jump when touchstart + pointerdown both fire on mobile
    const now = Date.now();
    if (now - lastDodgeTime < 140) return;
    lastDodgeTime = now;

    const currentRect = rejectBtn.getBoundingClientRect();
    const acceptRect = acceptBtn.getBoundingClientRect();
    const { width, height } = getViewportSize();
    const padX = 14;
    const padTop = 68;
    const padBottom = 22;
    const btnW = currentRect.width || 126;
    const btnH = currentRect.height || 46;

    const maxLeft = Math.max(padX, width - btnW - padX);
    const maxTop = Math.max(padTop, height - btnH - padBottom);

    if (!isRejectEscaping) {
      isRejectEscaping = true;
      lastRejectPos = { left: currentRect.left, top: currentRect.top };
      // Reparent to body so ancestor transforms/animations never clip fixed positioning
      document.body.appendChild(rejectBtn);
      rejectBtn.classList.add("is-running");
      rejectBtn.style.transform = `translate3d(${Math.round(currentRect.left)}px, ${Math.round(currentRect.top)}px, 0)`;
      // Force reflow so the first jump animates smoothly from its starting spot
      void rejectBtn.offsetWidth;
    }

    let nextLeft = padX;
    let nextTop = padTop;
    let tries = 0;

    do {
      nextLeft = padX + Math.random() * Math.max(1, maxLeft - padX);
      nextTop = padTop + Math.random() * Math.max(1, maxTop - padTop);
      tries++;

      const candidate = {
        left: nextLeft,
        top: nextTop,
        right: nextLeft + btnW,
        bottom: nextTop + btnH,
      };
      const distFromOld = Math.hypot(nextLeft - lastRejectPos.left, nextTop - lastRejectPos.top);
      const minJump = width < 520 ? 75 : 95;

      if (!rectsOverlap(candidate, acceptRect, 20) && distFromOld > minJump) {
        break;
      }
    } while (tries < 40);

    lastRejectPos = { left: Math.round(nextLeft), top: Math.round(nextTop) };
    const tilt = (Math.random() - 0.5) * 14;
    rejectBtn.style.transform = `translate3d(${lastRejectPos.left}px, ${lastRejectPos.top}px, 0) rotate(${tilt.toFixed(1)}deg)`;

    dodgeCount++;
    dodgeMsg.textContent = dodgeMessages[(dodgeCount - 1) % dodgeMessages.length];
    playBoopSound();
  }

  function resetRejectButton() {
    isRejectEscaping = false;
    dodgeCount = 0;
    dodgeMsg.textContent = "";
    rejectBtn.classList.remove("is-running");
    rejectBtn.style.left = "";
    rejectBtn.style.top = "";
    rejectBtn.style.transform = "";
    if (rejectBtn.parentElement !== rejectPlaceholder) {
      rejectPlaceholder.appendChild(rejectBtn);
    }
  }

  // Trigger runaway on hover, touch, pointerdown, and click so it continuously escapes
  rejectBtn.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") moveRejectRandomly(e);
  });
  rejectBtn.addEventListener("pointerdown", moveRejectRandomly);
  rejectBtn.addEventListener("click", moveRejectRandomly);
  rejectBtn.addEventListener("touchstart", moveRejectRandomly, { passive: false });

  // ===== Stage 3 -> Stage 4: Accept Button (Stationary!) =====
  acceptBtn.addEventListener("click", () => {
    showStage("accepted");
    firePartyPoppers();
    playSparkleChime();
    createConfettiBurst({
      x: window.innerWidth / 2,
      y: window.innerHeight * 0.45,
      count: 110,
      baseAngle: -Math.PI / 2,
      spread: Math.PI * 1.8,
      power: 14,
      heartRatio: 0.72,
    });
  });

  backToBirthdayBtn.addEventListener("click", () => {
    showStage("birthday");
    secondGiftWrap.classList.add("reveal");
  });

  celebrateMoreBtn.addEventListener("click", () => {
    firePartyPoppers();
    createConfettiBurst({
      x: window.innerWidth / 2,
      y: window.innerHeight * 0.42,
      count: 90,
      baseAngle: -Math.PI / 2,
      spread: Math.PI * 1.7,
      power: 13,
      heartRatio: 0.8,
    });
  });

  rereadLetterBtn.addEventListener("click", () => {
    showStage("letter");
  });

  // ===== Replay From Beginning =====
  replayBtn.addEventListener("click", () => {
    redGiftBtn.classList.remove("opening");
    secondGiftBtn.classList.remove("opening");
    secondGiftWrap.classList.remove("reveal");
    balloonsContainer.innerHTML = "";
    replayBtn.classList.add("hidden");
    showStage("intro");
  });
})();
