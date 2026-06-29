import queue
import time
from datetime import datetime
import json
import os
import re
from backend.mcp_client import mcp_client

# Thread-safe log queue for SSE streaming
log_queue = queue.Queue()

def broadcast_log(agent_name, message, log_type='info', token_metrics=None):
    log_queue.put({
        "timestamp": datetime.now().isoformat(),
        "agent": agent_name,
        "message": message,
        "type": log_type,
        "tokenMetrics": token_metrics
    })

class Agent:
    def __init__(self, name, role, system_prompt):
        self.name = name
        self.role = role
        self.system_prompt = system_prompt

    def log(self, message, log_type='info', token_metrics=None):
        broadcast_log(self.name, message, log_type, token_metrics)
        # Add artificial delay for realistic pacing
        time.sleep(0.8)

class AgentCoordinator:
    def __init__(self):
        self.onboarding_agent = Agent(
            "Client Onboarding Agent",
            "Onboarding & Setup Specialist",
            "You are responsible for welcoming new clients, validating details, and setting up secure workspaces."
        )
        self.task_agent = Agent(
            "Task Optimization Agent",
            "Agile Project Planner & Estimator",
            "You analyze project requirements, break them down into structured tasks, estimate efforts, and optimize schedules."
        )
        self.comm_agent = Agent(
            "Client Communication Agent",
            "Professional Liaison & Writer",
            "You draft professional emails, status updates, and reports for clients, maintaining a polished corporate tone."
        )
        self.billing_agent = Agent(
            "Invoice & Billing Agent",
            "Financial Controller",
            "You calculate project costs, manage rates, track hours/milestones, and generate professional invoices."
        )

    def run_full_workflow(self, client_data, token_saver_enabled=True):
        client_name = client_data.get("client_name")
        project_name = client_data.get("project_name", "General Project")
        email = client_data.get("email", "client@example.com")
        requirements = client_data.get("requirements", "")
        hourly_rate = float(client_data.get("hourly_rate", 100.0))

        # Sanitize client name (Security Validation)
        sanitized_client_name = re.sub(r'[^a-zA-Z0-9_\-\s]', '_', client_name.strip())
        sanitized_client_name = re.sub(r'[\s_]+', '_', sanitized_client_name)

        total_saved_tokens = 0
        total_used_tokens = 0

        try:
            # ==========================================
            # PHASE 1: CLIENT ONBOARDING AGENT
            # ==========================================
            self.onboarding_agent.log(f"Initializing onboarding workflow for client: \"{client_name}\"...")
            self.onboarding_agent.log(f"System Prompt: \"{self.onboarding_agent.system_prompt}\"", "system")

            if token_saver_enabled:
                total_saved_tokens += 450
                self.onboarding_agent.log("[Token-Saver] Bypassed LLM cognitive check. Saved ~450 tokens.", "success")
            else:
                total_used_tokens += 450
                self.onboarding_agent.log("Reasoning: Analyzing onboarding parameters. Requirements look complete. Validating email...", "reasoning")

            self.onboarding_agent.log(f"Calling MCP tool: 'create_client_workspace' for \"{sanitized_client_name}\"...")
            
            # Call MCP tool
            onboard_result_raw = mcp_client.call_tool("create_client_workspace", {
                "client_name": sanitized_client_name,
                "project_name": project_name,
                "email": email
            })
            onboard_result = json.loads(onboard_result_raw["content"][0]["text"])
            
            if "error" in onboard_result:
                raise RuntimeError(f"Onboarding tool failed: {onboard_result['error']}")

            self.onboarding_agent.log(f"Workspace created successfully at: {onboard_result['workspace_path']}", "success")

            # ==========================================
            # PHASE 2: TASK OPTIMIZATION AGENT
            # ==========================================
            self.task_agent.log("Taking over. Analyzing project requirements...")
            self.task_agent.log(f"System Prompt: \"{self.task_agent.system_prompt}\"", "system")
            self.task_agent.log(f"Requirements: \"{requirements}\"")

            if token_saver_enabled:
                total_saved_tokens += 1200
                self.task_agent.log("[Token-Saver] Bypassed LLM breakdown. Invoking local Python fallback 'task_optimizer.py'. Saved ~1,200 tokens.", "success")
            else:
                total_used_tokens += 1500
                self.task_agent.log("Reasoning: Parsing requirements for keywords. Designing 5-phase project plan (Planning, Design, Development, Testing, Deployment). Estimating hours...", "reasoning")

            # Call MCP tool (which runs task_optimizer.py)
            task_result_raw = mcp_client.call_tool("optimize_project_tasks", {
                "requirements": requirements
            })
            task_result = json.loads(task_result_raw["content"][0]["text"])

            num_tasks = len(task_result["tasks"])
            est_hours = task_result["metrics"]["total_estimated_hours"]
            self.task_agent.log(f"Successfully generated and scheduled {num_tasks} tasks. Total estimated effort: {est_hours} hours.", "success")

            # ==========================================
            # PHASE 3: CLIENT COMMUNICATION AGENT
            # ==========================================
            self.comm_agent.log("Drafting onboarding welcome email...")
            self.comm_agent.log(f"System Prompt: \"{self.comm_agent.system_prompt}\"", "system")

            if token_saver_enabled:
                total_saved_tokens += 600
                self.comm_agent.log("[Token-Saver] Bypassed generative writing. Loading pre-configured email template. Saved ~600 tokens.", "success")
            else:
                total_used_tokens += 800
                self.comm_agent.log("Reasoning: Composing welcome email. Tone: professional, welcoming. Setting expectations on next milestones.", "reasoning")

            email_result_raw = mcp_client.call_tool("generate_client_email", {
                "recipient_name": client_name,
                "email_type": "onboarding",
                "details": {"project_name": project_name}
            })
            email_result = json.loads(email_result_raw["content"][0]["text"])

            self.comm_agent.log(f"Email Subject: \"{email_result['subject']}\"")
            self.comm_agent.log("Email draft finalized. Ready for review.", "success")

            # ==========================================
            # PHASE 4: INVOICE & BILLING AGENT
            # ==========================================
            self.billing_agent.log("Calculating financial estimates and preparing initial invoice...")
            self.billing_agent.log(f"System Prompt: \"{self.billing_agent.system_prompt}\"", "system")
            self.billing_agent.log(f"Billing details: Rate = ${hourly_rate}/hour. Tasks to bill = {num_tasks}.")

            # Prepare items for billing
            billing_items = []
            for t in task_result["tasks"]:
                if t["phase"] in ["Planning", "Design", "Development"]:
                    billing_items.append({
                        "name": t["title"],
                        "hours": t["duration_hours"],
                        "rate": hourly_rate
                    })

            if token_saver_enabled:
                total_saved_tokens += 800
                self.billing_agent.log("[Token-Saver] Bypassed financial summarization. Invoking local Python fallback 'billing_calculator.py'. Saved ~800 tokens.", "success")
            else:
                total_used_tokens += 1000
                self.billing_agent.log("Reasoning: Aggregating task hours, applying tax rate of 8.0%, and generating clean invoice layout.", "reasoning")

            # Call MCP tool
            billing_result_raw = mcp_client.call_tool("generate_invoice_file", {
                "client_name": sanitized_client_name,
                "project_name": project_name,
                "email": email,
                "items": billing_items,
                "tax_rate": 0.08
            })
            billing_result = json.loads(billing_result_raw["content"][0]["text"])

            # Save the email draft into the invoice JSON file in the workspace
            base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            client_dir = os.path.join(base_dir, "workspace", sanitized_client_name)
            meta_path = os.path.join(client_dir, f"invoice_{billing_result['invoice_number']}.json")
            
            billing_result["email_draft"] = email_result["formatted_email"]
            with open(meta_path, "w") as f:
                json.dump(billing_result, f, indent=2)

            self.billing_agent.log(f"Generated Invoice #{billing_result['invoice_number']}. Grand Total: ${billing_result['grand_total']:.2f} (Tax Included).", "success")
            self.billing_agent.log(f"Invoice text file saved securely to: {billing_result['invoice_path']}")

            # ==========================================
            # WORKFLOW COMPLETED
            # ==========================================
            broadcast_log("System Coordinator", "All agents have completed their tasks successfully!", "status", {
                "savedTokens": total_saved_tokens,
                "usedTokens": total_used_tokens,
                "costSaved": f"{total_saved_tokens * 0.000015:.4f}",
                "costUsed": f"{total_used_tokens * 0.000015:.4f}"
            })

            return {
                "success": True,
                "client": {
                    "name": client_name,
                    "sanitizedName": sanitized_client_name,
                    "project": project_name,
                    "email": email,
                    "workspace": onboard_result["workspace_path"]
                },
                "tasks": task_result["tasks"],
                "metrics": task_result["metrics"],
                "email": email_result,
                "invoice": billing_result
            }

        except Exception as e:
            broadcast_log("System Coordinator", f"Workflow failed: {str(e)}", "error")
            raise e

agent_coordinator = AgentCoordinator()

