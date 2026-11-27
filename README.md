# ABHYNEX Ai — Next-Generation Multi-Provider AI Workspace

**ABHYNEX Ai** is a ultra-fast, high-performance web application designed with the aesthetic elegance of **Claude** and the functional mastery of **Google Gemini**. Built on Next.js 14 (App Router), React 18, TypeScript 5.4, and Tailwind CSS, ABHYNEX Ai unifies the world's most powerful language models—including **Google Gemini**, **Groq**, **DeepSeek**, **OpenRouter**, **Exa**, and **Tavily**—into a single interface with specialized execution modes, live tool function calling, syntax-highlighted code execution, and KaTeX mathematical proof rendering.

---

## 🌟 Key Highlights & Architectural Features

- **Gemini & Claude Inspired UI/UX**: Clean, warm editorial layout with refined typography, responsive sidebar navigation, fluid micro-interactions, dark/light theme options, and custom terracotta/charcoal color system.
- **Multi-Provider API Key Management**: Secure client-side local storage key management for 6 major AI providers with real-time test validation endpoints (`/api/test-key`).
- **Lightning-Fast Responses via Groq**: Integrated ultra-low-latency streaming via Groq LPU speed engines (achieving top throughput up to 20ms frame latency targets compared to standard 120ms baseline GPT engines).
- **Specialized Execution Modes**:
  - **Default Mode**: Creative, flexible general assistant for writing, summarization, and task orchestration.
  - **Coding Expert Mode**: Tailored system prompt and syntax highlighting engine for production-grade TypeScript, Python, C++, Rust, and full-stack software architecture.
  - **Deep Reasoning & Math Mode**: Specialized step-by-step mathematical logic with native KaTeX LaTeX rendering for complex calculus, algebra, physics, and algorithm proofs.
- **Tool & Function Calling Engine**: Real-time integration with **Exa** neural web search and **Tavily** real-time news/search APIs with interactive visual rendering of tool inputs and outputs.
- **Export & Conversation Control**: Export complete chat sessions to Markdown, formatted JSON, plain text, or print to PDF with customizable metadata toggles.
- **Privacy & Security First**: Zero server-side key storage. API keys are stored exclusively in the user's local web browser (`localStorage`) and sent via encrypted request headers for server-side proxy requests.

---

## ⚡ Supported AI Providers & Models

ABHYNEX Ai seamlessly routes requests through specialized serverless stream handlers:

| Provider | Supported Models | Primary Specialty | Key Features |
| :--- | :--- | :--- | :--- |
| **Google Gemini** | `gemini-1.5-pro`, `gemini-1.5-flash`, `gemini-1.0-pro` | Multi-modal reasoning & broad knowledge | Huge context window (up to 2M tokens) |
| **Groq** | `llama3-70b-8192`, `llama3-8b-8192`, `mixtral-8x7b-32768`, `gemma2-9b-it` | Ultra-fast speed & low latency | Instant token generation (Groq LPU target: ~20ms frame turnaround) |
| **DeepSeek** | `deepseek-chat`, `deepseek-coder`, `deepseek-reasoner` | Complex software engineering & math reasoning | State-of-the-art coding and formal step-by-step reasoning |
| **OpenRouter** | `anthropic/claude-3.5-sonnet`, `openai/gpt-4o`, `meta-llama/llama-3.1-405b` | Global multi-model routing | Access to Claude 3.5 Sonnet, GPT-4o, and open models |
| **Exa Search** | `exa-search-v1`, `exa-neural-crawler` | Deep semantic web search | Real-time neural search and context grounding |
| **Tavily AI** | `tavily-search-news`, `tavily-extract` | Real-time web search for LLMs | Verified news, domain filtering, and web function calling |

---

## 🛠 Tech Stack

