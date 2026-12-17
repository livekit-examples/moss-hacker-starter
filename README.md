# Moss Hacker Starter — LiveKit voice agent on Moss Inference

A voice AI starter that pairs the official **[LiveKit](https://livekit.io) Agents** stack with
**[Moss Inference](https://docs.moss.dev/docs/inference/overview)** as the LLM. Talk to a barista in
the browser: it takes your coffee order out loud, shows the items and total on a live ticket, and
places it.

![The Moss Coffee start page, with a button to start your order](.github/assets/home.webp)

![A conversation with the barista, next to an order ticket with two items, the total, and a pay button](.github/assets/order.webp)

Built entirely on the official LiveKit starter templates — `agent-starter-python` and
`agent-starter-react` — adapted for Moss. The starters are the source of truth for current LiveKit
idioms.

## What you get

- **Voice agent** (`agent-py/`) — a Python LiveKit agent (`AgentServer` + `@server.rtc_session`)
  that runs on **`moss/fastlane-1`** and has two tools:
  - `update_order` — adds, changes, or removes a menu item, and returns the order with its total.
  - `check_out` — asks for payment once you say that's all, and gives the order a number.
- **Frontend** (`frontend/`) — the React/Next.js starter, set up as a coffee shop with the menu, the
  conversation, and a live order ticket.

The menu and the order live in the agent's memory, so there is no database or extra service to set
up. The agent shares both with the browser as
[participant attributes](https://docs.livekit.io/transport/data/state/participant-attributes/).

### Search

The menu and prices are in the prompt. Everything else about the shop, such as ingredients,
allergens, and opening hours, is in a [Moss index](https://docs.moss.dev/docs/integrate/retrieval).
The agent searches it only when a customer asks a question that needs it, by calling the
`search_shop_info` tool. Each call downloads the index once, so searches run in the agent's memory.

### The model

`moss/fastlane-1` is Moss's own low-latency model, built for real-time agents. It supports tool
calls and structured output.

| Model | Time to first token |
| --- | --- |
| `moss/fastlane-1` | Under 200 ms on supported fast-lane workloads |

See [Models](https://docs.moss.dev/docs/inference/models) for details and pricing.

### Only two sets of credentials

You need **LiveKit** and **Moss** credentials — nothing else. The LLM runs on Moss Inference, and
speech-to-text and text-to-speech run through
**[LiveKit Inference](https://docs.livekit.io/agents/models/)** (model strings, billed through
LiveKit), so there are **no OpenAI / AssemblyAI / Fish Audio API keys** to manage anywhere in this repo.

## Use Moss Inference in your own agent

Moss Inference is an OpenAI-compatible API, so LiveKit's OpenAI plugin connects to it. This is the
whole LLM setup, from `agent-py/src/agent.py`:

```python
from livekit.plugins import openai

llm = openai.LLM(
    model="moss/fastlane-1",
    base_url="https://inference.moss.dev/v1",
    api_key=f"{project_id}:{project_key}",
    extra_headers={"X-Moss-Retrieve": "off"},  # search only when the agent calls its tool
)
```

The API key is your Moss project ID and project key joined by a colon. Function tools on the agent
work the same way as with any other LiveKit LLM.

## Architecture

```
  ┌───────────────────────┐          ┌────────────────────────────┐
  │  Browser frontend     │  WebRTC  │  LiveKit Cloud             │
  │  (Next.js, frontend/) │◀────────▶│  • media transport         │
  │  • mic / audio        │          │  • Inference: STT and TTS  │
  │  • transcript         │          │  • agent dispatch          │
  │  • menu and order     │          │  • menu and order state    │
  └───────────────────────┘          └─────────────┬──────────────┘
                                                   │ dispatch (agent_name="agent-py")
                                                   ▼
                                     ┌────────────────────────────┐
                                     │  Python voice agent        │
                                     │  (agent-py/, AgentServer)  │
                                     │  update_order, check_out   │
                                     │  search_shop_info          │
                                     └─────────────┬──────────────┘
                                                   │ OpenAI-compatible API
                                                   ▼
                                     ┌────────────────────────────┐
                                     │  Moss Inference            │
                                     │  • LLM: moss/fastlane-1    │
                                     │  Moss index                │
                                     │  • coffee-shop             │
                                     └────────────────────────────┘
```

The frontend's token route (`frontend/app/api/token/route.ts`) mints the room token and names the
agent to dispatch. Only the agent talks to Moss.

## Repository layout

```
moss-hacker-starter/
├── agent-py/                  # Python voice agent (uv-managed)
│   ├── src/agent.py           #   agent + menu + tools, registered as "agent-py"
│   ├── src/create_index.py    #   uploads shop_info.json to Moss
│   ├── shop_info.json         #   ingredients, allergens, hours, and more
│   ├── tests/                 #   tool unit tests + LLM-judged evals
│   ├── scenarios.yaml         #   simulated customers for `lk agent simulate`
│   ├── Dockerfile             #   deploy image (CMD: uv run -m livekit.agents start src/agent.py)
│   └── .env.local             #   LIVEKIT_* (auto) + MOSS_* (you paste)
├── frontend/                  # Next.js app (pnpm-managed)
│   ├── app/api/token/route.ts #   token + agent dispatch
│   ├── components/app/        #   coffee shop view, menu board, order ticket
│   ├── hooks/                 #   useCoffeeOrder reads the menu and order from the agent
│   ├── app-config.ts          #   branding + AGENT_NAME wiring
│   └── .env.local             #   LIVEKIT_* + AGENT_NAME=agent-py (no Moss vars)
└── package.json               # root pnpm orchestrator (scripts below)
```

## Prerequisites

- **Python 3.11+** and **[uv](https://docs.astral.sh/uv/)** (manages the agent's venv).
- **Node.js 22+** and **[pnpm](https://pnpm.io) 10+**.
- The **[LiveKit CLI](https://docs.livekit.io/reference/developer-tools/livekit-cli/)** (`lk`) 2.19 or later
  (it runs the agent in dev and console mode), authenticated to a LiveKit Cloud project:
  ```bash
  brew install livekit-cli                          # macOS
  curl -sSL https://get.livekit.io/cli | bash       # Linux
  winget install LiveKit.LiveKitCLI                 # Windows

  lk cloud auth          # opens a browser to link your project
  lk project list        # verify a linked project exists
  ```
- A **[LiveKit Cloud](https://cloud.livekit.io)** account/project.
- A **[Moss](https://portal.usemoss.dev)** account (the free plan is enough to start, see below).

> **Never hand-write LiveKit keys.** All LiveKit setup goes through `lk`, and whenever you touch
> LiveKit code or config, look up the current API first (`lk docs` or the LiveKit Docs MCP).

### Using a coding agent

Install LiveKit's [agent skills](https://docs.livekit.io/reference/developer-tools/agent-skills/) and
Docs MCP server, which teach your coding agent to build, test, and deploy LiveKit agents:

```bash
lk skills install
```

## Setup

**1. Install dependencies and create `.env.local` files:**

```bash
pnpm run setup
```

This installs the frontend (`pnpm`), syncs the agent (`uv sync`), and copies `.env.example` →
`.env.local` for each app if missing.

**2. Write LiveKit credentials** into both apps with the CLI (never typed by hand):

```bash
lk app env -w agent-py     # reads agent-py/.env.example → writes agent-py/.env.local
lk app env -w frontend     # reads frontend/.env.example → writes frontend/.env.local
```

This populates `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` in both files. The
frontend's `AGENT_NAME` is already set to `agent-py` so the browser explicitly dispatches to this
agent.

**3. Paste your Moss credentials — the one manual step.** In the
[Moss portal](https://portal.usemoss.dev), open **Configure → Connect**, copy the **Project ID**,
then select **Create a key** and copy it. The portal shows a key only once. Put both in
`agent-py/.env.local`:

```dotenv
MOSS_PROJECT_ID=your_moss_project_id
MOSS_PROJECT_KEY=your_moss_project_key
```

The **frontend needs no Moss variables** — only the agent talks to Moss.

**4. Create the search index** from `agent-py/shop_info.json`:

```bash
pnpm moss:index
```

The free plan allows three indexes. If you already have three, delete one in the portal first.

## Run

Start the agent and the frontend together:

```bash
pnpm dev
```

- Frontend: **http://localhost:3000** — click **Start your order**, allow the mic, and talk.
- The agent connects to LiveKit Cloud and waits for the browser to dispatch it.

`pnpm dev` runs the agent with `lk agent dev --deployment local-dev`. `lk agent dev` registers the
agent under a [deployment](https://docs.livekit.io/deploy/agents/deployments/) so a local worker
never takes production jobs; left to itself it picks a random `dev-…` name, which a token minted by
the frontend couldn't target. The frontend token route puts the same name on its agent dispatch
(`AGENT_DEPLOYMENT` in `frontend/.env.local`, default `local-dev`). If you run the agent as
production instead (`pnpm agent:py:start`, the Docker image, or LiveKit Cloud), set
`AGENT_DEPLOYMENT=` (empty).

No-frontend smoke test (talk to the agent in your terminal):

```bash
pnpm agent:py:console
```

The console also shows the transcript, tool calls, and latency metrics for the conversation.

## Try it

With `pnpm dev` running, connect at http://localhost:3000 and:

1. **Start an order** — say *"Can I get two lattes and a croissant?"*
   The agent calls `update_order` for each item, and the ticket fills in.
2. **Change your mind** — say *"Actually, make it one latte."*
   The agent calls `update_order` again with the new quantity, and the total changes.
3. **Finish** — say *"That's all."*
   The agent calls `check_out` and tells you the total and your order number. The ticket
   shows the number and a pay button.
4. **Pay** — select the pay button. No money moves: the page calls the agent over
   [RPC](https://docs.livekit.io/transport/data/rpc/), and the agent places
   the order, says goodbye, and ends the call.

You can interrupt the agent at any point.

## Test & lint

```bash
pnpm test    # pytest (agent-py)
pnpm lint    # ruff (agent-py) + eslint (frontend)
pnpm format  # prettier (frontend) + ruff format (agent-py)
```

[Simulations](https://docs.livekit.io/testing/simulations/) run whole conversations between a
simulated customer and your agent, then judge each one. The customers are in
`agent-py/scenarios.yaml`:

```bash
cd agent-py
lk agent simulate text --scenarios scenarios.yaml --concurrency 2
```

Running two at a time stays under the Moss request limit. Each run uses real inference.

## Deploy

The frontend's `/api/token` route is **development-only** (it throws in production) — deploy it
behind your own auth before shipping. The agent deploys to **LiveKit Cloud** straight from its
Dockerfile (`agent-py/Dockerfile`).

> Commands below reflect the current LiveKit CLI flow — re-check with `lk docs` /
> `lk agent --help` before deploying, as the CLI evolves.

```bash
cd agent-py
lk agent create        # first deploy: registers the agent, writes livekit.toml,
                       #   uploads the build context, builds the Dockerfile image,
                       #   and deploys it. Dispatch name "agent-py" is preserved.
```

Your agent needs its Moss credentials in the cloud too. `lk agent create` offers to load them from
`.env.local` as deployment [secrets](https://docs.livekit.io/deploy/agents/secrets/). LiveKit Cloud
sets the `LIVEKIT_*` values for you.

Subsequent updates and monitoring:

```bash
lk agent deploy        # ship a new version
lk agent status        # status / replica count
lk agent logs          # live log tail
```

See [Agent deployment](https://docs.livekit.io/deploy/agents/quickstart/) and
[Builds & Dockerfiles](https://docs.livekit.io/deploy/agents/builds/) for details.

## Customize

- **Menu** — edit `MENU` in `agent-py/src/agent.py`. The web page picks it up on the next call.
- **Shop info** — edit `agent-py/shop_info.json`, then run `pnpm moss:index`.
- **Agent persona / behavior** — edit the instructions and tools in `agent-py/src/agent.py`.
- **Speech models** — swap the LiveKit Inference model strings (STT/TTS) in `agent-py/src/agent.py`.
- **Branding** — edit `frontend/app-config.ts`, and the colors in `frontend/styles/globals.css`.

## Root scripts

| Script | What it does |
| --- | --- |
| `pnpm run setup` | install frontend + sync agent (`uv`) + copy `.env.local` files |
| `pnpm moss:index` | upload `agent-py/shop_info.json` to Moss as the search index |
| `pnpm dev` | run agent + frontend together (via `concurrently`) |
| `pnpm agent:py:console` | terminal smoke test (no frontend, `lk agent console`) |
| `pnpm agent:py:start` / `pnpm agent:py:download-files` | prod entry / fetch plugin model files |
| `pnpm build` / `pnpm start:frontend` | build / serve the frontend |
| `pnpm test` / `pnpm lint` / `pnpm format` | tests, lint, format |

## Moss resources

- **Moss Inference overview:** https://docs.moss.dev/docs/inference/overview
- **Quickstart:** https://docs.moss.dev/docs/inference/quickstart
- **Models:** https://docs.moss.dev/docs/inference/models
- **Tool calling:** https://docs.moss.dev/docs/inference/tool-calling
- **Retrieval:** https://docs.moss.dev/docs/integrate/retrieval
- **Portal (get your project ID + key):** https://portal.usemoss.dev
- **Free plan:** new organizations get credits for inference at signup, with no payment method
  needed. See [pricing](https://docs.moss.dev/docs/platform/pricing).

## License

MIT — see [LICENSE](./LICENSE).
