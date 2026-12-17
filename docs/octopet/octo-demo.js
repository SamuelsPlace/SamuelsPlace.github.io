(function () {
  var canvas = document.getElementById('octo-demo');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var btnSnack = document.getElementById('btn-snack');
  var btnPoke = document.getElementById('btn-poke');
  var btnSleep = document.getElementById('btn-sleep');

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var width = 600;
  var height = 320;
  var dpr = 1;

  var octo = {
    x: 300,
    y: 160,
    vx: 0,
    vy: 0,
    targetX: 300,
    targetY: 160,
    mood: 'idle', // idle | happy | grumpy | sleep
    moodTimer: 0,
    blinkTimer: 2.5,
    isBlinking: false,
    purrCooldown: 0,
    zzzTimer: 0,
    lastInputTime: 0
  };

  var pointer = { x: 300, y: 160, active: false, speed: 0, lastX: 300, lastY: 160 };
  var snacks = [];
  var particles = [];

  function resize() {
    var rect = canvas.parentElement.getBoundingClientRect();
    width = Math.max(260, rect.width);
    height = Math.max(220, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octo.x = clamp(octo.x, 56, width - 56);
    octo.y = clamp(octo.y, 56, height - 64);
    octo.targetX = clamp(octo.targetX, 64, width - 64);
    octo.targetY = clamp(octo.targetY, 64, height - 72);
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function spawnParticle(type, x, y, vx, vy, color, size, life, text) {
    particles.push({
      type: type,
      x: x,
      y: y,
      vx: vx,
      vy: vy,
      color: color,
      size: size,
      life: life,
      maxLife: life,
      text: text || ''
    });
  }

  function dropSnack(x, y) {
    var sx = clamp(x, 28, width - 28);
    var sy = clamp(y, 28, height - 28);
    var colors = ['#ff7a59', '#f59e0b', '#34d399'];
    snacks.push({
      x: sx,
      y: sy,
      color: colors[snacks.length % colors.length],
      r: 7,
      bobOffset: Math.random() * Math.PI * 2
    });
    if (octo.mood === 'sleep') setSleep(false);
    octo.lastInputTime = performance.now();
  }

  function pokeOcto() {
    if (octo.mood === 'sleep') setSleep(false);
    octo.mood = 'grumpy';
    octo.moodTimer = 2.4;

    var angle = Math.atan2(octo.y - pointer.y, octo.x - pointer.x);
    if (!pointer.active || isNaN(angle)) angle = rand(-Math.PI, Math.PI);
    var jump = reducedMotion ? 1.5 : 4.5;
    octo.vx = Math.cos(angle) * jump;
    octo.vy = Math.sin(angle) * jump - (reducedMotion ? 0.5 : 1.5);
    octo.targetX = clamp(octo.x + Math.cos(angle) * 90, 64, width - 64);
    octo.targetY = clamp(octo.y + Math.sin(angle) * 60, 64, height - 72);

    var count = reducedMotion ? 4 : 9;
    for (var i = 0; i < count; i++) {
      var a = rand(0, Math.PI * 2);
      var s = rand(0.6, 2.2);
      spawnParticle('ink', octo.x + rand(-10, 10), octo.y + 8, Math.cos(a) * s, Math.sin(a) * s, '#1e293b', rand(8, 16), rand(0.7, 1.2));
    }
    octo.lastInputTime = performance.now();
  }

  function setSleep(state) {
    octo.mood = state ? 'sleep' : 'idle';
    octo.moodTimer = 0;
    if (btnSleep) btnSleep.setAttribute('aria-pressed', String(state));
    octo.lastInputTime = performance.now();
  }

  function getCanvasCoords(e) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  canvas.addEventListener('pointermove', function (e) {
    var pos = getCanvasCoords(e);
    var dx = pos.x - pointer.lastX;
    var dy = pos.y - pointer.lastY;
    pointer.speed = Math.hypot(dx, dy);
    pointer.lastX = pos.x;
    pointer.lastY = pos.y;
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.active = true;
    octo.lastInputTime = performance.now();

    var dist = Math.hypot(pos.x - octo.x, pos.y - octo.y);
    if (dist < 88 && pointer.speed > 1.5 && octo.mood !== 'sleep' && octo.mood !== 'grumpy' && octo.purrCooldown <= 0) {
      octo.purrCooldown = 0.35;
      octo.mood = 'happy';
      octo.moodTimer = 1.1;
      spawnParticle('heart', octo.x + rand(-22, 22), octo.y - 34, rand(-0.4, 0.4), -1.1, '#ff7a59', 10, 0.9);
    }
  });

  canvas.addEventListener('pointerleave', function () {
    pointer.active = false;
    pointer.speed = 0;
  });

  canvas.addEventListener('pointerdown', function (e) {
    var pos = getCanvasCoords(e);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.active = true;
    var dist = Math.hypot(pos.x - octo.x, pos.y - octo.y);
    if (dist < 46) {
      pokeOcto();
    } else {
      dropSnack(pos.x, pos.y);
    }
  });

  if (btnSnack) {
    btnSnack.addEventListener('click', function () {
      dropSnack(rand(60, width - 60), rand(50, height - 60));
    });
  }

  if (btnPoke) {
    btnPoke.addEventListener('click', pokeOcto);
  }

  if (btnSleep) {
    btnSleep.addEventListener('click', function () {
      setSleep(octo.mood !== 'sleep');
    });
  }

  function update(dt, now) {
    if (octo.purrCooldown > 0) octo.purrCooldown -= dt;

    if (octo.moodTimer > 0) {
      octo.moodTimer -= dt;
      if (octo.moodTimer <= 0 && octo.mood !== 'sleep') {
        octo.mood = 'idle';
      }
    }

    // Blinking
    octo.blinkTimer -= dt;
    if (octo.blinkTimer <= 0) {
      if (octo.isBlinking) {
        octo.isBlinking = false;
        octo.blinkTimer = rand(2.2, 4.8);
      } else {
        octo.isBlinking = true;
        octo.blinkTimer = 0.13;
      }
    }

    // Sleep Zzz
    if (octo.mood === 'sleep') {
      octo.targetX = octo.x;
      octo.targetY = Math.min(height - 62, octo.y + 12 * dt);
      octo.zzzTimer -= dt;
      if (octo.zzzTimer <= 0) {
        octo.zzzTimer = 1.1;
        spawnParticle('text', octo.x + 26, octo.y - 34, 0.35, -0.7, '#0f4c75', 14, 1.4, 'Z');
      }
    } else if (snacks.length > 0) {
      // Swim toward nearest snack
      var nearest = snacks[0];
      var bestDist = Math.hypot(nearest.x - octo.x, nearest.y - octo.y);
      for (var i = 1; i < snacks.length; i++) {
        var d = Math.hypot(snacks[i].x - octo.x, snacks[i].y - octo.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = snacks[i];
        }
      }
      octo.targetX = nearest.x;
      octo.targetY = nearest.y;
      if (bestDist < 34) {
        snacks.splice(snacks.indexOf(nearest), 1);
        octo.mood = 'happy';
        octo.moodTimer = 1.4;
        for (var k = 0; k < 4; k++) {
          spawnParticle('heart', octo.x + rand(-18, 18), octo.y - 30, rand(-0.6, 0.6), rand(-1.4, -0.8), '#ff7a59', 9, 0.9);
        }
      }
    } else if (now - octo.lastInputTime > 3200 && Math.hypot(octo.targetX - octo.x, octo.targetY - octo.y) < 18) {
      // Autonomous lazy drift
      octo.targetX = rand(68, width - 68);
      octo.targetY = rand(64, height - 74);
      octo.lastInputTime = now - 1200;
    }

    // Smooth steering
    var dx = octo.targetX - octo.x;
    var dy = octo.targetY - octo.y;
    var distToTarget = Math.hypot(dx, dy);
    var speedFactor = octo.mood === 'sleep' ? 0.4 : (snacks.length > 0 ? 2.6 : 1.25);
    if (reducedMotion) speedFactor *= 0.5;

    if (distToTarget > 4) {
      octo.vx += (dx / distToTarget) * speedFactor * dt * 7;
      octo.vy += (dy / distToTarget) * speedFactor * dt * 7;
    }

    octo.vx *= 0.9;
    octo.vy *= 0.9;
    octo.x = clamp(octo.x + octo.vx, 52, width - 52);
    octo.y = clamp(octo.y + octo.vy, 52, height - 62);

    // Update particles
    for (var p = particles.length - 1; p >= 0; p--) {
      var pt = particles[p];
      pt.x += pt.vx;
      pt.y += pt.vy;
      if (pt.type === 'ink') pt.size += 10 * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(p, 1);
    }
  }

  function draw(time) {
    ctx.clearRect(0, 0, width, height);

    // Subtle aquarium floor shadow
    ctx.fillStyle = 'rgba(15, 76, 117, 0.08)';
    ctx.beginPath();
    ctx.ellipse(octo.x, Math.min(height - 14, octo.y + 52), 36, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Snacks
    for (var i = 0; i < snacks.length; i++) {
      var s = snacks[i];
      var sy = s.y + (reducedMotion ? 0 : Math.sin(time * 4 + s.bobOffset) * 3);
      ctx.fillStyle = s.color;
      ctx.strokeStyle = '#14202b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.x, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(s.x - 2, sy - 2, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ink particles behind/around
    for (var p = 0; p < particles.length; p++) {
      var pt = particles[p];
      var alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.type === 'ink') {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawOctopus(time);

    // Hearts & Zzz on top
    for (var j = 0; j < particles.length; j++) {
      var topPt = particles[j];
      if (topPt.type === 'ink') continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, topPt.life / topPt.maxLife);
      if (topPt.type === 'heart') {
        drawHeart(topPt.x, topPt.y, topPt.size, topPt.color);
      } else if (topPt.type === 'text') {
        ctx.fillStyle = topPt.color;
        ctx.font = '700 ' + topPt.size + 'px Fredoka, sans-serif';
        ctx.fillText(topPt.text, topPt.x, topPt.y);
      }
      ctx.restore();
    }
  }

  function drawHeart(x, y, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.3);
    ctx.bezierCurveTo(x - size * 0.6, y - size * 0.3, x - size * 0.9, y + size * 0.35, x, y + size * 0.9);
    ctx.bezierCurveTo(x + size * 0.9, y + size * 0.35, x + size * 0.6, y - size * 0.3, x, y + size * 0.3);
    ctx.fill();
  }

  function drawOctopus(time) {
    var bob = reducedMotion ? 0 : Math.sin(time * (octo.mood === 'sleep' ? 1.5 : 3)) * 3;
    var waveSpeed = octo.mood === 'happy' ? 5.5 : (octo.mood === 'sleep' ? 1.2 : 3.2);
    var ox = octo.x;
    var oy = octo.y + bob;

    ctx.save();
    ctx.translate(ox, oy);

    // 6 sinusoidal tentacles
    var tentacleConfigs = [
      { x: -24, len: 34, color: '#38a3b8', phase: 0.2 },
      { x: 24, len: 34, color: '#38a3b8', phase: 2.1 },
      { x: -16, len: 40, color: '#67e8f9', phase: 1.0 },
      { x: -4, len: 42, color: '#67e8f9', phase: 2.5 },
      { x: 8, len: 42, color: '#67e8f9', phase: 3.9 },
      { x: 18, len: 38, color: '#67e8f9', phase: 5.0 }
    ];

    for (var t = 0; t < tentacleConfigs.length; t++) {
      var tc = tentacleConfigs[t];
      var sway = reducedMotion ? 0 : Math.sin(time * waveSpeed + tc.phase) * 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tc.x, 14);
      ctx.quadraticCurveTo(tc.x + sway * 0.6, 14 + tc.len * 0.5, tc.x + sway, 14 + tc.len);
      ctx.strokeStyle = '#14202b';
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.strokeStyle = tc.color;
      ctx.lineWidth = 5.5;
      ctx.stroke();
    }

    // Mantle (head)
    ctx.beginPath();
    ctx.moveTo(-34, 14);
    ctx.bezierCurveTo(-46, -44, 46, -44, 34, 14);
    ctx.bezierCurveTo(20, 26, -20, 26, -34, 14);
    ctx.closePath();
    ctx.fillStyle = octo.mood === 'grumpy' ? '#818cf8' : '#67e8f9';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#14202b';
    ctx.stroke();

    // Head spots
    ctx.fillStyle = octo.mood === 'grumpy' ? '#6366f1' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(14, -20, 5, 0, Math.PI * 2);
    ctx.arc(22, -10, 3, 0, Math.PI * 2);
    ctx.fill();

    // Blush
    ctx.fillStyle = 'rgba(255, 110, 130, 0.35)';
    ctx.beginPath();
    ctx.arc(-20, 8, 5, 0, Math.PI * 2);
    ctx.arc(20, 8, 5, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    var lookTarget = snacks.length > 0 ? snacks[0] : (pointer.active ? pointer : { x: ox, y: oy });
    var lx = clamp((lookTarget.x - ox) * 0.04, -3.2, 3.2);
    var ly = clamp((lookTarget.y - oy) * 0.04, -2.5, 2.5);

    var eyePositions = [-12, 12];
    for (var e = 0; e < eyePositions.length; e++) {
      var ex = eyePositions[e];
      if (octo.mood === 'sleep' || octo.isBlinking) {
        ctx.beginPath();
        ctx.arc(ex, -1, 6, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.strokeStyle = '#14202b';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(ex, -2, 8.5, 0, Math.PI * 2);
        ctx.fillStyle = '#fffdf2';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#14202b';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(ex + lx, -2 + ly, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = '#14202b';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(ex + lx - 1.4, -3.4 + ly, 1.4, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }
    }

    // Angry eyebrows if grumpy
    if (octo.mood === 'grumpy') {
      ctx.strokeStyle = '#14202b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-19, -12);
      ctx.lineTo(-7, -8);
      ctx.moveTo(19, -12);
      ctx.lineTo(7, -8);
      ctx.stroke();
    }

    // Mouth
    ctx.strokeStyle = '#14202b';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (octo.mood === 'grumpy') {
      ctx.arc(0, 11, 5, 1.15 * Math.PI, 1.85 * Math.PI);
    } else if (octo.mood === 'happy') {
      ctx.arc(0, 5, 6.5, 0.1 * Math.PI, 0.9 * Math.PI);
    } else {
      ctx.arc(0, 6, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
    }
    ctx.stroke();

    ctx.restore();
  }

  var lastTime = performance.now();
  function loop(now) {
    var dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt, now);
    draw(now / 1000);
    requestAnimationFrame(loop);
  }

  resize();
  octo.x = width * 0.5;
  octo.y = height * 0.5;
  octo.targetX = octo.x;
  octo.targetY = octo.y;
  window.addEventListener('resize', resize);
  requestAnimationFrame(loop);

  // Gallery Lightbox
  var galleryItems = Array.prototype.slice.call(document.querySelectorAll('.gallery-item'));
  if (galleryItems.length > 0) {
    var lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Screenshot preview');
    lb.innerHTML =
      '<div class="lightbox-dialog">' +
        '<button type="button" class="lightbox-btn lightbox-close" aria-label="Close">&times;</button>' +
        '<img class="lightbox-img" src="" alt="" />' +
        '<div class="lightbox-bar">' +
          '<span class="lightbox-caption"></span>' +
          '<div class="lightbox-nav">' +
            '<button type="button" class="lightbox-btn lightbox-prev" aria-label="Previous slide">&larr;</button>' +
            '<button type="button" class="lightbox-btn lightbox-next" aria-label="Next slide">&rarr;</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(lb);

    var lbImg = lb.querySelector('.lightbox-img');
    var lbCaption = lb.querySelector('.lightbox-caption');
    var lbClose = lb.querySelector('.lightbox-close');
    var lbPrev = lb.querySelector('.lightbox-prev');
    var lbNext = lb.querySelector('.lightbox-next');
    var currentIndex = 0;

    function showSlide(idx) {
      currentIndex = (idx + galleryItems.length) % galleryItems.length;
      var item = galleryItems[currentIndex];
      var img = item.querySelector('img');
      if (img) {
        lbImg.src = img.getAttribute('src');
        lbImg.alt = img.getAttribute('alt') || '';
      }
      lbCaption.textContent = item.getAttribute('data-caption') || '';
    }

    function openLightbox(idx) {
      showSlide(idx);
      lb.classList.add('open');
      lbClose.focus();
    }

    function closeLightbox() {
      lb.classList.remove('open');
    }

    galleryItems.forEach(function (item, idx) {
      item.addEventListener('click', function () {
        openLightbox(idx);
      });
      item.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(idx);
        }
      });
    });

    lbClose.addEventListener('click', closeLightbox);
    lbPrev.addEventListener('click', function () { showSlide(currentIndex - 1); });
    lbNext.addEventListener('click', function () { showSlide(currentIndex + 1); });
    lb.addEventListener('click', function (e) {
      if (e.target === lb) closeLightbox();
    });

    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') showSlide(currentIndex - 1);
      else if (e.key === 'ArrowRight') showSlide(currentIndex + 1);
    });
  }
})();
