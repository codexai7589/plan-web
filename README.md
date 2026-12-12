# AI Research Engineer Plan: Jan 4 – Oct 31, 2027

A personal course website for the 10-month plan, laid out like an online course: the week-by-week outline on the
left, the lesson (a video, the readings, the assignment, a project, the DSA set) on the right.

- **The course:** 544 videos placed week by week, in watching order (266 core, about 230 hours, plus optional depth),
  from a library of 799. **Vizuara** is the core teacher (258 of the course videos), with Karpathy, Stanford CS336,
  GPU MODE, 3Blue1Brown, Umar Jamil and others where they are the best source. Every video has a note on why to
  watch it and what to focus on, and plays inside the site (except 24 Stanford lectures, see the end of this page). Every week and every applied
  track has at least one long, in-depth lecture (40+ minutes) among its core videos, not only short explainers.
- **The Karpathy path:** 21 projects built from a blank file and checked against a reference number
  (8 builds, 11 paper replications, a classic and the flagship), each with milestones, targets and a "teach it" step.
- **69 assignments** and **45 Python starter kits** with tests (signatures and docstrings only, no solutions).
- **Applied track:** 20 weeks carry a second assignment on what lab and AI-engineer interviews ask now: probability
  and sampling, classical ML, an ML debugging round, JAX and TPUs, long context, compression, decoding, practical
  online-assessment coding, agents, RAG, vector search, concurrency, serving, recommender systems, VLMs,
  RL environments, guardrails, MLOps, detection and ML system design. 19 of them come with a from-scratch kit.
- **Interview topic map** (`#/topics`): 63 topics in 16 areas, each tagged *asked now*, *next wave* or *core*, and linked
  to the week that teaches it, the kit that builds it, its videos, drills, design drills and flashcard deck, plus
  questions to answer out loud.
- **Company loops** (`#/companies`): Google DeepMind, Meta, OpenAI and Anthropic, round by round: what each round
  tests, where on this site you prepare for it, videos and readings, and a readiness checklist per company.
- **DSA:** 192 LeetCode problems by pattern, each with a solution video that plays in the site, plus 64 pattern lectures.
- 27 timed ML coding drills, 14 staged practical-coding problems, 17 system-design drills with answer keys and a
  16-checkpoint template, 194 flashcards in 20 decks, a journal, an application tracker, and an **AI tutor** chat on every page.

It is a static site (plain HTML/CSS/JS, no build step needed), so it runs from your Desktop and on GitHub Pages.
Your progress is saved in your browser (localStorage). Use **Settings → Export** to back it up or move it to another computer.

## Run it on your computer

Put this folder on your Desktop as `AIML_RESEARCH_COURSE_CRACK_GOOGLE_PLAN`:

```bash
cd ~/Desktop
git clone https://github.com/codexai7589/plan-web.git AIML_RESEARCH_COURSE_CRACK_GOOGLE_PLAN
```

(Or unzip the downloaded zip into `Desktop/AIML_RESEARCH_COURSE_CRACK_GOOGLE_PLAN`.)

Then run `./start.sh` (Linux / macOS / WSL) or double-click `start.bat` (Windows). It serves the site at
http://localhost:8000. Double-clicking `index.html` also opens it, but YouTube refuses to play videos inside a page
opened as a file, so use the start script (or the GitHub Pages link) for the course.
The start script is also what lets the AI tutor talk to **Ollama** on your machine.

## Deploy (CI/CD)

Every push to `main` runs GitHub Actions:

| Workflow | What it does |
|---|---|
| `ci.yml` | Rebuilds the starter-kit bundle and fails if it was not committed, validates all data (every video ID is in the library, week keys, assignment/project/kit links, DSA format), checks JS syntax, compiles every kit and collects its tests (CPU-only PyTorch and CPU JAX are installed for that). |
| `deploy.yml` | Builds, validates and publishes the site to the `gh-pages` branch, which **GitHub Pages** serves. |
| `links.yml` | Weekly, and whenever `library.js` or `videos.js` changes: checks every video with YouTube oEmbed, lists dead ones and videos whose owners turned off embedding. Never blocks a deploy. |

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

Modes: Tutor (hints, not answers), Explain simply, Quiz me, Review my code, Mock interviewer. The tutor knows which
page (and which video) you are on. Following the plan's rule, it will **not** write your from-scratch assignment,
drill or DSA solutions for you.

