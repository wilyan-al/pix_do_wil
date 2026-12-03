document.addEventListener("DOMContentLoaded", () => {
  // ==========================================
  // 1. CONFETE EM CANVAS
  // ==========================================
  const canvas = document.getElementById("confetti-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  let particles = [];

  function resizeCanvas() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function launchConfetti(amount = 60) {
    if (!canvas || !ctx) return;
    const colors = ["#ff7300", "#ffcc33", "#22c55e", "#38bdf8", "#ffffff"];
    for (let i = 0; i < amount; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: -10 - Math.random() * 80,
        size: Math.random() * 6 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        speedY: Math.random() * 3 + 2,
        speedX: (Math.random() - 0.5) * 3,
        rotation: Math.random() * 360,
        spin: (Math.random() - 0.5) * 8
      });
    }
  }

  function animateConfetti() {
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles = particles.filter((p) => p.y < canvas.height + 20);

    for (const p of particles) {
      p.y += p.speedY;
      p.x += p.speedX;
      p.rotation += p.spin;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    }
    requestAnimationFrame(animateConfetti);
  }

  if (canvas && ctx) {
    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();
    animateConfetti();
    launchConfetti(55);
  }

  // ==========================================
  // 2. CONTAGEM REGRESSIVA (05/12/2026)
  // ==========================================
  const birthdayDate = new Date(2026, 11, 5, 0, 0, 0).getTime();

  const daysEl = document.getElementById("days");
  const hoursEl = document.getElementById("hours");
  const minutesEl = document.getElementById("minutes");
  const secondsEl = document.getElementById("seconds");
  const countdownEl = document.getElementById("countdown");

  function updateCountdown() {
    const now = Date.now();
    const distance = birthdayDate - now;

    if (distance <= 0) {
      if (countdownEl) {
        countdownEl.innerHTML = `
          <div class="time-box" style="grid-column: span 4; padding: 14px;">
            <span style="font-size: 1.15rem;">🎉 É HOJE! PARABÉNS PRA MIM! 🎉</span>
            <small style="margin-top: 4px; display: block;">Já pode mandar o Pix de aniversário!</small>
          </div>
        `;
      }
      return;
    }

    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);

    if (daysEl) daysEl.textContent = String(days).padStart(2, "0");
    if (hoursEl) hoursEl.textContent = String(hours).padStart(2, "0");
    if (minutesEl) minutesEl.textContent = String(minutes).padStart(2, "0");
    if (secondsEl) secondsEl.textContent = String(seconds).padStart(2, "0");
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  // ==========================================
  // 3. COPIAR CHAVE PIX
  // ==========================================
  const copyBtn = document.getElementById("copy-btn");
  const copyIcon = document.getElementById("copy-icon");
  const copyText = document.getElementById("copy-text");
  const pixKeyEl = document.getElementById("pix-key");
  const toastMsg = document.getElementById("toast-msg");

  async function copyPixKey() {
    const pixKeyText = pixKeyEl ? pixKeyEl.textContent.trim() : "";
    if (!pixKeyText) return;

    try {
      await navigator.clipboard.writeText(pixKeyText);
    } catch {
      const tempInput = document.createElement("input");
      tempInput.value = pixKeyText;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand("copy");
      document.body.removeChild(tempInput);
    }

    if (copyBtn) {
      copyBtn.classList.add("copied");
      if (copyIcon) copyIcon.textContent = "✅";
      if (copyText) copyText.textContent = "Chave Copiada!";
    }
    if (toastMsg) toastMsg.classList.add("show");
    launchConfetti(90);

    setTimeout(() => {
      if (copyBtn) {
        copyBtn.classList.remove("copied");
        if (copyIcon) copyIcon.textContent = "📋";
        if (copyText) copyText.textContent = "Copiar Chave Pix";
      }
    }, 3500);
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", copyPixKey);
  }

  // ==========================================
  // 4. SIMULADOR DE CONSIDERAÇÃO
  // ==========================================
  const tierButtons = document.querySelectorAll(".tier-btn");
  const progressFill = document.getElementById("progress-fill");
  const tierTitle = document.getElementById("tier-title");
  const tierDesc = document.getElementById("tier-desc");

  tierButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      tierButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      if (progressFill) progressFill.style.width = `${btn.getAttribute("data-level")}%`;
      if (tierTitle) tierTitle.textContent = btn.getAttribute("data-title");
      if (tierDesc) tierDesc.textContent = btn.getAttribute("data-msg");
    });
  });

  // ==========================================
  // 5. BOTÃO FUJÃO
  // ==========================================
  const runawayBtn = document.getElementById("runaway-btn");
  const dodgePrompt = document.getElementById("dodge-prompt");
  let dodgeCount = 0;

  const funnyDodges = [
    "❌ Opa, errou o alvo!",
    "🏃‍♂️ Nem vem com essa!",
    "😅 Hoje esse botão tá de folga!",
    "🙈 Não consigo clicar nisso...",
    "💸 Tenta o botão laranja ali em cima!"
  ];

  function handleDodge(e) {
    if (!runawayBtn || dodgeCount >= 5) return;
    if (e && e.type === "touchstart") e.preventDefault();

    dodgeCount++;

    if (dodgeCount === 5) {
      runawayBtn.style.transform = "translate(0px, 0px)";
      runawayBtn.classList.add("surrendered");
      runawayBtn.textContent = "🤝 Tá bom, manda R$ 1,00 então!";
      if (dodgePrompt) dodgePrompt.textContent = "Cansei de fugir! Clica aí para copiar a chave:";
      runawayBtn.onclick = copyPixKey;
      return;
    }

    const randomX = Math.floor(Math.random() * 170) - 85;
    const randomY = Math.floor(Math.random() * 44) - 22;
    runawayBtn.style.transform = `translate(${randomX}px, ${randomY}px)`;
    runawayBtn.textContent = funnyDodges[dodgeCount - 1];
  }

  if (runawayBtn) {
    runawayBtn.addEventListener("mouseover", handleDodge);
    runawayBtn.addEventListener("touchstart", handleDodge, { passive: false });
  }

  // ==========================================
  // 6. COMPARTILHAR LINK
  // ==========================================
  const shareBtn = document.getElementById("share-btn");

  if (shareBtn) {
    shareBtn.addEventListener("click", async () => {
      const shareData = {
        title: "Operação Pix do Wil • 36 Anos",
        text: "Evite filas no shopping e erros de tamanho! Contribua na vaquinha oficial de aniversário (valor livre):",
        url: window.location.href
      };

      if (navigator.share) {
        try {
          await navigator.share(shareData);
        } catch {}
      } else {
        await navigator.clipboard.writeText(window.location.href);
        shareBtn.textContent = "✅ Link da página copiado!";
        setTimeout(() => {
          shareBtn.textContent = "📤 Compartilhar link nos grupos";
        }, 2500);
      }
    });
  }
});
