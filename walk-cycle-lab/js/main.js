document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "walkcyclelab_completed_modules_v2";
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Mobile Navigation (Escape, outside click, link close)
  const navToggle = document.querySelector(".nav-toggle");
  const navLinks = document.querySelector(".nav-links");

  function setNavOpen(open) {
    if (!navToggle || !navLinks) return;
    navLinks.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", String(open));
  }

  if (navToggle && navLinks) {
    navToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      setNavOpen(!navLinks.classList.contains("open"));
    });
    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setNavOpen(false));
    });
    document.addEventListener("click", (e) => {
      if (!navLinks.contains(e.target) && !navToggle.contains(e.target)) {
        setNavOpen(false);
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setNavOpen(false);
    });
  }

  // 2. Progress Tracker (3 real modules + separate quiz pass flag)
  function readState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        modules: Array.isArray(raw.modules) ? raw.modules : [],
        quizPassed: Boolean(raw.quizPassed),
        bestScore: typeof raw.bestScore === "number" ? raw.bestScore : null
      };
    } catch {
      return { modules: [], quizPassed: false, bestScore: null };
    }
  }

  function writeState(next) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage restrictions
    }
  }

  function markModuleVisited(moduleId) {
    const valid = ["rigging", "timing", "polish"];
    if (!valid.includes(moduleId)) return;
    const state = readState();
    if (!state.modules.includes(moduleId)) {
      state.modules.push(moduleId);
      writeState(state);
    }
  }

  function renderProgress() {
    const state = readState();
    const total = 3;
    const count = state.modules.length;
    const pct = Math.round((count / total) * 100);

    const fill = document.getElementById("progress-bar-fill");
    const label = document.getElementById("progress-label");
    if (fill) fill.style.width = `${pct}%`;
    if (label) {
      const quizTag = state.quizPassed ? ` • Quiz Best: ${state.bestScore}/10` : "";
      label.textContent = `${count} / ${total} Modules Visited (${pct}%)${quizTag}`;
    }

    document.querySelectorAll("[data-module-pill]").forEach((pill) => {
      const id = pill.getAttribute("data-module-pill");
      const done = state.modules.includes(id);
      pill.classList.toggle("done", done);
      pill.textContent = done ? `✓ ${pill.dataset.label}` : pill.dataset.label;
    });
  }

  markModuleVisited(document.body.dataset.module);
  renderProgress();

  // Animated Counters
  document.querySelectorAll("[data-count-to]").forEach((el) => {
    const target = Number(el.dataset.countTo || 0);
    const suffix = el.dataset.suffix || "";
    if (prefersReduced) {
      el.textContent = `${target}${suffix}`;
      return;
    }
    let current = 0;
    const step = target / 24;
    const id = setInterval(() => {
      current += step;
      if (current >= target) {
        el.textContent = `${target}${suffix}`;
        clearInterval(id);
      } else {
        el.textContent = `${Math.round(current)}${suffix}`;
      }
    }, 30);
  });

  // 3. Rig Hotspot Inspector (safe textContent, no raw &amp;)
  const hotspotButtons = document.querySelectorAll(".hotspot-dot");
  const hotspotTitle = document.getElementById("hotspot-title");
  const hotspotDesc = document.getElementById("hotspot-desc");
  const hotspotTip = document.getElementById("hotspot-tip");
  const hotspotMistake = document.getElementById("hotspot-mistake");

  if (hotspotButtons.length && hotspotTitle && hotspotDesc && hotspotTip) {
    hotspotButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        hotspotButtons.forEach((b) => {
          b.classList.remove("active");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-pressed", "true");
        hotspotTitle.textContent = btn.dataset.title || "";
        hotspotDesc.textContent = btn.dataset.desc || "";
        hotspotTip.textContent = btn.dataset.tip || "";
        if (hotspotMistake) {
          hotspotMistake.textContent = btn.dataset.mistake || "";
        }
      });
    });
  }

  // 4. Pose Timeline + Scrub Marker + Clean Timer Cleanup
  const frameButtons = document.querySelectorAll(".frame-btn[data-frame]");
  const frameTitle = document.getElementById("frame-title");
  const frameNote = document.getElementById("frame-note");
  const frameHip = document.getElementById("frame-hip");
  const frameLabel = document.getElementById("frame-svg-label");
  const poseLeadLeg = document.getElementById("pose-lead-leg");
  const poseTrailLeg = document.getElementById("pose-trail-leg");
  const poseTorso = document.getElementById("pose-torso");
  const scrubberMarker = document.getElementById("scrubber-marker");
  const playCycleBtn = document.getElementById("play-cycle-btn");

  const poseData = {
    "1": {
      title: "Frame 1 — Contact Pose (Right Foot Lead)",
      note: "Lead heel contacts the floor; trailing toe pushes off. Opposing arm swing balances rotation.",
      hip: "Hip Height: Mid-Low | Contact: Heel strike",
      label: "F1: CONTACT",
      lead: "M150,185 L198,278",
      trail: "M150,185 L96,264",
      torsoY: 0,
      markerX: 44
    },
    "7": {
      title: "Frame 7 — Down Pose (Weight Absorption)",
      note: "Pelvis drops to lowest elevation as the lead knee bends to absorb mass.",
      hip: "Hip Height: Lowest | Contact: Foot flat",
      label: "F7: DOWN",
      lead: "M150,196 L186,282",
      trail: "M150,196 L108,275",
      torsoY: 12,
      markerX: 126
    },
    "13": {
      title: "Frame 13 — Passing Pose (Mid-Stride Crossover)",
      note: "Stance leg supports full weight while the swing leg passes with toe clearance.",
      hip: "Hip Height: Rising to Mid | Contact: Single support",
      label: "F13: PASSING",
      lead: "M150,182 L152,282",
      trail: "M150,182 L144,238",
      torsoY: -2,
      markerX: 210
    },
    "19": {
      title: "Frame 19 — Up Pose (Push-Off Peak)",
      note: "Vertical apex right before the opposite heel strikes to continue the cycle.",
      hip: "Hip Height: Highest | Contact: Toe push-off",
      label: "F19: UP",
      lead: "M150,172 L120,268",
      trail: "M150,172 L192,252",
      torsoY: -12,
      markerX: 294
    },
    "25": {
      title: "Frame 25 — Loop Contact (Matches Frame 1)",
      note: "Mirrors or matches Frame 1 so a 24 fps loop wraps without a visual pop.",
      hip: "Hip Height: Matches Frame 1 | Loop: Seamless",
      label: "F25: LOOP",
      lead: "M150,185 L198,278",
      trail: "M150,185 L96,264",
      torsoY: 0,
      markerX: 376
    }
  };

  function applyPose(frameKey) {
    const data = poseData[frameKey];
    if (!data) return;
    frameButtons.forEach((b) => {
      const active = b.dataset.frame === frameKey;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    if (frameTitle) frameTitle.textContent = data.title;
    if (frameNote) frameNote.textContent = data.note;
    if (frameHip) frameHip.textContent = data.hip;
    if (frameLabel) frameLabel.textContent = data.label;
    if (poseLeadLeg) poseLeadLeg.setAttribute("d", data.lead);
    if (poseTrailLeg) poseTrailLeg.setAttribute("d", data.trail);
    if (poseTorso) poseTorso.setAttribute("transform", `translate(0, ${data.torsoY})`);
    if (scrubberMarker) scrubberMarker.setAttribute("cx", String(data.markerX));
  }

  frameButtons.forEach((btn) => {
    btn.addEventListener("click", () => applyPose(btn.dataset.frame));
  });

  let cycleInterval = null;
  const order = ["1", "7", "13", "19", "25"];
  function stopCycle() {
    if (cycleInterval) {
      clearInterval(cycleInterval);
      cycleInterval = null;
    }
    if (playCycleBtn) playCycleBtn.textContent = "▶ Play Pose Demo";
  }

  if (playCycleBtn) {
    playCycleBtn.addEventListener("click", () => {
      if (cycleInterval) {
        stopCycle();
        return;
      }
      let i = 0;
      playCycleBtn.textContent = "⏸ Stop Pose Demo";
      applyPose(order[i]);
      cycleInterval = setInterval(() => {
        i = (i + 1) % order.length;
        applyPose(order[i]);
      }, 850);
    });
  }
  window.addEventListener("pagehide", stopCycle);

  // 5. Before/After Polish Comparison Slider
  const compareRange = document.getElementById("compare-range");
  const compareReadout = document.getElementById("compare-readout");
  const rawMetric = document.getElementById("raw-metric");
  const polishMetric = document.getElementById("polish-metric");
  const stageButtons = document.querySelectorAll(".stage-btn");

  if (compareRange && compareReadout) {
    const syncCompare = () => {
      const val = Number(compareRange.value);
      let label = "Raw Blocking (Constant)";
      if (val >= 75) label = "Export Ready (Baked Action + NLA)";
      else if (val >= 35) label = "Graph Editor Cleanup (Clamped Bezier)";
      compareReadout.textContent = `${val}% Polish Applied — ${label}`;
      if (rawMetric) rawMetric.textContent = `Foot Sliding Risk: ${Math.max(5, 88 - Math.round(val * 0.8))}%`;
      if (polishMetric) polishMetric.textContent = `Curve Smoothness: ${Math.min(99, 24 + Math.round(val * 0.74))}%`;

      stageButtons.forEach((btn) => {
        const preset = btn.dataset.stage === "blocking" ? val < 35 : btn.dataset.stage === "spline" ? val >= 35 && val < 75 : val >= 75;
        btn.classList.toggle("active", preset);
      });
    };
    compareRange.addEventListener("input", syncCompare);
    stageButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const map = { blocking: 10, spline: 55, export: 100 };
        compareRange.value = String(map[btn.dataset.stage] ?? 50);
        syncCompare();
      });
    });
    syncCompare();
  }

  // 6. 10-Question Quiz with Unanswered Guard + Certificate
  const quizForm = document.getElementById("quiz-form");
  const quizContainer = document.getElementById("quiz-questions");
  const quizSummary = document.getElementById("quiz-summary");
  const certificateBox = document.getElementById("certificate-box");
  const certScoreEl = document.getElementById("cert-score");
  const certDateEl = document.getElementById("cert-date");

  const quizBank = [
    { q: "1. Primary center of gravity for vertical body motion?", options: ["Fingertip bone", "Pelvis / Hip Control", "Ear bone"], answer: 1, explain: "Pelvis/hip controls govern weight shifts and vertical arcs." },
    { q: "2. Pose with the lowest hip height?", options: ["Up Pose", "Passing Pose", "Down Pose"], answer: 2, explain: "Down pose absorbs impact as the lead knee bends." },
    { q: "3. Why apply Scale (Ctrl + A) before rigging?", options: ["Prevent uneven bone/IK deformation", "Delete UV maps", "Force 12 fps"], answer: 0, explain: "Unapplied scales distort IK lengths and constraints." },
    { q: "4. Why use Constant interpolation during blocking?", options: ["Keep key poses readable without drift", "Shrink .glb textures", "Delete keyframes"], answer: 0, explain: "Stepped keys isolate timing before spline cleanup." },
    { q: "5. Best control to reduce foot sliding on contacts?", options: ["FK Head Tilt", "Foot IK Roll Control", "Focal Length"], answer: 1, explain: "IK foot roll pivots keep planted feet anchored." },
    { q: "6. Typical arm swing relative to legs in a walk?", options: ["In phase on same side", "In opposition to legs", "Locked motionless"], answer: 1, explain: "Opposing arm swing offsets pelvic momentum." },
    { q: "7. What does Weight Painting define?", options: ["Vertex-to-bone influence", "Viewport lighting", "Audio bitrate"], answer: 0, explain: "Weights govern smooth deformation across joints." },
    { q: "8. Main role of Auto-Clamped Bezier handles?", options: ["Reduce curve overshoots", "Flatten meshes to 2D", "Disable scrubbing"], answer: 0, explain: "Auto-clamped handles smooth easing without overshoot." },
    { q: "9. Why match Frame 25 to Frame 1 in a 24-frame loop?", options: ["Prevent a seam pop on wrap", "Double render DPI", "Skip baking"], answer: 0, explain: "Matching boundary poses maintains velocity across loops." },
    { q: "10. Standard lightweight format for Web/AR 3D?", options: [".glb (binary glTF)", ".psd", ".wav"], answer: 0, explain: ".glb bundles mesh, materials, and animation compactly." }
  ];

  if (quizContainer) {
    quizContainer.innerHTML = quizBank
      .map(
        (item, idx) => `
        <fieldset class="quiz-question" data-q-index="${idx}">
          <legend>${item.q}</legend>
          ${item.options
            .map(
              (opt, oIdx) => `
              <label class="quiz-option">
                <input type="radio" name="q${idx}" value="${oIdx}">
                <span>${String.fromCharCode(65 + oIdx)}. ${opt}</span>
              </label>`
            )
            .join("")}
          <div class="quiz-feedback" role="status" aria-live="polite"></div>
        </fieldset>`
      )
      .join("");
  }

  if (quizForm && quizSummary) {
    quizForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const unanswered = quizBank
        .map((_, idx) => (!quizForm.querySelector(`input[name="q${idx}"]:checked`) ? idx + 1 : null))
        .filter(Boolean);

      if (unanswered.length > 0) {
        quizSummary.classList.add("show");
        quizSummary.innerHTML = `<h3>Incomplete Submission</h3><p>Please answer question(s): ${unanswered.join(", ")} before submitting.</p>`;
        quizSummary.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "nearest" });
        return;
      }

      let score = 0;
      quizBank.forEach((item, idx) => {
        const fieldset = quizForm.querySelector(`[data-q-index="${idx}"]`);
        const feedback = fieldset?.querySelector(".quiz-feedback");
        const chosen = Number(quizForm.querySelector(`input[name="q${idx}"]:checked`).value);
        const ok = chosen === item.answer;
        if (ok) score += 1;
        if (feedback) {
          feedback.className = `quiz-feedback ${ok ? "correct" : "incorrect"}`;
          feedback.textContent = ok
            ? `Correct — ${item.explain}`
            : `Incorrect (Answer: ${String.fromCharCode(65 + item.answer)}) — ${item.explain}`;
        }
      });

      const pct = Math.round((score / quizBank.length) * 100);
      quizSummary.classList.add("show");
      quizSummary.innerHTML = `<h3>Final Quiz Score: ${score} / ${quizBank.length} (${pct}%)</h3><p>${pct >= 80 ? "Excellent mastery — ready for live demo." : "Review missed explanations above and retry for 80%+."}</p>`;

      const state = readState();
      if (pct >= 70) {
        state.quizPassed = true;
        state.bestScore = Math.max(state.bestScore ?? 0, score);
        writeState(state);
        renderProgress();
        if (certificateBox) {
          certificateBox.classList.add("show");
          if (certScoreEl) certScoreEl.textContent = `${score} / ${quizBank.length} (${pct}%)`;
          if (certDateEl) certDateEl.textContent = new Date().toLocaleDateString("en-GB");
        }
      }
      quizSummary.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "nearest" });
    });
  }

  // 7. Back to Top
  const backToTop = document.getElementById("back-to-top");
  if (backToTop) {
    window.addEventListener("scroll", () => {
      backToTop.classList.toggle("visible", window.scrollY > 360);
    }, { passive: true });
    backToTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
    });
  }
});
