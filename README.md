# HUE STORY

**Every feeling has a colour.**

HUE STORY is an emotion-driven colour palette generator that translates personal memories, feelings, and experiences into meaningful colour palettes. It was built for **Exercise 05 – Build with the Anything API**.

## Live site

- Repository: https://github.com/upasnabajaj/API
- GitHub Pages (once Pages is enabled for `main` / root): https://upasnabajaj.github.io/API/

## What it does

- Lets a user describe a memory or feeling.
- Sends that input to the Anything API (by Gyan Lakhwani) using a custom endpoint.
- Displays a generated palette (5 colours), palette name, colour names, hex codes, and a description/story.
- Supports copy-to-clipboard for hex codes.
- Includes loading, empty-input, invalid-response, timeout, and network/offline error states with retry.

## Tech

- Plain **HTML, CSS, JavaScript** (no build tools)
- Deployable on **GitHub Pages**

## Anything API integration

- Base API: `https://api.gyanl.com/`
- Endpoint used by the app: `memory-palette`
- Actual request format:

```text
https://api.gyanl.com/memory-palette?feeling=<user_input>&fields=palette_name,colours,description
```

- Example successful request (used for raw JSON screenshot):

```text
https://api.gyanl.com/memory-palette?feeling=a%20warm%20family%20kitchen%20filled%20with%20the%20smell%20of%20fresh%20bread&fields=palette_name,colours,description
```

- Example JSON response (actual):

```json
{
  "palette_name": "Nostalgia Dreams",
  "colours": ["#C41E3A", "#FFD700", "#4A90E2", "#2D5016", "#F4A460"],
  "description": "A warm and evocative palette inspired by cherished childhood memories, blending deep reds of summer sunsets, golden hour light, cool blues of rainy afternoons, forest greens from nature walks, and sandy tones of beach days."
}
```

## API testing notes (completed)

The following checks were performed against the live Anything API (requests kept limited):

1. **Three endpoint tests (inspected JSON):**
   - `memory-palette?feeling=...&fields=palette_name,colours,description` (used by app) — returned valid palette JSON.
   - `feeling-colours?mood=lonely%20night%20drive%20through%20the%20city&fields=palette_name,colours,description` — returned valid palette JSON.
   - `colour-story?memory=asdfghjkl%20purple%20banana%20zzzz&fields=palette_name,colours,description` — returned valid palette JSON (nonsense input still produced a creative palette).

2. **Repeated endpoint test (same endpoint twice):**
   - Requested `memory-palette` with the same input twice and received different responses (confirming generative/variable output).

3. **Input verification:**
   - Confirmed the app passes the actual user input via the `feeling` query parameter (no hardcoded prompt).

4. **UI/behavior checks (manual):**
   - Loading state ("Mixing your feelings...")
   - Empty input handling
   - Invalid/unexpected response handling (defensive parsing + error state)
   - Slow network timeout handling (15s timeout + retry)
   - Offline/network error handling + retry
   - Hex code copy-to-clipboard with feedback
   - Responsive layout

## Run locally

From the project folder:

```bash
python3 -m http.server 5173 --bind 127.0.0.1
```

Then open: http://127.0.0.1:5173/

## Notes

- The Anything API is generative, so responses for the same input can vary.
- Very short/vague inputs (e.g. "kitchen") may produce less literal palettes; descriptive inputs yield more relevant results.
