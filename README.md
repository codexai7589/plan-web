# AI Research Engineer Plan: 78 dated weeks from your start date (default Jan 4, 2027 – Jul 2, 2028)

A personal course website laid out like an online course: the week-by-week outline on the left, the lesson
(the week's math, a video, the readings, the week's project, the DSA set, the self-check) on the right.

- **Built to be read:** each week page is a short numbered path (math → videos → readings → project → DSA →
  Sunday) with one "Start / Continue" button, and a bar that shows how the 20 hours split between theory and
  hands-on work. Every video is marked **Concept** (paper notebook) or **Code-along** (editor open). Body text is
  17px with lines of about 75 characters, text contrast meets WCAG 2.2 AA in light and dark mode, focus rings are
  visible, there is a skip link, every status has an icon or text as well as a colour, and tap targets are 44px on
  touch screens. A menu on the left lists every page (Today, Course, Projects, Skills, then Practice, Library,
  Career, Track and The plan) under your current week and its Continue button; on lesson pages narrower than
  1600px it folds into a Menu button so the course outline gets the room. Search finds any week, video, project or
  topic (Ctrl/⌘ K or /). On phones a bottom tab bar holds Today, Course, Projects, Practice and Menu, and lesson
  pages get a bottom bar with Outline, Previous and Next.

- **78 dated weeks in 12 units, 20 hours a week.** Phase 1, *Interview-ready*: weeks 1–46 (Jan 4 → Nov 21, 2027).
  Interview season: weeks 47–60 (Nov 22, 2027 → Feb 27, 2028), with Phase 2 at half pace. Phase 2, *Mastery*:
  weeks 61–78 (Feb 28 → Jul 2, 2028). An optional setup week (Dec 14, 2026 – Jan 3, 2027) comes first.
- **Your start date** (Settings → Start date, `#/settings/start`): pick week 1's Monday and the site shows when the
  setup week, Phase 1, applications, the interview season and the whole plan end before you apply it. Every week,
  deadline, unit, phase and dated paragraph then moves by the same number of days: "Revisit after July 2028" reads
  "Revisit after October 2028" for a start on May 3, 2027 (the plan then ends Oct 29, 2028). The dates in this README
  are the default start. Your ticks, notes and flashcards stay with their weeks.
- **Urgency:** every week is due on its Sunday. The home page shows "Week X of 78 · due · days left", a pace bar
  against the calendar, the past weeks you haven't finished, and the next review week (every unit ends with one).
- **Math first, from scratch:** every week opens with its math (linear algebra, calculus, probability, statistics,
  optimization, information theory, learning theory): videos, problems by hand, and one of 6 tested math kits,
  then the course part uses that math the same week.
