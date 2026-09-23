/* ============================================================
   MANGO SNAP — APP LOGIC
   No frameworks, no build step. Flow: landing -> choose frame
   -> camera (capture 4) -> auto "print" reveal -> pick up.
   ============================================================ */

(() => {
  const SHOT_COUNT = 4;
  const COUNT_FROM = 3;

  // ---------- frame styles ("Choose your frame") ----------
  // Frames with a custom `image` are real artwork (drawn as the full
  // background, photos placed on top at fixed slot positions).
  // Frames without one fall back to the programmatic drawing below.
  const FRAMES = [
    { id: 'classic', label: '01 — Classic', image: 'frame-classic.png', thumb: 'frame-classic-thumb.png', bgId: 'cream' },
    { id: 'ribbon',  label: '02 — Ribbon',  image: 'frame-ribbon.png',  thumb: 'frame-ribbon-thumb.png', bgId: 'star' },
    { id: 'girly',   label: '03 — Girly',   image: 'frame-girly.png',  thumb: 'frame-girly-thumb.png', bgId: 'matcha' },
    { id: 'film',    label: '04 — Film',    image: 'frame-film.png',   thumb: 'frame-film-thumb.png', bgId: 'black' },
  ];
  let frameIndex = 0;
  let selectedBg = 'cream';

  // CSS filter recipes (camera screen) — applied live to preview and
  // baked into each captured frame via canvas.
  const FILTERS = {
    original: 'none',
    bw: 'grayscale(1) contrast(1.05)',
    ricoh: 'contrast(1.1) saturate(1.3) sepia(0.18) hue-rotate(-8deg) brightness(1.03)',
  };
  let currentFilter = 'original';

  // ---------- element refs ----------
  const screens = {
    landing: document.getElementById('screen-landing'),
    frame: document.getElementById('screen-frame'),
    camera: document.getElementById('screen-camera'),
    print: document.getElementById('screen-print'),
    pickup: document.getElementById('screen-pickup'),
  };

  const btnStart = document.getElementById('btn-start');

  const framePreviewEl = document.getElementById('frame-preview');
  const btnFramePrev = document.getElementById('frame-prev');
  const btnFrameNext = document.getElementById('frame-next');
  const btnChooseFrame = document.getElementById('btn-choose-frame');
  const btnBackFrame = document.getElementById('btn-back-frame');

  const video = document.getElementById('video');
  const previewCanvas = document.getElementById('preview-canvas');
  const previewCtx = previewCanvas.getContext('2d');
  const placeholder = document.getElementById('camera-placeholder');
  const countdownEl = document.getElementById('countdown');
  const flashEl = document.getElementById('flash');
  const statusEl = document.getElementById('camera-status');
  const btnCapture = document.getElementById('btn-capture');
  const btnBack1 = document.getElementById('btn-back-1');
  const filterSwatches = document.getElementById('filter-swatches');
  const btnGlow = document.getElementById('btn-glow');
  const captureCanvas = document.getElementById('canvas-capture');

  const btnBackPrint = document.getElementById('btn-back-print');
  const printCountdownEl = document.getElementById('print-countdown');
  const slideCanvas = document.getElementById('canvas-slide');
  const btnPickup = document.getElementById('btn-pickup');

  const btnBackPickup = document.getElementById('btn-back-pickup');
  const finalCanvas = document.getElementById('canvas-final');
  const pickupSceneBg = document.getElementById('pickup-scene-bg');
  const bgPicker = document.getElementById('bg-picker');
  const btnDownload = document.getElementById('btn-download');
  const btnRetake = document.getElementById('btn-retake');

  const curtainEl = document.getElementById('curtain');

  let stream = null;
  let shots = [];

  // ---------- curtain transition ----------
  function playCurtainTransition(onCovered) {
    curtainEl.classList.add('curtain--active');
    setTimeout(() => {
      onCovered();
      requestAnimationFrame(() => {
        curtainEl.classList.add('curtain--open');
        setTimeout(() => {
          curtainEl.classList.remove('curtain--active', 'curtain--open');
        }, 380);
      });
    }, 340);
  }

  function showScreen(name) {
    Object.values(screens).forEach((s) => s.classList.remove('screen--active'));
    screens[name].classList.add('screen--active');
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // ============================================================
  // SCREEN 1 -> 2: landing -> choose your frame
  // ============================================================
  btnStart.addEventListener('click', () => {
    playCurtainTransition(() => {
      showScreen('frame');
      renderFramePreview();
    });
  });

  // ---------- feature photos board + lightbox ----------
  const featureBoard = document.getElementById('feature-board');
  const featureLightbox = document.getElementById('feature-lightbox');
  const featureLightboxClose = document.getElementById('feature-lightbox-close');
  if (featureBoard && featureLightbox) {
    featureBoard.addEventListener('click', () => {
      featureLightbox.classList.add('lightbox--open');
    });
    featureLightboxClose.addEventListener('click', () => {
      featureLightbox.classList.remove('lightbox--open');
    });
  }

  function renderFramePreview() {
    const f = FRAMES[frameIndex];

    if (f.thumb) {
      framePreviewEl.style.background = 'transparent';
      framePreviewEl.innerHTML = `<img src="${f.thumb}" alt="${f.label} frame preview" class="frame-carousel__card-img">`;
      return;
    }

    // fallback CSS mockup for frames without real artwork yet
    framePreviewEl.style.background = f.bg;
    const slotColor = f.mode === 'filmstamp' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';

    let decoration = '';
    if (f.mode === 'logo') {
      decoration = `<span class="frame-preview__badge" style="color:${f.caption}">Mango Snap</span>`;
    } else if (f.mode === 'ribbon') {
      decoration = `<span class="frame-preview__badge" style="font-size:1.1rem;">🎀</span>`;
    } else if (f.mode === 'hearts') {
      decoration = `<span class="frame-preview__badge" style="font-size:1rem;">💕 💕</span>`;
    } else if (f.mode === 'filmstamp') {
      decoration = `<span class="frame-preview__badge" style="color:#FF6A3D;font-family:var(--font-mono);font-size:0.7rem;">'26 08 17</span>`;
    } else if (f.mode === 'doodles') {
      decoration = `<span class="frame-preview__badge" style="font-size:1rem;">⭐ 💛 🍒</span>`;
    }

    framePreviewEl.innerHTML = `
      <div class="frame-preview">
        <div class="frame-preview__slot" style="background:${slotColor}"></div>
        <div class="frame-preview__slot" style="background:${slotColor}"></div>
        <div class="frame-preview__slot" style="background:${slotColor}"></div>
        ${decoration}
      </div>
    `;
  }

  btnFramePrev.addEventListener('click', () => {
    frameIndex = (frameIndex - 1 + FRAMES.length) % FRAMES.length;
    renderFramePreview();
  });
  btnFrameNext.addEventListener('click', () => {
    frameIndex = (frameIndex + 1) % FRAMES.length;
    renderFramePreview();
  });

  btnBackFrame.addEventListener('click', () => showScreen('landing'));

  // ============================================================
  // SCREEN 2 -> 3: choose frame -> camera
  // ============================================================
  btnChooseFrame.addEventListener('click', () => {
    playCurtainTransition(enterCamera);
  });

  let previewRAF = null;

  function startPreviewLoop() {
    function draw() {
      if (video.videoWidth && video.videoHeight) {
        if (previewCanvas.width !== video.videoWidth || previewCanvas.height !== video.videoHeight) {
          previewCanvas.width = video.videoWidth;
          previewCanvas.height = video.videoHeight;
        }
        // no manual flip here — the CSS transform on .preview-canvas
        // handles the mirror, so this stays a plain, direct draw with
        // zero chance of any native browser video UI leaking through
        // (a <canvas> has none to leak). The color filter is applied
        // via CSS below, not the Canvas2D filter API — that API has
        // little/no support on older iOS Safari, which is why filter
        // swatches looked like they did nothing on some phones.
        previewCtx.drawImage(video, 0, 0, previewCanvas.width, previewCanvas.height);
      }
      previewRAF = requestAnimationFrame(draw);
    }
    draw();
  }

  function stopPreviewLoop() {
    if (previewRAF) cancelAnimationFrame(previewRAF);
    previewRAF = null;
  }

  function enterCamera() {
    showScreen('camera');
    statusEl.textContent = 'Waiting for your camera…';

    // Explicitly request a stream shaped to match the device's own
    // orientation (portrait on a phone held normally, landscape on
    // desktop). Leaving this unconstrained lets some phones default
    // to a landscape sensor mode that then gets mismatched against
    // the portrait screen — that mismatch is what caused the
    // zoomed-in / distorted preview.
    const isPortrait = window.innerHeight > window.innerWidth;
    navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'user',
        width: { ideal: isPortrait ? 720 : 1280 },
        height: { ideal: isPortrait ? 1280 : 720 },
      },
      audio: false,
    }).then((s) => {
      stream = s;
      video.srcObject = stream;
      video.play().catch(() => {}); // ignore — autoplay may already be handling it
      placeholder.style.display = 'none';

      // the preview canvas gets real intrinsic width/height the
      // moment its .width/.height attributes are set in
      // startPreviewLoop() (below), so CSS width:100%;height:auto
      // sizes the box correctly on its own — no manual box sizing
      // needed, and nothing here can silently fail on any browser.
      video.addEventListener('loadedmetadata', () => {
        previewCanvas.style.filter = FILTERS[currentFilter];
        startPreviewLoop();
      }, { once: true });

      statusEl.textContent = 'Looking good. Whenever you\u2019re ready.';
      btnCapture.disabled = false;
    }).catch(() => {
      statusEl.textContent = 'Camera access was blocked. Allow it in your browser settings and reload.';
      btnCapture.disabled = true;
    });
  }

  function stopCamera() {
    stopPreviewLoop();
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    // reset the glow light so it doesn't carry over to the next session
    if (btnGlow) btnGlow.setAttribute('aria-pressed', 'false');
    const cameraPageEl = document.querySelector('.camera-page');
    const cameraBoxEl = document.querySelector('.camera-stage__box');
    if (cameraPageEl) cameraPageEl.classList.remove('camera-page--glow');
    if (cameraBoxEl) cameraBoxEl.classList.remove('camera-stage__box--glow');
  }

  btnBack1.addEventListener('click', () => {
    stopCamera();
    showScreen('landing');
  });

  if (filterSwatches) {
    filterSwatches.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-swatch');
      if (!btn) return;
      currentFilter = btn.dataset.filter;
      filterSwatches.querySelectorAll('.filter-swatch').forEach((el) => {
        el.classList.toggle('filter-swatch--selected', el === btn);
      });
      previewCanvas.style.filter = FILTERS[currentFilter];
    });
  }

  // ---------- screen-glow light toggle ----------
  if (btnGlow) {
    btnGlow.addEventListener('click', () => {
      const cameraPageEl = document.querySelector('.camera-page');
      const cameraBoxEl = document.querySelector('.camera-stage__box');
      const isOn = btnGlow.getAttribute('aria-pressed') === 'true';
      btnGlow.setAttribute('aria-pressed', String(!isOn));
      if (cameraPageEl) cameraPageEl.classList.toggle('camera-page--glow', !isOn);
      if (cameraBoxEl) cameraBoxEl.classList.toggle('camera-stage__box--glow', !isOn);
    });
  }

  // ---------- countdown + capture sequence ----------
  async function runCountdown() {
    for (let n = COUNT_FROM; n >= 1; n--) {
      countdownEl.textContent = n;
      countdownEl.classList.remove('countdown--show');
      void countdownEl.offsetWidth;
      countdownEl.classList.add('countdown--show');
      await wait(850);
    }
    countdownEl.textContent = '';
  }

  // manually bake a filter into pixel data — used for the actual
  // captured photo, since ctx.filter (used for the live preview via
  // CSS instead) isn't reliably supported for reading back pixel
  // data on older browsers, and CSS filters never affect a canvas's
  // real pixel data anyway (only how it's displayed).
  function applyManualFilter(ctx, w, h, filterKey) {
    if (filterKey === 'original') return;
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i], g = d[i + 1], b = d[i + 2];
      if (filterKey === 'bw') {
        const gray = 0.299 * r + 0.587 * g + 0.114 * b;
        const v = Math.min(255, Math.max(0, (gray - 128) * 1.05 + 128 * 1.03));
        r = g = b = v;
      } else if (filterKey === 'ricoh') {
        const tr = 0.393 * r + 0.769 * g + 0.189 * b;
        const tg = 0.349 * r + 0.686 * g + 0.168 * b;
        const tb = 0.272 * r + 0.534 * g + 0.131 * b;
        r = Math.min(255, (r * 0.82 + tr * 0.18) * 1.05);
        g = Math.min(255, (g * 0.82 + tg * 0.18) * 1.02);
        b = Math.min(255, (b * 0.82 + tb * 0.18) * 0.97);
      }
      d[i] = r; d[i + 1] = g; d[i + 2] = b;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  function snapFrame() {
    const w = video.videoWidth;
    const h = video.videoHeight;
    captureCanvas.width = w;
    captureCanvas.height = h;
    const ctx = captureCanvas.getContext('2d');
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, w, h);
    ctx.setTransform(1, 0, 0, 1, 0, 0); // reset before pixel-level filtering
    applyManualFilter(ctx, w, h, currentFilter);
    return captureCanvas.toDataURL('image/png');
  }

  function doFlash() {
    flashEl.classList.remove('flash--go');
    void flashEl.offsetWidth;
    flashEl.classList.add('flash--go');
  }

  btnCapture.addEventListener('click', async () => {
    btnCapture.disabled = true;
    shots = [];
    for (let i = 0; i < SHOT_COUNT; i++) {
      statusEl.textContent = `Shot ${i + 1} of ${SHOT_COUNT} — get ready…`;
      await runCountdown();
      doFlash();
      shots.push(snapFrame());
      statusEl.textContent = `Got it! (${i + 1}/${SHOT_COUNT})`;
      await wait(500);
    }
    stopCamera();
    playCurtainTransition(enterPrint);
  });

  // ============================================================
  // SCREEN 4: auto "printing" reveal
  // ============================================================
  async function enterPrint() {
    showScreen('print');
    btnPickup.disabled = true;
    slideCanvas.classList.remove('print-slot__strip--out');

    // simulated countdown text, matching the plaque's copy
    const ticks = ['in 3 2 1..', 'in 2 1..', 'in 1..', 'ready!'];
    for (const t of ticks) {
      printCountdownEl.textContent = t;
      await wait(500);
    }

    composeStrip(slideCanvas);
    await wait(150);
    slideCanvas.classList.add('print-slot__strip--out');
    await wait(1400);
    btnPickup.disabled = false;
  }

  btnBackPrint.addEventListener('click', () => showScreen('landing'));

  btnPickup.addEventListener('click', () => {
    playCurtainTransition(() => {
      showScreen('pickup');
      // default the background to whichever one matches the chosen
      // frame — the swatches below still let the person override it.
      setBackground(FRAMES[frameIndex].bgId || 'cream');
      composeStrip(finalCanvas);
    });
  });

  function setBackground(bgId) {
    selectedBg = bgId;
    if (bgPicker) {
      bgPicker.querySelectorAll('.bg-swatch').forEach((el) => {
        el.classList.toggle('bg-swatch--selected', el.dataset.bg === bgId);
      });
      const match = bgPicker.querySelector(`.bg-swatch[data-bg="${bgId}"]`);
      if (match && pickupSceneBg) pickupSceneBg.src = match.dataset.file;
    }
  }

  if (bgPicker) {
    bgPicker.addEventListener('click', (e) => {
      const btn = e.target.closest('.bg-swatch');
      if (!btn) return;
      setBackground(btn.dataset.bg);
    });
  }

  // ============================================================
  // SCREEN 5: pick up (final photostrip)
  // ============================================================
  btnBackPickup.addEventListener('click', () => showScreen('landing'));

  btnDownload.addEventListener('click', async () => {
    const filename = `mango-snap-${Date.now()}.png`;
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

    // iOS Safari (and some other mobile browsers) silently ignore the
    // standard <a download> trick for canvas-generated images. Try
    // the Web Share API first — it opens the native "Save Image" /
    // share sheet, which works reliably on iPhone. Desktop skips this
    // entirely so clicking Download always saves the file directly,
    // with no extra share-sheet detour, even on browsers where
    // navigator.canShare happens to exist.
    if (isTouchDevice && navigator.canShare) {
      try {
        const blob = await new Promise((resolve) => finalCanvas.toBlob(resolve, 'image/png'));
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'Mango Snap' });
          return;
        }
      } catch (err) {
        // user cancelled the share sheet, or share failed — fall through
        if (err && err.name === 'AbortError') return;
      }
    }

    // Direct download — the standard, reliable path for desktop, and
    // the fallback for mobile browsers without file-sharing support.
    const link = document.createElement('a');
    link.download = filename;
    link.href = finalCanvas.toDataURL('image/png');
    link.click();

    // Extra fallback for mobile browsers that ignore the download
    // attribute entirely (some in-app browsers): open the image in a
    // new tab so the person can long-press → Save Image manually.
    if (isTouchDevice) {
      setTimeout(() => {
        window.open(finalCanvas.toDataURL('image/png'), '_blank');
      }, 300);
    }
  });

  btnRetake.addEventListener('click', () => {
    shots = [];
    btnCapture.disabled = true;
    placeholder.style.display = 'flex';
    playCurtainTransition(enterCamera);
  });

  // ============================================================
  // compose the final strip (shared by the print-slide preview
  // and the pickup screen) onto whichever canvas is passed in
  // ============================================================
  // draws an image cropped-to-cover a target box (like CSS
  // object-fit:cover) instead of stretching it to fit, so photos
  // from any camera aspect ratio (phone or desktop) never look
  // squished or stretched.
  function drawImageCover(ctx, img, dx, dy, dWidth, dHeight) {
    const srcRatio = img.width / img.height;
    const dstRatio = dWidth / dHeight;
    let sx, sy, sWidth, sHeight;
    if (srcRatio > dstRatio) {
      // source is wider than target — crop the sides
      sHeight = img.height;
      sWidth = sHeight * dstRatio;
      sx = (img.width - sWidth) / 2;
      sy = 0;
    } else {
      // source is taller than target — crop top/bottom
      sWidth = img.width;
      sHeight = sWidth / dstRatio;
      sx = 0;
      sy = (img.height - sHeight) / 2;
    }
    ctx.drawImage(img, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight);
  }

  function composeStrip(targetCanvas) {
    const frame = FRAMES[frameIndex];

    // keep the wrapper elements' own background in sync with the
    // chosen frame — otherwise a sliver of the wrapper's default
    // white/yellow can show through around the canvas and look like
    // the wrong frame was applied. (Only matters for the fallback
    // frames without real artwork — art frames fill the canvas edge
    // to edge already.)
    const bgColor = frame.bg || '#FFFFFF';
    const slotOpening = document.querySelector('.print-slot__opening');
    if (slotOpening) slotOpening.style.background = bgColor;
    const pickupCard = document.querySelector('.pickup-page__card');
    if (pickupCard) pickupCard.style.background = bgColor;

    // 2x scale — matches the exact size of the artwork templates
    // (1144 x 3456), for crisp, high-res downloads either way.
    // These exact values (padX/padY/gap/captionH) were measured
    // directly from the actual template PNGs — the vertical spacing
    // doesn't exactly match the horizontal spacing in the source art,
    // so they can't share one "pad" value.
    const SCALE = 2;
    const photoW = 520 * SCALE;
    const photoH = 390 * SCALE;
    const padX = 26 * SCALE;
    const padY = 18 * SCALE;
    const gap = 18 * SCALE;
    const captionH = 96 * SCALE;

    const w = photoW + padX * 2;
    const h = padY + photoH * shots.length + gap * (shots.length - 1) + captionH;

    targetCanvas.width = w;
    targetCanvas.height = h;
    const ctx = targetCanvas.getContext('2d');

    function placePhotos() {
      let loaded = 0;
      shots.forEach((dataUrl, i) => {
        const img = new Image();
        img.onload = () => {
          const y = padY + i * (photoH + gap);
          drawImageCover(ctx, img, padX, y, photoW, photoH);
          if (!frame.image) {
            // per-photo border only needed for the fallback frames —
            // real artwork already has its own borders baked in
            ctx.strokeStyle = frame.border;
            ctx.lineWidth = 3 * SCALE;
            ctx.strokeRect(padX, y, photoW, photoH);
          }
          loaded++;
          if (loaded === shots.length && !frame.image) decorateFallback();
        };
        img.src = dataUrl;
      });
    }

    if (frame.image) {
      // real artwork: draw it as the full background first (it
      // already includes the border, decorations, and caption), then
      // place the photos on top at the exact slot positions.
      const bgImg = new Image();
      bgImg.onload = () => {
        ctx.drawImage(bgImg, 0, 0, w, h);
        placePhotos();
      };
      bgImg.src = frame.image;
    } else {
      // fallback: no artwork yet for this frame — draw it
      // programmatically like before.
      ctx.fillStyle = frame.bg;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = frame.border;
      ctx.lineWidth = 6 * SCALE;
      ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);
      placePhotos();
    }

    function decorateFallback() {
      const capY = h - captionH;
      ctx.textAlign = 'center';
      ctx.font = `26px serif`;
      ctx.fillStyle = frame.caption;
      ctx.fillText('⭐  Mango Snap  🍒', w / 2, capY + 42 * SCALE / 2);

      ctx.font = `${13 * SCALE}px 'Space Mono', monospace`;
      ctx.globalAlpha = 0.55;
      const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
      ctx.fillText(dateStr, w / 2, capY + 66 * SCALE / 2 + 20);
      ctx.globalAlpha = 1;
    }
  }
})();
