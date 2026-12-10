/**
 * HUE STORY — Emotion-driven colour palette generator
 * ---------------------------------------------------
 * Final submission version (Exercise 05 – Build with the Anything API)
 * Connects to the Anything API by Gyan Lakhwani: https://api.gyanl.com/
 *
 * API notes (from inspection during development):
 * - Endpoint pattern: https://api.gyanl.com/<custom-endpoint>?<params>&fields=...
 * - Example tested response (memory-palette):
 *   {
 *     "palette_name": "Nostalgia Dawn",
 *     "colours": ["#FFB347","#8B7D6B","#D4A5A5","#9DB4C4","#F5E6D3"],
 *     "description": "A warm, muted palette..."
 *   }
 * - The API can return creative/variable responses for the same input.
 * - This app requests palette_name, colours, colour_names, description.
 *   It parses defensively in case the response shape varies.
 */

(() => {
  'use strict';

  // --------------------------------------------------
  // Configuration
  // --------------------------------------------------
  const API_BASE = 'https://api.gyanl.com';
  const API_ENDPOINT = 'memory-palette'; // custom endpoint (Anything API)
  const API_FIELDS = 'palette_name,colours,description';
  const API_PARAM_NAME = 'feeling';
  const REQUEST_TIMEOUT_MS = 15000;

  // --------------------------------------------------
  // DOM
  // --------------------------------------------------
  const memoryInput = document.getElementById('memory-input');
  const charCurrent = document.getElementById('char-current');
  const translateBtn = document.getElementById('translate-btn');
  const btnText = translateBtn.querySelector('.btn-text');
  const resultSection = document.getElementById('result');
  const paletteTitle = document.getElementById('palette-title');
  const paletteMood = document.getElementById('palette-mood');
  const paletteSource = document.getElementById('palette-source');
  const swatchesContainer = document.getElementById('swatches');
  const storyText = document.getElementById('story-text');
  const toast = document.getElementById('copy-toast');
  const toastMessage = document.getElementById('toast-message');
  const statusArea = document.getElementById('status-area');
  const compSwatches = [
    document.getElementById('comp-1'),
    document.getElementById('comp-2'),
    document.getElementById('comp-3'),
    document.getElementById('comp-4'),
    document.getElementById('comp-5')
  ].filter(Boolean);

  const DEFAULT_COMPOSITION = ['#E43D12', '#EFB11D', '#FFA2B6', '#D6536D', '#EBE9E1'];

  let toastTimer = null;
  let isAnimating = false;
  let activeController = null;
  let lastRequest = null; // { input }

  // --------------------------------------------------
  // Utilities
  // --------------------------------------------------
  function truncate(str, max) {
    const s = (str || '').trim();
    if (s.length <= max) return s;
    return s.slice(0, max - 1).trimEnd() + '\u2026';
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeHex(value) {
    if (typeof value !== 'string') return null;
    let v = value.trim();
    if (!v) return null;
    if (v[0] !== '#') v = '#' + v;
    // expand #abc -> #aabbcc
    if (/^#[0-9a-fA-F]{3}$/.test(v)) {
      v = '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
    }
    if (/^#[0-9a-fA-F]{6}$/.test(v)) {
      return v.toUpperCase();
    }
    return null;
  }

  function getLuminance(hex) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function isLight(hex) {
    return getLuminance(hex) > 0.68;
  }

  function toTitleCase(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\b\w/g, c => c.toUpperCase());
  }

  function hexToHsl(hex) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;
    const d = max - min;
    if (d !== 0) {
      s = d / (1 - Math.abs(2 * l - 1));
      switch (max) {
        case r: h = ((g - b) / d) % 6; break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h = Math.round(h * 60);
      if (h < 0) h += 360;
    }
    return { h, s: Math.round(s * 100), l: Math.round(l * 100) };
  }

  // Fallback poetic name generator (used only when the API doesn't provide colour names).
  // This is a local, deterministic UI fallback – the colours themselves still come from the API.
  function fallbackColourName(hex, index) {
    const { h, s, l } = hexToHsl(hex);
    let hueName = 'Stone';
    if (s < 10) {
      hueName = l > 80 ? 'Cloud' : (l < 25 ? 'Ink' : 'Ash');
    } else if (h < 15) hueName = 'Ember';
    else if (h < 35) hueName = 'Clay';
    else if (h < 55) hueName = 'Honey';
    else if (h < 90) hueName = 'Moss';
    else if (h < 150) hueName = 'Fern';
    else if (h < 200) hueName = 'Tide';
    else if (h < 250) hueName = 'Dusk';
    else if (h < 290) hueName = 'Plum';
    else if (h < 330) hueName = 'Rose';
    else hueName = 'Ember';

    let qualifier = 'Quiet';
    if (l > 85) qualifier = 'Pale';
    else if (l > 65) qualifier = 'Soft';
    else if (l > 40) qualifier = 'Warm';
    else if (l > 20) qualifier = 'Deep';
    else qualifier = 'Night';

    // avoid repetitive "Pale Cloud" style when very neutral
    if (s < 10 && l > 90) return 'Soft Light';
    if (s < 10 && l < 12) return 'Deep Shadow';

    // small variety by index so names don't collide too much
    const alternates = {
      'Pale Ember': 'Blush Glow',
      'Soft Ember': 'Faded Coral',
      'Warm Honey': 'Golden Hour',
      'Deep Dusk': 'Midnight Blue',
      'Soft Tide': 'Sea Glass',
      'Warm Clay': 'Baked Earth'
    };
    const name = qualifier + ' ' + hueName;
    return alternates[name] || name;
  }

  // --------------------------------------------------
  // API response parsing (defensive)
  // --------------------------------------------------
  function extractArray(payload, keys) {
    for (const key of keys) {
      const v = payload[key];
      if (Array.isArray(v)) return v;
    }
    // sometimes nested
    for (const key of ['palette', 'data', 'result']) {
      const nested = payload[key];
      if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
        for (const k of keys) {
          if (Array.isArray(nested[k])) return nested[k];
        }
      }
    }
    return null;
  }

  function extractString(payload, keys) {
    for (const key of keys) {
      const v = payload[key];
      if (typeof v === 'string' && v.trim()) return v.trim();
    }
    for (const key of ['palette', 'data', 'result']) {
      const nested = payload[key];
      if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
        for (const k of keys) {
          const v = nested[k];
          if (typeof v === 'string' && v.trim()) return v.trim();
        }
      }
    }
    return null;
  }

  function parseColours(rawColours) {
    if (!Array.isArray(rawColours)) return [];
    const colours = [];

    rawColours.forEach((item, index) => {
      if (typeof item === 'string') {
        // could be "#AABBCC" or "AABBCC" or "Name - #AABBCC"
        const hexMatch = item.match(/#?[0-9a-fA-F]{6}\b|#?[0-9a-fA-F]{3}\b/);
        const hex = normalizeHex(hexMatch ? hexMatch[0] : item);
        if (hex) {
          // see if the string also contains a name
          let name = item.replace(hexMatch ? hexMatch[0] : '', '').replace(/[-–:|]/g, ' ').trim();
          name = name.replace(/^#/, '').trim();
          colours.push({ hex, name: name || null, index });
        }
        return;
      }

      if (item && typeof item === 'object') {
        const hex = normalizeHex(item.hex || item.color || item.colour || item.value || item.code || '');
        if (hex) {
          const name = (item.name || item.label || item.title || item.colour_name || item.color_name || '').toString().trim() || null;
          colours.push({ hex, name, index });
        }
      }
    });

    return colours;
  }

  function normalizePaletteResponse(payload, sourceInput) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new Error('INVALID_RESPONSE');
    }

    // The Anything API may return the fields at top level (as observed in testing).
    const rawColours = extractArray(payload, ['colours', 'colors', 'palette', 'swatches']);
    const colours = parseColours(rawColours || []);

    if (colours.length < 3) {
      throw new Error('INVALID_COLOURS');
    }

    // limit to 5 for the layout
    const finalColours = colours.slice(0, 5);

    // names may be provided separately
    const rawNames = extractArray(payload, ['colour_names', 'color_names', 'names']);
    const names = Array.isArray(rawNames) ? rawNames : [];

    const palette = {
      title: toTitleCase(extractString(payload, ['palette_name', 'name', 'title']) || 'Untitled Palette'),
      description: extractString(payload, ['description', 'story', 'meaning', 'summary']) || 'A palette shaped from the feeling you shared.',
      mood: extractString(payload, ['mood', 'feeling', 'tone', 'vibe']) || '',
      source: sourceInput,
      colours: finalColours.map((c, i) => {
        const providedName = (c.name || (typeof names[i] === 'string' ? names[i].trim() : '') || '').trim();
        return {
          hex: c.hex,
          name: providedName || fallbackColourName(c.hex, i)
        };
      }),
      raw: payload
    };

    // Derive a mood line if the API didn't give one explicitly
    if (!palette.mood) {
      palette.mood = deriveMoodLine(palette.description);
    }

    return palette;
  }

  function deriveMoodLine(description) {
    const d = (description || '').trim();
    if (!d) return 'A feeling, translated into colour.';
    // Use the first sentence/phrase as a compact mood line
    const match = d.match(/^[^.!?]+[.!?]?/);
    const first = match ? match[0].trim() : d;
    if (first.length <= 90) return first;
    return truncate(first, 90);
  }

  // --------------------------------------------------
  // API call
  // --------------------------------------------------
  function buildApiUrl(input) {
    const url = new URL(API_BASE + '/' + encodeURIComponent(API_ENDPOINT));
    url.searchParams.set(API_PARAM_NAME, input);
    url.searchParams.set('fields', API_FIELDS);
    return url.toString();
  }

  async function fetchPalette(input, signal) {
    const url = buildApiUrl(input);

    let response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: signal
      });
    } catch (err) {
      if (err && err.name === 'AbortError') {
        throw err;
      }
      // Network error / offline / CORS / DNS
      const networkError = new Error('NETWORK_ERROR');
      networkError.cause = err;
      throw networkError;
    }

    if (!response.ok) {
      const httpError = new Error('HTTP_ERROR');
      httpError.status = response.status;
      throw httpError;
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      // Try to parse anyway; if it fails, treat as invalid
      try {
        const text = await response.text();
        return JSON.parse(text);
      } catch (e) {
        const err = new Error('INVALID_JSON');
        throw err;
      }
    }

    try {
      return await response.json();
    } catch (e) {
      const err = new Error('INVALID_JSON');
      err.cause = e;
      throw err;
    }
  }

  // --------------------------------------------------
  // Rendering
  // --------------------------------------------------
  function renderPalette(palette) {
    paletteTitle.textContent = palette.title;
    paletteMood.textContent = palette.mood || '';
    paletteSource.textContent = '"' + palette.source.trim() + '"';
    storyText.textContent = palette.description;

    swatchesContainer.innerHTML = palette.colours.map((color, index) => {
      const light = isLight(color.hex);
      const hintClass = light ? 'swatch-copy-hint is-dark' : 'swatch-copy-hint';
      const safeName = escapeHTML(color.name);
      const safeHex = escapeHTML(color.hex);
      return `
        <button 
          type="button" 
          class="swatch" 
          data-hex="${safeHex}" 
          data-name="${safeName}"
          aria-label="Copy ${safeName} ${safeHex}"
          style="animation-delay: ${index * 40}ms"
        >
          <div class="swatch-color" style="background-color: ${safeHex};">
            <span class="${hintClass}">Copy hex</span>
          </div>
          <div class="swatch-info">
            <p class="swatch-name">${safeName}</p>
            <div class="swatch-hex-row">
              <p class="swatch-hex">
                <span class="swatch-hex-icon" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect x="9" y="9" width="10" height="10" stroke="currentColor" stroke-width="1.8"/>
                    <path d="M7 15H5V5H15V7" stroke="currentColor" stroke-width="1.8"/>
                  </svg>
                </span>
                <span>${safeHex}</span>
              </p>
              <p class="swatch-copied" aria-hidden="true">Copied!</p>
            </div>
          </div>
        </button>
      `;
    }).join('');
  }

  function updateComposition(colours) {
    const source = (colours && colours.length ? colours.map(c => c.hex) : DEFAULT_COMPOSITION).slice(0, 5);
    // pad if fewer than 5
    while (source.length < 5) {
      source.push(DEFAULT_COMPOSITION[source.length] || '#D9D2C8');
    }
    compSwatches.forEach((el, i) => {
      const hex = source[i] || DEFAULT_COMPOSITION[i];
      el.style.backgroundColor = hex;
    });
  }

  function showPalette(palette) {
    if (isAnimating) {
      // if mid-animation, just render immediately
      renderPalette(palette);
      updateComposition(palette.colours);
      resultSection.classList.remove('is-swapping');
      isAnimating = false;
      return;
    }
    isAnimating = true;
    resultSection.classList.add('is-swapping');

    setTimeout(() => {
      renderPalette(palette);
      updateComposition(palette.colours);
      requestAnimationFrame(() => {
        resultSection.classList.remove('is-swapping');
        isAnimating = false;
      });
    }, 240);
  }

  function setResultVisible(visible) {
    resultSection.classList.toggle('is-hidden', !visible);
  }

  // --------------------------------------------------
  // Status / errors / loading
  // --------------------------------------------------
  function clearStatus() {
    statusArea.innerHTML = '';
    statusArea.className = 'status-area';
  }

  function renderStatus({ type, label, title, message, showRetry, retryLabel }) {
    statusArea.className = 'status-area status-area--' + type;
    const retryHtml = showRetry
      ? `<div class="status-actions">
           <button type="button" class="btn-secondary" id="retry-btn">
             <span>${escapeHTML(retryLabel || 'Try again')}</span>
           </button>
         </div>`
      : '';

    statusArea.innerHTML = `
      <div class="status-inner" role="${type === 'error' ? 'alert' : 'status'}" aria-live="polite">
        <p class="status-label">${escapeHTML(label || '')}</p>
        <h3 class="status-title">${escapeHTML(title || '')}</h3>
        <p class="status-message">${escapeHTML(message || '')}</p>
        ${retryHtml}
      </div>
    `;

    const retryBtn = document.getElementById('retry-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        if (lastRequest && lastRequest.input) {
          handleTranslate(lastRequest.input);
        } else {
          memoryInput.focus();
        }
      });
    }
  }

  function showLoading(input) {
    setResultVisible(false);
    renderStatus({
      type: 'loading',
      label: 'Mixing',
      title: 'Mixing your feelings...',
      message: 'We\'re stirring your memory into colour. Hang tight for a moment.',
      showRetry: false
    });
  }

  function showEmptyState() {
    setResultVisible(false);
    renderStatus({
      type: 'empty',
      label: 'A small nudge',
      title: 'Every palette begins with a feeling',
      message: 'Describe a memory, a place, a person, or a moment in the field above. A sentence or two is all it needs.',
      showRetry: false
    });
    memoryInput.focus();
  }

  function showErrorState(kind, detail) {
    setResultVisible(false);

    let title = 'Something went wrong';
    let message = 'We could not create a palette right now. Please try again.';

    if (kind === 'network') {
      title = 'Could not reach the colour studio';
      message = 'The Anything API could not be reached. Check your connection, or try again in a moment. If you are offline, reconnect and retry.';
    } else if (kind === 'timeout') {
      title = 'This is taking longer than expected';
      message = 'The request took too long to respond. The network may be slow. Please try again.';
    } else if (kind === 'invalid') {
      title = 'The response was not what we expected';
      message = 'The API returned something we could not read as a palette. You can try again, or rephrase your memory.';
    } else if (kind === 'http') {
      title = 'The palette could not be created';
      message = 'The API responded with an error' + (detail ? ' (' + detail + ')' : '') + '. Please try again in a moment.';
    }

    renderStatus({
      type: 'error',
      label: 'Something went awry',
      title,
      message,
      showRetry: true,
      retryLabel: 'Try again'
    });
  }

  // --------------------------------------------------
  // Copy to clipboard
  // --------------------------------------------------
  async function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (e) {
        // fall through to legacy
      }
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'absolute';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function showToast(message) {
    toastMessage.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 1800);
  }

  function handleSwatchClick(swatchEl) {
    const hex = swatchEl.getAttribute('data-hex');
    if (!hex) return;
    const hint = swatchEl.querySelector('.swatch-copy-hint');
    copyToClipboard(hex).then(success => {
      if (success) {
        showToast(hex + ' copied to clipboard');
        swatchEl.classList.add('copied');
        if (hint) hint.textContent = 'Copied!';
        setTimeout(() => {
          swatchEl.classList.remove('copied');
          if (hint) hint.textContent = 'Copy hex';
        }, 1200);
      } else {
        showToast('Could not copy. Please copy manually.');
      }
    });
  }

  // --------------------------------------------------
  // Interaction
  // --------------------------------------------------
  function updateCharCount() {
    const len = memoryInput.value.length;
    charCurrent.textContent = String(len);
    const countEl = charCurrent.parentElement;
    if (len > 240) {
      countEl.classList.add('near-limit');
    } else {
      countEl.classList.remove('near-limit');
    }
  }

  function setLoading(isLoading) {
    translateBtn.classList.toggle('is-loading', isLoading);
    translateBtn.disabled = isLoading;
    btnText.textContent = isLoading ? 'Mixing...' : 'Translate into colours';
  }

  async function handleTranslate(forcedInput) {
    const input = (typeof forcedInput === 'string' ? forcedInput : memoryInput.value).trim();

    if (!input) {
      showEmptyState();
      return;
    }

    // Abort any in-flight request (we keep requests limited by not firing parallel ones)
    if (activeController) {
      activeController.abort();
    }
    const controller = new AbortController();
    activeController = controller;
    lastRequest = { input };

    setLoading(true);
    showLoading(input);

    // Timeout handling
    const timeoutId = setTimeout(() => {
      controller.abort(new DOMException('Timeout', 'TimeoutError'));
    }, REQUEST_TIMEOUT_MS);

    try {
      const payload = await fetchPalette(input, controller.signal);
      clearTimeout(timeoutId);

      // If this request was superseded, ignore
      if (activeController !== controller) return;

      const palette = normalizePaletteResponse(payload, input);
      clearStatus();
      setResultVisible(true);
      showPalette(palette);

      // On small screens, bring the result into view
      if (window.innerWidth < 800) {
        const top = resultSection.getBoundingClientRect().top + window.scrollY - 24;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
    } catch (err) {
      clearTimeout(timeoutId);
      if (activeController !== controller) return;

      if (err && err.name === 'AbortError') {
        // Distinguish our timeout from a manual abort (manual abort happens when a new request starts)
        // If it was a timeout, we set a specific reason
        if (err.message === 'Timeout' || err instanceof DOMException && lastRequest && lastRequest.input === input) {
          // Could be timeout or superseded; check if we are still the active one
          showErrorState('timeout');
        } else {
          // superseded by a newer request; do nothing
          return;
        }
      } else if (err && err.message === 'NETWORK_ERROR') {
        showErrorState('network');
      } else if (err && err.message === 'HTTP_ERROR') {
        showErrorState('http', err.status);
      } else if (err && (err.message === 'INVALID_JSON' || err.message === 'INVALID_RESPONSE' || err.message === 'INVALID_COLOURS')) {
        console.warn('[Hue Story] Invalid API response:', err, err.cause || '');
        showErrorState('invalid');
      } else {
        console.warn('[Hue Story] Unexpected error:', err);
        showErrorState('network');
      }
    } finally {
      if (activeController === controller) {
        activeController = null;
        setLoading(false);
      }
    }
  }

  function handleInputKeydown(e) {
    // Cmd/Ctrl + Enter to submit
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleTranslate();
    }
  }

  // --------------------------------------------------
  // Init
  // --------------------------------------------------
  function init() {
    // Initial state: show a quiet prompt (no fake/sample palette)
    setResultVisible(false);
    updateComposition(DEFAULT_COMPOSITION);
    renderStatus({
      type: 'idle',
      label: 'Begin',
      title: 'Your story is waiting for its colours',
      message: 'Write a memory or feeling above, then press "Translate into colours" to generate a palette from it.',
      showRetry: false
    });

    // Character counter
    memoryInput.addEventListener('input', updateCharCount);
    updateCharCount();

    // Submit handlers
    translateBtn.addEventListener('click', () => handleTranslate());
    memoryInput.addEventListener('keydown', handleInputKeydown);

    // Delegated click handler for swatches
    swatchesContainer.addEventListener('click', (e) => {
      const swatch = e.target.closest('.swatch');
      if (swatch) handleSwatchClick(swatch);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