- **The course:** 392 core videos (about 300 hours) on the week pages, in watching order. 1,000 more are
  **mapped to one concept each** in the Depth library and tagged **Fix** (watch it if you're stuck on that concept)
  or **Deepen** (to go further): 1,287 different videos from a library of 1,542. The LLM-from-scratch weeks use only
  free videos: Vizuara, Karpathy, Umar Jamil and Sebastian Raschka's *Build an LLM from Scratch* series.
  Vizuara is the core teacher (372 videos), with Karpathy, 3Blue1Brown,
  MIT 18.06/18.065, Stanford CS229/CS336/CS224W/EE364A/CME295/CME296, Berkeley CS285, CMU Deep Learning Systems, the UvA deep
  learning tutorials, David Silver, MacKay, Khan Academy (multivariable calculus), StatQuest, ritvikmath, Ben Lambert,
  Meerkat Statistics, Jia-Bin Huang, Outlier, GPU MODE and others where they are the best source. Every generative model
  (VAE, GAN and WGAN-GP, flows, DDPM, score models, flow matching), DQN and the GRPO reasoning model (nanoAhaMoment)
  also has a build-from-scratch video. Plus 227 readings: the papers interviewers expect you to know, from Attention Is All You Need to DeepSeek-V3,
  process reward models, test-time compute and the jailbreak and sycophancy research.
- **Answers inside the app, nothing to look up elsewhere:** every one of the 230 math problems has a worked answer
  (behind a toggle, so you try it first), and 155 of them link the video where that derivation is worked on screen.
  Every self-check question has a model answer, and each example flagship has a full experiment plan (question,
  hypothesis, baselines, three ablations, metrics, seeds and statistics, compute on 12 GB, success criteria).
- **Self-check + ship it:** 5 questions at the end of every week (390 in all, each with a model answer); a missed one
  shows its Fix videos and the week that teaches it. Then one small LinkedIn post: the wrap-up page drafts it from the week's ship-it idea.
- **Depth library** (`#/depth`): 181 concepts in 21 areas, each with its Fix and Deepen videos, plus 48 full courses
  for when one video isn't enough.
- **A project every week, at three levels** (`#/projects`): 78 weekly projects on real data, each with a brief,
  the dataset, Level 1 (core, fits the week, counts toward progress), Level 2 (extend, if you're on pace),
  Level 3 (portfolio grade), a done-when bar, what to ship and a one-line interview answer.
- **Skills** (`#/skills`): 32 market-facing skills in three tracks (ML coding, AI engineering, GenAI coding), each
  linked to the weeks whose project practises it.
- **The Karpathy path:** 21 multi-week projects built from a blank file and checked against a reference number
  (8 builds, 11 paper replications, a classic and the flagship), each with a detailed brief, the pieces in build
  order, milestones, targets and a "teach it" step.
- **Positional encodings you can code:** the week-17 kit (`m03-w3-pe-swap`) has you implement sinusoidal, learned,
  RoPE (with position interpolation and NTK scaling) and ALiBi in one tiny GPT, then compare them at 1×, 2× and 4×
  the training length.
- **94 assignments** and **58 Python starter kits** with tests (signatures and docstrings only, no solutions),
  including Phase 2 kits for generative models, Bayesian ML, deep RL, learning theory and convex optimization,
  SSMs/self-supervised learning/GNNs and classical ML.
- **Applied track:** 20 assignments on what lab and AI-engineer interviews ask now: probability and sampling,
  classical ML, an ML debugging round, JAX and TPUs, long context, compression, decoding, practical
  online-assessment coding, agents, RAG, vector search, concurrency, serving, recommender systems, VLMs,
  RL environments, guardrails, MLOps, detection and ML system design. 19 of them come with a from-scratch kit.
- **Interview topic map** (`#/topics`): 65 topics in 16 areas, each tagged *asked now*, *next wave* or *core*, and linked
  to the week that teaches it, the kit that builds it, its videos, drills, design drills and flashcard deck.
- **My notes** (`#/notes`): 53 of your Notion study notes, each mapped to the topics it covers (listed on the topic map)
  and to the flashcards that test it; 84 cards were written from the notes and link back to them.
- **Company loops** (`#/companies`): Google DeepMind, Meta, OpenAI and Anthropic, round by round, with a readiness checklist per company.
- **Tier-1 companies** (`#/tier1`): 78 companies in 6 sectors (Big Tech 20, AI labs 19, banks and fintech 14, quant 7,
  enterprise SaaS 12, chips 6), each with its AI/ML and software domains and how much of its hiring is AI/ML (AI is the
  product / ML-heavy teams / software-first). Filter by sector, domain or AI level. Each company page
  (`#/company/<id>`) collects everything for that company:
  - **DSA: the 20 most-asked problems**, grouped by pattern, from LeetCode's company tags in two public datasets
    ([liquidslr](https://github.com/liquidslr/interview-company-wise-problems),
    [snehasishroy](https://github.com/snehasishroy/leetcode-companywise-interview-questions)), *Recent* when also asked in the
    last six months. 36 companies have fewer than 20 tagged problems; their lists are topped up from their sector's
    most-asked problems and say so. Each problem opens the course's solution video, NeetCode's, or a YouTube search.
  - **AI/ML coding drills** for its loop: the more AI/ML a company's interviews carry, the more drills it gets
    (16 to 113). Rule: general drills up to the company's AI level, drills in its domains one level higher, and every
    core drill for AI-first companies.
  - **ML and software system design** questions for each of its domains, with how the question changes at that company.
  - **Flashcards** for its domains, and a week-by-week grid into the flashback pages.
- **AI/ML coding drills** (`#/drills`): 131 timed drills in 15 areas (NumPy foundations, deep learning, transformers,
  post-training, inference, distributed training, retrieval, recommendations, vision and speech, generative models, RL,
  fraud and risk, statistics and forecasting, data engineering, agents): 105 from a blank file and 26 debug drills with
  planted bugs. Each has a spec, a done-when check, a hint, an answer key, a best-time record and a video to re-watch if
  stuck. Filter by company, area, type and week.
- **System design Q&A** (`#/design`): 78 questions, 47 ML and 31 software (17 of them the timed design drills), for
  every company domain: card fraud at a network or a bank, credit risk, ads ranking, an exchange matching engine,
  payments with a ledger and more. Each has a detailed model answer (requirements, scale, architecture, data, model,
  serving, evaluation, trade-offs, deep dives, API, failure modes), company variants, a 40-minute timer, the course
  videos that teach it with their weeks, and YouTube walkthroughs where the course has none.
- **Flashcards in plan order**: 551 built-in cards in 39 decks plus the 390 self-check questions as cards, each tied to
  the week that teaches it. New cards come in week order, only up to your current week (or Phase 1, or one week),
  and filter by company and domain. **Flashback** (`#/flashback/<week>`) puts one week on a page for a quick review:
  its math, goals, concepts, videos, DSA, self-check answers, cards, drills and design questions.
- **Spike chooser** (`#/flagship`): one deterministic rule picks your spike from the companies you target, the weeks you
  have finished, what you enjoyed and your hardware (Total = 0.35 demand + 0.25 evidence + 0.25 enjoyment + 0.15
  compute fit; a spike your hardware cannot run is ruled out; ties go to evidence, then demand). Four worked examples
  show the arithmetic, and the pick comes with a flagship project to start from.
- **DSA:** 192 LeetCode problems by pattern, each with a solution video that plays in the site, plus 64 pattern lectures.
- 14 staged practical-coding problems, a 16-checkpoint system-design template (pick “From my notes” on the
  flashcards page to review the note cards), a journal, an application tracker, a per-unit scorecard, and an
  **AI tutor** chat on every page.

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
The start script runs `tools/serve.py` (Python standard library, nothing to install). Besides serving the site, it
relays the AI tutor's **NVIDIA Nemotron** requests (NVIDIA's API does not accept calls made by web pages) and lets the
tutor reach **Ollama** on your machine. Keep its window open while you study.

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
| NVIDIA Nemotron 3 Ultra (550B) | free developer key (rate-limited) | Model `nvidia/nemotron-3-ultra-550b-a55b`, thinking on, streamed. Get a key: https://build.nvidia.com/nvidia/nemotron-3-ultra-550b-a55b → sign in → **Get API Key** → **Generate Key** → copy the `nvapi-…` key (shown once) and paste it in the tutor's ⚙. Then run `start.sh` / `start.bat`: its local helper passes the request to NVIDIA, because the API sends no CORS headers. The GitHub Pages site uses the helper too while it runs (allow "local network access" if the browser asks; in Safari use http://localhost:8000). |
| Google Gemini (default) | free tier | Get a key at https://aistudio.google.com/apikey |
| Ollama | free, runs on your GPU | Install https://ollama.com, run `ollama pull qwen2.5:7b`, open the site via `start.sh`/`start.bat`. To use Ollama from the GitHub Pages site, start Ollama with `OLLAMA_ORIGINS=https://codexai7589.github.io`. |
| Anthropic Claude | paid API | Key from https://console.anthropic.com. Uses the current Opus model by default (Sonnet and Haiku selectable), with server-side refusal fallbacks enabled. |
| OpenAI-compatible | varies | Any `/chat/completions` endpoint: OpenAI, Groq (free tier), OpenRouter, LM Studio. |

Keys are stored only in your browser and are never included in Export. You paste your own key: none is shipped with
the site. Requests go straight from your browser to the provider, except NVIDIA's, which go through the helper on your
own computer (it never stores or logs the key).

Modes: Tutor (hints, not answers), Explain simply, Quiz me, Review my code, Mock interviewer, Plan & catch-up coach.
The tutor knows which page (and which video) you are on, and gets a short snapshot of your progress: the current week,
what is done, what is overdue and this week's habits, so it can plan your days and catch-up. Any answer can be saved as
a flashcard for the current week (**＋ Add to flashcards**); **Stop** ends a long answer. Following the plan's rule, it will **not** write your from-scratch assignment,
drill or DSA solutions for you.

## Starter kits (assignments/)

Each kit has a `README.md`, a Python file with function signatures and docstrings (no solutions), and a `test_*.py`
that checks your code against PyTorch/NumPy references, numbers from the paper, or hand-computed values.
Examples: conv2d with im2col (vs `F.conv2d`), an LSTM (vs `nn.LSTM`), Chinchilla's compute-optimal model size,
ring all-reduce and ZeRO memory (the ZeRO paper's Figure 1), MoE dispatch, unbiased pass@k, exact speculative
sampling, a paged KV cache, a TopK SAE that must recover planted features, CLIP's loss, and DDPM checked with
oracle denoisers.

```bash
cp -r assignments/m01-w1-shapes ~/from-scratch-ml/drills/   # or a math kit: assignments/math-01-linear-algebra
cd ~/from-scratch-ml/drills/m01-w1-shapes
pip install numpy pytest        # kits that use torch say so in their README
pytest -q                       # everything fails at first; make it green
```

## Editing the plan

All content lives in `assets/js/data/`:

| File | Contents |
|---|---|
| `course.js` | **The course:** for each week (`"0"` = setup, `"1"`…`"78"`), the videos in watching order as `"[?][m:]YouTubeID \| [{f:concept}] why to watch it"`: `?` makes one optional, `m:` marks a math video, and every optional video carries `{f:concept}` (Fix) or `{d:concept}` (Deepen). Also the week's readings, the concepts (`concepts`, `conceptAreas`) and the Depth library's full courses (`depthCourses`). |
| `library.js` | Every YouTube video: `"ID": [title, channel, seconds]`. Add a line here before using a new ID anywhere. A 4th element `"noembed"` marks a video whose owner disabled playback on other sites (the site then shows a "Watch on YouTube" card). |
| `months.js` | The optional setup week, then 12 units of dated weeks (Monday to Sunday, back to back): each unit's phase, theme, goal, exit test and papers; each week's math (`math: { t, why, p, kit }`), core tasks, stretch, DSA, done-when, 5 self-check questions (`chk: [[question, concept], …]`), ship-it idea, and its assignment / `track` / `track2`. |
| `assignments.js` | All assignments. `kit:` (or `kits: [...]`) points to folders in `assignments/`. `wk` is the week that holds it; `track: true` marks an applied-track assignment. `validate.mjs` checks that every assignment sits in exactly one week (or a unit's exit test). |
| `projects.js` | The Karpathy-path projects: milestones, targets, what to teach, papers, videos and kits. |
| `dsa.js` | DSA problems per week as `"Name\|leetcode-slug\|E/M/H"`, plus pattern templates. |
| `dsa-videos.js` | Pattern lectures per DSA week (`dsaLearn`) and one solution video per problem slug (`dsaVideo`). |
| `drills.js` | ML coding drills (`wk` is the week a drill unlocks; `ref` is a video ID to re-watch if stuck), practical coding, system design prompts and structured design drills (`sysDesign.drills`: prompt, scale, must-cover, pitfalls, outline), STAR stories. |
| `companies.js` | The company-loops page: for each lab, its rounds (what each tests, and `prep` links into the site), topics, design drills, videos, readings and a readiness checklist. `validate.mjs` checks every link. |
| `topics.js` | The interview topic map: areas, topics (`demand`: now / next / core; `week`, `kit`, `videos`, `drills`, `designs`, `deck`, `ask`) and the demand sources it is based on. |
| `notes.js` | Your Notion study notes (the My notes page): title, Notion page id (`nid`), group (`g`), the topics each note covers (`topics`, shown on the topic map) and built-in cards that test it (`cards`, by question). Only titles and links, never note text: this repository is public. `validate.mjs` checks every topic, card and `n`. |
| `videos.js` | Channels, playlists and talks for browsing and the Non-AI page. Reference any of them, or any library ID, inside text as `[[v:key]]`. |
| `plan.js` | Read-first, labs, method, retention, the 20-hour schedule and the rules for falling behind, hardware, interview, applications, masters, resources, non-AI themes, the per-unit scorecard, flagships. Markdown text. |
| `solutions.js` | Answers: `solutions` (week → one `[videoID or "", answer]` per math problem, in `math.p` order), `checkAnswers` (week → one model answer per self-check question) and `flagshipPlans` (one plan per `PLAN.flagships` entry). `validate.mjs` checks the counts match and every video is in the library. |
| `cards.js` | Flashcards. Add new cards at the **end** (progress is keyed by position) with `w` (the week that teaches it), `lvl` (1–4: how specialised) and `dom` / `sw` (AI/ML and software domains from `tier1.js`). A card made from one of your notes carries `n: "<note id>"` and links back to it. |
| `cards-meta.js` | Week, level, domains and companies for the first 344 cards, written before cards had those fields (`cardMeta`, one row per card, in order), and level and domains for the self-check cards by concept (`checkCardMeta`). |
| `tier1.js` | Sectors, the AI/ML and software domains, the 78 Tier-1 companies (`s` sector, `ai` 1–3, `mlT` / `swT` domains, `loop` a companies.js id), and the spike chooser's spikes (`gpu`: compute fit 1–5 on a 12 GB GPU, 24 GB, free cloud, several GPUs) and worked examples. |
| `company-dsa.js` | Generated by `node scripts/company-dsa.mjs <liquidslr dir> <snehasishroy dir> <neetcode .problemSiteData.json>` from local clones of the public datasets: per company, problems as `"slug\|frequency\|r or p"` (r = recent, p = from the sector pool), the problem names and patterns, and NeetCode's solution videos. |
| `tier1-drills.js` | The drill areas, `drillMeta` (area, level, domains for the drills in drills.js) and `drillBank`: drills with `ty` `s` (from scratch) or `d` (debug, with the buggy `code`), `spec`, `check`, `hint`, `key`, `wk`, and `ref` (a course video) or `yt` (a YouTube search). |
| `tier1-design.js` | `designQA`: system design questions (`kind` ml or sw, `dom` domains, `var` company variants, `a` the model answer by section, `wk` the weeks that teach it, `v` course videos, `yv` YouTube videos from `designVideos`), and `sdMeta`, the domains of the design drills in drills.js. |
| `kits.generated.js` | Generated. Don't edit; run `node scripts/build.mjs` after changing `assignments/`. |

Dated sentences in the data carry tokens that the start date fills in (`assets/js/dates.js` lists the formats):
`⟦2028-07-02|My⟧` is a plan date ("July 2028" for the default start), `⟦2027-09-13~2027-10-31|mr⟧` a range, and
`⟦M2~M5|mro⟧` months of the non-AI calendar. Write plan dates as tokens, never as plain text; `validate.mjs` checks
every token and simulates a later start.

To add a video to a week: add its line to `library.js` (title, channel, length in seconds), then a line
`"ID | why to watch it"` under the week in `course.js` (for an optional video: `"?ID | {f:concept} why"`). Before pushing:

```bash
node scripts/build.mjs && node scripts/validate.mjs
```

`validate.mjs` names the file and line to fix for anything that doesn't match (an ID missing from the library,
a malformed line, an unknown week, a kit that doesn't exist).

## About the videos

All 1,524 checkable YouTube links (1,485 videos plus playlists and talks) were checked with YouTube's oEmbed on
Dec 13, 2026: none were dead. 158 Stanford lectures (CS336, CS229, CS229M, CS236, CS224W, CS231N, CS234, CS224R,
CME295, CME296, EE364A and a few others) have embedding turned off by their owner; the site marks them "plays on YouTube" and opens them there
instead of showing a broken player. The **Check video links** workflow repeats this every week and tells you if anything changes.

The Tier-1 pages also link 114 videos that are not part of the course and open on YouTube: 35 system-design
walkthroughs (`designVideos` in `tier1-design.js`) and 79 NeetCode solution videos (from NeetCode's problem list).
All 114 answered YouTube's oEmbed on Dec 14, 2026. Where neither the course nor these cover a drill or a design
question, the site offers a YouTube search instead of guessing a video.

Reading links that are not on YouTube (arXiv, blogs, docs, company pages) could not be checked from the environment
this site was built in. If one has moved, search its title. The company-loops page summarizes commonly reported
interview structure, not official descriptions: confirm each loop with your recruiter.
