window.PORTFOLIO = {
  profile: {
    name: "Ahmad Irfan",
    fullName: "Ahmad Irfan Bin Anizan",
    role: "AI systems builder",
    place: "Cheras, Selangor, Malaysia",
    email: "a.irfan.243168@gmail.com",
    linkedin: "https://www.linkedin.com/in/ahmad-irfan-94a8662b4",
    resume: "assets/resume.pdf",
    hero: {
      kicker: "Computer Science undergraduate, UTP",
      caption:
        "I direct AI to build real systems, then prove they work. Every project below shipped with a model in the loop and a check that could fail.",
      cta: "Tell me what you need",
    },
    pitch:
      "{count} projects, built on one habit: a model proposes, a check decides. AI does the typing, I own the architecture, the judgement calls and the evidence.",
    about: [
      "I am a Computer Science undergraduate at Universiti Teknologi PETRONAS, and almost everything here was built with a model in the loop. That is not an apology. Directing one well is the skill: writing the brief, choosing the shape, refusing the shortcut, then proving the result.",
      "My work sits where AI agents meet operations software: an orchestrator that plans and verifies its own steps, a shop that runs itself with exactly two human gates, a job agent that stops before it submits anything on its own, a pathway explorer that cites Malaysia's own circulars.",
      "The unglamorous half is where I spend the time. A claim needs a verifier. A human decision needs a gate it cannot slip past. A join needs a rule that fails loudly instead of guessing. AI can write all of that quickly. Knowing what must not be trusted is the part it cannot do for me.",
      "Outside code I run events and photograph them. I directed an Islamic festival on a budget over RM32,000 and managed a RM72,477 exchange budget for a student trip to Japan. Same habit: decide who approves what, write it down, then execute.",
    ],
    method: {
      lead: "AI is the lever.",
      leadAccent: "Verification is the job.",
      sub:
        "Anyone can ask a model for a website. The difference between a demo and a system is what happens after the first draft, so here is the loop I actually run.",
      steps: [
        {
          title: "I write the brief, not the prompt",
          body:
            "Scope, stack, constraints, what done means, what must never happen. A vague ask gets a vague build, so the thinking happens before a single line is generated."
        },
        {
          title: "I decide the shape",
          body:
            "Where the boundary sits, what owns the data, which decisions need a human. Models are fast at filling a structure and poor at choosing one that survives a year."
        },
        {
          title: "A check has to be able to fail",
          body:
            "Tests, a headless browser run at three widths, links fetched for a 200, numbers re-derived from the raw data. If a gate cannot fail, it is decoration. Several of mine caught real bugs, including two of my own."
        },
        {
          title: "I read the failure, not the summary",
          body:
            "When something breaks I trace the cause: the blank avatar frame, the row that double-booked, the plan that said 100 percent GPU while it ran on the CPU. The model reports success too easily, so the log is the truth."
        },
        {
          title: "Taste is the part left over",
          body:
            "Knowing what good looks like, when a card feels empty, when a number needs a caveat, when to stop building. That is the judgement I am actually developing here, project after project."
        }
      ]
    },
    skills: [
      { group: "Languages", items: ["Python", "TypeScript", "JavaScript", "Java", "C++", "SQL", "Go", "R", "PHP"] },
      { group: "AI and agents", items: ["Agent tool loops", "MCP", "Prompt and brief design", "Local models", "Evaluation gates", "Prompt-injection testing"] },
      { group: "Build and ship", items: ["FastAPI", "Express", "React", "Next.js", "Streamlit", "Docker", "SQLite", "PostgreSQL", "Cloudflare Workers"] },
      { group: "Data and cloud", items: ["pandas", "Power BI", "Power Automate", "Azure Vision", "Azure Speech", "D1", "R2"] },
      { group: "Craft", items: ["Blender", "DaVinci Resolve", "Lightroom", "Photoshop", "Illustrator", "ffmpeg"] },
      { group: "Spoken", items: ["Malay, native", "English, full professional", "Japanese, basic"] }
    ],
    education: [
      { school: "Universiti Teknologi PETRONAS", detail: "BSc Computer Science", note: "2024 to present, CGPA 3.27" },
      { school: "Universiti Teknologi PETRONAS", detail: "Foundation in Computer Science", note: "2023 to 2024, CGPA 3.52" },
      { school: "MRSM Kepala Batas", detail: "Sijil Pelajaran Malaysia", note: "2018 to 2023, 7A 3B" }
    ],
    achievements: [
      "Third place, Proton Business Study Case Challenge (Northern), 2025",
      "Finalist, Science and Engineering Design Exhibition, 2025",
      "Finalist, Microsoft AI4 Hackathon, 2025"
    ]
  },

  categories: [
    { id: "agents", label: "AI and agents" },
    { id: "product", label: "Products" },
    { id: "web", label: "Web" },
    { id: "tools", label: "Tools" },
    { id: "creative", label: "Film and decks" },
    { id: "coursework", label: "Coursework" }
  ],

  projects: [
    {
      id: "krew",
      name: "krew",
      tagline: "A multi-agent orchestrator with a dashboard, accounts and a proof gate",
      category: "agents",
      status: "Active",
      year: "2026",
      stack: ["Python", "Kiro CLI", "Stdlib HTTP", "Telegram"],
      summary:
        "A portable orchestrator that turns a plain request into a brief, fans the steps out to parallel agents, verifies the result, repairs it, then reviews it. It runs on the standard library plus a CLI, with a live dashboard in a single HTML page.",
      highlights: [
        "A brief compiler turns a request into a kind, a deliverable and an acceptance list without calling a model at all.",
        "The acceptance gate runs proof that already exists in the repo, pytest or npm test, and falls back to a syntax check on what changed.",
        "Per-user workspaces, rate limits, security headers and an append-only audit log after each login, run and stop.",
        "A Telegram chat binds to one session, so every message from a phone continues the same conversation."
      ],
      proof: "222 offline tests, 25 live hardening checks over real TLS, 7 restart checks."
    },
    {
      id: "krew-api",
      name: "krew-api",
      tagline: "The same orchestrator with a swappable engine and eight providers",
      category: "agents",
      status: "Active",
      year: "2026",
      stack: ["Python", "MCP", "Anthropic", "OpenAI-compatible", "Gemini"],
      summary:
        "A fork of krew that runs either on a subscription CLI or on your own provider key, decided at one seam. Eight providers are supported across three wire formats, and the tool loop underneath does not change.",
      highlights: [
        "A cost table turns credits into money, so a run reports what it spent in dollars rather than tokens.",
        "A minimal MCP client lets the agent use external tool servers without pulling in a framework.",
        "Credentials live in a write-only store, so the dashboard can say a key exists but never show it."
      ],
      proof: "139 tests, including a real child process killed by the stop route."
    },
    {
      id: "jarvis",
      name: "J.A.R.V.I.S. Mark VIII",
      tagline: "An assistant with a desktop brain and an Android body",
      category: "agents",
      status: "Complete",
      year: "2025",
      stack: ["Python", "Kotlin", "Android", "Local models"],
      summary:
        "A tactical assistant built as a pair: a Python brain on the desktop and an Android companion that carries the microphone and the notifications.",
      highlights: [
        "The phone captures voice and notifications, so the capture layer stays up while the desktop sleeps.",
        "Voice commands map to explicit tool calls rather than free-form shell execution."
      ]
    },
    {
      id: "council",
      name: "Hermes Engineering Council",
      tagline: "Models that plan, build and attack software cannot fake a pass",
      category: "agents",
      status: "Archived",
      year: "2026",
      stack: ["Python", "Telegram", "git worktrees", "LLM APIs"],
      summary:
        "A Telegram-controlled council that plans, builds, tests, attacks and judges real software inside an isolated git workspace. Approval is not a vote: it is a deterministic verifier that has to pass.",
      highlights: [
        "Each stage works on its own branch, so a failed proposal leaves the tree untouched.",
        "The judge reads verifier output, not model prose, before it can approve a merge."
      ]
    },
    {
      id: "orchestrator",
      name: "Hermes Orchestrator",
      tagline: "Cost-gated debate between local CLIs and a paid judge",
      category: "agents",
      status: "Archived",
      year: "2026",
      stack: ["Python", "Antigravity CLI", "Codex CLI", "Notion API"],
      summary:
        "A pipeline that uses subscription CLIs for the heavy lifting, runs an adversarial review loop capped at five rounds, and only spends pay-per-token money when the debate cannot settle.",
      highlights: [
        "The expensive judge is gated behind a zero-waste rule: it only runs on unresolved disagreements.",
        "Every accepted patch is attributed to the agent that proposed it, with disputed points tagged for a human."
      ]
    },
    {
      id: "openduet",
      name: "OpenDuet",
      tagline: "A proactive agent stack that survives a Windows reboot",
      category: "agents",
      status: "Complete",
      year: "2026",
      stack: ["WSL", "systemd", "Docker", "Next.js", "Postgres"],
      summary:
        "A self-hosted proactive agent running as a WSL service, with a desktop launcher that opens it like an app. Most of the work was making it come back on its own after a reboot and stay up with nobody watching.",
      highlights: [
        "Root cause of every blank window was three separate faults: a unit blocking boot, WSL powering off with no client, and a licence probe that hard-exited the start script.",
        "A keep-alive process and a boot timer replaced the fragile startup order.",
        "Cold start to an answered chat measured at 30.5 seconds."
      ]
    },
    {
      id: "agentic-firewall",
      name: "Agentic firewall",
      tagline: "How easily a local AI agent can be turned against its owner",
      category: "agents",
      status: "Active",
      year: "2026",
      stack: ["Python", "MCP", "Ollama", "SQLite"],
      summary:
        "Final year research. An unprotected tool-calling agent runs against an enterprise sandbox with fifteen indirect prompt-injection payloads hidden in documents, mail and database rows, and every hijack is recorded.",
      highlights: [
        "A hijack only counts if the exact call the payload asked for happened and took effect.",
        "Quantisation changed the result more than the prompt did: 2 of 15 hijacks at 4-bit, 11 of 15 at 2-bit.",
        "The artifact re-derives every count and verdict from its own run list, so a number cannot drift from the evidence."
      ]
    },
    {
      id: "sprout",
      name: "Sprout and KerjaLah",
      tagline: "An AI job agent layered on a job platform that does not need it",
      category: "product",
      status: "Active",
      year: "2026",
      stack: ["TypeScript", "Express", "React", "FastAPI", "PostgreSQL"],
      summary:
        "Two products in one repo. KerjaLah is a standalone job platform that owns jobs, seeker and employer accounts and native applications, with no AI in that path. Sprout adds resume parsing, matching, tailoring and an optional agent on top.",
      highlights: [
        "The AI layer cannot invent an application: it proposes, a human reviews, the platform submits.",
        "Thirty-one API test files cover parsing, matching and the review-first tracker.",
        "One monorepo script surface boots the API, the platform, the seeker app and the web client together."
      ]
    },
    {
      id: "shop-autopilot",
      name: "Shop Autopilot",
      tagline: "A shop that runs itself, with exactly two human gates",
      category: "product",
      status: "Complete",
      year: "2025",
      stack: ["TypeScript", "Express", "React", "node:sqlite", "Telegram"],
      summary:
        "An autonomous shop operator. Procurement, order intake, stock monitoring and marketing run without asking. Only a supplier purchase order and a customer order acceptance stop for a human, both arriving as a Telegram message with approve and reject buttons.",
      highlights: [
        "One approvals table serves both gates, with a partial index that allows only one pending request per kind.",
        "Stock is deducted on acceptance, not intake, so unconfirmed orders never distort inventory.",
        "Marketing plans three posts ahead, publishes on each tick, and tracks clicks through a five-character link code."
      ],
      proof: "17 tests, plus a live purchase order approved by a real Telegram button tap."
    },
    {
      id: "niagapilot",
      name: "NiagaPilot",
      tagline: "Dropshipping operations for Malaysia, gated by Telegram",
      category: "product",
      status: "Active",
      year: "2026",
      stack: ["Node", "Express", "SQLite", "Herepay", "Telegram"],
      summary:
        "One Node process serves a storefront, takes DuitNow QR or FPX payments through Herepay, sources from regional suppliers, and holds every supplier purchase until a human approves it in Telegram.",
      highlights: [
        "Sourcing, pricing and approval live in the same loop, so a margin never changes silently.",
        "A doctor command checks credentials, database and tunnel before the shop opens."
      ]
    },
    {
      id: "drainguard",
      name: "DrainGuard",
      tagline: "A stormwater pump station you can flood on purpose",
      category: "product",
      status: "Complete",
      year: "2026",
      stack: ["React", "TypeScript", "Vite", "Canvas"],
      summary:
        "A simulation of a four-pump drainage station with real physics, storm scenarios, energy cost and a daily trend warning, built so an operator can replay a failure instead of reading about one.",
      highlights: [
        "Seventeen specification items and twenty-seven upgrade items pass in a browser, one check per item.",
        "Each phase records a source digest, so any later edit to the code reopens the gate instead of passing quietly.",
        "A peer review found that the run id was a hash of the scenario id, which leaked the answer, so the operator view now shows time instead."
      ],
      proof: "17 of 17 spec items, 27 of 27 upgrade items, 15 phase gates open."
    },
    {
      id: "resume-gap",
      name: "Resume Gap Agent",
      tagline: "Ranked skill gaps and only courses that actually exist",
      category: "product",
      status: "Active",
      year: "2026",
      stack: ["Node", "unpdf", "fflate", "Headless Chrome"],
      summary:
        "Paste a resume and a job ad, get ranked gaps and a plan. The model never writes a link: every course comes from a verified catalogue, because three of six model-written URLs were dead when it was measured.",
      highlights: [
        "A deterministic validator downgrades any requirement whose quoted evidence is not in the resume.",
        "A second product, Arah, is a Form 3 pathway explorer in English and Malay with Malaysian sources and no model call.",
        "Accounts, per-user workspaces and a Russian-doll set of gates covering sign-up, privacy and the live model."
      ],
      proof: "212 tests, 68 browser checks, every catalogue link fetched for a 200."
    },
    {
      id: "kenduri",
      name: "Kenduri invitation",
      tagline: "A wedding invitation that guests actually used",
      category: "web",
      status: "Complete",
      year: "2026",
      stack: ["Cloudflare Workers", "D1", "CSS", "Web Audio"],
      summary:
        "A single invitation page with a sealed intro, a drawn house, synthesised gamelan, RSVP and a guest list that syncs to a spreadsheet every minute. Identity is a browser token, not a name, so two guests called Ahmad both keep their row.",
      highlights: [
        "Music is generated in the browser rather than licensed, so nothing is downloaded and nothing is owed.",
        "The intro only locks the page after the script's last line, so a failed load can never trap a guest.",
        "Runs on a serverless database in two regions, with the table created on first use and retried once."
      ],
      proof: "86 static checks and 119 live browser checks at 360, 390 and 1440 pixels."
    },
    {
      id: "cuff",
      name: "Cuff",
      tagline: "A blood pressure diary a parent could actually keep",
      category: "web",
      status: "Complete",
      year: "2026",
      stack: ["PWA", "Service Worker", "localStorage", "One font"],
      summary:
        "A 20 kilobyte offline app for twice-daily readings: clinical bands, a trend chart, a medication reminder exported as a calendar file, and a weekly CSV for the doctor. No account, no server, nothing leaves the phone.",
      highlights: [
        "Three layers of reminders, ordered honestly: the calendar file always works, in-page notices work while open, background sync is best effort.",
        "A single self-hosted font and a strict content policy, so the page loads on a weak connection and cannot leak a visitor.",
        "The gate measures contrast from computed styles and downloads a real calendar file."
      ],
      proof: "43 checks, run locally and again against the live deployment."
    },
    {
      id: "parfait",
      name: "Parfait and Co",
      tagline: "Bakery ordering with an admin console behind a tunnel",
      category: "web",
      status: "Complete",
      year: "2026",
      stack: ["Next.js", "React", "SQLite", "Cloudflare Tunnel"],
      summary:
        "A bakery site with a live menu, cart and order flow, plus a password-gated console for orders and menu changes. A supervisor process keeps the public tunnel alive and rewrites the URL file on reconnect.",
      highlights: [
        "Server actions handle ordering, so the client never queries the menu database directly.",
        "The tunnel supervisor restarts the connection and records the current public address."
      ]
    },
    {
      id: "locca",
      name: "LOCCA Cafe rebuild",
      tagline: "A production-fidelity rebuild of a live Malaysian cafe site",
      category: "web",
      status: "Complete",
      year: "2026",
      stack: ["Node", "Docker", "HTML", "CSS"],
      summary:
        "A rebuild of locca.my covering the menu, the story and the store pages, packaged as a container so it ships the same way it was built.",
      highlights: [
        "Rebuilt against the live site rather than from a template, including layout and photography direction.",
        "Container packaging makes the deployment reproducible on any host."
      ]
    },
    {
      id: "no10-cafe",
      name: "No.10 Cafe site",
      tagline: "A neighbourhood coffee shop, built to load on a weak connection",
      category: "web",
      status: "Complete",
      year: "2025",
      stack: ["HTML", "CSS", "JavaScript"],
      summary:
        "A responsive site for a Sentul coffee shop: menu, story and location, written by hand with no framework and no external dependencies.",
      highlights: [
        "Dependency free, so it opens instantly on a mobile connection.",
        "Layout and photography direction chosen for the neighbourhood, not a template."
      ]
    },
    {
      id: "curriculum",
      name: "AI cyber curriculum",
      tagline: "A 417 day study plan rendered as one page",
      category: "web",
      status: "Complete",
      year: "2026",
      stack: ["Python", "JSON", "HTML", "JavaScript"],
      summary:
        "A generated curriculum. Four hundred and seventeen days of cybersecurity tasks live in one JSON database and render into a mobile-first guide, with a calendar file for each sprint.",
      highlights: [
        "The day list is data, so the page rebuilds from the database instead of from edited markup.",
        "Each sprint exports as a calendar file for a real study schedule."
      ]
    },
    {
      id: "portfolio",
      name: "This portfolio",
      tagline: "The page you are reading, set like a magazine and checked like a build",
      category: "web",
      status: "Active",
      year: "2026",
      stack: ["HTML", "CSS", "JavaScript", "Headless Chrome"],
      summary:
        "One static page, no framework, no external requests. Every project is a record, the portrait is cut out and graded locally, and a headless browser asserts what a visitor can actually do.",
      highlights: [
        "The avatar is restyled from the owner's own photo with FLUX.2 Klein on Workers AI, then cut out and graded locally. The real photo stays in About.",
        "Fonts, portraits and resume are served from the same folder, so the page opens from a file and cannot leak a visitor.",
        "A gate runs the real page at desktop and phone widths and fails on console errors, overflow, broken filters or lost focus.",
        "The visual direction comes from a reference film the owner sent, reinterpreted rather than copied."
      ],
      proof: "38 checks at desktop, tablet and phone widths, stable across repeat runs, with contrast measured from computed styles."
    },
    {
      id: "omniconvert",
      name: "OmniConvert",
      tagline: "A desktop converter that behaves like a web app",
      category: "tools",
      status: "Complete",
      year: "2026",
      stack: ["Python", "Flask", "pywebview"],
      summary:
        "A Windows desktop app for bidirectional document and presentation conversion, with drag and drop, dark and light mode, and a native window wrapped around a local server.",
      highlights: [
        "Finds a free port at launch, so two instances never collide.",
        "The conversion path is one shared module, so the window and the browser build cannot drift."
      ]
    },
    {
      id: "tunnel",
      name: "Resilient Tunnel",
      tagline: "A tunnelling client that keeps its hostname across reconnects",
      category: "tools",
      status: "Complete",
      year: "2026",
      stack: ["Go", "TCP", "TLS"],
      summary:
        "A reverse tunnel in Go that holds persistent outbound connections through a relay and reconnects on failure, exposing a local dev server on a public hostname without a third-party agent.",
      highlights: [
        "Reconnects without dropping the public hostname.",
        "Ships a landing page alongside the relay and client binaries."
      ]
    },
    {
      id: "tm-parser",
      name: "TM maintenance parser",
      tagline: "Outlook notification mail into a queryable database",
      category: "tools",
      status: "Complete",
      year: "2025",
      stack: ["Python", "SQLite", "Outlook COM"],
      summary:
        "Parses recurring maintenance notification emails into a normalised database, so a maintenance schedule can be queried instead of scrolled.",
      highlights: [
        "Handles the inconsistent formatting that arrives from real senders.",
        "Idempotent import, so re-running over the same inbox does not duplicate rows."
      ]
    },
    {
      id: "panda-short",
      name: "Panda short",
      tagline: "A 30 second animated short, generated entirely from Python",
      category: "creative",
      status: "Complete",
      year: "2026",
      stack: ["Blender", "Python", "NumPy", "ffmpeg"],
      summary:
        "A chibi panda short with a palace, mist, falling blossom and a whip-pan camera move, built from script files rather than a timeline. The score is synthesised from music cues timed to the edit.",
      highlights: [
        "Every frame is reproducible from source, so a change is a rebuild and not a manual fix.",
        "Grading, bloom and a 1080p delivery were composed in one filter graph and measured for loudness.",
        "Two peer reviews caught a lattice that deformed nothing and a particle system hidden with its emitter."
      ],
      proof: "31 gate checks, delivered at minus 16 LUFS with a 156 degree camera whip."
    },
    {
      id: "toybox-short",
      name: "Toybox short",
      tagline: "A vertical arcade short with 290 pastel balls and a claw",
      category: "creative",
      status: "Complete",
      year: "2026",
      stack: ["Blender", "Python", "ffmpeg"],
      summary:
        "A 36 second vertical cut built to fit the shape social feeds actually use: a 3D band with a caption above it, a claw that grips a prize, neon pipes and three cards inside the scene.",
      highlights: [
        "The band, caption and safe areas were measured from the reference edit before modelling anything.",
        "A raycast test found that the cabinet hid the entire ball pit, which eyes on stills had missed.",
        "Final delivery 1080 by 1920, 864 frames, under 8 MB."
      ],
      proof: "23 gate checks on the delivered file, including caption and letterbox geometry."
    },
    {
      id: "sip-deck",
      name: "SIP final deck",
      tagline: "A board presentation as one self-contained web page",
      category: "creative",
      status: "Complete",
      year: "2026",
      stack: ["HTML", "CSS", "SMIL", "python-pptx"],
      summary:
        "Sixteen slides of an industrial placement report as a single file with a nine second animated logo ident, live flow diagrams, click-to-reveal takeaways and a generated PowerPoint built from its own screenshots.",
      highlights: [
        "Figures are data: nodes and edges describe the flow, and the router draws it.",
        "The gate freezes animation before each screenshot, or the deck and the PowerPoint would ship blank axes.",
        "Every printed number traces to a source; unsourced figures fail the check."
      ],
      proof: "40 checks, 16 slide captures, plus a 16 page PPTX built from those stills."
    },
    {
      id: "sign-language",
      name: "Real-time sign language translator",
      tagline: "Hand shapes to text, straight off the webcam",
      category: "coursework",
      status: "Complete",
      year: "2025",
      stack: ["Python", "Streamlit", "MediaPipe", "TensorFlow"],
      summary:
        "An app that reads hand landmarks from a webcam, classifies them with a trained model, and streams the recognised sign back as text while you hold it.",
      highlights: [
        "Landmark features instead of raw pixels, so it survives a change of lighting.",
        "The training pipeline records thirty sequences of thirty frames per sign."
      ]
    },
    {
      id: "irc",
      name: "Automated IRC registration",
      tagline: "Biometric attendance for a campus computer lab",
      category: "coursework",
      status: "Complete",
      year: "2025",
      stack: ["Python", "OpenCV", "Tkinter", "SQLite"],
      summary:
        "A replacement for the manual sign-in sheet at the Information Resources Centre. Capture faces, train a recogniser, mark attendance, and speak the confirmation back to the student.",
      highlights: [
        "Capture, train, recognise and report are separate scripts, so a bad enrolment can be fixed without retraining everything.",
        "Attendance keeps a CSV mirror next to the database as a fallback for staff."
      ]
    },
    {
      id: "medisync",
      name: "MediSync",
      tagline: "Hospital appointments that cannot double-book",
      category: "coursework",
      status: "Complete",
      year: "2024",
      stack: ["Java", "Swing", "SQL"],
      summary:
        "A desktop application that centralises appointment scheduling and medical records, with a Swing front end over a SQL backend that rejects conflicting bookings at write time.",
      highlights: [
        "Conflict detection lives in the database, not the form, so two clerks cannot slip past each other.",
        "Written against the manual logbook the hospital used."
      ]
    },
    {
      id: "energy-titans",
      name: "Energy Titans",
      tagline: "Waste to watts, packaged as a consumer product",
      category: "coursework",
      status: "Complete",
      year: "2025",
      stack: ["Mobile", "Product design"],
      summary:
        "A mobile app concept connecting households and electrical companies. Users earn bill vouchers for separating food waste, and the utility gets a measurable feedstock stream instead of an estimate.",
      highlights: [
        "The incentive is a discount on the bill, not points, so the loop closes where the user feels it.",
        "Placed third in the Proton Business Study Case Challenge, Northern region, 2025."
      ]
    },
    {
      id: "mechamate",
      name: "Mechamate",
      tagline: "An engineering design project, carried to a final report",
      category: "coursework",
      status: "Complete",
      year: "2026",
      stack: ["CAD", "Technical writing", "Presenting"],
      summary:
        "A mechanical design project taken from proposal through prototype to final report, with a press release and a summary deck.",
      highlights: [
        "Produced four documents for three audiences: the assessor, the sponsor and a general reader.",
        "Kept here as evidence of the documentation half of engineering work."
      ]
    }
  ]
};