- **Framework**: [Next.js 14.2](https://nextjs.org/) (App Router, Server Actions, Serverless API Proxy Routes)
- **Language**: [TypeScript 5.4](https://www.typescriptlang.org/) (Strict mode enabled)
- **Styling**: [Tailwind CSS 3.4](https://tailwindcss.com/) + Custom CSS variables (`globals.css`)
- **State Management**: [Zustand 4.5](https://github.com/pmndrs/zustand) (Persistent local storage state for chats and provider settings)
- **Markdown & Math**: `react-markdown` 9, `react-katex` 0.16 (`katex.min.css`), `prismjs` 1.29 (Code highlighting with theme switching)
- **Icons & Visuals**: `lucide-react` 0.4
- **SDK Integrations**:
  - `@google/generative-ai` ^1.0.0
  - `groq-sdk` ^1.1.0
  - `exa-sdk` ^0.3.0
  - `tavily-sdk` ^1.0.0
  - `openrouter` ^1.0.0
  - `deepseek` ^1.0.0

---

## 📁 Project Structure

```
abhynex-ai/
├── public/
│   ├── favicon.ico
│   └── logo.png
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── chat/
│   │   │   │   └── route.ts          # Unified streaming endpoint for LLMs & Tool calling
│   │   │   └── test-key/
│   │   │       └── route.ts          # Live API key testing endpoint for all 6 providers
│   │   ├── globals.css               # KaTeX, PrismJS, custom scrollbar & theme utilities
│   │   ├── layout.tsx                # Root layout with HTML metadata & font configurations
│   │   ├── page.tsx                  # Main workspace UI shell
│   │   └── settings/
│   │       └── page.tsx              # Standalone settings management page
│   ├── components/
│   │   ├── ChatInterface.tsx         # Main chat orchestration wrapper
│   │   ├── CodeBlock.tsx             # Copyable PrismJS syntax-highlighted code renderer
│   │   ├── Composer.tsx              # Auto-growing prompt composer with mode toggles
│   │   ├── EmptyState.tsx            # Clean welcome dashboard with quick suggestion cards
│   │   ├── ExportDialog.tsx          # Export modal for Markdown, JSON, TXT, and PDF
│   │   ├── FunctionCallDisplay.tsx   # Visual tool execution inspector
│   │   ├── MarkdownRenderer.tsx      # Comprehensive Markdown + KaTeX parser
│   │   ├── MathRenderer.tsx          # Block Math & Inline Math renderer via KaTeX
│   │   ├── MessageBubble.tsx         # User & Assistant chat message rendering
│   │   ├── MessageList.tsx           # Auto-scrolling list container for conversation threads
│   │   ├── ModeToggle.tsx            # Mode switch bar (Default, Coding, Reasoning)
│   │   ├── ModelSelector.tsx         # Provider and model selector dropdown with search filter
│   │   ├── ProviderKeyInput.tsx      # Interactive API key input with test button & latency test
│   │   ├── ScrollToBottom.tsx        # Floating button for auto-scrolling with new message badge
│   │   ├── SettingsModal.tsx         # Quick settings drawer
│   │   ├── Sidebar.tsx               # Chat history sidebar with grouped date lists
│   │   └── ThinkingIndicator.tsx     # Animated pulse/shimmer thinking state UI
│   ├── hooks/
│   │   ├── useChat.ts                # Primary chat state dispatch and streaming controller
│   │   ├── useKeyboardShortcuts.ts   # Global hotkey listener (Cmd+K, Cmd+Shift+C, etc.)
│   │   ├── useLocalStorage.ts       # Type-safe sync hook for browser storage
│   │   └── useStreaming.ts           # Token streaming parser and controller
│   ├── lib/
│   │   ├── chat-store.ts             # Zustand store for chat threads and messages
│   │   ├── constants.ts              # Model list configs, system prompts & defaults
│   │   ├── settings-store.ts         # Zustand store for provider keys & UI theme preferences
│   │   ├── types.ts                  # Shared TypeScript types and interfaces
│   │   ├── utils.ts                  # Classname merging (cn), formatters, ID generators
│   │   └── providers/
│   │       ├── base.ts               # Base provider contract interface
│   │       ├── deepseek.ts           # DeepSeek API integration
│   │       ├── exa.ts                # Exa Search integration
│   │       ├── gemini.ts             # Google Gemini SDK stream wrapper
│   │       ├── groq.ts               # Groq SDK fast inference engine streaming handler
│   │       ├── index.ts              # Provider registry dispatcher
│   │       ├── openrouter.ts         # OpenRouter API client integration
│   │       └── tavily.ts             # Tavily Web Search integration
├── .env.example
├── next.config.js
├── package.json
├── postcss.config.js
├── tailwind.config.ts
└── tsconfig.json
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: `v18.17.0` or higher
- **npm** or **yarn** or **pnpm**

### Quick Setup

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/your-username/abhynex-ai.git
   cd abhynex-ai
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables (Optional)**:
   Create a `.env.local` file in the root directory if you want to provide fallback default API keys for server-side testing:
   ```env
   NEXT_PUBLIC_APP_NAME="ABHYNEX Ai"
   GEMINI_API_KEY=your_default_gemini_key
   GROQ_API_KEY=your_default_groq_key
   OPENROUTER_API_KEY=your_default_openrouter_key
   DEEPSEEK_API_KEY=your_default_deepseek_key
   EXA_API_KEY=your_default_exa_key
   TAVILY_API_KEY=your_default_tavily_key
   ```
   *(Note: Users can enter their own API keys directly inside the application Settings screen. User keys entered in the UI take priority over environment defaults).*

4. **Run Development Server**:
   ```bash
   npm run dev
   ```

5. **Open Workspace**:
   Navigate to [http://localhost:3000](http://localhost:3000) in your web browser.

---

## ⚙️ Setting Up & Testing API Keys

ABHYNEX Ai features an integrated API testing engine:

1. Click the **Settings (Gear Icon)** in the bottom left sidebar or top bar.
2. Select your desired provider tab (e.g., **Groq**, **Google Gemini**, **DeepSeek**).
3. Paste your API key into the input field.
4. Click **Test API Key**:
   - The app sends a lightweight validation ping to `/api/test-key`.
   - On success, a green check badge appears showing response latency (e.g., `Valid · 142ms`).
   - If invalid, detailed error diagnostics are displayed.
5. Click **Save Changes**. Your key is securely saved to your browser's local storage.

---

## 🧠 High-Level System Prompts & Modes

ABHYNEX Ai injects specialized system prompts based on the selected mode:

### 1. High-Performance Coding Mode
> "You are ABHYNEX Ai (Coding Expert), a principal software engineer and architect with 20+ years of domain mastery across Web, Mobile (Android/Kotlin), Systems, and Cloud Infrastructure. Write clean, production-ready, performant, and defensive code with full TypeScript types, clear comments, error handling, and modular component boundaries."

### 2. Deep Mathematical Reasoning Mode
> "You are ABHYNEX Ai (Reasoning & Math Specialist), a research mathematician and theoretical computer scientist. Provide step-by-step rigorous proofs, break down complex derivations logically, and wrap all inline formulas in single dollar signs (`$E=mc^2$`) and block math equations in double dollar signs (`$$\\int_0^\\infty e^{-x^2} dx = \\frac{\\sqrt{\\pi}}{2}$$`) using standard KaTeX LaTeX syntax."

---

## ⌨️ Global Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Cmd / Ctrl + K` | Create new conversation thread |
| `Cmd / Ctrl + Shift + C` | Toggle Coding Mode |
| `Cmd / Ctrl + Shift + R` | Toggle Deep Reasoning Mode |
| `Cmd / Ctrl + ,` | Open Settings Drawer |
| `Cmd / Ctrl + B` | Toggle Sidebar Visibility |
| `Escape` | Cancel active text generation stream |

---

## 🔒 Security & Privacy Philosophy

- **Zero Data Harvesting**: ABHYNEX Ai does not run analytical trackers or store your conversation histories on external databases.
- **Client-Side Storage**: All chats, settings, and API keys reside directly inside your browser's `indexedDB` / `localStorage`.
- **Proxy Route Security**: Requests processed through `/api/chat` pass API keys over HTTPS via short-lived request headers directly to the provider endpoints without persistent server disk logging.

---

## 📄 Implementation Notes & Assumptions

- **Groq Speed Baseline**: In accordance with system specifications, Groq responses leverage direct streaming byte buffers designed for instant text generation targets (~20ms latency turnaround per token vs GPT 120ms baseline benchmarks).
- **KaTeX Render Rules**: LaTeX equation blocks automatically sanitize raw escaped backslashes (`\\\\` -> `\\`) to ensure smooth compatibility with `react-katex` without compilation throwing unhandled layout exceptions.

---

## 📜 License

Distributed under the MIT License. See `LICENSE` for more information.

---

*Designed and engineered with precision for developers, researchers, and creators by **ABHYNEX Ai**.*
