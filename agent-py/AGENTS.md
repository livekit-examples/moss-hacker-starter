# AGENTS.md

This is a LiveKit Agents project. LiveKit Agents is a Python SDK for building voice AI agents. This project is intended to be used with LiveKit Cloud. See @README.md for more about the rest of the LiveKit ecosystem.

The following is a guide for working with this project.

## Project structure

This Python project uses the `uv` package manager. You should always use `uv` to install dependencies, run the agent, and run tests.

All app-level code is in the `src/` directory. In general, simple agents can be constructed with a single `agent.py` file. Additional files can be added, but you must retain `agent.py` as the entrypoint (see the associated Dockerfile for how this is deployed).

Be sure to maintain code formatting. You can use the ruff formatter/linter as needed: `uv run ruff format` and `uv run ruff check`.

## Moss Inference

The agent's LLM is [Moss Inference](https://docs.moss.dev/docs/inference/overview), an OpenAI-compatible API, with the model `moss/fastlane-1`. The `Assistant` (in `src/agent.py`) connects to it through LiveKit's OpenAI plugin (the `openai` extra of `livekit-agents` in `pyproject.toml`), with `base_url="https://inference.moss.dev/v1"`.

The API key is `MOSS_PROJECT_ID` and `MOSS_PROJECT_KEY` joined by a colon (see `.env.example`). STT and TTS run on LiveKit Inference, so Moss credentials are the only non-LiveKit secrets to wire.

### Tools

The `Assistant` takes orders at a coffee counter. `MENU` holds the items and their prices in dollars, and is the only place to edit them: the instructions and the tools both read it. The order lives in memory on the agent. Two `@function_tool()` methods change it:

- **`update_order(item, quantity)`** sets the full quantity of one menu item, where 0 removes it. It returns the whole order and its total.
- **`check_out()`** asks for payment and returns the order number. The web page's pay button then calls `pay_order()` over RPC, which places the order, says goodbye, and ends the call.

Both raise `ToolError` on input they can't accept, so the LLM can correct itself or ask the user.

**`search_shop_info(question)`** searches the `coffee-shop` Moss index for everything that isn't in `MENU`, such as ingredients, allergens, and hours. The agent calls it only when a question needs it, so automatic retrieval is off (`X-Moss-Retrieve: off`). `on_enter` loads the index in the background. The documents are in `shop_info.json`; run `pnpm moss:index` from the repo root after editing them.

When you change a tool's behavior, follow the TDD guidance below and update `tests/test_tools.py`, which runs without credentials or network access.

## LiveKit Documentation

LiveKit Agents is a fast-evolving project, and the documentation is updated frequently. You should always refer to the latest documentation when working with this project. For your convenience, LiveKit offers both a CLI and an MCP server that can be used to browse and search its documentation. If the developer has not yet installed the CLI, you should recommend that they install it.

### LiveKit CLI

The [LiveKit CLI](https://docs.livekit.io/intro/basics/cli/) `lk docs` subcommand gives full access to LiveKit documentation from the terminal. Requires CLI version 2.15.0+. Check with `lk --version`.

Install or update the CLI:

- **macOS:** `brew install livekit-cli` (update: `brew update && brew upgrade livekit-cli`)
- **Linux:** `curl -sSL https://get.livekit.io/cli | bash`
- **Windows:** `winget install LiveKit.LiveKitCLI` (update: `winget upgrade LiveKit.LiveKitCLI`)

Run `lk docs --help` to see all available commands. Key commands: `lk docs overview`, `lk docs search`, `lk docs get-page`, `lk docs code-search`, `lk docs changelog`, `lk docs submit-feedback`. Run `lk docs <command> --help` before using a command for the first time, as the help text includes advice on usage and interpreting results. Prefer browsing (`overview`, `get-page`) over search, and prefer `search` over `code-search`, as docs pages are more up-to-date and provide better context than raw code.

### LiveKit Docs MCP Server

For deeper IDE integration, LiveKit also offers an [MCP server](https://docs.livekit.io/reference/developer-tools/docs-mcp/) with the same documentation access. It uses Streamable HTTP transport at `https://docs.livekit.io/mcp`. Refer to your IDE's documentation for how to add it.

### Submit docs feedback to LiveKit

If you use the LiveKit CLI or MCP Server to search or browse documentation, also submit constructive feedback to LiveKit with `lk docs submit-feedback` or the MCP `submit_docs_feedback` tool. Add this to your to-do list when planning work, to ensure you file feedback after completing your other tasks. Useful feedback includes incomplete documentation, broken examples, missing steps or any other documentation gap or issue.

## Handoffs and tasks ("workflows")

Voice AI agents are highly sensitive to excessive latency. For this reason, it's important to design complex agents in a structured manner that minimizes the amount of irrelevant context and unnecessary tools included in requests to the LLM. LiveKit Agents supports handoffs (one agent hands control to another) and tasks (tightly-scoped prompts to achieve a specific outcome) to support building reliable workflows. You should make use of these features, instead of writing long instruction prompts that cover multiple phases of a conversation.  Refer to the [documentation](https://docs.livekit.io/agents/build/workflows/) for more information.

## Testing

When possible, add tests for agent behavior. Read the [documentation](https://docs.livekit.io/agents/start/testing/), and refer to existing tests in the `tests/` directory.  Run tests with `uv run pytest`.

Important: When modifying core agent behavior such as instructions, tool descriptions, and tasks/workflows/handoffs, never just guess what will work. Always use test-driven development (TDD) and begin by writing tests for the desired behavior. For instance, if you're planning to add a new tool, write one or more tests for the tool's behavior, then iterate on the tool until the tests pass correctly. This will ensure you are able to produce a working, reliable agent for the user.

## LiveKit CLI

Run the agent locally with the LiveKit CLI (version 2.19 or later): `lk agent console` to talk to it in the terminal, and `lk agent dev --deployment local-dev` to serve the frontend. The frontend's token route dispatches to the `local-dev` deployment by default (`AGENT_DEPLOYMENT` in `../frontend/.env.local`); without `--deployment`, `lk agent dev` registers under a random `dev-…` deployment the frontend can't reach. Running the agent script's own `dev`/`console` commands is deprecated.

Beyond documentation access, the LiveKit CLI (`lk`) supports other tasks such as managing SIP trunks for telephony-based agents. Run `lk --help` to explore available commands.
