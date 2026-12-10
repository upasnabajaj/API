/**
 * HUE STORY — Emotion-driven colour palette generator
 * ---------------------------------------------------
 * Local demo version with clearly labelled sample data.
 * The actual Anything API (api.gyanl.com) will be connected in the next step.
 */

(() => {
  'use strict';

  // --------------------------------------------------
  // SAMPLE DATA (demo palettes)
  // Replace this with a call to the Anything API later.
  // --------------------------------------------------
  const SAMPLE_PALETTES = [
    {
      id: 'sunday-kitchen',
      title: 'Sunday Kitchen',
      mood: 'Nostalgia, warmth, and the comfort of being known',
      source: "The quiet warmth of my grandmother's kitchen on a Sunday morning, sunlight on the tiled floor...",
      story: "This palette holds the hush of a slow morning\u2014the kind that smells of butter and tea leaves. Creamy tile and worn wood gather around a gentle, sunlit gold, while a whisper of dried herbs and faded linen remembers hands that have cooked the same meal a hundred times with love.",
      keywords: ['grandmother', 'kitchen', 'sunday', 'morning', 'warm', 'home', 'family', 'cooking', 'breakfast', 'tea', 'coffee'],
      colors: [
        { name: 'Buttered Tile', hex: '#F2E6D0' },
        { name: 'Sunlit Gold', hex: '#D9B06A' },
        { name: 'Worn Wood', hex: '#A46A4A' },
        { name: 'Dried Sage', hex: '#8A9A7B' },
        { name: 'Linen Shadow', hex: '#6E6259' }
      ]
    },
    {
      id: 'sea-glass',
      title: 'After the Rain',
      mood: 'Relief, clarity, and a quiet beginning',
      source: "The smell of rain on hot pavement and the feeling that everything could start over.",
      story: "A storm has just passed and the world feels rinsed clean. Soft vapour and puddle-grey make room for a clear, hopeful blue, while deep petrol and wet stone hold the memory of the downpour. It is the colour of taking a deep breath and beginning again.",
      keywords: ['rain', 'storm', 'after', 'petrichor', 'fresh', 'start', 'over', 'relief', 'clean', 'pavement', 'water'],
      colors: [
        { name: 'Passing Vapour', hex: '#EDF2F2' },
        { name: 'Puddle Sky', hex: '#A9C7D4' },
        { name: 'Clear Hour', hex: '#6F97A8' },
        { name: 'Wet Stone', hex: '#6B6F73' },
        { name: 'Deep Petrol', hex: '#2F4A52' }
      ]
    },
    {
      id: 'first-love',
      title: 'Pressed Petal',
      mood: 'Tenderness, vulnerability, and the ache of something sweet',
      source: "A first love that felt like spring \u2014 delicate, thrilling, and a little bit terrifying.",
      story: "Like a flower kept inside a book, this palette preserves a feeling too tender to touch. Blush and petal pink carry the flutter of new affection, grounded by wine-dark longing and the soft green of a season that changed you forever.",
      keywords: ['love', 'first', 'romance', 'spring', 'heart', 'tender', 'crush', 'date', 'butterflies', 'kiss', 'pink'],
      colors: [
        { name: 'Love Letter', hex: '#F6EFEA' },
        { name: 'Blush Bloom', hex: '#E8C9C2' },
        { name: 'Wild Petal', hex: '#D48C8A' },
        { name: 'Pressed Stem', hex: '#7A8C72' },
        { name: 'Keepsake Wine', hex: '#6A3E42' }
      ]
    },
    {
      id: 'night-drive',
      title: 'Midnight Drive',
      mood: 'Freedom, solitude, and the electric hush of the night',
      source: "Driving alone at night with the windows down, city lights blurring past, music up loud.",
      story: "The road is empty and the night feels infinite. Sodium streetlight and blurred neon cut through deep indigo air, while asphalt and chrome hold the steady hum of motion. This is a palette for the kind of solitude that feels like freedom.",
      keywords: ['night', 'drive', 'city', 'lights', 'alone', 'music', 'car', 'dark', 'neon', 'midnight', 'road'],
      colors: [
        { name: 'Streetlight', hex: '#F2D9A6' },
        { name: 'Blurred Neon', hex: '#D16A7A' },
        { name: 'Indigo Air', hex: '#3E4C6D' },
        { name: 'Asphalt', hex: '#2C2C2E' },
        { name: 'Chrome Glow', hex: '#9AA3A8' }
      ]
    },
    {
      id: 'summer-shore',
      title: 'Salt & Light',
      mood: 'Ease, brightness, and the luxury of doing nothing',
      source: "A slow summer afternoon by the sea, salt on my skin and nowhere to be.",
      story: "This palette tastes like salt and sun. Bleached sand and seafoam drift into a generous, open blue, anchored by sun-baked terracotta and a stripe of deep coastal water. It remembers the afternoon you let time forget you.",
      keywords: ['summer', 'beach', 'sea', 'ocean', 'vacation', 'sun', 'salt', 'sand', 'holiday', 'coast', 'swim'],
      colors: [
        { name: 'Bleached Sand', hex: '#F3E9D7' },
        { name: 'Seafoam', hex: '#CFE3D8' },
        { name: 'Open Water', hex: '#7FAEB8' },
        { name: 'Sunbaked Clay', hex: '#D8A07A' },
        { name: 'Deep Coast', hex: '#2F5F6B' }
      ]
    },
    {
      id: 'forest-hush',
      title: 'Moss & Silence',
      mood: 'Grounded, still, and quietly alive',
      source: "Walking through a forest after it rained, everything green and smelling of earth.",
      story: "The forest keeps its own kind of time. Misty lichen and fern-light greens breathe against the dark, steady browns of bark and soil. This palette is an invitation to slow down, listen closely, and feel held by something older than worry.",
      keywords: ['forest', 'green', 'nature', 'trees', 'walk', 'hike', 'earth', 'moss', 'woods', 'calm', 'quiet', 'mountain'],
      colors: [
        { name: 'Morning Mist', hex: '#E8ECE6' },
        { name: 'Lichen', hex: '#B7C4A8' },
        { name: 'Fern Shade', hex: '#6E8A64' },
        { name: 'Bark', hex: '#6A4F3C' },
        { name: 'Forest Floor', hex: '#3B3A2F' }
      ]
    }
  ];

  // --------------------------------------------------
  // DOM
  // --------------------------------------------------
  const memoryInput = document.getElementById('memory-input');
  const charCurrent = document.getElementById('char-current');
  const translateBtn = document.getElementById('translate-btn');
  const resultSection = document.getElementById('result');
  const paletteTitle = document.getElementById('palette-title');
  const paletteMood = document.getElementById('palette-mood');
  const paletteSource = document.getElementById('palette-source');
  const swatchesContainer = document.getElementById('swatches');
  const storyText = document.getElementById('story-text');
  const toast = document.getElementById('copy-toast');
  const toastMessage = document.getElementById('toast-message');

  let currentPaletteId = SAMPLE_PALETTES[0].id;
  let toastTimer = null;
  let isAnimating = false;

  // --------------------------------------------------
  // Utilities
  // --------------------------------------------------
  function normalizeText(str) {
    return (str || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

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

  function getLuminance(hex) {
    const clean = hex.replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean;
    const r = parseInt(full.slice(0, 2), 16) / 255;
    const g = parseInt(full.slice(2, 4), 16) / 255;
    const b = parseInt(full.slice(4, 6), 16) / 255;
    // relative luminance approximation
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function isLight(hex) {
    return getLuminance(hex) > 0.68;
  }

  // --------------------------------------------------
  // Palette selection (simple keyword matching for demo)
  // --------------------------------------------------
  function pickPalette(input) {
    const text = normalizeText(input);

    if (!text) {
      // pick a random sample different from current
      const choices = SAMPLE_PALETTES.filter(p => p.id !== currentPaletteId);
      return choices[Math.floor(Math.random() * choices.length)];
    }

    let best = null;
    let bestScore = 0;

    SAMPLE_PALETTES.forEach(palette => {
      let score = 0;
      palette.keywords.forEach(keyword => {
        if (text.includes(keyword)) {
          // longer keyword matches get a bit more weight
          score += 1 + Math.min(keyword.length / 10, 0.6);
        }
      });
      if (score > bestScore) {
        bestScore = score;
        best = palette;
      }
    });

    // If nothing matches, fall back to a gentle rotation
    if (!best) {
      const currentIndex = SAMPLE_PALETTES.findIndex(p => p.id === currentPaletteId);
      const nextIndex = (currentIndex + 1) % SAMPLE_PALETTES.length;
      return SAMPLE_PALETTES[nextIndex];
    }

    // Avoid returning the exact same palette if possible
    if (best.id === currentPaletteId && SAMPLE_PALETTES.length > 1) {
      const alt = SAMPLE_PALETTES.find(p => p.id !== currentPaletteId);
      // only switch if we had a weak match
      if (bestScore < 1.5 && alt) return alt;
    }

    return best;
  }

  // --------------------------------------------------
  // Rendering
  // --------------------------------------------------
  function renderPalette(palette, sourceText) {
    currentPaletteId = palette.id;

    paletteTitle.textContent = palette.title;
    paletteMood.textContent = palette.mood;

    const source = sourceText && sourceText.trim()
      ? sourceText.trim()
      : palette.source;
    paletteSource.textContent = '"' + truncate(source, 110) + '"';

    storyText.textContent = palette.story;

    swatchesContainer.innerHTML = palette.colors.map((color, index) => {
      const light = isLight(color.hex);
      const hintClass = light ? 'swatch-copy-hint is-dark' : 'swatch-copy-hint';
      const safeName = escapeHTML(color.name);
      const safeHex = escapeHTML(color.hex.toUpperCase());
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
            <p class="swatch-hex">${safeHex}</p>
            <p class="swatch-copied" aria-hidden="true">Copied</p>
          </div>
        </button>
      `;
    }).join('');
  }

  function showPalette(palette, sourceText) {
    if (isAnimating) return;
    isAnimating = true;

    // animate out
    resultSection.classList.add('is-swapping');

    // after the fade out, swap content and fade in
    setTimeout(() => {
      renderPalette(palette, sourceText);
      // force reflow not needed; next frame will pick up the transition
      requestAnimationFrame(() => {
        resultSection.classList.remove('is-swapping');
        isAnimating = false;
      });
    }, 260);
  }

  // --------------------------------------------------
  // Copy to clipboard
  // --------------------------------------------------
  async function copyToClipboard(text) {
    // Try modern API first
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (e) {
        // fall through to legacy method
      }
    }

    // Legacy fallback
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
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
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
    const name = swatchEl.getAttribute('data-name');
    if (!hex) return;

    copyToClipboard(hex).then(success => {
      if (success) {
        showToast(hex + ' copied to clipboard');
        // inline feedback on the swatch
        swatchEl.classList.add('copied');
        setTimeout(() => swatchEl.classList.remove('copied'), 1200);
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

  function handleTranslate() {
    const input = memoryInput.value.trim();

    // subtle loading state (simulates the future API call)
    translateBtn.classList.add('is-loading');
    translateBtn.disabled = true;
    const btnText = translateBtn.querySelector('.btn-text');
    const originalText = btnText.textContent;
    btnText.textContent = 'Translating';

    // pick a palette using the sample "logic"
    const palette = pickPalette(input);

    // Simulate a small, pleasant delay (will be replaced by real API latency)
    const delay = 650 + Math.random() * 450;

    setTimeout(() => {
      showPalette(palette, input);

      // restore button
      translateBtn.classList.remove('is-loading');
      translateBtn.disabled = false;
      btnText.textContent = originalText;

      // On small screens, bring the result into view
      if (window.innerWidth < 800) {
        const top = resultSection.getBoundingClientRect().top + window.scrollY - 24;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
    }, delay);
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
    // Render the default sample palette
    renderPalette(SAMPLE_PALETTES[0], '');

    // Character counter
    memoryInput.addEventListener('input', updateCharCount);
    updateCharCount();

    // Submit handlers
    translateBtn.addEventListener('click', handleTranslate);
    memoryInput.addEventListener('keydown', handleInputKeydown);

    // Delegated click handler for swatches
    swatchesContainer.addEventListener('click', (e) => {
      const swatch = e.target.closest('.swatch');
      if (swatch) handleSwatchClick(swatch);
    });

    // Allow Enter key on a focused swatch (button already handles this,
    // but we also support copy feedback consistently)
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
