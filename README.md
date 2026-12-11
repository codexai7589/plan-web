# AI Research Engineer Plan: Jan 4 – Oct 31, 2027

A personal study website for the 10-month plan: every section, month and week, YouTube links for every video,
49 assignments (17 with Python starter kits + tests), ~180 DSA problems with video links, ML coding drills,
flashcards, a journal, an application tracker, and an **AI tutor** chat on every page.

It is a static site (plain HTML/CSS/JS, no build step needed), so it runs from your Desktop and on GitHub Pages.
Your progress is saved in your browser (localStorage). Use **Settings → Export** to back it up or move it to another computer.

## Run it on your computer

Put this folder on your Desktop as `AIML_RESEARCH_COURSE_CRACK_GOOGLE_PLAN`:

```bash
cd ~/Desktop
git clone https://github.com/codexai7589/plan-web.git AIML_RESEARCH_COURSE_CRACK_GOOGLE_PLAN
```

(Or unzip the downloaded zip into `Desktop/AIML_RESEARCH_COURSE_CRACK_GOOGLE_PLAN`.)

Then either:

- double-click `index.html`, or
- run `./start.sh` (Linux / macOS / WSL) or double-click `start.bat` (Windows). It serves the site at http://localhost:8000.
  Use this if you want the AI tutor to talk to **Ollama** on your machine.

## Deploy (CI/CD)

Every push to `main` runs GitHub Actions:

| Workflow | What it does |
|---|---|
| `ci.yml` | Rebuilds the starter-kit bundle and fails if it was not committed, validates all data (video keys, assignment/kit links, DSA format), checks JS syntax, compiles every kit and collects its tests. |
| `deploy.yml` | Builds, validates and publishes the site to the `gh-pages` branch, which **GitHub Pages** serves. |
| `links.yml` | Weekly (and whenever `videos.js` changes): checks every YouTube link and lists dead ones. Never blocks a deploy. |

Pages setting (already done when the `gh-pages` branch was first pushed): **Settings → Pages → Source: Deploy from a branch → `gh-pages` / (root)**.
The site is live at `https://codexai7589.github.io/plan-web/`.

Your normal loop:

```bash
git add -A && git commit -m "Update plan" && git push
```

## AI tutor

Open it with the 🤖 button (bottom right) or `Ctrl+/`. Choose a provider in its ⚙ settings:

| Provider | Cost | Setup |
|---|---|---|
| Google Gemini (default) | free tier | Get a key at https://aistudio.google.com/apikey |
| Ollama | free, runs on your GPU | Install https://ollama.com, run `ollama pull qwen2.5:7b`, open the site via `start.sh`/`start.bat`. To use Ollama from the GitHub Pages site, start Ollama with `OLLAMA_ORIGINS=https://codexai7589.github.io`. |
| Anthropic Claude | paid API | Key from https://console.anthropic.com. Uses the current Opus model by default (Sonnet and Haiku selectable), with server-side refusal fallbacks enabled. |
| OpenAI-compatible | varies | Any `/chat/completions` endpoint: OpenAI, Groq (free tier), OpenRouter, LM Studio. |

Keys are stored only in your browser and are never included in Export. Requests go straight from your browser to the provider.

Modes: Tutor (hints, not answers), Explain simply, Quiz me, Review my code, Mock interviewer. The tutor knows which page you are on.
Following the plan's rule, it will **not** write your from-scratch assignment, drill or DSA solutions for you.

## Starter kits (assignments/)

Each kit has a `README.md`, a Python file with function signatures and docstrings (no solutions), and a `test_*.py`
that checks your code against PyTorch/NumPy references or hand-computed numbers.

```bash
cp -r assignments/m01-w1-shapes ~/from-scratch-ml/drills/
cd ~/from-scratch-ml/drills/m01-w1-shapes
pip install numpy pytest        # kits from Month 2 on also need torch
pytest -q                       # everything fails at first; make it green
```

## Editing the plan

All content lives in `assets/js/data/`:

| File | Contents |
|---|---|
| `videos.js` | The video library. Every video has a direct link (`u`) and/or a YouTube search query (`q`) as fallback. Reference videos elsewhere by key, or inside text as `[[v:key]]`. |
| `plan.js` | Read-first, labs, method, retention, schedule, hardware, interview, applications, masters, resources, non-AI themes, scorecard, flagships. Markdown text. |
| `months.js` | Setup phase + 10 months → 4 weeks each: videos, core, stretch, DSA, done-when, exit tests. |
| `assignments.js` | All assignments. `kit:` points to a folder in `assignments/`. |
| `dsa.js` | DSA problems per week as `"Name|leetcode-slug|E/M/H"`, plus pattern templates. |
| `drills.js` | ML coding drills, practical coding, system design prompts, STAR stories. |
| `cards.js` | Starter flashcards. Add new cards at the **end** (progress is keyed by position). |
| `kits.generated.js` | Generated. Don't edit; run `node scripts/build.mjs` after changing `assignments/`. |

Before pushing:

```bash
node scripts/build.mjs && node scripts/validate.mjs
```

## About the video links

Every video shows two links: ▶ (the direct link) and 🔎 (a YouTube search for the same title). The direct IDs were
written from memory and could not be checked from the machine that built this site, so a few may be wrong.
The **Check video links** workflow tests them all on GitHub; fix any it reports in `videos.js`, or delete the `u`
field so the entry falls back to search.
