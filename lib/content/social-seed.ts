import type { SocialPostSeed } from "@/lib/content/social";

/**
 * Starter posts added on first run: the 13 carousels from marketing/linkedin-carousels/carousels.data.js
 * and a few single-image posts. Generated once; edit the posts in Admin → Social posts.
 */
export const SOCIAL_SEED: SocialPostSeed[] = [
  {
    "id": "c01-agentic-ai-explained",
    "title": "Agentic AI, explained",
    "kind": "carousel",
    "status": "draft",
    "accent": [
      "#0D9488",
      "#0284C7"
    ],
    "darkFrom": 6,
    "slides": [
      {
        "t": "cover",
        "eb": "Agentic AI · Explainer",
        "title": "Chatbots answer. Agents act.",
        "hl": "Agents act.",
        "sub": "A plain-English guide to agentic AI — what it is, where it helps, and how to deploy it safely."
      },
      {
        "t": "text",
        "eb": "The difference",
        "title": "A chatbot talks. An agent gets work done.",
        "hl": "gets work done.",
        "body": "An AI agent reads context, decides the next step, calls your tools and APIs, and checks its own result — inside the guardrails you set."
      },
      {
        "t": "compare",
        "eb": "Side by side",
        "title": "Chatbot vs. agent",
        "hl": "agent",
        "left": {
          "h": "Chatbot",
          "bad": true,
          "items": [
            "Answers questions",
            "Waits for the next prompt",
            "Lives in a chat window",
            "No access to your systems"
          ]
        },
        "right": {
          "h": "Agent",
          "items": [
            "Completes multi-step tasks",
            "Plans its next action",
            "Works inside your tools",
            "Uses APIs — with permissions"
          ]
        }
      },
      {
        "t": "list",
        "eb": "Where agents help",
        "title": "Work that repeats, but never identically.",
        "hl": "never identically.",
        "items": [
          [
            "Inbox triage",
            "Read, classify and route requests."
          ],
          [
            "Document processing",
            "Extract data from invoices and contracts."
          ],
          [
            "Customer support",
            "Resolve common questions, hand off the rest."
          ],
          [
            "Ops & reporting",
            "Pull data, draft summaries, flag anomalies."
          ]
        ]
      },
      {
        "t": "stat",
        "eb": "Reality check",
        "big": "23%",
        "text": "of organisations are scaling agentic AI across the business.",
        "src": "Source: McKinsey, 2026"
      },
      {
        "t": "text",
        "eb": "Why pilots stall",
        "title": "Demos are easy. Production is the hard part.",
        "hl": "Production",
        "body": "Agents fail when they can’t reach real data, don’t respect business rules, or have no one accountable for what they do."
      },
      {
        "t": "check",
        "eb": "How we deploy agents",
        "title": "Guardrails first.",
        "hl": "first.",
        "items": [
          "Scoped permissions for every tool",
          "Human approval on what matters",
          "Full audit trail of every action",
          "Evaluations before and after launch",
          "Clear fallback when the agent is unsure"
        ]
      },
      {
        "t": "list",
        "eb": "Our process",
        "title": "From idea to agent in weeks.",
        "hl": "in weeks.",
        "items": [
          [
            "Map the workflow",
            "Find the steps worth automating."
          ],
          [
            "Connect the tools",
            "APIs, data and permissions."
          ],
          [
            "Pilot with people in the loop",
            "Measure accuracy on real cases."
          ],
          [
            "Scale what works",
            "Roll out, monitor, improve."
          ]
        ]
      },
      {
        "t": "quote",
        "text": "The best agent is the one your team forgets is there — because the work just gets done.",
        "hl": "the work just gets done.",
        "by": "Picode engineering"
      },
      {
        "t": "chips",
        "eb": "Built with",
        "title": "Models and tools we work with",
        "hl": "we work with",
        "groups": [
          [
            "Models",
            [
              "OpenAI",
              "Anthropic",
              "Open models via Ollama"
            ]
          ],
          [
            "Frameworks",
            [
              "LangChain",
              "Custom agent runtimes",
              "Tool calling"
            ]
          ],
          [
            "Your platform",
            [
              "Your APIs",
              "ERP / CRM",
              "Any cloud"
            ]
          ]
        ]
      },
      {
        "t": "cta",
        "title": "Have a workflow an agent should run?",
        "hl": "an agent should run?",
        "body": "Tell us where it hurts. We’ll come back within 24 hours with ideas, an approach and next steps."
      }
    ],
    "caption": "Chatbots answer questions. Agents get work done. 🤖\n\n“Agentic AI” is everywhere right now — but what does it actually mean for your business?\n\nIn this carousel:\n→ The real difference between a chatbot and an agent\n→ Where agents earn their keep (hint: work that repeats, but never identically)\n→ Why so many pilots never reach production\n→ The guardrails we put around every agent we ship\n\nAt Picode, we build agents that work inside the tools your team already uses — with scoped permissions, audit trails and a human approving what matters.\n\nWhich workflow in your team would you hand to an agent first? 👇",
    "hashtags": "#AgenticAI #AIAgents #Automation #SoftwareEngineering #AINative #Picode",
    "firstComment": "Start a conversation with PiCode"
  },
  {
    "id": "c02-legacy-to-ai-ready",
    "title": "Legacy to AI-ready",
    "kind": "carousel",
    "status": "draft",
    "accent": [
      "#0D9488",
      "#0284C7"
    ],
    "darkFrom": null,
    "slides": [
      {
        "t": "cover",
        "eb": "Agentic Modernization",
        "title": "Your legacy system isn’t the problem. Rewriting it is.",
        "hl": "Rewriting it is.",
        "size": 92,
        "sub": "How to make old software AI-ready — without a big-bang rewrite."
      },
      {
        "t": "text",
        "eb": "The trap",
        "title": "Big-bang rewrites fail quietly.",
        "hl": "fail quietly.",
        "body": "Years of business rules live inside legacy code. Replace it all at once and you lose them — along with your timeline and budget."
      },
      {
        "t": "list",
        "eb": "Signs you need to modernize",
        "title": "Sound familiar?",
        "hl": "familiar?",
        "items": [
          [
            "Every change takes months",
            "Small updates need big releases."
          ],
          [
            "Your data is locked in",
            "No clean APIs for new tools."
          ],
          [
            "AI pilots can’t connect",
            "Agents can’t reach real data or rules."
          ],
          [
            "One person understands it",
            "Knowledge risk, every single day."
          ]
        ]
      },
      {
        "t": "text",
        "eb": "A better way",
        "title": "Modernize in slices, not in one leap.",
        "hl": "in slices,",
        "body": "We wrap the old system with clean APIs, move one capability at a time, and keep the business running the whole way."
      },
      {
        "t": "list",
        "eb": "Our playbook",
        "title": "Five steps to AI-ready.",
        "hl": "AI-ready.",
        "size": 72,
        "items": [
          [
            "Assess",
            "Map systems, data and business rules."
          ],
          [
            "Wrap",
            "Expose clean, documented APIs."
          ],
          [
            "Extract",
            "Move one capability at a time."
          ],
          [
            "Augment",
            "Add agents where they earn their keep."
          ],
          [
            "Retire",
            "Switch off what’s no longer needed."
          ]
        ]
      },
      {
        "t": "text",
        "eb": "How AI helps here",
        "title": "AI reads the old code so people don’t have to.",
        "hl": "so people don’t have to.",
        "size": 84,
        "body": "We use AI to map dependencies, document hidden logic and generate tests around legacy behaviour — before we change a line."
      },
      {
        "t": "stat",
        "eb": "From our work",
        "big": "400",
        "text": "dealers relied on a slow legacy .NET portal that couldn’t connect to new AI services.",
        "src": "Picode project · Dealer platform modernization"
      },
      {
        "t": "compare",
        "eb": "Side by side",
        "title": "Rewrite vs. modernize in slices",
        "hl": "in slices",
        "size": 76,
        "left": {
          "h": "Big-bang rewrite",
          "bad": true,
          "items": [
            "Years before value",
            "Lost business rules",
            "High cut-over risk",
            "Frozen roadmap"
          ]
        },
        "right": {
          "h": "Picode approach",
          "items": [
            "Value in weeks",
            "Rules captured as tests",
            "Small, reversible steps",
            "Roadmap keeps moving"
          ]
        }
      },
      {
        "t": "check",
        "eb": "What you get",
        "title": "Faster change, lower risk.",
        "hl": "lower risk.",
        "items": [
          "Clean APIs that unlock your data",
          "Release cycles in weeks, not months",
          "AI services that plug into real rules",
          "No big-bang cut-over"
        ]
      },
      {
        "t": "cta",
        "title": "Got a system that’s holding you back?",
        "hl": "holding you back?",
        "body": "Tell us where it hurts. We’ll come back within 24 hours with ideas, an approach and next steps.",
        "btn": "Book a discovery call"
      }
    ],
    "caption": "Your legacy system isn’t the problem. Rewriting it from scratch usually is. 🧱\n\nBig-bang rewrites look clean on a slide — then years of hidden business rules disappear, timelines slip and the roadmap freezes.\n\nThere’s a better way to get AI-ready:\n1️⃣ Assess what you have\n2️⃣ Wrap it with clean APIs\n3️⃣ Extract one capability at a time\n4️⃣ Add AI agents where they earn their keep\n5️⃣ Retire what’s no longer needed\n\nWe even use AI to read the old code first — mapping dependencies and generating tests around legacy behaviour before anything changes.\n\nWhat’s the oldest system your business still depends on? 👇",
    "hashtags": "#LegacyModernization #DigitalTransformation #AgenticAI #SoftwareArchitecture #Picode",
    "firstComment": "Start a conversation with PiCode"
  },
  {
    "id": "c03-5-signs-your-workflow-needs-automation",
    "title": "5 signs your workflow needs automation",
    "kind": "carousel",
    "status": "draft",
    "accent": [
      "#059669",
      "#0284C7"
    ],
    "darkFrom": 5,
    "slides": [
      {
        "t": "cover",
        "eb": "Workflow Automation",
        "title": "5 signs your team is doing a robot’s job.",
        "hl": "a robot’s job.",
        "sub": "And what to automate first."
      },
      {
        "t": "text",
        "eb": "Sign 01",
        "title": "People re-type data between systems.",
        "hl": "re-type data",
        "body": "Skilled people spend hours copying data from documents into systems. AI can read invoices, forms and contracts and send the data where it belongs."
      },
      {
        "t": "text",
        "eb": "Sign 02",
        "title": "Approvals get lost in inboxes.",
        "hl": "lost in inboxes.",
        "body": "Nobody knows where a request is. A real workflow gives every request an owner, a status and an SLA."
      },
      {
        "t": "text",
        "eb": "Sign 03",
        "title": "Spreadsheets run critical processes.",
        "hl": "Spreadsheets",
        "body": "One broken formula away from a bad decision. Move the process into an app with rules, history and permissions."
      },
      {
        "t": "text",
        "eb": "Sign 04",
        "title": "Customers wait for answers you already have.",
        "hl": "you already have.",
        "size": 84,
        "body": "An AI assistant can answer the common questions instantly — and hand the rest to your team, with context."
      },
      {
        "t": "text",
        "eb": "Sign 05",
        "title": "Reports take days, not seconds.",
        "hl": "not seconds.",
        "body": "Live dashboards and alerts close the loop — your team acts on today’s numbers, not last month’s."
      },
      {
        "t": "list",
        "eb": "How we automate",
        "title": "Automate the routine. Keep people on judgement.",
        "hl": "Keep people on judgement.",
        "size": 70,
        "items": [
          [
            "Map",
            "Find the steps that repeat."
          ],
          [
            "Connect",
            "ERP, CRM, HR and finance tools."
          ],
          [
            "Automate",
            "Rules + AI for the routine steps."
          ],
          [
            "Approve",
            "People handle the judgement calls."
          ]
        ]
      },
      {
        "t": "check",
        "eb": "Built in from day one",
        "title": "Automation you can trust.",
        "hl": "you can trust.",
        "items": [
          "Configurable approvals and SLAs",
          "Escalations when things stall",
          "Full audit trail",
          "People in the loop on exceptions"
        ]
      },
      {
        "t": "stat",
        "eb": "Typical timeline",
        "big": "6–16",
        "text": "weeks for most first releases — with working software every week along the way.",
        "src": "Picode delivery model"
      },
      {
        "t": "cta",
        "title": "Which of the 5 signs hit home?",
        "hl": "hit home?",
        "body": "Tell us where it hurts. We’ll come back within 24 hours with ideas, an approach and next steps."
      }
    ],
    "caption": "Is your team doing a robot’s job? 🤖\n\n5 signs it’s time to automate:\n1. People re-type data between systems\n2. Approvals get lost in inboxes\n3. Spreadsheets run critical processes\n4. Customers wait for answers you already have\n5. Reports take days instead of seconds\n\nThe goal isn’t to remove people — it’s to give the routine steps to software and keep your team on the judgement calls.\n\nEvery workflow we build comes with approvals, SLAs, escalations and a full audit trail from day one.\n\nHow many of the 5 can you tick? Be honest 😅👇",
    "hashtags": "#WorkflowAutomation #Productivity #AI #DigitalTransformation #Operations #Picode",
    "firstComment": "Start a conversation with PiCode"
  },
  {
    "id": "c04-inside-an-ai-native-software-team",
    "title": "Inside an AI-native software team",
    "kind": "carousel",
    "status": "draft",
    "accent": [
      "#0D9488",
      "#0284C7"
    ],
    "darkFrom": 0,
    "slides": [
      {
        "t": "cover",
        "eb": "How we build",
        "title": "Inside an AI-native software team.",
        "hl": "AI-native",
        "sub": "What AI does, what people do — at every stage of a Picode project."
      },
      {
        "t": "text",
        "eb": "Our philosophy",
        "title": "AI is a teammate, not a shortcut.",
        "hl": "not a shortcut.",
        "body": "We use AI to move faster on the work that repeats — so our engineers spend more time on the decisions that matter."
      },
      {
        "t": "compare",
        "eb": "Who does what",
        "title": "Clear roles, every step.",
        "hl": "every step.",
        "left": {
          "h": "AI does",
          "icon": "✦",
          "items": [
            "Drafts & summarises",
            "Generates code and tests",
            "Scans for vulnerabilities",
            "Monitors production"
          ]
        },
        "right": {
          "h": "People do",
          "items": [
            "Decide what to build",
            "Own the architecture",
            "Review every change",
            "Approve every release"
          ]
        }
      },
      {
        "t": "list",
        "eb": "Stage 01 · Discover",
        "title": "Understand the problem first.",
        "hl": "problem first.",
        "tags": true,
        "items": [
          [
            "AI",
            "Summarises interviews, tickets and docs overnight."
          ],
          [
            "People",
            "Decide which problem is worth solving."
          ]
        ]
      },
      {
        "t": "list",
        "eb": "Stage 02 · Design",
        "title": "Prototype before we build.",
        "hl": "before we build.",
        "tags": true,
        "items": [
          [
            "AI",
            "Drafts user flows and clickable prototypes in days."
          ],
          [
            "People",
            "Validate with real users and set the architecture."
          ]
        ]
      },
      {
        "t": "list",
        "eb": "Stage 03 · Build",
        "title": "Working software, every week.",
        "hl": "every week.",
        "tags": true,
        "items": [
          [
            "AI",
            "Drafts code, tests and documentation."
          ],
          [
            "People",
            "Own design decisions and review every change."
          ]
        ]
      },
      {
        "t": "list",
        "eb": "Stage 04 · Test",
        "title": "Break it before your users can.",
        "hl": "before your users can.",
        "tags": true,
        "items": [
          [
            "AI",
            "Generates test cases and runs security scans."
          ],
          [
            "People",
            "Explore edge cases and sign off on quality."
          ]
        ]
      },
      {
        "t": "list",
        "eb": "Stage 05 · Launch & improve",
        "title": "Roll out safely. Keep improving.",
        "hl": "Keep improving.",
        "tags": true,
        "items": [
          [
            "AI",
            "Watches metrics and flags anomalies."
          ],
          [
            "People",
            "Approve releases and plan the next cycle."
          ]
        ]
      },
      {
        "t": "check",
        "eb": "Quality gates",
        "title": "Nothing ships without these.",
        "hl": "without these.",
        "items": [
          "Automated tests on every change",
          "Human code review",
          "Security & dependency scans",
          "Staged rollout with monitoring"
        ]
      },
      {
        "t": "stat",
        "eb": "Cadence",
        "big": "Weekly",
        "bigSize": 200,
        "text": "demos of working software — you always see real progress.",
        "src": "Picode delivery model"
      },
      {
        "t": "quote",
        "text": "AI speeds up our engineering. You get weekly demos.",
        "hl": "weekly demos.",
        "by": "How we work at Picode"
      },
      {
        "t": "cta",
        "title": "Want to see this process on your idea?",
        "hl": "on your idea?",
        "body": "Tell us where it hurts. We’ll come back within 24 hours with ideas, an approach and next steps."
      }
    ],
    "caption": "What does an “AI-native” software team actually look like day to day? 👀\n\nHere’s our lifecycle — and exactly where AI helps vs. where people decide:\n\n🔍 Discover — AI summarises interviews overnight. People decide what’s worth solving.\n🎨 Design — AI drafts flows and prototypes. People validate with real users.\n🛠 Build — AI drafts code, tests and docs. Engineers review every change.\n🧪 Test — AI generates tests and scans. People hunt edge cases.\n🚀 Launch — AI monitors. People approve every release.\n\nAI is a teammate, not a shortcut. The result: weekly demos of working software, with quality gates nothing ships without.\n\nHow is your team using AI in delivery today? 👇",
    "hashtags": "#AINative #SoftwareDevelopment #SDLC #EngineeringCulture #AIinSoftware #Picode",
    "firstComment": "Start a conversation with PiCode"
  },
  {
    "id": "c05-choosing-your-ai-stack",
    "title": "Choosing your AI stack",
    "kind": "carousel",
    "status": "draft",
    "accent": [
      "#0284C7",
      "#6366F1"
    ],
    "darkFrom": 6,
    "slides": [
      {
        "t": "cover",
        "eb": "AI architecture",
        "title": "Which AI model should we use?",
        "hl": "should we use?",
        "sub": "The honest answer: it depends. Here’s how we decide."
      },
      {
        "t": "text",
        "eb": "Rule #1",
        "title": "Start with the job, not the model.",
        "hl": "not the model.",
        "body": "Accuracy, speed, cost, privacy and where your data lives all matter more than leaderboard scores."
      },
      {
        "t": "list",
        "eb": "Four questions we ask",
        "title": "Before choosing any model",
        "hl": "any model",
        "items": [
          [
            "How accurate must it be?",
            "And what does a mistake cost?"
          ],
          [
            "How fast must it answer?",
            "Real-time chat vs. overnight batch."
          ],
          [
            "Where can the data go?",
            "Cloud API, private cloud or on-prem."
          ],
          [
            "What will it cost at scale?",
            "Per request, per month, per user."
          ]
        ]
      },
      {
        "t": "compare",
        "eb": "Trade-offs",
        "title": "Hosted API vs. open model",
        "hl": "open model",
        "size": 76,
        "left": {
          "h": "Hosted API",
          "icon": "•",
          "items": [
            "Strongest general models",
            "Fastest to start",
            "Pay per use",
            "Data leaves your network"
          ]
        },
        "right": {
          "h": "Open model",
          "icon": "•",
          "items": [
            "Runs where you choose",
            "Full data control",
            "Fixed infra cost",
            "More setup and tuning"
          ]
        }
      },
      {
        "t": "text",
        "eb": "Option A",
        "title": "Prompting: start here.",
        "hl": "start here.",
        "body": "Clear instructions and good examples solve more problems than people expect — and cost the least to change."
      },
      {
        "t": "text",
        "eb": "Option B",
        "title": "RAG: give the model your knowledge.",
        "hl": "your knowledge.",
        "body": "Retrieval-augmented generation looks up your documents at answer time, so responses stay current and cite real sources."
      },
      {
        "t": "text",
        "eb": "Option C",
        "title": "Fine-tuning: only when you must.",
        "hl": "only when you must.",
        "body": "Useful for a narrow style or task at high volume. Rarely the right first step."
      },
      {
        "t": "text",
        "eb": "Option D",
        "title": "Agents: when the task has steps.",
        "hl": "has steps.",
        "body": "When the work means calling tools, checking results and deciding what’s next — with guardrails around every action."
      },
      {
        "t": "chips",
        "eb": "Our toolbox",
        "title": "What we work with",
        "hl": "work with",
        "groups": [
          [
            "Model providers",
            [
              "OpenAI",
              "Anthropic",
              "Hugging Face"
            ]
          ],
          [
            "Open & local",
            [
              "Ollama",
              "PyTorch",
              "TensorFlow"
            ]
          ],
          [
            "Orchestration",
            [
              "LangChain",
              "Custom runtimes",
              "Your APIs"
            ]
          ]
        ]
      },
      {
        "t": "check",
        "eb": "Rule of thumb",
        "title": "How we keep it simple",
        "hl": "simple",
        "items": [
          "Start simple, measure, then add complexity",
          "Evaluate on your real data",
          "Design so models can be swapped",
          "Keep people on high-stakes decisions"
        ]
      },
      {
        "t": "cta",
        "title": "Not sure which AI approach fits?",
        "hl": "fits?",
        "body": "Tell us where it hurts. We’ll come back within 24 hours with ideas, an approach and next steps."
      }
    ],
    "caption": "“Which AI model should we use?” is one of the first questions we hear. Our honest answer: it depends. 🤔\n\nWe start with 4 questions:\n→ How accurate must it be — and what does a mistake cost?\n→ How fast must it answer?\n→ Where is the data allowed to go?\n→ What will it cost at scale?\n\nThen we pick the simplest approach that works:\nA) Prompting\nB) RAG — retrieval over your own documents\nC) Fine-tuning — only when you must\nD) Agents — when the task has steps\n\nAnd we always design so models can be swapped later. Lock-in is a choice.\n\nWhich option is your team using today? 👇",
    "hashtags": "#GenerativeAI #LLM #AIStrategy #RAG #AIArchitecture #Picode",
    "firstComment": "Start a conversation with PiCode"
  },
  {
    "id": "c06-rag-in-plain-english",
    "title": "RAG in plain English",
    "kind": "carousel",
    "status": "draft",
    "accent": [
      "#0D9488",
      "#0284C7"
    ],
    "darkFrom": null,
    "slides": [
      {
        "t": "cover",
        "eb": "AI explained",
        "title": "RAG, explained like you’re busy.",
        "hl": "like you’re busy.",
        "sub": "Why your AI assistant should read your documents before it answers."
      },
      {
        "t": "text",
        "eb": "The problem",
        "title": "Models don’t know your business.",
        "hl": "your business.",
        "body": "They learned from public data — not your policies, products or price list. Ask anyway and they may guess, confidently."
      },
      {
        "t": "text",
        "eb": "The fix",
        "title": "RAG = look it up, then answer.",
        "hl": "look it up,",
        "body": "Retrieval-augmented generation finds the most relevant passages in your knowledge base and hands them to the model with the question."
      },
      {
        "t": "list",
        "eb": "How it works",
        "title": "Four steps, every question",
        "hl": "every question",
        "items": [
          [
            "Index",
            "Split your docs and store them for search."
          ],
          [
            "Retrieve",
            "Find the passages that match the question."
          ],
          [
            "Generate",
            "The model answers using those passages."
          ],
          [
            "Cite",
            "Show sources so people can verify."
          ]
        ]
      },
      {
        "t": "list",
        "eb": "Great for",
        "title": "Where RAG shines",
        "hl": "shines",
        "items": [
          [
            "Support assistants",
            "Answers from your help centre."
          ],
          [
            "Internal knowledge",
            "Policies, SOPs and handbooks."
          ],
          [
            "Sales enablement",
            "Product specs and pricing."
          ],
          [
            "Compliance",
            "Answers grounded in regulation."
          ]
        ]
      },
      {
        "t": "compare",
        "eb": "Side by side",
        "title": "Without vs. with RAG",
        "hl": "with RAG",
        "left": {
          "h": "Without",
          "bad": true,
          "items": [
            "Confident guesses",
            "Out-of-date answers",
            "No sources",
            "Hard to trust"
          ]
        },
        "right": {
          "h": "With RAG",
          "items": [
            "Grounded in your docs",
            "Always current",
            "Cites its sources",
            "Easy to audit"
          ]
        }
      },
      {
        "t": "check",
        "eb": "What makes it work",
        "title": "The unglamorous parts matter most.",
        "hl": "matter most.",
        "size": 76,
        "items": [
          "Clean, up-to-date documents",
          "Good chunking and search",
          "Access rules per user",
          "Evaluation on real questions"
        ]
      },
      {
        "t": "quote",
        "text": "An AI answer you can’t verify is still a risk.",
        "hl": "can’t verify",
        "by": "Why we always show sources"
      },
      {
        "t": "chips",
        "eb": "Under the hood",
        "title": "The stack we use",
        "hl": "we use",
        "groups": [
          [
            "Search & storage",
            [
              "PostgreSQL",
              "Elasticsearch",
              "Supabase"
            ]
          ],
          [
            "Models",
            [
              "OpenAI",
              "Anthropic",
              "Open models"
            ]
          ],
          [
            "Glue",
            [
              "LangChain",
              "Your APIs"
            ]
          ]
        ]
      },
      {
        "t": "cta",
        "title": "Want an assistant that knows your business?",
        "hl": "knows your business?",
        "size": 88,
        "body": "Tell us where it hurts. We’ll come back within 24 hours with ideas, an approach and next steps."
      }
    ],
    "caption": "RAG, explained like you’re busy ⏱️\n\nAI models don’t know your business. They learned from public data — not your policies, products or prices. So when you ask, they guess.\n\nRAG (retrieval-augmented generation) fixes that:\n1️⃣ Index your documents\n2️⃣ Retrieve the passages that match the question\n3️⃣ Generate an answer from those passages\n4️⃣ Cite the sources so people can check\n\nThe secret? The unglamorous parts — clean documents, good search, per-user access rules and testing on real questions.\n\nWhere would an assistant that “knows your docs” save your team the most time? 👇",
    "hashtags": "#RAG #GenerativeAI #KnowledgeManagement #AIAssistant #LLM #Picode",
    "firstComment": "Start a conversation with PiCode"
  },
  {
    "id": "c07-ai-in-healthcare-apps",
    "title": "AI in healthcare apps",
    "kind": "carousel",
    "status": "draft",
    "accent": [
      "#0F766E",
      "#0284C7"
    ],
    "darkFrom": 5,
    "slides": [
      {
        "t": "cover",
        "eb": "Industries · Healthcare",
        "title": "Give clinicians their time back.",
        "hl": "their time back.",
        "sub": "Where AI and good software help most in healthcare — with privacy designed in."
      },
      {
        "t": "text",
        "eb": "The real problem",
        "title": "The problem isn’t care. It’s admin.",
        "hl": "It’s admin.",
        "body": "Clinicians are buried in duplicate data entry, missed appointments and records scattered across systems."
      },
      {
        "t": "list",
        "eb": "What we build",
        "title": "For clinics, hospitals and healthtech",
        "hl": "healthtech",
        "size": 70,
        "items": [
          [
            "Patient apps",
            "Booking, reminders, telehealth and results."
          ],
          [
            "Clinical AI assistants",
            "Draft notes and summaries for review."
          ],
          [
            "Referral & claims workflows",
            "With AI document processing."
          ],
          [
            "Command centers",
            "Capacity and bed management."
          ]
        ]
      },
      {
        "t": "stat",
        "eb": "Always on",
        "big": "24/7",
        "text": "patient self-service for booking, reminders and questions.",
        "src": "What a good patient app makes possible"
      },
      {
        "t": "text",
        "eb": "AI, carefully",
        "title": "AI drafts. Clinicians decide.",
        "hl": "Clinicians decide.",
        "body": "AI can prepare notes and summaries — a qualified person always reviews before anything reaches a record."
      },
      {
        "t": "check",
        "eb": "Built in from day one",
        "title": "Privacy by design.",
        "hl": "by design.",
        "items": [
          "Role-based access to patient data",
          "Audit trails on every action",
          "Data residency you control",
          "Standards like HL7 / FHIR"
        ]
      },
      {
        "t": "compare",
        "eb": "Before & after",
        "title": "What changes for staff",
        "hl": "for staff",
        "left": {
          "h": "Before",
          "bad": true,
          "items": [
            "Phone-tag booking",
            "Paper intake forms",
            "Manual note typing",
            "Data in silos"
          ]
        },
        "right": {
          "h": "After",
          "items": [
            "Self-service booking",
            "Digital intake",
            "AI-drafted notes, reviewed",
            "One connected view"
          ]
        }
      },
      {
        "t": "list",
        "eb": "How we start",
        "title": "Small, safe, measurable.",
        "hl": "measurable.",
        "items": [
          [
            "Discovery sprint",
            "2–3 weeks with clinicians and admins."
          ],
          [
            "Pilot one workflow",
            "Measure the time saved."
          ],
          [
            "Scale what works",
            "Across teams and sites."
          ]
        ]
      },
      {
        "t": "quote",
        "text": "Technology should disappear into the care.",
        "hl": "disappear into the care.",
        "by": "Picode healthcare principle"
      },
      {
        "t": "cta",
        "title": "Building something for healthcare?",
        "hl": "for healthcare?",
        "body": "Tell us where it hurts. We’ll come back within 24 hours with ideas, an approach and next steps."
      }
    ],
    "caption": "In healthcare, the problem usually isn’t the care. It’s the admin. 🩺\n\nDuplicate data entry, missed appointments and records spread across systems take hours away from patients every week.\n\nWhere software + AI help most:\n✅ Patient apps for booking, reminders and results — 24/7\n✅ AI assistants that draft notes and summaries (a clinician always reviews)\n✅ Referral and claims workflows with document AI\n✅ Capacity and bed-management command centers\n\nAll with privacy designed in: role-based access, audit trails, data residency you control and standards like HL7/FHIR.\n\nAI drafts. Clinicians decide.\n\nWhat’s the most time-consuming admin task in your clinic? 👇",
    "hashtags": "#HealthTech #DigitalHealth #AIinHealthcare #PatientExperience #Picode",
    "firstComment": "Start a conversation with PiCode"
  },
  {
    "id": "c08-inside-a-discovery-sprint",
    "title": "Inside a discovery sprint",
    "kind": "carousel",
    "status": "draft",
    "accent": [
      "#0D9488",
      "#0284C7"
    ],
    "darkFrom": null,
    "slides": [
      {
        "t": "cover",
        "eb": "Ways to work together",
        "title": "What happens in a 2–3 week discovery sprint?",
        "hl": "2–3 week",
        "size": 90,
        "sub": "Replace guesswork with a scoped plan, a clickable prototype and an estimate you can rely on."
      },
      {
        "t": "text",
        "eb": "Why it matters",
        "title": "Most projects fail before the first line of code.",
        "hl": "before the first line of code.",
        "size": 84,
        "body": "Unclear problems, untested assumptions and fuzzy scope. A discovery sprint fixes that up front."
      },
      {
        "t": "list",
        "eb": "Week 1",
        "title": "Understand",
        "hl": "Understand",
        "items": [
          [
            "Stakeholder workshops",
            "Goals, constraints, success metrics."
          ],
          [
            "User research",
            "Interviews with real users."
          ],
          [
            "Systems review",
            "What exists and what must connect."
          ]
        ]
      },
      {
        "t": "list",
        "eb": "Week 2",
        "title": "Shape",
        "hl": "Shape",
        "items": [
          [
            "User flows",
            "The journeys that matter most."
          ],
          [
            "Clickable prototype",
            "Tested with real users."
          ],
          [
            "Architecture",
            "Tech choices and integrations."
          ]
        ]
      },
      {
        "t": "list",
        "eb": "Week 3",
        "title": "Plan",
        "hl": "Plan",
        "items": [
          [
            "Scoped backlog",
            "What’s in, what’s out."
          ],
          [
            "Timeline",
            "Milestones you can hold us to."
          ],
          [
            "Fixed-price proposal",
            "For the first release."
          ]
        ]
      },
      {
        "t": "text",
        "eb": "Where AI helps",
        "title": "Faster synthesis, sharper prototypes.",
        "hl": "sharper prototypes.",
        "body": "AI summarises research overnight and speeds up prototyping — so more of the sprint goes into decisions, not paperwork."
      },
      {
        "t": "check",
        "eb": "You walk away with",
        "title": "The deliverables",
        "hl": "deliverables",
        "items": [
          "Problem & user research summary",
          "Clickable, user-tested prototype",
          "Architecture & integration plan",
          "Scoped backlog and estimate",
          "Fixed-price proposal"
        ]
      },
      {
        "t": "stat",
        "eb": "What comes next",
        "big": "6–16",
        "text": "weeks for most first releases after discovery — with working software every week.",
        "src": "Picode delivery model"
      },
      {
        "t": "quote",
        "text": "Three weeks of focus beats six months of guesswork.",
        "hl": "beats six months of guesswork.",
        "by": "Why we start with discovery"
      },
      {
        "t": "cta",
        "title": "Ready to scope your idea?",
        "hl": "scope your idea?",
        "body": "Tell us where it hurts. We’ll come back within 24 hours with ideas, an approach and next steps.",
        "btn": "Book a discovery sprint"
      }
    ],
    "caption": "Most software projects don’t fail in development. They fail before the first line of code. 📋\n\nThat’s why most of our clients start with a 2–3 week discovery sprint:\n\n📅 Week 1 — Understand: workshops, user interviews, systems review\n📅 Week 2 — Shape: user flows, a clickable prototype tested with real users, architecture\n📅 Week 3 — Plan: scoped backlog, timeline and a fixed-price proposal\n\nAI helps us synthesise research overnight and prototype faster — so more of the sprint goes into decisions, not paperwork.\n\nYou walk away with a plan you can actually rely on — whether or not you build with us.\n\nWhat’s one assumption you’d want tested before building? 👇",
    "hashtags": "#ProductDiscovery #ProductManagement #UXResearch #Prototyping #Picode",
    "firstComment": "Start a conversation with PiCode"
  },
  {
    "id": "c09-dashboards-people-actually-use",
    "title": "Dashboards people actually use",
    "kind": "carousel",
    "status": "draft",
    "accent": [
      "#E11D48",
      "#D97706"
    ],
    "darkFrom": 5,
    "slides": [
      {
        "t": "cover",
        "eb": "Data-Driven Apps",
        "title": "Nobody opens your dashboard. Here’s why.",
        "hl": "Here’s why.",
        "sub": "And how to build data products people actually use."
      },
      {
        "t": "text",
        "eb": "The symptom",
        "title": "Dashboards answer questions nobody asked.",
        "hl": "nobody asked.",
        "body": "Too many charts, no clear decision. So people quietly go back to their spreadsheets."
      },
      {
        "t": "list",
        "eb": "Why they fail",
        "title": "Four common mistakes",
        "hl": "mistakes",
        "items": [
          [
            "No clear user",
            "Built for everyone, used by no one."
          ],
          [
            "Stale data",
            "Yesterday’s numbers for today’s call."
          ],
          [
            "No next step",
            "Insight without an action."
          ],
          [
            "Untrusted numbers",
            "Two reports, two answers."
          ]
        ]
      },
      {
        "t": "text",
        "eb": "The fix",
        "title": "Start with the decision.",
        "hl": "the decision.",
        "body": "Who decides what, how often, with which number? Design backwards from that moment."
      },
      {
        "t": "check",
        "eb": "What good looks like",
        "title": "Data products that get used",
        "hl": "get used",
        "items": [
          "One clear user and decision",
          "Real-time where it matters",
          "Alerts that trigger workflows",
          "Numbers everyone trusts"
        ]
      },
      {
        "t": "text",
        "eb": "Where AI fits",
        "title": "Ask your data in plain English.",
        "hl": "plain English.",
        "body": "AI-assisted insight where work happens — answers in seconds instead of reports in days."
      },
      {
        "t": "stat",
        "eb": "From our work",
        "big": "300+",
        "text": "vehicles tracked in a real-time operations command center.",
        "src": "Picode project · Logistics"
      },
      {
        "t": "chips",
        "eb": "Under the hood",
        "title": "The data stack",
        "hl": "data stack",
        "groups": [
          [
            "Store",
            [
              "PostgreSQL",
              "Snowflake",
              "MongoDB"
            ]
          ],
          [
            "Stream",
            [
              "Apache Kafka",
              "Redis"
            ]
          ],
          [
            "Analyze & search",
            [
              "Databricks",
              "Elasticsearch"
            ]
          ]
        ]
      },
      {
        "t": "list",
        "eb": "Our approach",
        "title": "How we build it",
        "hl": "build it",
        "items": [
          [
            "Model the data",
            "Trusted, well-modelled foundations."
          ],
          [
            "Design the decision",
            "Views built for one job."
          ],
          [
            "Close the loop",
            "Alerts and workflows that act."
          ]
        ]
      },
      {
        "t": "cta",
        "title": "Want numbers your team actually uses?",
        "hl": "actually uses?",
        "body": "Tell us where it hurts. We’ll come back within 24 hours with ideas, an approach and next steps."
      }
    ],
    "caption": "Hard truth: most dashboards don’t get opened after launch week. 📉\n\nWhy?\n❌ No clear user — built for everyone, used by no one\n❌ Stale data — yesterday’s numbers for today’s decision\n❌ No next step — insight without action\n❌ Untrusted numbers — two reports, two answers\n\nThe fix is simple to say and hard to do: start with the decision. Who decides what, how often, and with which number? Then design backwards.\n\nAdd real-time data where it matters, alerts that trigger workflows, and AI so people can ask questions in plain English.\n\nWhat’s the one number your team checks every morning? 👇",
    "hashtags": "#DataAnalytics #Dashboards #BusinessIntelligence #DataDriven #AI #Picode",
    "firstComment": "Start a conversation with PiCode"
  },
  {
    "id": "c10-native-vs-cross-platform-in-2026",
    "title": "Native vs cross-platform in 2026",
    "kind": "carousel",
    "status": "draft",
    "accent": [
      "#0284C7",
      "#6366F1"
    ],
    "darkFrom": null,
    "slides": [
      {
        "t": "cover",
        "eb": "Web & Mobile Apps",
        "title": "Native or cross-platform?",
        "hl": "cross-platform?",
        "sub": "How to choose how to build your mobile app in 2026."
      },
      {
        "t": "text",
        "eb": "First, the truth",
        "title": "There’s no universal winner.",
        "hl": "universal winner.",
        "body": "The right choice depends on your users, your features, your team and your timeline."
      },
      {
        "t": "compare",
        "eb": "At a glance",
        "title": "The trade-offs",
        "hl": "trade-offs",
        "left": {
          "h": "Native",
          "icon": "•",
          "items": [
            "Best performance",
            "Full device access",
            "Two codebases",
            "Higher cost"
          ]
        },
        "right": {
          "h": "Cross-platform",
          "icon": "•",
          "items": [
            "One codebase",
            "Faster to market",
            "Near-native UX",
            "Some platform limits"
          ]
        }
      },
      {
        "t": "list",
        "eb": "Choose native when",
        "title": "Performance is the product.",
        "hl": "the product.",
        "items": [
          [
            "Heavy graphics or AR",
            "Games, 3D, camera-first apps."
          ],
          [
            "Deep hardware access",
            "Bluetooth, sensors, wearables."
          ],
          [
            "Platform-first UX",
            "Feels exactly like iOS or Android."
          ]
        ]
      },
      {
        "t": "list",
        "eb": "Choose cross-platform when",
        "title": "Speed and reach matter most.",
        "hl": "matter most.",
        "items": [
          [
            "One team, two stores",
            "Ship iOS and Android together."
          ],
          [
            "Content & forms apps",
            "Booking, commerce, dashboards."
          ],
          [
            "Fast iteration",
            "Frequent releases, shared logic."
          ]
        ]
      },
      {
        "t": "text",
        "eb": "The 2026 twist",
        "title": "AI features change the math.",
        "hl": "change the math.",
        "body": "On-device models, voice and AI assistants add new requirements. Plan where AI runs — on the device, in the cloud, or both."
      },
      {
        "t": "check",
        "eb": "Questions we ask",
        "title": "Before we pick",
        "hl": "we pick",
        "items": [
          "Who are your users and their devices?",
          "Which features need the hardware?",
          "How fast must you launch?",
          "Who maintains it after launch?"
        ]
      },
      {
        "t": "stat",
        "eb": "From our work",
        "big": "3",
        "text": "platforms — web, iOS and Android — kept Breakbread bookings running through a backend migration.",
        "textSize": 44,
        "src": "Picode case study · Breakbread"
      },
      {
        "t": "quote",
        "text": "Choose the stack that serves your users — not the one that’s trending.",
        "hl": "serves your users",
        "by": "Picode mobile team"
      },
      {
        "t": "cta",
        "title": "Planning a mobile app?",
        "hl": "mobile app?",
        "body": "Tell us where it hurts. We’ll come back within 24 hours with ideas, an approach and next steps."
      }
    ],
    "caption": "Native or cross-platform? We get asked this every week. 📱\n\nThere’s no universal winner — but there is a right answer for your app:\n\n🔹 Go native when performance IS the product: heavy graphics, AR, deep hardware access, platform-perfect UX.\n🔹 Go cross-platform when speed and reach matter most: one team shipping iOS + Android together, content/booking/commerce apps, fast iteration.\n\nThe 2026 twist: AI features change the math. Decide early where AI runs — on-device, in the cloud, or both.\n\nOur rule: choose the stack that serves your users, not the one that’s trending.\n\nTeam native or team cross-platform? 👇",
    "hashtags": "#MobileDevelopment #AppDevelopment #iOS #Android #CrossPlatform #Picode",
    "firstComment": "Start a conversation with PiCode"
  },
  {
    "id": "c11-the-responsible-ai-checklist",
    "title": "The responsible AI checklist",
    "kind": "carousel",
    "status": "draft",
    "accent": [
      "#0D9488",
      "#0284C7"
    ],
    "darkFrom": 0,
    "slides": [
      {
        "t": "cover",
        "eb": "Responsible AI",
        "title": "The checklist before you ship AI.",
        "hl": "before you ship AI.",
        "sub": "10 questions we answer before any AI feature reaches a real user."
      },
      {
        "t": "stat",
        "eb": "Check 01",
        "big": "01",
        "bigSize": 200,
        "text": "Do we know what “good” looks like?",
        "textSize": 60,
        "body": "Define success with real examples and measure the AI against them before launch."
      },
      {
        "t": "stat",
        "eb": "Check 02",
        "big": "02",
        "bigSize": 200,
        "text": "Who approves high-stakes actions?",
        "textSize": 60,
        "body": "Anything that moves money, data or customers needs a person in the loop."
      },
      {
        "t": "stat",
        "eb": "Check 03",
        "big": "03",
        "bigSize": 200,
        "text": "What can the AI access?",
        "textSize": 60,
        "body": "Least-privilege permissions for every tool and every dataset."
      },
      {
        "t": "stat",
        "eb": "Check 04",
        "big": "04",
        "bigSize": 200,
        "text": "Can we trace every decision?",
        "textSize": 60,
        "body": "Log inputs, sources and actions so you can audit and debug."
      },
      {
        "t": "stat",
        "eb": "Check 05",
        "big": "05",
        "bigSize": 200,
        "text": "Where does the data go?",
        "textSize": 60,
        "body": "Know which provider sees what, where it’s stored and for how long."
      },
      {
        "t": "stat",
        "eb": "Check 06",
        "big": "06",
        "bigSize": 200,
        "text": "What happens when it’s unsure?",
        "textSize": 60,
        "body": "Design the fallback: ask, escalate, or hand off to a person."
      },
      {
        "t": "stat",
        "eb": "Check 07",
        "big": "07",
        "bigSize": 200,
        "text": "Have we tried to break it?",
        "textSize": 60,
        "body": "Red-team prompts, edge cases and misuse — before users find them."
      },
      {
        "t": "stat",
        "eb": "Check 08",
        "big": "08",
        "bigSize": 200,
        "text": "Is it fair to every user?",
        "textSize": 60,
        "body": "Test across languages, regions and user groups."
      },
      {
        "t": "stat",
        "eb": "Check 09",
        "big": "09",
        "bigSize": 200,
        "text": "Can we switch models?",
        "textSize": 60,
        "body": "Avoid lock-in so you can upgrade, cut cost or change providers."
      },
      {
        "t": "stat",
        "eb": "Check 10",
        "big": "10",
        "bigSize": 200,
        "text": "Who owns it after launch?",
        "textSize": 60,
        "body": "Monitoring, updates and incident response need a named owner."
      },
      {
        "t": "cta",
        "title": "Want AI you can stand behind?",
        "hl": "stand behind?",
        "body": "Tell us where it hurts. We’ll come back within 24 hours with ideas, an approach and next steps."
      }
    ],
    "caption": "Shipping an AI feature is easy. Shipping one you can stand behind takes a checklist. ✅\n\nThe 10 questions we answer before any AI feature reaches a real user:\n1. Do we know what “good” looks like?\n2. Who approves high-stakes actions?\n3. What can the AI access?\n4. Can we trace every decision?\n5. Where does the data go?\n6. What happens when it’s unsure?\n7. Have we tried to break it?\n8. Is it fair to every user?\n9. Can we switch models?\n10. Who owns it after launch?\n\nSave this for your next AI project 🔖 — and tell us: which question gets skipped most often? 👇",
    "hashtags": "#ResponsibleAI #AIGovernance #AISafety #TrustworthyAI #AIEngineering #Picode",
    "firstComment": "Start a conversation with PiCode"
  },
  {
    "id": "c12-8-shifts-in-how-software-gets-built",
    "title": "8 shifts in how software gets built",
    "kind": "carousel",
    "status": "draft",
    "accent": [
      "#0D9488",
      "#0284C7"
    ],
    "darkFrom": 6,
    "slides": [
      {
        "t": "cover",
        "eb": "Trends · Late 2026",
        "title": "8 shifts in how software gets built.",
        "hl": "how software gets built.",
        "sub": "What we’re seeing across the industry — and in our own projects."
      },
      {
        "t": "text",
        "eb": "Shift 01",
        "title": "From one assistant to teams of agents.",
        "hl": "teams of agents.",
        "body": "Multi-agent orchestration is the new frontier — agents splitting work and running tasks in parallel."
      },
      {
        "t": "text",
        "eb": "Shift 02",
        "title": "Verification is the new bottleneck.",
        "hl": "new bottleneck.",
        "body": "Code got faster to write. Review, testing and security now set the pace of delivery."
      },
      {
        "t": "stat",
        "eb": "Shift 03",
        "big": "10% → 70%",
        "bigSize": 160,
        "text": "of enterprises expected to sandbox agentic development workflows by 2030.",
        "textSize": 46,
        "src": "Source: Gartner, Nov 2026"
      },
      {
        "t": "text",
        "eb": "Shift 04",
        "title": "Agents need standard ways to use tools.",
        "hl": "standard ways",
        "body": "Common protocols for connecting models to tools and data are making integrations faster and safer."
      },
      {
        "t": "text",
        "eb": "Shift 05",
        "title": "Smaller models, closer to the user.",
        "hl": "closer to the user.",
        "body": "On-device and private models cut cost and latency — and keep sensitive data in-house."
      },
      {
        "t": "text",
        "eb": "Shift 06",
        "title": "AI-native UX, not chat bolted on.",
        "hl": "not chat bolted on.",
        "body": "The best products weave AI into the workflow instead of adding yet another chat window."
      },
      {
        "t": "text",
        "eb": "Shift 07",
        "title": "Governance moves from policy to code.",
        "hl": "policy to code.",
        "body": "Permissions, audit trails and approvals are built into the product — not a PDF on a shared drive."
      },
      {
        "t": "stat",
        "eb": "Shift 08",
        "big": "66%",
        "text": "of developers already use AI assistants or agents. The skill now is directing them well.",
        "textSize": 46,
        "src": "Source: Stack Overflow Developer Survey 2026"
      },
      {
        "t": "check",
        "eb": "What we’re doing about it",
        "title": "How Picode is adapting",
        "hl": "adapting",
        "items": [
          "AI copilots at every lifecycle stage",
          "Human review on every change",
          "Sandboxed agent workflows",
          "Model-agnostic architectures"
        ]
      },
      {
        "t": "quote",
        "text": "The teams that win won’t use the most AI. They’ll use it best.",
        "hl": "use it best.",
        "by": "Picode"
      },
      {
        "t": "cta",
        "title": "Want to build with what’s next?",
        "hl": "what’s next?",
        "body": "Tell us where it hurts. We’ll come back within 24 hours with ideas, an approach and next steps."
      }
    ],
    "caption": "8 shifts in how software gets built — as 2026 wraps up 🔭\n\n1️⃣ From one assistant to teams of agents\n2️⃣ Verification is the new bottleneck\n3️⃣ Agent sandboxing goes mainstream (Gartner expects 70% of enterprises by 2030, up from 10% today)\n4️⃣ Standard ways for agents to use tools\n5️⃣ Smaller models, closer to the user\n6️⃣ AI-native UX, not chat bolted on\n7️⃣ Governance moves from policy to code\n8️⃣ 66% of developers already use AI assistants or agents — directing them well is the new skill\n\nThe teams that win won’t use the most AI. They’ll use it best.\n\nWhich shift is hitting your team hardest? 👇",
    "hashtags": "#TechTrends #AI #SoftwareEngineering #AgenticAI #FutureOfWork #Picode",
    "firstComment": "Sources — Gartner (Nov 2026), Stack Overflow Developer Survey 2026. More from PiCode"
  },
  {
    "id": "c13-engineering-in-the-ai-era-careers",
    "title": "Engineering in the AI era (careers)",
    "kind": "carousel",
    "status": "draft",
    "accent": [
      "#0D9488",
      "#0284C7"
    ],
    "darkFrom": 7,
    "slides": [
      {
        "t": "cover",
        "eb": "Careers at Picode",
        "title": "Engineering in the AI era.",
        "hl": "the AI era.",
        "sub": "What it’s like to build software at an AI-native company."
      },
      {
        "t": "text",
        "eb": "The role has changed",
        "title": "AI writes code. Engineers own outcomes.",
        "hl": "own outcomes.",
        "body": "At Picode, AI handles the repetitive work. Our engineers spend their time on architecture, product and quality."
      },
      {
        "t": "list",
        "eb": "What you’ll do",
        "title": "End-to-end ownership",
        "hl": "ownership",
        "items": [
          [
            "Build full-stack",
            "React, Next.js, Node and cloud."
          ],
          [
            "Ship AI features",
            "Agents, assistants and automation."
          ],
          [
            "Work with clients",
            "Real problems, real users."
          ]
        ]
      },
      {
        "t": "check",
        "eb": "How we work",
        "title": "Our engineering culture",
        "hl": "culture",
        "items": [
          "Every change reviewed — human and AI",
          "Weekly demos to clients",
          "Mentorship and clear growth paths",
          "Modern stack, meaningful problems"
        ]
      },
      {
        "t": "chips",
        "eb": "Day to day",
        "title": "Our stack",
        "hl": "stack",
        "groups": [
          [
            "Frontend",
            [
              "TypeScript",
              "React",
              "Next.js"
            ]
          ],
          [
            "Backend",
            [
              "Node.js",
              "PostgreSQL",
              "Supabase"
            ]
          ],
          [
            "AI",
            [
              "OpenAI",
              "Anthropic",
              "LangChain"
            ]
          ]
        ]
      },
      {
        "t": "list",
        "eb": "Hiring process",
        "title": "Simple and respectful of your time",
        "hl": "respectful of your time",
        "size": 70,
        "items": [
          [
            "Apply in about two minutes",
            "Short form, no hoops."
          ],
          [
            "Reply within one business day",
            "Every application gets an answer."
          ],
          [
            "Intro call, then a technical chat",
            "Real problems, no trick puzzles."
          ],
          [
            "Offer",
            "Clear and fast."
          ]
        ]
      },
      {
        "t": "stat",
        "eb": "Where we are",
        "big": "2",
        "text": "offices — Bengaluru (HQ) and Dubai — with hybrid work.",
        "src": "PiCode careers"
      },
      {
        "t": "quote",
        "text": "Build what’s next with us.",
        "hl": "what’s next",
        "by": "Picode careers",
        "size": 96
      },
      {
        "t": "text",
        "eb": "Open role",
        "title": "Senior Full-Stack Engineer",
        "hl": "Full-Stack",
        "body": "Bengaluru / Hybrid · Full-time · 4+ years. Build modern web platforms with React, Next.js, Node and cloud."
      },
      {
        "t": "cta",
        "eb": "Join us",
        "title": "Sound like you?",
        "hl": "like you?",
        "body": "See open roles and join the PiCode talent pool.",
        "btn": "View open roles"
      }
    ],
    "caption": "What does it mean to be a software engineer in the AI era? 👩‍💻👨‍💻\n\nAt Picode, AI handles the repetitive work — so our engineers own the outcomes: architecture, product decisions and quality.\n\nWhat that looks like:\n→ End-to-end, full-stack ownership (React, Next.js, Node, cloud)\n→ Shipping real AI features — agents, assistants, automation\n→ Every change reviewed, weekly demos to clients\n→ Mentorship and clear growth paths\n\nOur hiring process is simple: apply in about two minutes, hear back within one business day, then a real technical conversation — no trick puzzles.\n\nWe’re hiring a Senior Full-Stack Engineer in Bengaluru (hybrid). Know someone great? Tag them 👇",
    "hashtags": "#Hiring #SoftwareEngineering #FullStack #Careers #BengaluruJobs #Picode",
    "firstComment": "See open roles at PiCode"
  },
  {
    "id": "s01-website-launch",
    "title": "Website launch",
    "kind": "single",
    "status": "draft",
    "accent": [
      "#0D9488",
      "#0284C7"
    ],
    "darkFrom": 0,
    "slides": [
      {
        "t": "cover",
        "eb": "Something new",
        "title": "Our new website is live.",
        "hl": "is live.",
        "sub": "AI-native software engineering — modernization, web & mobile apps, automation and data platforms. Take a look at the new PiCode website."
      }
    ],
    "caption": "Our new website is live! 🚀\n\nA fresh look at how we build AI-native software — from modernizing legacy systems to shipping agents that work inside your tools.\n\nTake a tour, read our case studies, and tell us what you think 👇",
    "hashtags": "#Picode #AINative #SoftwareEngineering #NewWebsite",
    "firstComment": "Explore the new PiCode website"
  },
  {
    "id": "s02-agentic-modernization",
    "title": "Offering · Agentic modernization",
    "kind": "single",
    "status": "draft",
    "accent": [
      "#0D9488",
      "#0284C7"
    ],
    "darkFrom": null,
    "slides": [
      {
        "t": "check",
        "eb": "Agentic Application Modernization",
        "title": "Turn legacy systems into AI-ready platforms.",
        "hl": "AI-ready platforms.",
        "size": 76,
        "items": [
          "Incremental, strangler-pattern migration",
          "AI agents inside your apps",
          "Clean APIs that unlock your data",
          "Rules and approvals designed in"
        ]
      }
    ],
    "caption": "Your legacy system holds years of business rules. Rewriting it from scratch throws them away.\n\nWe modernize in slices — wrapping old systems with clean APIs, moving one capability at a time, and adding AI agents where they earn their keep.\n\nWhat’s the oldest system your business still depends on? 👇",
    "hashtags": "#LegacyModernization #AgenticAI #DigitalTransformation #Picode",
    "firstComment": "Start a conversation with PiCode"
  },
  {
    "id": "s03-web-mobile",
    "title": "Offering · Web & mobile apps",
    "kind": "single",
    "status": "draft",
    "accent": [
      "#0284C7",
      "#6366F1"
    ],
    "darkFrom": null,
    "slides": [
      {
        "t": "check",
        "eb": "Custom Web & Mobile Apps",
        "title": "Digital products people love to use.",
        "hl": "love to use.",
        "size": 80,
        "items": [
          "Web & enterprise apps on proven stacks",
          "iOS, Android & cross-platform",
          "SaaS platforms built to scale",
          "Customer & employee portals"
        ]
      }
    ],
    "caption": "Great software disappears into the work. 📱\n\nWe design and build web and mobile products end to end — UI/UX, frontend, backend and cloud — with one accountable team and weekly demos.\n\nWhat are you building next? 👇",
    "hashtags": "#AppDevelopment #WebDevelopment #MobileApps #ProductEngineering #Picode",
    "firstComment": "Start a conversation with PiCode"
  },
  {
    "id": "s04-workflow-automation",
    "title": "Offering · Workflow automation",
    "kind": "single",
    "status": "draft",
    "accent": [
      "#059669",
      "#0284C7"
    ],
    "darkFrom": null,
    "slides": [
      {
        "t": "check",
        "eb": "Intelligent Workflow Automation",
        "title": "Digitize the work still running on email.",
        "hl": "still running on email.",
        "size": 76,
        "items": [
          "Approvals with SLAs and escalations",
          "AI document processing & routing",
          "Agents that prepare and execute tasks",
          "ERP, CRM and finance integration"
        ]
      }
    ],
    "caption": "If a process runs on email threads, paper forms or spreadsheets, it can run better. ⚙️\n\nWe digitize end-to-end workflows with approvals, SLAs, AI document processing and full audit trails — and keep people on the judgement calls.\n\nWhich process would you automate first? 👇",
    "hashtags": "#WorkflowAutomation #ProcessAutomation #AI #Operations #Picode",
    "firstComment": "Start a conversation with PiCode"
  },
  {
    "id": "s05-data-platforms",
    "title": "Offering · Data platforms",
    "kind": "single",
    "status": "draft",
    "accent": [
      "#E11D48",
      "#D97706"
    ],
    "darkFrom": null,
    "slides": [
      {
        "t": "check",
        "eb": "Data-Driven Applications",
        "title": "From scattered data to better decisions.",
        "hl": "better decisions.",
        "size": 80,
        "items": [
          "Apps built on trusted, modelled data",
          "Real-time dashboards & command centers",
          "Customer 360 and unified views",
          "AI insights inside everyday workflows"
        ]
      }
    ],
    "caption": "Most teams don’t lack data. They lack a view they trust. 📊\n\nWe build data-driven applications, real-time command centers and embedded AI insights that turn scattered data into decisions.\n\nWhat’s the one number your team checks every morning? 👇",
    "hashtags": "#DataAnalytics #BusinessIntelligence #DataDriven #AI #Picode",
    "firstComment": "Start a conversation with PiCode"
  },
  {
    "id": "s06-hiring",
    "title": "We're hiring",
    "kind": "single",
    "status": "draft",
    "accent": [
      "#0D9488",
      "#0284C7"
    ],
    "darkFrom": 0,
    "slides": [
      {
        "t": "text",
        "eb": "We’re hiring",
        "title": "Senior Full-Stack Engineer",
        "hl": "Full-Stack",
        "body": "Bengaluru / Hybrid · Full-time · 4+ years. Build modern web platforms and AI features with React, Next.js, Node and cloud."
      }
    ],
    "caption": "We’re hiring! 👩‍💻👨‍💻\n\nJoin Picode as a Senior Full-Stack Engineer in Bengaluru (hybrid). You’ll own features end to end — React, Next.js, Node, cloud — and ship real AI features to real users.\n\nApply in about two minutes; every application gets a reply within one business day.\n\nKnow someone great? Tag them 👇",
    "hashtags": "#Hiring #SoftwareEngineering #FullStack #BengaluruJobs #Picode",
    "firstComment": "See open roles at PiCode"
  },
  {
    "id": "s07-lets-talk",
    "title": "Let's talk (CTA)",
    "kind": "single",
    "status": "draft",
    "accent": [
      "#0D9488",
      "#0284C7"
    ],
    "darkFrom": null,
    "slides": [
      {
        "t": "cta",
        "eb": "Let’s talk",
        "title": "Have an idea worth building?",
        "hl": "worth building?",
        "body": "Tell us where it hurts. We’ll come back within 24 hours with ideas, an approach and next steps."
      }
    ],
    "caption": "Got a product idea, a legacy system holding you back, or a workflow that should run itself? 💡\n\nTell us where it hurts. We’ll come back within 24 hours with ideas, an approach and next steps.",
    "hashtags": "#Picode #SoftwareDevelopment #AI #DigitalTransformation",
    "firstComment": "Start a conversation with PiCode"
  }
];
