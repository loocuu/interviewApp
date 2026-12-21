# Senior Frontend Interview Drill

A lightweight React + TypeScript quiz app built for senior/staff frontend and React interview preparation.

## What's Inside

- **100 curated questions** in [`src/data/questions.json`](src/data/questions.json) across **10 categories** (10 questions each, mix of `senior` and `staff` difficulty):
  1. React Internals & Rendering (`react-internals`)
  2. Hooks & State Architecture (`hooks-and-state`)
  3. JavaScript Deep Dive (`javascript-core`)
  4. TypeScript Mastery (`typescript`)
  5. Web & React Performance (`performance`)
  6. CSS, Layout & Styling Systems (`css-and-layout`)
  7. Browser APIs, DOM & Networking (`browser-and-dom`)
  8. Security & Accessibility (`security-and-a11y`)
  9. Testing, Tooling & Build Systems (`testing-and-tooling`)
  10. System Design & Senior Leadership (`architecture-and-leadership`)
- **Setup screen**: pick **Random Mix (All Categories)**, a specific category, or **Surprise category**, and choose any question count (`5`–`100` via presets, slider, or exact input).
- **Quiz runner**: instant explanations, inline code & snippet formatting, option shuffling, progress tracking, and keyboard shortcuts (`A`–`D` / `1`–`4` to answer, `Enter` / `→` for next).
- **Results & review**: score & timing summary, category breakdown, filterable review (`All` / `Missed` / `Correct`), **Retry Missed**, and **Drill Weakest Category**. Progress persists in `localStorage`.

## Commands

```bash
npm install
npm run dev          # Start local dev server
npm run validate-db  # Validate src/data/questions.json schema & distribution
npm run build        # Type-check and build production bundle
npm run preview      # Preview production build
```

## Adding Questions

Append new entries to the `questions` array in `src/data/questions.json` matching the schema:

```json
{
  "id": "ri-11",
  "category": "react-internals",
  "difficulty": "senior",
  "question": "Your question with optional `inline code`?",
  "code": "// optional code block",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "correctIndex": 0,
  "explanation": "Why the answer is correct and what traps to avoid.",
  "readMore": {
    "title": "Preserving and Resetting State — React Docs",
    "url": "https://react.dev/learn/preserving-and-resetting-state"
  },
  "tags": ["tag-one", "tag-two"]
}
```

Then run `npm run validate-db` to verify uniqueness, valid category IDs, and balanced option indices.
