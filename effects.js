/* ============================================
   Bacain Kamu — Interactive Effects & Engagement
   ============================================ */

(function () {
  'use strict';

  // ──────────── Particle System ────────────
  class ParticleSystem {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.particles = [];
      this.isActive = false;
      this.animFrame = null;
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }

    resize() {
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    }

    createParticle(x, y, type = 'float') {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const colors = isDark
        ? ['rgba(167,139,250,', 'rgba(236,72,153,', 'rgba(245,158,11,', 'rgba(59,130,246,']
        : ['rgba(139,92,246,', 'rgba(219,39,119,', 'rgba(217,119,6,', 'rgba(37,99,235,'];

      const color = colors[Math.floor(Math.random() * colors.length)];

      if (type === 'float') {
        return {
          x: x || Math.random() * this.canvas.width,
          y: y || Math.random() * this.canvas.height,
          size: Math.random() * 3 + 1,
          speedX: (Math.random() - 0.5) * 0.3,
          speedY: -Math.random() * 0.5 - 0.1,
          opacity: Math.random() * 0.5 + 0.1,
          color,
          life: 1,
          decay: Math.random() * 0.003 + 0.001,
          type,
        };
      } else if (type === 'burst') {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 3 + 1;
        return {
          x, y,
          size: Math.random() * 4 + 2,
          speedX: Math.cos(angle) * speed,
          speedY: Math.sin(angle) * speed,
          opacity: 1,
          color,
          life: 1,
          decay: Math.random() * 0.02 + 0.01,
          type,
        };
      } else if (type === 'confetti') {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 6 + 3;
        return {
          x, y,
          size: Math.random() * 6 + 3,
          speedX: Math.cos(angle) * speed,
          speedY: Math.sin(angle) * speed - 4,
          opacity: 1,
          color,
          life: 1,
          decay: Math.random() * 0.008 + 0.004,
          rotation: Math.random() * 360,
          rotSpeed: (Math.random() - 0.5) * 10,
          type,
          width: Math.random() * 8 + 4,
          height: Math.random() * 4 + 2,
        };
      }
    }

    addFloatingParticles(count = 15) {
      for (let i = 0; i < count; i++) {
        this.particles.push(this.createParticle(null, null, 'float'));
      }
    }

    burst(x, y, count = 12) {
      for (let i = 0; i < count; i++) {
        this.particles.push(this.createParticle(x, y, 'burst'));
      }
    }

    confetti(count = 80) {
      const cx = this.canvas.width / 2;
      const cy = this.canvas.height / 3;
      for (let i = 0; i < count; i++) {
        this.particles.push(this.createParticle(
          cx + (Math.random() - 0.5) * 200,
          cy + (Math.random() - 0.5) * 100,
          'confetti'
        ));
      }
    }

    update() {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.speedX;
        p.y += p.speedY;
        p.life -= p.decay;
        p.opacity = Math.max(0, p.life * (p.type === 'float' ? 0.4 : 0.8));

        if (p.type === 'confetti') {
          p.speedY += 0.1; // gravity
          p.rotation += p.rotSpeed;
        }

        if (p.life <= 0) {
          if (p.type === 'float' && this.isActive) {
            // Respawn floating particles
            this.particles[i] = this.createParticle(null, null, 'float');
          } else {
            this.particles.splice(i, 1);
          }
          continue;
        }

        this.ctx.save();
        this.ctx.globalAlpha = p.opacity;

        if (p.type === 'confetti') {
          this.ctx.translate(p.x, p.y);
          this.ctx.rotate((p.rotation * Math.PI) / 180);
          this.ctx.fillStyle = p.color + '1)';
          this.ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height);
        } else {
          this.ctx.beginPath();
          this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          this.ctx.fillStyle = p.color + p.opacity + ')';
          this.ctx.fill();

          // Glow
          if (p.size > 2) {
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = p.color + '0.3)';
            this.ctx.fill();
          }
        }

        this.ctx.restore();
      }

      if (this.particles.length > 0 || this.isActive) {
        this.animFrame = requestAnimationFrame(() => this.update());
      }
    }

    start() {
      this.isActive = true;
      this.addFloatingParticles(20);
      this.update();
    }

    stop() {
      this.isActive = false;
    }

    destroy() {
      this.isActive = false;
      this.particles = [];
      cancelAnimationFrame(this.animFrame);
    }
  }

  // ──────────── Ambient Sound System ────────────
  class AmbientSoundSystem {
    constructor() {
      this.audioCtx = null;
      this.currentSound = null;
      this.gainNode = null;
      this.isPlaying = false;
      this.volume = 0.3;
      this.selectedAmbience = null;

      // Generate ambient sounds using Web Audio API
      this.ambiences = {
        rain: { name: '🌧️ Hujan', color: '#3B82F6' },
        forest: { name: '🌿 Hutan', color: '#10B981' },
        cafe: { name: '☕ Kafe', color: '#F59E0B' },
        fireplace: { name: '🔥 Api', color: '#EF4444' },
        ocean: { name: '🌊 Laut', color: '#06B6D4' },
        night: { name: '🌙 Malam', color: '#8B5CF6' },
      };
    }

    init() {
      if (!this.audioCtx) {
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        this.gainNode = this.audioCtx.createGain();
        this.gainNode.gain.value = this.volume;
        this.gainNode.connect(this.audioCtx.destination);
      }
    }

    generateNoise(type) {
      const bufferSize = this.audioCtx.sampleRate * 4;
      const buffer = this.audioCtx.createBuffer(2, bufferSize, this.audioCtx.sampleRate);

      for (let channel = 0; channel < 2; channel++) {
        const data = buffer.getChannelData(channel);

        if (type === 'rain') {
          for (let i = 0; i < bufferSize; i++) {
            // Rain-like white noise with droplet effects
            data[i] = ((Math.random() * 2 - 1) * 0.15);
            if (Math.random() < 0.001) {
              data[i] += (Math.random() - 0.5) * 0.8; // droplet
            }
          }
        } else if (type === 'forest') {
          for (let i = 0; i < bufferSize; i++) {
            // Gentle filtered noise + subtle sine waves for birds
            data[i] = ((Math.random() * 2 - 1) * 0.05);
            data[i] += Math.sin(i * 0.001 + channel) * 0.02;
            data[i] += Math.sin(i * 0.003) * 0.015;
          }
        } else if (type === 'cafe') {
          for (let i = 0; i < bufferSize; i++) {
            // Low murmur noise
            data[i] = ((Math.random() * 2 - 1) * 0.08);
            data[i] += Math.sin(i * 0.0005) * 0.03;
            if (Math.random() < 0.0005) {
              data[i] += (Math.random() - 0.5) * 0.3;
            }
          }
        } else if (type === 'fireplace') {
          for (let i = 0; i < bufferSize; i++) {
            data[i] = ((Math.random() * 2 - 1) * 0.1);
            // Crackling
            if (Math.random() < 0.002) {
              for (let j = 0; j < 100 && i + j < bufferSize; j++) {
                data[i + j] += (Math.random() - 0.5) * 0.4 * (1 - j / 100);
              }
            }
            data[i] += Math.sin(i * 0.0002) * 0.04;
          }
        } else if (type === 'ocean') {
          for (let i = 0; i < bufferSize; i++) {
            const wave = Math.sin(i / (this.audioCtx.sampleRate * 3)) * 0.5 + 0.5;
            data[i] = ((Math.random() * 2 - 1) * 0.12 * wave);
            data[i] += Math.sin(i * 0.0003) * 0.05 * wave;
          }
        } else if (type === 'night') {
          for (let i = 0; i < bufferSize; i++) {
            data[i] = ((Math.random() * 2 - 1) * 0.03);
            // Cricket-like chirps
            const chirpFreq = 4000 + Math.sin(i * 0.00001) * 500;
            data[i] += Math.sin(i * chirpFreq / this.audioCtx.sampleRate) * 0.01 *
              (Math.sin(i * 0.0008) > 0.7 ? 1 : 0);
          }
        }
      }

      return buffer;
    }

    play(type) {
      this.init();
      this.stop();

      this.selectedAmbience = type;
      const buffer = this.generateNoise(type);
      this.currentSound = this.audioCtx.createBufferSource();
      this.currentSound.buffer = buffer;
      this.currentSound.loop = true;
      
      // Add a low-pass filter for smoother sound
      const filter = this.audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = type === 'rain' ? 4000 : 
                                type === 'cafe' ? 2000 :
                                type === 'forest' ? 3000 : 5000;
      
      this.currentSound.connect(filter);
      filter.connect(this.gainNode);
      this.currentSound.start(0);
      this.isPlaying = true;
    }

    stop() {
      if (this.currentSound) {
        try { this.currentSound.stop(); } catch (e) {}
        this.currentSound = null;
      }
      this.isPlaying = false;
      this.selectedAmbience = null;
    }

    setVolume(vol) {
      this.volume = vol;
      if (this.gainNode) {
        this.gainNode.gain.value = vol;
      }
    }
  }

  // ──────────── Reading Timer ────────────
  class ReadingTimer {
    constructor() {
      this.startTime = null;
      this.elapsed = 0;
      this.interval = null;
      this.isRunning = false;
      this.onUpdate = null;
    }

    start() {
      if (this.isRunning) return;
      this.startTime = Date.now() - this.elapsed;
      this.isRunning = true;
      this.interval = setInterval(() => {
        this.elapsed = Date.now() - this.startTime;
        if (this.onUpdate) this.onUpdate(this.getFormatted());
      }, 1000);
    }

    pause() {
      this.isRunning = false;
      clearInterval(this.interval);
    }

    reset() {
      this.pause();
      this.elapsed = 0;
      this.startTime = null;
      if (this.onUpdate) this.onUpdate('00:00');
    }

    getFormatted() {
      const secs = Math.floor(this.elapsed / 1000);
      const mins = Math.floor(secs / 60);
      const hours = Math.floor(mins / 60);
      if (hours > 0) {
        return `${hours}:${String(mins % 60).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
      }
      return `${String(mins).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
    }

    getMinutes() {
      return Math.floor(this.elapsed / 60000);
    }
  }

  // ──────────── Reading Stats ────────────
  class ReadingStats {
    constructor() {
      this.storageKey = 'bacain_stats';
      this.stats = this.load();
    }

    load() {
      try {
        return JSON.parse(localStorage.getItem(this.storageKey)) || {
          totalReadingMinutes: 0,
          totalWordsRead: 0,
          sessionsCompleted: 0,
          currentStreak: 0,
          lastReadDate: null,
          longestStreak: 0,
          favoritesSaved: 0,
        };
      } catch { return {}; }
    }

    save() {
      localStorage.setItem(this.storageKey, JSON.stringify(this.stats));
    }

    addReadingTime(minutes) {
      this.stats.totalReadingMinutes += minutes;
      const today = new Date().toDateString();
      if (this.stats.lastReadDate !== today) {
        const yesterday = new Date(Date.now() - 86400000).toDateString();
        if (this.stats.lastReadDate === yesterday) {
          this.stats.currentStreak++;
        } else if (this.stats.lastReadDate !== today) {
          this.stats.currentStreak = 1;
        }
        this.stats.lastReadDate = today;
        if (this.stats.currentStreak > this.stats.longestStreak) {
          this.stats.longestStreak = this.stats.currentStreak;
        }
      }
      this.save();
    }

    addWordsRead(count) {
      this.stats.totalWordsRead += count;
      this.save();
    }

    completedSession() {
      this.stats.sessionsCompleted++;
      this.save();
    }

    addFavorite() {
      this.stats.favoritesSaved++;
      this.save();
    }
  }

  // ──────────── Favorite Sentences ────────────
  class FavoriteSentences {
    constructor() {
      this.storageKey = 'bacain_favorites';
    }

    getAll() {
      try {
        return JSON.parse(localStorage.getItem(this.storageKey)) || [];
      } catch { return []; }
    }

    add(textId, sentenceIndex, text, title) {
      const favs = this.getAll();
      const exists = favs.find(f => f.textId === textId && f.sentenceIndex === sentenceIndex);
      if (exists) return false;
      
      favs.unshift({
        id: Date.now().toString(36),
        textId,
        sentenceIndex,
        text: text.substring(0, 200),
        title,
        createdAt: Date.now(),
      });
      if (favs.length > 200) favs.length = 200;
      localStorage.setItem(this.storageKey, JSON.stringify(favs));
      return true;
    }

    remove(id) {
      let favs = this.getAll();
      favs = favs.filter(f => f.id !== id);
      localStorage.setItem(this.storageKey, JSON.stringify(favs));
    }

    isFavorited(textId, sentenceIndex) {
      return this.getAll().some(f => f.textId === textId && f.sentenceIndex === sentenceIndex);
    }
  }

  // ──────────── Keyboard Shortcuts Guide ────────────
  function createShortcutsOverlay() {
    const overlay = document.createElement('div');
    overlay.id = 'shortcuts-overlay';
    overlay.className = 'shortcuts-overlay hidden';
    overlay.innerHTML = `
      <div class="shortcuts-card">
        <div class="shortcuts-header">
          <h3>⌨️ Keyboard Shortcuts</h3>
          <button class="shortcuts-close" id="close-shortcuts">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div class="shortcuts-grid">
          <div class="shortcut-item"><kbd>Space</kbd><span>Play / Pause</span></div>
          <div class="shortcut-item"><kbd>←</kbd><span>Kalimat sebelumnya</span></div>
          <div class="shortcut-item"><kbd>→</kbd><span>Kalimat selanjutnya</span></div>
          <div class="shortcut-item"><kbd>B</kbd><span>Bookmark</span></div>
          <div class="shortcut-item"><kbd>F</kbd><span>Favorite kalimat</span></div>
          <div class="shortcut-item"><kbd>M</kbd><span>Ambient sound</span></div>
          <div class="shortcut-item"><kbd>+</kbd><span>Perbesar font</span></div>
          <div class="shortcut-item"><kbd>-</kbd><span>Perkecil font</span></div>
          <div class="shortcut-item"><kbd>Esc</kbd><span>Kembali</span></div>
          <div class="shortcut-item"><kbd>?</kbd><span>Shortcuts ini</span></div>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('.shortcuts-close')) {
        overlay.classList.add('hidden');
      }
    });

    return overlay;
  }

  // ──────────── Initialize Effects System ────────────
  function initEffects() {
    // Create particle canvas
    const canvas = document.createElement('canvas');
    canvas.id = 'particle-canvas';
    canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:1;';
    document.body.appendChild(canvas);

    const particles = new ParticleSystem(canvas);
    const ambientSound = new AmbientSoundSystem();
    const readingTimer = new ReadingTimer();
    const readingStats = new ReadingStats();
    const favorites = new FavoriteSentences();
    const shortcutsOverlay = createShortcutsOverlay();

    // Expose to global for integration with app.js
    window.BacainEffects = {
      particles,
      ambientSound,
      readingTimer,
      readingStats,
      favorites,
      shortcutsOverlay,
    };

    // ── Ambient Sound Panel Logic ──
    const ambientPanel = document.getElementById('ambient-panel');
    const btnAmbient = document.getElementById('btn-ambient');
    const ambientGrid = document.getElementById('ambient-grid');
    const ambientVolumeSlider = document.getElementById('ambient-volume');

    if (btnAmbient) {
      btnAmbient.addEventListener('click', () => {
        ambientPanel.classList.toggle('hidden');
      });
    }

    if (ambientGrid) {
      ambientGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('.ambience-btn');
        if (!btn) return;
        const type = btn.dataset.ambience;

        if (ambientSound.selectedAmbience === type) {
          ambientSound.stop();
          btn.classList.remove('active');
          document.querySelectorAll('.ambience-btn').forEach(b => b.classList.remove('active'));
        } else {
          ambientSound.play(type);
          document.querySelectorAll('.ambience-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        }
      });
    }

    if (ambientVolumeSlider) {
      ambientVolumeSlider.addEventListener('input', (e) => {
        ambientSound.setVolume(parseFloat(e.target.value));
      });
    }

    // ── Reading Timer Display ──
    const timerDisplay = document.getElementById('reading-timer');
    if (timerDisplay) {
      readingTimer.onUpdate = (formatted) => {
        timerDisplay.textContent = formatted;
      };
    }

    // ── Stats Panel ──
    const statsPanel = document.getElementById('stats-panel');
    const btnStats = document.getElementById('btn-stats');
    const closeStats = document.getElementById('close-stats');

    if (btnStats) {
      btnStats.addEventListener('click', () => {
        updateStatsDisplay();
        statsPanel.classList.remove('hidden');
      });
    }
    if (closeStats) {
      closeStats.addEventListener('click', () => statsPanel.classList.add('hidden'));
    }
    if (statsPanel) {
      statsPanel.addEventListener('click', (e) => {
        if (e.target === statsPanel) statsPanel.classList.add('hidden');
      });
    }

    function updateStatsDisplay() {
      const s = readingStats.stats;
      const el = document.getElementById('stats-content');
      if (!el) return;
      
      const streakEmoji = s.currentStreak >= 7 ? '🔥' : s.currentStreak >= 3 ? '⭐' : '📖';
      const hours = Math.floor(s.totalReadingMinutes / 60);
      const mins = s.totalReadingMinutes % 60;
      
      el.innerHTML = `
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">⏱️</div>
            <div class="stat-value">${hours > 0 ? hours + 'j ' : ''}${mins}m</div>
            <div class="stat-label">Total Waktu Baca</div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">📝</div>
            <div class="stat-value">${(s.totalWordsRead || 0).toLocaleString('id-ID')}</div>
            <div class="stat-label">Kata Terbaca</div>
          </div>
          <div class="stat-card streak-card">
            <div class="stat-icon">${streakEmoji}</div>
            <div class="stat-value">${s.currentStreak || 0}</div>
            <div class="stat-label">Hari Streak</div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">🏆</div>
            <div class="stat-value">${s.longestStreak || 0}</div>
            <div class="stat-label">Streak Terpanjang</div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">✅</div>
            <div class="stat-value">${s.sessionsCompleted || 0}</div>
            <div class="stat-label">Sesi Selesai</div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">💜</div>
            <div class="stat-value">${s.favoritesSaved || 0}</div>
            <div class="stat-label">Kalimat Favorit</div>
          </div>
        </div>
        ${s.currentStreak >= 3 ? `
        <div class="streak-banner">
          ${s.currentStreak >= 7 ? '🔥 Kamu lagi on fire!' : '⭐ Keren! Terus konsisten!'} 
          ${s.currentStreak} hari streak membaca!
        </div>` : ''}
      `;
    }

    // ── Favorites Panel ──
    const favsPanel = document.getElementById('favs-panel');
    const btnFavs = document.getElementById('btn-favs');
    const closeFavs = document.getElementById('close-favs');

    if (btnFavs) {
      btnFavs.addEventListener('click', () => {
        renderFavoritesPanel();
        favsPanel.classList.remove('hidden');
      });
    }
    if (closeFavs) {
      closeFavs.addEventListener('click', () => favsPanel.classList.add('hidden'));
    }
    if (favsPanel) {
      favsPanel.addEventListener('click', (e) => {
        if (e.target === favsPanel) favsPanel.classList.add('hidden');
      });
    }

    function renderFavoritesPanel() {
      const favsContent = document.getElementById('favs-content');
      if (!favsContent) return;
      const favsList = favorites.getAll();

      if (favsList.length === 0) {
        favsContent.innerHTML = '<div class="modal-empty">💜 Belum ada kalimat favorit. Double-click kalimat untuk menambahkan!</div>';
        return;
      }

      favsContent.innerHTML = favsList.map(f => {
        const date = new Date(f.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
        return `
          <div class="fav-quote-card">
            <blockquote class="fav-quote-text">"${escapeHtml(f.text)}"</blockquote>
            <div class="fav-quote-meta">
              <span>📖 ${escapeHtml(f.title)} · ${date}</span>
              <button class="fav-delete-btn" data-fav-id="${f.id}" title="Hapus">✕</button>
            </div>
          </div>
        `;
      }).join('');

      favsContent.querySelectorAll('.fav-delete-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          favorites.remove(btn.dataset.favId);
          renderFavoritesPanel();
        });
      });
    }

    // ── Double-click to favorite sentence ──
    document.addEventListener('dblclick', (e) => {
      const sentenceEl = e.target.closest('.sentence');
      if (!sentenceEl) return;

      const index = parseInt(sentenceEl.dataset.index);
      const textId = window._bacainCurrentId;
      const title = window._bacainCurrentTitle || 'Untitled';
      const text = sentenceEl.textContent.trim();

      if (!textId) return;

      const added = favorites.add(textId, index, text, title);
      if (added) {
        readingStats.addFavorite();
        // Visual feedback
        sentenceEl.classList.add('favorited');
        particles.burst(e.clientX, e.clientY, 15);
        showEffectToast('💜 Kalimat ditambahkan ke favorit!');
        setTimeout(() => sentenceEl.classList.remove('favorited'), 1500);
      } else {
        showEffectToast('Kalimat ini sudah ada di favorit', 'info');
      }
    });

    // ── Enhanced keyboard shortcuts ──
    document.addEventListener('keydown', (e) => {
      const isReader = document.getElementById('view-reader')?.classList.contains('active');
      if (!isReader) return;
      if (e.target.matches('textarea, input, select')) return;

      // F for favorite
      if (e.code === 'KeyF') {
        const activeEl = document.querySelector('.sentence.active');
        if (activeEl) {
          const evt = new MouseEvent('dblclick', { clientX: activeEl.getBoundingClientRect().x + 50, clientY: activeEl.getBoundingClientRect().y });
          activeEl.dispatchEvent(evt);
        }
      }

      // M for ambient
      if (e.code === 'KeyM') {
        if (ambientPanel) ambientPanel.classList.toggle('hidden');
      }

      // ? for shortcuts
      if (e.key === '?' || (e.shiftKey && e.code === 'Slash')) {
        shortcutsOverlay.classList.toggle('hidden');
      }

      // + / - for font size
      if (e.key === '+' || e.key === '=') {
        document.getElementById('btn-font-increase')?.click();
      }
      if (e.key === '-' || e.key === '_') {
        document.getElementById('btn-font-decrease')?.click();
      }
    });

    // ── Floating tips ──
    const tips = [
      '💡 Double-click kalimat untuk menambahkan ke favorit!',
      '🎵 Tekan M untuk mengaktifkan ambient sound',
      '⌨️ Tekan ? untuk melihat keyboard shortcuts',
      '🔖 Tekan B untuk bookmark posisi bacaan',
      '🎯 Klik kalimat mana saja untuk langsung lompat',
      '🌙 Coba switch antara dark & light mode!',
      '🎧 Atur kecepatan baca sesuai preferensimu',
    ];
    let tipIndex = 0;
    
    function showFloatingTip() {
      const existing = document.getElementById('floating-tip');
      if (existing) existing.remove();

      const isReader = document.getElementById('view-reader')?.classList.contains('active');
      if (!isReader) return;

      const tip = document.createElement('div');
      tip.id = 'floating-tip';
      tip.className = 'floating-tip';
      tip.textContent = tips[tipIndex % tips.length];
      tip.addEventListener('click', () => tip.remove());
      document.body.appendChild(tip);

      tipIndex++;

      setTimeout(() => {
        tip.classList.add('fade-out');
        setTimeout(() => tip.remove(), 500);
      }, 6000);
    }

    // Show first tip after 8 seconds, then every 90 seconds
    let tipTimeout = null;
    let tipInterval = null;

    window._bacainStartTips = () => {
      clearTimeout(tipTimeout);
      clearInterval(tipInterval);
      tipTimeout = setTimeout(() => {
        showFloatingTip();
        tipInterval = setInterval(showFloatingTip, 90000);
      }, 8000);
    };

    window._bacainStopTips = () => {
      clearTimeout(tipTimeout);
      clearInterval(tipInterval);
      const existing = document.getElementById('floating-tip');
      if (existing) existing.remove();
    };

    // ── Sentence hover micro-interactions ──
    document.addEventListener('mousemove', (e) => {
      const sentenceEl = e.target.closest('.sentence');
      if (sentenceEl && Math.random() < 0.02) {
        // Rare particle spawn on hover
        particles.burst(e.clientX, e.clientY, 2);
      }
    });
  }

  // ── Helper ──
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function showEffectToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = 'toastOut 0.3s ease forwards';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ── Start ──
  document.addEventListener('DOMContentLoaded', initEffects);
})();
