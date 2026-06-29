# BizPilot AI 💼🚀

BizPilot AI is a full-stack, secure, multi-agent business automation system designed to streamline client onboarding, project roadmapping, client communication, and billing. The system is built on a modular architecture featuring an Express backend coordinating an **ADK (Agent Development Kit) Multi-Agent System**, a **Python MCP (Model Context Protocol) Server** communicating over stdio, and **token-saving local Python fallbacks** for cost-efficient local execution.

<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/29f39015-7a5a-4ede-9726-297df591fd09" />

---

## Architecture Diagram

```mermaid
graph TD
    UI[React Frontend - Port 3000] <-->|HTTP / SSE| Express[Express Backend - Port 3001]
    Express <-->|ADK Agent Coordinator| Agents[Multi-Agent Orchestrator]
    Agents <-->|MCP Client| MCP[MCP Server - Python]
    Agents <-->|Local Fallbacks| PythonFallback[Local Python Fallbacks]
    MCP <-->|Secure Tool Execution| Tools[Agent Skills / CLI Tools]
    Tools <-->|File System| DB[(workspace/)]
```

---

## 🔑 Key Concepts Applied

### 1. ADK Multi-Agent System
The backend implements an **Agent Development Kit** pattern where four specialized agents collaborate sequentially:
*   **Client Onboarding Agent**: Sanitizes and validates client data, initializes the client workspace, and writes a `profile.json` file.
*   **Task Optimization Agent**: Parses project requirements, extracts deliverables, estimates effort, and schedules tasks.
*   **Client Communication Agent**: Compiles a professional welcome email draft and project updates.
*   **Invoice/Billing Agent**: Aggregates estimated task hours, applies tax rates, and generates a formatted invoice document.

### 2. Model Context Protocol (MCP) Server
A standalone Python MCP Server (`mcp-server/server.py`) is spawned by the Node.js backend. The communication occurs via **JSON-RPC 2.0 over standard I/O (stdin/stdout)**. The server exposes four tools (Agent Skills):
*   `create_client_workspace`
*   `optimize_project_tasks`
*   `generate_invoice_file`
*   `generate_client_email`

### 3. Security Features (Validation & Safe Execution)
To protect business data and system integrity, the system implements:
*   **Input Sanitization**: Replaces non-alphanumeric characters in client names to prevent shell injections and directory naming errors.
*   **Path Traversal Prevention**: Resolves all file-based tool outputs inside a jail directory (`workspace/`). Any attempt to write or read outside of this path throws a security exception.
*   **Structured Schema Validation**: Validates all onboarding parameters before running the agent pipeline.

### 4. Token-Saving Local Python Fallbacks (Quota Optimization)
To prevent heavy LLM API usage, the system includes a **Token-Saver Mode**. When enabled:
*   Instead of prompting an LLM, the agents delegate heavy computations directly to local Python scripts:
    *   `fallbacks/task_optimizer.py`: Runs a rule-based keyword parsing and scheduling heuristic.
    *   `fallbacks/billing_calculator.py`: Performs invoice mathematics and generates the text document.
*   The UI displays a live log showing the simulated tokens saved (e.g., ~3,000 tokens per onboarding flow) and the cost savings.

---


https://github.com/user-attachments/assets/008464b1-9c22-4465-9668-7649a6e06096


## 📂 Project Structure

```
bizpilot-ai/
├── backend/                  # Express server & ADK Orchestrator
│   ├── src/
│   │   ├── agents/           # ADK Agent definitions
│   │   ├── mcp/              # MCP Client (Subprocess manager)
│   │   ├── security/         # Path & input validators
│   │   └── server.js         # API & SSE endpoints
│   └── package.json
├── mcp-server/               # Python MCP Server
│   └── server.py             # JSON-RPC 2.0 stdio server
├── fallbacks/                # Token-saving local Python fallbacks
│   ├── task_optimizer.py     # Local task scheduling heuristic
│   └── billing_calculator.py # Local invoice math engine
├── frontend/                 # React + Vite + Vanilla CSS
│   ├── src/
│   │   ├── components/       # AgentMonitor, Terminal, OnboardingForm, etc.
│   │   ├── App.jsx           # Main Dashboard Layout
│   │   └── index.css         # Premium Glassmorphism styling
│   └── package.json
├── workspace/                # Shared secure directory for agent outputs
├── package.json              # Root package.json
├── run.js                    # Concurrent service runner
└── README.md                 # Project documentation
```

---

## 🚀 Local Installation & Run

You can run BizPilot AI using either the **Zero-Dependency Python Runner** (Recommended) or the **Node.js/React Developer Setup**.

### Method 1: Zero-Dependency Python Runner (Recommended)
This method uses only the Python standard library. It requires **no installation**, no `npm`, and no API keys!

1.  Open your terminal in the project root (`c:\agy-cli-projects\bizpilot-ai`).
2.  Run the main launcher:
    ```bash
    python run.py
    ```
3.  The runner will start the server and automatically open your default browser to:
    **[http://localhost:3000](http://localhost:3000)**

---

### Method 2: Node.js / React Developer Setup
If you want to modify the React source code or use the Vite dev server, you can use the Node.js setup:

1.  **Install Dependencies**: From the root directory, run the setup command:
    ```bash
    npm run setup
    ```
2.  **Start Dev Servers**: Launch both the backend and frontend concurrently:
    ```bash
    npm run dev
    ```
3.  Access the React hot-reloading dashboard at **[http://localhost:3000](http://localhost:3000)**. The Vite server will proxy API requests to the Express server on port 3001.


---

## 🖥️ Antigravity Demo Walkthrough

Follow these steps to demonstrate the full end-to-end multi-agent workflow:

1.  **Open the Dashboard**: Navigate to `http://localhost:3000` in your browser. You will see the **BizPilot AI** dark-mode dashboard with the 4 agent cards in the status bar showing `Idle`.
2.  **Select a Template**: In the **New Client Onboarding** form, click the `⚡ Load E-Commerce` button. This will automatically fill the form with a client profile and a set of requirements.
3.  **Ensure Token-Saver is Active**: Check the **Token-Saver Mode** toggle. It is enabled by default, ensuring the system utilizes the local Python fallback engines.
4.  **Execute the Agents**: Click **Onboard Client & Run Agents**.
5.  **Observe the Live Stream**:
    *   Watch the **Agent Terminal** on the right. You will see the **Client Onboarding Agent** start, sanitize the client name, and call the MCP tool to create a workspace directory.
    *   The **Task Optimization Agent** will take over, analyze the requirements, and run the Python heuristic to generate 6 optimized project tasks.
    *   The **Client Communication Agent** will draft a professional welcome email.
    *   The **Invoice & Billing Agent** will calculate the project budget and generate a text-based invoice.
    *   Each agent's card in the status bar will transition from `Idle` ➜ `Working` ➜ `Done`.
6.  **Verify Deliverables**:
    *   Once completed, the new client will appear in the **Active Client Workspaces** sidebar.
    *   Select the client in the sidebar.
    *   Toggle between the tabs in the workspace:
        *   **Project Roadmap**: View the generated tasks on the Kanban board.
        *   **Invoice & Billing**: View the generated invoice and copying options.
        *   **Welcome Email**: View the customized onboarding email.
7.  **Inspect the Workspace File System**:
    *   Open the `workspace/` folder on your computer.
    *   You will find a new directory named after the client (e.g. `workspace/Velo_Trading`).
    *   Inside, verify that `profile.json`, the invoice text file (e.g. `invoice_INV-XXXXXXXX-01.txt`), and the invoice metadata JSON have been written securely.