## Starter kits (assignments/)

Each kit has a `README.md`, a Python file with function signatures and docstrings (no solutions), and a `test_*.py`
that checks your code against PyTorch/NumPy references, numbers from the paper, or hand-computed values.
Examples: conv2d with im2col (vs `F.conv2d`), an LSTM (vs `nn.LSTM`), Chinchilla's compute-optimal model size,
ring all-reduce and ZeRO memory (the ZeRO paper's Figure 1), MoE dispatch, unbiased pass@k, exact speculative
sampling, a paged KV cache, a TopK SAE that must recover planted features, CLIP's loss, and DDPM checked with
oracle denoisers.

```bash
cp -r assignments/m01-w1-shapes ~/from-scratch-ml/drills/
cd ~/from-scratch-ml/drills/m01-w1-shapes
pip install numpy pytest        # kits that use torch say so in their README
pytest -q                       # everything fails at first; make it green
```

## Editing the plan

All content lives in `assets/js/data/`:

| File | Contents |
|---|---|
| `course.js` | **The course:** for each week (`"0"` = setup, `"m.w"`), the videos in watching order as `"YouTubeID \| why to watch it"` (a leading `?` makes one optional), and the week's readings. |
| `library.js` | Every YouTube video: `"ID": [title, channel, seconds]`. Add a line here before using a new ID anywhere. A 4th element `"noembed"` marks a video whose owner disabled playback on other sites (the site then shows a "Watch on YouTube" card). |
| `months.js` | Setup phase + 10 months → 4 weeks each: goals, core tasks, stretch, DSA topic, done-when, exit tests, papers. |
| `assignments.js` | All assignments. `kit:` (or `kits: [...]`) points to folders in `assignments/`. `track: true` marks an applied-track assignment; the week that holds it says `track: "<id>"` in `months.js`. |
| `projects.js` | The Karpathy-path projects: milestones, targets, what to teach, papers, videos and kits. |
| `dsa.js` | DSA problems per week as `"Name\|leetcode-slug\|E/M/H"`, plus pattern templates. |
| `dsa-videos.js` | Pattern lectures per DSA week (`dsaLearn`) and one solution video per problem slug (`dsaVideo`). |
| `drills.js` | ML coding drills (each `ref` is a video ID to re-watch if stuck), practical coding, system design prompts and structured design drills (`sysDesign.drills`: prompt, scale, must-cover, pitfalls, outline), STAR stories. |
| `companies.js` | The company-loops page: for each lab, its rounds (what each tests, and `prep` links into the site), topics, design drills, videos, readings and a readiness checklist. `validate.mjs` checks every link. |
| `topics.js` | The interview topic map: areas, topics (`demand`: now / next / core; `week`, `kit`, `videos`, `drills`, `designs`, `deck`, `ask`) and the demand sources it is based on. |
| `videos.js` | Channels, playlists and talks for browsing and the Non-AI page. Reference any of them, or any library ID, inside text as `[[v:key]]`. |
| `plan.js` | Read-first, labs, method, retention, schedule, hardware, interview, applications, masters, resources, non-AI themes, scorecard, flagships. Markdown text. |
| `cards.js` | Starter flashcards. Add new cards at the **end** (progress is keyed by position). |
| `kits.generated.js` | Generated. Don't edit; run `node scripts/build.mjs` after changing `assignments/`. |

To add a video to a week: add its line to `library.js` (title, channel, length in seconds), then a line
`"ID | why to watch it"` under the week in `course.js`. Before pushing:

```bash
node scripts/build.mjs && node scripts/validate.mjs
```

`validate.mjs` names the file and line to fix for anything that doesn't match (an ID missing from the library,
a malformed line, an unknown week, a kit that doesn't exist).

## About the videos

All 838 YouTube links (799 videos plus channels and playlists) were checked with YouTube's oEmbed on Dec 12, 2026:
none were dead. 24 Stanford lectures (16 from CS336, 8 from CS229)
have embedding turned off by their owner; the site marks them "plays on YouTube" and opens them there instead of
showing a broken player. The **Check video links** workflow repeats this every week and tells you if anything changes.

Reading links that are not on YouTube (arXiv, blogs, docs, company pages) could not be checked from the environment
this site was built in. If one has moved, search its title. The company-loops page summarizes commonly reported
interview structure, not official descriptions: confirm each loop with your recruiter.
