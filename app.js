/* ============================================
   Bacain Kamu — Application Logic
   ============================================ */

(function () {
  'use strict';

  // ──────────── State ────────────
  const state = {
    // Current text data
    currentText: '',
    currentTitle: '',
    currentId: null,
    sentences: [],
    currentSentenceIndex: 0,

    // TTS
    isPlaying: false,
    isPaused: false,
    speechRate: 1.0,
    speechVolume: 1.0,
    selectedVoice: null,
    voices: [],
    utterance: null,

    // Reader settings
    fontSize: 18,
    textWidth: 700,
    lineHeight: 1.8,

    // Theme
    theme: 'dark',
  };

  // ──────────── Storage Keys ────────────
  const STORAGE_KEYS = {
    LIBRARY: 'bacain_library',
    BOOKMARKS: 'bacain_bookmarks',
    SETTINGS: 'bacain_settings',
    THEME: 'bacain_theme',
  };

  // ──────────── DOM References ────────────
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const dom = {
    // Views
    viewLanding: $('#view-landing'),
    viewReader: $('#view-reader'),

    // Tabs
    tabPaste: $('#tab-paste'),
    tabUpload: $('#tab-upload'),
    contentPaste: $('#content-paste'),
    contentUpload: $('#content-upload'),

    // Input
    textInput: $('#text-input'),
    inputTitle: $('#input-title'),
    charCount: $('#char-count'),
    btnClearText: $('#btn-clear-text'),

    // Upload
    uploadZone: $('#upload-zone'),
    fileInput: $('#file-input'),
    fileInfo: $('#file-info'),
    fileName: $('#file-name'),
    fileSize: $('#file-size'),
    btnRemoveFile: $('#btn-remove-file'),

    // Actions
    btnStartReading: $('#btn-start-reading'),

    // Recent
    recentSection: $('#recent-section'),
    recentGrid: $('#recent-grid'),

    // Reader
    btnBack: $('#btn-back'),
    readerTitle: $('#reader-title'),
    readerText: $('#reader-text'),
    readerBody: $('#reader-body'),
    progressPercent: $('#progress-percent'),
    progressWords: $('#progress-words'),
    progressBar: $('#progress-bar'),

    // Font settings
    btnFontSettings: $('#btn-font-settings'),
    fontSettingsPanel: $('#font-settings-panel'),
    btnFontDecrease: $('#btn-font-decrease'),
    btnFontIncrease: $('#btn-font-increase'),
    fontSizeDisplay: $('#font-size-display'),
    textWidthSlider: $('#text-width-slider'),
    textWidthDisplay: $('#text-width-display'),
    lineHeightSlider: $('#line-height-slider'),
    lineHeightDisplay: $('#line-height-display'),

    // Bookmark
    btnAddBookmark: $('#btn-add-bookmark'),

    // Player
    playerBar: $('#player-bar'),
    playerProgressFill: $('#player-progress-fill'),
    playerProgressInput: $('#player-progress-input'),
    playerWaveform: $('#player-waveform'),
    playerNowReading: $('#player-now-reading'),
    playerSentencePreview: $('#player-sentence-preview'),

    btnPrevSentence: $('#btn-prev-sentence'),
    btnPlayPause: $('#btn-play-pause'),
    btnNextSentence: $('#btn-next-sentence'),
    btnStop: $('#btn-stop'),

    // Speed
    btnSpeed: $('#btn-speed'),
    speedDisplay: $('#speed-display'),
    speedDropdown: $('#speed-dropdown'),

    // Volume
    btnVolume: $('#btn-volume'),
    volumeSlider: $('#volume-slider'),

    // Voice
    voiceSelect: $('#voice-select'),

    // Header
    btnLibrary: $('#btn-library'),
    btnBookmarks: $('#btn-bookmarks'),
    btnThemeToggle: $('#btn-theme-toggle'),
    logoGroup: $('#logo-group'),

    // Modals
    modalLibrary: $('#modal-library'),
    modalBookmarks: $('#modal-bookmarks'),
    closeLibrary: $('#close-library'),
    closeBookmarks: $('#close-bookmarks'),
    libraryList: $('#library-list'),
    bookmarksList: $('#bookmarks-list'),

    // Toast
    toastContainer: $('#toast-container'),
  };

  // ──────────── Initialize ────────────
  function init() {
    loadSettings();
    loadTheme();
    loadVoices();
    bindEvents();
    renderRecentCards();
  }

  // ──────────── Theme ────────────
  function loadTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved) {
      state.theme = saved;
    }
    document.documentElement.setAttribute('data-theme', state.theme);
  }

  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    localStorage.setItem(STORAGE_KEYS.THEME, state.theme);
  }

  // ──────────── Settings ────────────
  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS));
      if (saved) {
        state.fontSize = saved.fontSize || 18;
        state.textWidth = saved.textWidth || 700;
        state.lineHeight = saved.lineHeight || 1.8;
        state.speechRate = saved.speechRate || 1.0;
        state.speechVolume = saved.speechVolume || 1.0;
      }
    } catch (e) { /* ignore */ }
  }

  function saveSettings() {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify({
      fontSize: state.fontSize,
      textWidth: state.textWidth,
      lineHeight: state.lineHeight,
      speechRate: state.speechRate,
      speechVolume: state.speechVolume,
    }));
  }

  // ──────────── Library (localStorage) ────────────
  function getLibrary() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.LIBRARY)) || [];
    } catch { return []; }
  }

  function saveToLibrary(id, title, text, sentenceIndex = 0) {
    const library = getLibrary();
    const existing = library.findIndex(item => item.id === id);
    const entry = {
      id,
      title,
      text,
      sentenceIndex,
      totalSentences: splitIntoSentences(text).length,
      wordCount: text.split(/\s+/).filter(w => w).length,
      updatedAt: Date.now(),
      createdAt: existing >= 0 ? library[existing].createdAt : Date.now(),
    };
    if (existing >= 0) {
      library[existing] = entry;
    } else {
      library.unshift(entry);
    }
    // Keep only last 50 entries
    if (library.length > 50) library.length = 50;
    localStorage.setItem(STORAGE_KEYS.LIBRARY, JSON.stringify(library));
  }

  function deleteFromLibrary(id) {
    let library = getLibrary();
    library = library.filter(item => item.id !== id);
    localStorage.setItem(STORAGE_KEYS.LIBRARY, JSON.stringify(library));
  }

  // ──────────── Bookmarks ────────────
  function getBookmarks() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.BOOKMARKS)) || [];
    } catch { return []; }
  }

  function addBookmark(textId, title, sentenceIndex, sentenceText) {
    const bookmarks = getBookmarks();
    bookmarks.unshift({
      id: generateId(),
      textId,
      title,
      sentenceIndex,
      sentencePreview: sentenceText.substring(0, 80),
      createdAt: Date.now(),
    });
    if (bookmarks.length > 100) bookmarks.length = 100;
    localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(bookmarks));
  }

  function deleteBookmark(bookmarkId) {
    let bookmarks = getBookmarks();
    bookmarks = bookmarks.filter(b => b.id !== bookmarkId);
    localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(bookmarks));
  }

  // ──────────── Text Processing ────────────
  function splitIntoSentences(text) {
    if (!text.trim()) return [];
    // Split by sentence-ending punctuation or double newlines
    const raw = text.split(/(?<=[.!?…。！？])\s+|(?:\r?\n){2,}/g);
    return raw.map(s => s.trim()).filter(s => s.length > 0);
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 6);
  }

  // ──────────── Rendering ────────────
  function renderReaderText() {
    state.sentences = splitIntoSentences(state.currentText);
    if (state.sentences.length === 0) {
      dom.readerText.innerHTML = '<p style="color: var(--text-tertiary); text-align:center;">Tidak ada teks untuk ditampilkan.</p>';
      return;
    }

    dom.readerText.innerHTML = state.sentences.map((sentence, i) => {
      return `<span class="sentence" data-index="${i}">${escapeHtml(sentence)} </span>`;
    }).join('');

    // Update stats
    const totalWords = state.currentText.split(/\s+/).filter(w => w).length;
    dom.progressWords.textContent = `0 / ${totalWords} kata`;
    updateProgress();

    // Apply reader settings
    applyReaderSettings();
  }

  function applyReaderSettings() {
    dom.readerText.style.fontSize = state.fontSize + 'px';
    dom.readerText.style.lineHeight = state.lineHeight;
    dom.readerBody.style.maxWidth = state.textWidth + 'px';

    dom.fontSizeDisplay.textContent = state.fontSize + 'px';
    dom.textWidthDisplay.textContent = state.textWidth + 'px';
    dom.textWidthSlider.value = state.textWidth;
    dom.lineHeightDisplay.textContent = state.lineHeight;
    dom.lineHeightSlider.value = state.lineHeight;
  }

  function updateProgress() {
    const total = state.sentences.length;
    if (total === 0) return;
    const percent = Math.round((state.currentSentenceIndex / total) * 100);
    dom.progressPercent.textContent = percent + '%';
    dom.progressBar.style.width = percent + '%';

    // Words progress
    const totalWords = state.currentText.split(/\s+/).filter(w => w).length;
    const readWords = state.sentences
      .slice(0, state.currentSentenceIndex)
      .join(' ')
      .split(/\s+/)
      .filter(w => w).length;
    dom.progressWords.textContent = `${readWords} / ${totalWords} kata`;

    // Player progress
    const playerPercent = (state.currentSentenceIndex / total) * 100;
    dom.playerProgressFill.style.width = playerPercent + '%';
    dom.playerProgressInput.value = playerPercent;
  }

  function highlightSentence(index) {
    // Remove all highlights
    $$('.sentence.active').forEach(el => el.classList.remove('active'));
    $$('.sentence.read').forEach(el => el.classList.remove('read'));

    if (index < 0 || index >= state.sentences.length) return;

    // Mark read sentences
    for (let i = 0; i < index; i++) {
      const el = $(`.sentence[data-index="${i}"]`);
      if (el) el.classList.add('read');
    }

    // Highlight current
    const current = $(`.sentence[data-index="${index}"]`);
    if (current) {
      current.classList.add('active');
      // Scroll into view
      current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // Update player info
    dom.playerSentencePreview.textContent = state.sentences[index] || '';
    updateProgress();
  }

  function renderRecentCards() {
    const library = getLibrary();
    if (library.length === 0) {
      dom.recentSection.classList.add('hidden');
      return;
    }
    dom.recentSection.classList.remove('hidden');

    dom.recentGrid.innerHTML = library.slice(0, 6).map(item => {
      const progress = item.totalSentences > 0
        ? Math.round((item.sentenceIndex / item.totalSentences) * 100)
        : 0;
      const date = new Date(item.updatedAt).toLocaleDateString('id-ID', {
        day: 'numeric', month: 'short', year: 'numeric'
      });
      const preview = item.text.substring(0, 120).replace(/\n/g, ' ');

      return `
        <div class="recent-card" data-id="${item.id}">
          <button class="btn-delete-card" data-delete-id="${item.id}" title="Hapus">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
          <div class="recent-card-title">${escapeHtml(item.title)}</div>
          <div class="recent-card-preview">${escapeHtml(preview)}</div>
          <div class="recent-card-meta">
            <span>${date} · ${item.wordCount} kata</span>
            <div class="recent-card-progress">
              <span>${progress}%</span>
              <div class="mini-progress">
                <div class="mini-progress-fill" style="width: ${progress}%"></div>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Bind card clicks
    $$('.recent-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.btn-delete-card')) return;
        const id = card.dataset.id;
        const item = library.find(i => i.id === id);
        if (item) {
          openReader(item.id, item.title, item.text, item.sentenceIndex);
        }
      });
    });

    // Bind delete buttons
    $$('.btn-delete-card').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.deleteId;
        deleteFromLibrary(id);
        renderRecentCards();
        showToast('Dihapus dari library', 'info');
      });
    });
  }

  // ──────────── TTS (Web Speech API) ────────────
  function loadVoices() {
    function populateVoices() {
      state.voices = speechSynthesis.getVoices();
      dom.voiceSelect.innerHTML = '';

      if (state.voices.length === 0) {
        dom.voiceSelect.innerHTML = '<option value="">No voices available</option>';
        return;
      }

      // Prioritize Indonesian voices, then English
      const idVoices = state.voices.filter(v => v.lang.startsWith('id'));
      const enVoices = state.voices.filter(v => v.lang.startsWith('en'));
      const otherVoices = state.voices.filter(v => !v.lang.startsWith('id') && !v.lang.startsWith('en'));

      const ordered = [...idVoices, ...enVoices, ...otherVoices];

      ordered.forEach((voice, i) => {
        const option = document.createElement('option');
        option.value = voice.name;
        const flag = voice.lang.startsWith('id') ? '🇮🇩' : voice.lang.startsWith('en') ? '🇺🇸' : '🌐';
        option.textContent = `${flag} ${voice.name}`;
        dom.voiceSelect.appendChild(option);
      });

      // Select first Indonesian voice by default, or first available
      if (idVoices.length > 0) {
        dom.voiceSelect.value = idVoices[0].name;
        state.selectedVoice = idVoices[0];
      } else if (ordered.length > 0) {
        state.selectedVoice = ordered[0];
      }
    }

    populateVoices();
    if (speechSynthesis.onvoiceschanged !== undefined) {
      speechSynthesis.onvoiceschanged = populateVoices;
    }
  }

  function speak(text, onEnd) {
    stopSpeaking();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = state.speechRate;
    utterance.volume = state.speechVolume;

    // Set voice
    const voiceName = dom.voiceSelect.value;
    const voice = state.voices.find(v => v.name === voiceName);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = 'id-ID';
    }

    utterance.onend = () => {
      if (onEnd) onEnd();
    };

    utterance.onerror = (e) => {
      if (e.error !== 'interrupted') {
        console.error('TTS Error:', e);
      }
    };

    state.utterance = utterance;
    speechSynthesis.speak(utterance);
  }

  function stopSpeaking() {
    speechSynthesis.cancel();
    state.utterance = null;
  }

  function speakCurrentSentence() {
    if (state.currentSentenceIndex >= state.sentences.length) {
      // End of text
      pauseReading();
      showCelebration();
      return;
    }

    const sentence = state.sentences[state.currentSentenceIndex];
    highlightSentence(state.currentSentenceIndex);

    dom.playerNowReading.textContent = `Kalimat ${state.currentSentenceIndex + 1} / ${state.sentences.length}`;

    speak(sentence, () => {
      if (state.isPlaying) {
        state.currentSentenceIndex++;
        // Auto-save progress
        if (state.currentId) {
          saveToLibrary(state.currentId, state.currentTitle, state.currentText, state.currentSentenceIndex);
        }
        speakCurrentSentence();
      }
    });
  }

  function startReading() {
    if (state.sentences.length === 0) return;
    state.isPlaying = true;
    state.isPaused = false;

    dom.btnPlayPause.classList.add('is-playing');
    dom.playerWaveform.classList.add('playing');

    // Start reading timer & particles
    if (window.BacainEffects) {
      window.BacainEffects.readingTimer.start();
      window.BacainEffects.particles.start();
    }

    speakCurrentSentence();
  }

  function pauseReading() {
    state.isPlaying = false;
    state.isPaused = true;
    stopSpeaking();

    dom.btnPlayPause.classList.remove('is-playing');
    dom.playerWaveform.classList.remove('playing');

    // Pause reading timer & particles
    if (window.BacainEffects) {
      window.BacainEffects.readingTimer.pause();
      window.BacainEffects.particles.stop();
    }
  }

  function resumeReading() {
    if (state.isPaused) {
      startReading();
    }
  }

  function stopReading() {
    state.isPlaying = false;
    state.isPaused = false;
    state.currentSentenceIndex = 0;
    stopSpeaking();

    dom.btnPlayPause.classList.remove('is-playing');
    dom.playerWaveform.classList.remove('playing');

    // Stop & reset timer, stop particles, update stats
    if (window.BacainEffects) {
      const mins = window.BacainEffects.readingTimer.getMinutes();
      if (mins > 0) {
        window.BacainEffects.readingStats.addReadingTime(mins);
      }
      window.BacainEffects.readingTimer.reset();
      window.BacainEffects.particles.stop();
    }

    highlightSentence(-1);
    updateProgress();
    dom.playerNowReading.textContent = 'Siap membaca...';
    dom.playerSentencePreview.textContent = '';
  }

  // ──────────── Navigation ────────────
  function switchView(viewName) {
    $$('.view').forEach(v => v.classList.remove('active'));
    if (viewName === 'landing') {
      dom.viewLanding.classList.add('active');
      dom.playerBar.classList.add('hidden');
      // Stop tips & hide hints
      if (window._bacainStopTips) window._bacainStopTips();
      const hint = document.getElementById('shortcuts-hint');
      if (hint) hint.classList.add('hidden');
      // Stop ambient sound
      if (window.BacainEffects && window.BacainEffects.ambientSound.isPlaying) {
        window.BacainEffects.ambientSound.stop();
      }
    } else if (viewName === 'reader') {
      dom.viewReader.classList.add('active');
      dom.playerBar.classList.remove('hidden');
    }
  }

  function openReader(id, title, text, sentenceIndex = 0) {
    state.currentId = id;
    state.currentTitle = title || 'Untitled';
    state.currentText = text;
    state.currentSentenceIndex = sentenceIndex;

    // Expose current state for effects system
    window._bacainCurrentId = id;
    window._bacainCurrentTitle = state.currentTitle;

    dom.readerTitle.textContent = state.currentTitle;
    renderReaderText();
    highlightSentence(state.currentSentenceIndex);

    switchView('reader');

    // Save to library
    saveToLibrary(id, state.currentTitle, text, sentenceIndex);

    dom.playerNowReading.textContent = 'Siap membaca...';
    dom.playerSentencePreview.textContent = state.sentences[sentenceIndex] || '';

    // Start floating tips
    if (window._bacainStartTips) window._bacainStartTips();

    // Show shortcuts hint briefly
    const hint = document.getElementById('shortcuts-hint');
    if (hint) {
      hint.classList.remove('hidden');
      setTimeout(() => hint.classList.add('hidden'), 8000);
    }
  }

  // ──────────── Event Bindings ────────────
  function bindEvents() {
    // Theme toggle
    dom.btnThemeToggle.addEventListener('click', toggleTheme);

    // Logo -> home
    dom.logoGroup.addEventListener('click', () => {
      stopReading();
      switchView('landing');
      renderRecentCards();
    });

    // Tabs
    dom.tabPaste.addEventListener('click', () => switchTab('paste'));
    dom.tabUpload.addEventListener('click', () => switchTab('upload'));

    // Text input
    dom.textInput.addEventListener('input', () => {
      const len = dom.textInput.value.length;
      dom.charCount.textContent = len.toLocaleString('id-ID') + ' karakter';
    });

    dom.btnClearText.addEventListener('click', () => {
      dom.textInput.value = '';
      dom.charCount.textContent = '0 karakter';
    });

    // Upload zone
    dom.uploadZone.addEventListener('click', () => dom.fileInput.click());

    dom.uploadZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dom.uploadZone.classList.add('drag-over');
    });

    dom.uploadZone.addEventListener('dragleave', () => {
      dom.uploadZone.classList.remove('drag-over');
    });

    dom.uploadZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dom.uploadZone.classList.remove('drag-over');
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    });

    dom.fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) handleFile(file);
    });

    dom.btnRemoveFile.addEventListener('click', () => {
      dom.fileInput.value = '';
      dom.fileInfo.classList.add('hidden');
      dom.uploadZone.classList.remove('hidden');
      state._uploadedText = '';
    });

    // Start reading
    dom.btnStartReading.addEventListener('click', handleStartReading);

    // Back button
    dom.btnBack.addEventListener('click', () => {
      stopReading();
      switchView('landing');
      renderRecentCards();
    });

    // Font settings
    dom.btnFontSettings.addEventListener('click', () => {
      dom.fontSettingsPanel.classList.toggle('hidden');
    });

    dom.btnFontDecrease.addEventListener('click', () => {
      state.fontSize = Math.max(12, state.fontSize - 1);
      applyReaderSettings();
      saveSettings();
    });

    dom.btnFontIncrease.addEventListener('click', () => {
      state.fontSize = Math.min(32, state.fontSize + 1);
      applyReaderSettings();
      saveSettings();
    });

    dom.textWidthSlider.addEventListener('input', (e) => {
      state.textWidth = parseInt(e.target.value);
      applyReaderSettings();
      saveSettings();
    });

    dom.lineHeightSlider.addEventListener('input', (e) => {
      state.lineHeight = parseFloat(e.target.value);
      applyReaderSettings();
      saveSettings();
    });

    // Bookmark
    dom.btnAddBookmark.addEventListener('click', () => {
      if (!state.currentId) return;
      const sentence = state.sentences[state.currentSentenceIndex] || '';
      addBookmark(state.currentId, state.currentTitle, state.currentSentenceIndex, sentence);
      dom.btnAddBookmark.classList.add('bookmarked');
      setTimeout(() => dom.btnAddBookmark.classList.remove('bookmarked'), 2000);
      showToast('Bookmark ditambahkan! 🔖', 'success');
    });

    // Player controls
    dom.btnPlayPause.addEventListener('click', () => {
      if (state.isPlaying) {
        pauseReading();
      } else {
        startReading();
      }
    });

    dom.btnPrevSentence.addEventListener('click', () => {
      if (state.currentSentenceIndex > 0) {
        state.currentSentenceIndex--;
        if (state.isPlaying) {
          stopSpeaking();
          speakCurrentSentence();
        } else {
          highlightSentence(state.currentSentenceIndex);
          updateProgress();
        }
      }
    });

    dom.btnNextSentence.addEventListener('click', () => {
      if (state.currentSentenceIndex < state.sentences.length - 1) {
        state.currentSentenceIndex++;
        if (state.isPlaying) {
          stopSpeaking();
          speakCurrentSentence();
        } else {
          highlightSentence(state.currentSentenceIndex);
          updateProgress();
        }
      }
    });

    dom.btnStop.addEventListener('click', stopReading);

    // Player progress
    dom.playerProgressInput.addEventListener('input', (e) => {
      const percent = parseFloat(e.target.value);
      const newIndex = Math.round((percent / 100) * state.sentences.length);
      state.currentSentenceIndex = Math.min(newIndex, state.sentences.length - 1);
      dom.playerProgressFill.style.width = percent + '%';

      if (state.isPlaying) {
        stopSpeaking();
        speakCurrentSentence();
      } else {
        highlightSentence(state.currentSentenceIndex);
        updateProgress();
      }
    });

    // Speed control
    dom.btnSpeed.addEventListener('click', (e) => {
      e.stopPropagation();
      dom.speedDropdown.classList.toggle('hidden');
    });

    $$('.speed-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const speed = parseFloat(btn.dataset.speed);
        state.speechRate = speed;
        dom.speedDisplay.textContent = speed + 'x';
        $$('.speed-option').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        dom.speedDropdown.classList.add('hidden');
        saveSettings();

        // If currently playing, restart current sentence with new speed
        if (state.isPlaying) {
          stopSpeaking();
          speakCurrentSentence();
        }
      });
    });

    // Volume
    dom.volumeSlider.addEventListener('input', (e) => {
      state.speechVolume = parseFloat(e.target.value);
      saveSettings();
    });

    // Voice select
    dom.voiceSelect.addEventListener('change', () => {
      const voiceName = dom.voiceSelect.value;
      state.selectedVoice = state.voices.find(v => v.name === voiceName) || null;

      if (state.isPlaying) {
        stopSpeaking();
        speakCurrentSentence();
      }
    });

    // Click on sentence to jump
    dom.readerText.addEventListener('click', (e) => {
      const sentenceEl = e.target.closest('.sentence');
      if (sentenceEl) {
        const index = parseInt(sentenceEl.dataset.index);
        state.currentSentenceIndex = index;
        if (state.isPlaying) {
          stopSpeaking();
          speakCurrentSentence();
        } else {
          highlightSentence(index);
          updateProgress();
        }
      }
    });

    // Library modal
    dom.btnLibrary.addEventListener('click', () => {
      renderLibraryModal();
      dom.modalLibrary.classList.remove('hidden');
    });
    dom.closeLibrary.addEventListener('click', () => dom.modalLibrary.classList.add('hidden'));
    dom.modalLibrary.addEventListener('click', (e) => {
      if (e.target === dom.modalLibrary) dom.modalLibrary.classList.add('hidden');
    });

    // Bookmarks modal
    dom.btnBookmarks.addEventListener('click', () => {
      renderBookmarksModal();
      dom.modalBookmarks.classList.remove('hidden');
    });
    dom.closeBookmarks.addEventListener('click', () => dom.modalBookmarks.classList.add('hidden'));
    dom.modalBookmarks.addEventListener('click', (e) => {
      if (e.target === dom.modalBookmarks) dom.modalBookmarks.classList.add('hidden');
    });

    // Close dropdowns on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.speed-control')) {
        dom.speedDropdown.classList.add('hidden');
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      // Only in reader view
      if (!dom.viewReader.classList.contains('active')) return;

      if (e.code === 'Space' && !e.target.matches('textarea, input')) {
        e.preventDefault();
        if (state.isPlaying) pauseReading();
        else startReading();
      }

      if (e.code === 'ArrowLeft') {
        if (state.currentSentenceIndex > 0) {
          state.currentSentenceIndex--;
          if (state.isPlaying) {
            stopSpeaking();
            speakCurrentSentence();
          } else {
            highlightSentence(state.currentSentenceIndex);
            updateProgress();
          }
        }
      }

      if (e.code === 'ArrowRight') {
        if (state.currentSentenceIndex < state.sentences.length - 1) {
          state.currentSentenceIndex++;
          if (state.isPlaying) {
            stopSpeaking();
            speakCurrentSentence();
          } else {
            highlightSentence(state.currentSentenceIndex);
            updateProgress();
          }
        }
      }

      if (e.code === 'Escape') {
        stopReading();
        switchView('landing');
        renderRecentCards();
      }

      // B for bookmark
      if (e.code === 'KeyB' && !e.target.matches('textarea, input')) {
        dom.btnAddBookmark.click();
      }
    });
  }

  // ──────────── Tab Switching ────────────
  function switchTab(tab) {
    $$('.tab-btn').forEach(b => b.classList.remove('active'));
    $$('.tab-content').forEach(c => c.classList.remove('active'));

    if (tab === 'paste') {
      dom.tabPaste.classList.add('active');
      dom.contentPaste.classList.add('active');
    } else {
      dom.tabUpload.classList.add('active');
      dom.contentUpload.classList.add('active');
    }
  }

  // ──────────── File Handling ────────────
  function handleFile(file) {
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      showToast('File terlalu besar! Maksimal 10MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      state._uploadedText = e.target.result;
      dom.fileName.textContent = file.name;
      dom.fileSize.textContent = formatFileSize(file.size);
      dom.uploadZone.classList.add('hidden');
      dom.fileInfo.classList.remove('hidden');
      showToast('File berhasil dimuat! 📄', 'success');
    };
    reader.onerror = () => {
      showToast('Gagal membaca file.', 'error');
    };
    reader.readAsText(file);
  }

  function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  // ──────────── Start Reading Handler ────────────
  function handleStartReading() {
    let text = '';
    let title = '';

    // Check which tab is active
    if (dom.contentPaste.classList.contains('active')) {
      text = dom.textInput.value.trim();
      title = dom.inputTitle.value.trim() || 'Untitled ' + new Date().toLocaleDateString('id-ID');
    } else {
      text = (state._uploadedText || '').trim();
      title = dom.fileName.textContent || 'Uploaded File';
    }

    if (!text) {
      showToast('Tolong masukkan atau upload teks terlebih dahulu! ✍️', 'error');
      return;
    }

    const id = generateId();
    openReader(id, title, text, 0);
  }

  // ──────────── Modals ────────────
  function renderLibraryModal() {
    const library = getLibrary();
    if (library.length === 0) {
      dom.libraryList.innerHTML = '<div class="modal-empty">📚 Library kosong. Mulai baca sesuatu!</div>';
      return;
    }

    dom.libraryList.innerHTML = library.map(item => {
      const progress = item.totalSentences > 0
        ? Math.round((item.sentenceIndex / item.totalSentences) * 100)
        : 0;
      return `
        <div class="modal-item" data-lib-id="${item.id}">
          <div class="modal-item-icon">📖</div>
          <div class="modal-item-info">
            <div class="modal-item-title">${escapeHtml(item.title)}</div>
            <div class="modal-item-desc">${item.wordCount} kata · ${progress}% dibaca</div>
          </div>
          <div class="modal-item-action">
            <button class="modal-item-btn" data-delete-lib="${item.id}" title="Hapus">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Bind library item clicks
    dom.libraryList.querySelectorAll('.modal-item').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('.modal-item-btn')) return;
        const id = el.dataset.libId;
        const item = library.find(i => i.id === id);
        if (item) {
          dom.modalLibrary.classList.add('hidden');
          stopReading();
          openReader(item.id, item.title, item.text, item.sentenceIndex);
        }
      });
    });

    dom.libraryList.querySelectorAll('[data-delete-lib]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteFromLibrary(btn.dataset.deleteLib);
        renderLibraryModal();
        renderRecentCards();
        showToast('Dihapus dari library', 'info');
      });
    });
  }

  function renderBookmarksModal() {
    const bookmarks = getBookmarks();
    if (bookmarks.length === 0) {
      dom.bookmarksList.innerHTML = '<div class="modal-empty">🔖 Belum ada bookmark. Tekan B saat membaca untuk menambahkan!</div>';
      return;
    }

    dom.bookmarksList.innerHTML = bookmarks.map(bm => {
      const date = new Date(bm.createdAt).toLocaleDateString('id-ID', {
        day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
      });
      return `
        <div class="modal-item" data-bm-id="${bm.id}" data-bm-text-id="${bm.textId}" data-bm-index="${bm.sentenceIndex}">
          <div class="modal-item-icon">🔖</div>
          <div class="modal-item-info">
            <div class="modal-item-title">${escapeHtml(bm.title)} — Kalimat ${bm.sentenceIndex + 1}</div>
            <div class="modal-item-desc">${escapeHtml(bm.sentencePreview)} · ${date}</div>
          </div>
          <div class="modal-item-action">
            <button class="modal-item-btn" data-delete-bm="${bm.id}" title="Hapus">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Bind bookmark item clicks
    dom.bookmarksList.querySelectorAll('.modal-item').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('.modal-item-btn')) return;
        const textId = el.dataset.bmTextId;
        const sentenceIndex = parseInt(el.dataset.bmIndex);
        const library = getLibrary();
        const item = library.find(i => i.id === textId);
        if (item) {
          dom.modalBookmarks.classList.add('hidden');
          stopReading();
          openReader(item.id, item.title, item.text, sentenceIndex);
        } else {
          showToast('Teks tidak ditemukan di library.', 'error');
        }
      });
    });

    dom.bookmarksList.querySelectorAll('[data-delete-bm]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteBookmark(btn.dataset.deleteBm);
        renderBookmarksModal();
        showToast('Bookmark dihapus', 'info');
      });
    });
  }

  // ──────────── Toast ────────────
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'toastOut 0.3s ease forwards';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ──────────── Celebration ────────────
  function showCelebration() {
    // Trigger confetti
    if (window.BacainEffects) {
      window.BacainEffects.particles.confetti(100);
      window.BacainEffects.readingStats.completedSession();

      const mins = window.BacainEffects.readingTimer.getMinutes();
      if (mins > 0) {
        window.BacainEffects.readingStats.addReadingTime(mins);
      }
      const totalWords = state.currentText.split(/\s+/).filter(w => w).length;
      window.BacainEffects.readingStats.addWordsRead(totalWords);
    }

    const totalWords = state.currentText.split(/\s+/).filter(w => w).length;
    const timeStr = window.BacainEffects ? window.BacainEffects.readingTimer.getFormatted() : '—';

    const overlay = document.createElement('div');
    overlay.className = 'celebration-overlay';
    overlay.innerHTML = `
      <div class="celebration-card">
        <div class="celebration-emoji">🎉</div>
        <div class="celebration-title">Selesai Membaca!</div>
        <div class="celebration-subtitle">Kamu telah menyelesaikan "${escapeHtml(state.currentTitle)}"</div>
        <div class="celebration-stats">
          <div class="celebration-stat">
            <div class="celebration-stat-value">${totalWords}</div>
            <div class="celebration-stat-label">Kata</div>
          </div>
          <div class="celebration-stat">
            <div class="celebration-stat-value">${state.sentences.length}</div>
            <div class="celebration-stat-label">Kalimat</div>
          </div>
          <div class="celebration-stat">
            <div class="celebration-stat-value">${timeStr}</div>
            <div class="celebration-stat-label">Waktu</div>
          </div>
        </div>
        <button class="celebration-btn" id="celebration-close">Keren! 🚀</button>
      </div>
    `;
    document.body.appendChild(overlay);

    overlay.querySelector('#celebration-close').addEventListener('click', () => {
      overlay.style.animation = 'fadeIn 0.3s ease reverse';
      setTimeout(() => overlay.remove(), 300);
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.style.animation = 'fadeIn 0.3s ease reverse';
        setTimeout(() => overlay.remove(), 300);
      }
    });
  }

  // ──────────── Utilities ────────────
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // ──────────── Start ────────────
  document.addEventListener('DOMContentLoaded', init);
})();
