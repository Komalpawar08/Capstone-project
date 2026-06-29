import sys
import json
import os
import re
from datetime import datetime

# Define the base workspace path
# We resolve it relative to the script's parent directory to ensure it's always in the project folder
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORKSPACE_DIR = os.path.join(BASE_DIR, "workspace")

# Ensure workspace directory exists
os.makedirs(WORKSPACE_DIR, exist_ok=True)

def log(message):
    """Log helper to output messages to stderr, as stdout is reserved for JSON-RPC communication."""
    print(f"[MCP LOG] {message}", file=sys.stderr, flush=True)

def safe_path(client_name):
    """
    Sanitize the client name to create a safe folder name.
    Prevents path traversal and invalid characters.
    """
    sanitized = re.sub(r'[^a-zA-Z0-9_\-]', '_', client_name)
    target_dir = os.path.normpath(os.path.join(WORKSPACE_DIR, sanitized))
    
    # Security Check: Ensure the target directory is inside the WORKSPACE_DIR
    if not target_dir.startswith(os.path.normpath(WORKSPACE_DIR)):
        raise ValueError("Security violation: Attempted path traversal out of workspace.")
    
    return target_dir

# --- Tool Implementations ---

def tool_create_client_workspace(arguments):
    client_name = arguments.get("client_name")
    project_name = arguments.get("project_name", "General Project")
    email = arguments.get("email", "")
    
    if not client_name:
        return {"error": "Missing required argument: client_name"}
        
    try:
        client_dir = safe_path(client_name)
        os.makedirs(client_dir, exist_ok=True)
        
        # Create a client profile JSON file
        profile = {
            "client_name": client_name,
            "project_name": project_name,
            "email": email,
            "onboarded_at": datetime.now().isoformat(),
            "status": "Active"
        }
        
        profile_path = os.path.join(client_dir, "profile.json")
        with open(profile_path, "w") as f:
            json.dump(profile, f, indent=2)
            
        log(f"Created workspace for client: {client_name} at {client_dir}")
        return {
            "status": "success",
            "message": f"Workspace created successfully for client '{client_name}'.",
            "workspace_path": client_dir,
            "profile_file": profile_path
        }
    except Exception as e:
        log(f"Error creating workspace: {str(e)}")
        return {"error": str(e)}

def tool_optimize_project_tasks(arguments):
    requirements = arguments.get("requirements")
    if not requirements:
        return {"error": "Missing required argument: requirements"}
        
    # Import the local task optimizer logic to perform the operation
    try:
        from fallbacks.task_optimizer import optimize_tasks
        result = optimize_tasks(requirements)
        return result
    except Exception as e:
        # Fallback inline implementation if import fails
        log(f"Importing optimizer failed, running inline fallback: {str(e)}")
        return {
            "tasks": [
                {
                    "id": "T-101",
                    "title": "Project Setup & Scoping",
                    "description": f"Initial setup for: {requirements[:50]}...",
                    "phase": "Planning",
                    "duration_hours": 8,
                    "priority": "High",
                    "assigned_to": "Project Lead",
                    "dependencies": []
                }
            ],
            "metrics": {
                "total_tasks": 1,
                "total_estimated_hours": 8,
                "project_duration_days": 1
            }
        }

def tool_generate_invoice_file(arguments):
    client_name = arguments.get("client_name")
    project_name = arguments.get("project_name", "General Project")
    email = arguments.get("email", "client@example.com")
    items = arguments.get("items", [])
    tax_rate = arguments.get("tax_rate", 0.0)
    
    if not client_name:
        return {"error": "Missing required argument: client_name"}
        
    try:
        # Calculate invoice using the billing calculator logic
        from fallbacks.billing_calculator import generate_invoice
        invoice_data = generate_invoice({
            "client_name": client_name,
            "client_email": email,
            "project_name": project_name,
            "items": items,
            "tax_rate": tax_rate
        })
        
        # Save invoice to client workspace
        client_dir = safe_path(client_name)
        os.makedirs(client_dir, exist_ok=True)
        
        invoice_filename = f"invoice_{invoice_data['invoice_number']}.txt"
        invoice_path = os.path.join(client_dir, invoice_filename)
        
        with open(invoice_path, "w") as f:
            f.write(invoice_data["invoice_text"])
            
        # Save invoice metadata JSON
        meta_path = os.path.join(client_dir, f"invoice_{invoice_data['invoice_number']}.json")
        with open(meta_path, "w") as f:
            json.dump(invoice_data, f, indent=2)
            
        log(f"Generated invoice {invoice_data['invoice_number']} for client: {client_name}")
        return {
            "status": "success",
            "invoice_number": invoice_data["invoice_number"],
            "grand_total": invoice_data["grand_total"],
            "invoice_path": invoice_path,
            "invoice_text": invoice_data["invoice_text"]
        }
    except Exception as e:
        log(f"Error generating invoice: {str(e)}")
        return {"error": str(e)}

def tool_generate_client_email(arguments):
    recipient_name = arguments.get("recipient_name", "Client")
    email_type = arguments.get("email_type", "onboarding")
    details = arguments.get("details", {})
    
    subject = ""
    body = ""
    
    if email_type == "onboarding":
        project_name = details.get("project_name", "your upcoming project")
        subject = f"Welcome to BizPilot AI - Onboarding for {project_name}"
        body = f"""Hi {recipient_name},

Welcome to BizPilot AI! We are thrilled to partner with you on "{project_name}".

Our systems have initialized your dedicated workspace. Over the next few days, we will begin laying down the foundation for the project. 

What's Next:
1. Your project dashboard has been initialized.
2. We have generated an optimized roadmap with task breakdowns.
3. You will receive regular updates as milestones are completed.

If you have any immediate questions or additional requirements, please reply directly to this email.

Best regards,
The BizPilot AI Team"""

    elif email_type == "update":
        project_name = details.get("project_name", "your project")
        completed_task = details.get("completed_task", "the latest milestone")
        next_steps = details.get("next_steps", "continuing development")
        
        subject = f"BizPilot AI Project Update: {project_name}"
        body = f"""Hi {recipient_name},

This is a automated progress update for "{project_name}".

We have successfully completed the following milestone:
- {completed_task}

Next Steps:
- We are currently moving forward with: {next_steps}

We remain on schedule and will continue to keep you informed of our progress.

Best regards,
The BizPilot AI Team"""

    elif email_type == "invoice":
        invoice_number = details.get("invoice_number", "INV-XXXX")
        amount = details.get("amount", "0.00")
        due_date = details.get("due_date", "upon receipt")
        
        subject = f"BizPilot AI Invoice {invoice_number} - {recipient_name}"
        body = f"""Hi {recipient_name},

Please find attached invoice {invoice_number} for services rendered on your project.

Summary:
- Invoice Number: {invoice_number}
- Total Due: ${amount}
- Due Date: {due_date}

You can view the full details of the invoice in your BizPilot workspace. Please let us know once the payment has been processed.

Thank you for your business!

Best regards,
BizPilot AI Billing Department"""
    else:
        subject = "BizPilot AI Notification"
        body = f"Hello {recipient_name},\n\nThis is an automated update regarding your project."

    return {
        "subject": subject,
        "body": body,
        "formatted_email": f"Subject: {subject}\n\n{body}"
    }

# --- MCP JSON-RPC Handling ---

TOOLS = {
    "create_client_workspace": {
        "description": "Safely creates a workspace directory for a new client and generates a template client profile.",
        "input_schema": {
            "type": "object",
            "properties": {
                "client_name": {"type": "string", "description": "The name of the client (alphanumeric, spaces allowed)."},
                "project_name": {"type": "string", "description": "The name of the project."},
                "email": {"type": "string", "description": "Client contact email."}
            },
            "required": ["client_name"]
        },
        "handler": tool_create_client_workspace
    },
    "optimize_project_tasks": {
        "description": "Breaks down project requirements and generates an optimized schedule.",
        "input_schema": {
            "type": "object",
            "properties": {
                "requirements": {"type": "string", "description": "Text description of the project requirements."}
            },
            "required": ["requirements"]
        },
        "handler": tool_optimize_project_tasks
    },
    "generate_invoice_file": {
        "description": "Calculates billing details and writes a formatted invoice text file to the client's workspace.",
        "input_schema": {
            "type": "object",
            "properties": {
                "client_name": {"type": "string", "description": "The name of the client."},
                "project_name": {"type": "string", "description": "The name of the project."},
                "email": {"type": "string", "description": "Client contact email."},
                "items": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "name": {"type": "string"},
                            "hours": {"type": "number"},
                            "rate": {"type": "number"}
                        },
                        "required": ["name", "rate"]
                    }
                },
                "tax_rate": {"type": "number", "description": "Tax percentage (e.g. 0.08 for 8%)."}
            },
            "required": ["client_name"]
        },
        "handler": tool_generate_invoice_file
    },
    "generate_client_email": {
        "description": "Generates a professional email draft based on a template and client details.",
        "input_schema": {
            "type": "object",
            "properties": {
                "recipient_name": {"type": "string", "description": "Name of the client representative."},
                "email_type": {"type": "string", "enum": ["onboarding", "update", "invoice"]},
                "details": {"type": "object", "description": "Key-value pairs containing variables for the email template."}
            },
            "required": ["recipient_name", "email_type"]
        },
        "handler": tool_generate_client_email
    }
}

def handle_request(request):
    """Process a single JSON-RPC request and return the response dictionary."""
    req_id = request.get("id")
    method = request.get("method")
    params = request.get("params", {})
    
    if method == "tools/list":
        # Return list of available tools
        tools_list = []
        for name, info in TOOLS.items():
            tools_list.append({
                "name": name,
                "description": info["description"],
                "inputSchema": info["input_schema"]
            })
        return {
            "jsonrpc": "2.0",
            "result": {"tools": tools_list},
            "id": req_id
        }
        
    elif method == "tools/call":
        tool_name = params.get("name")
        arguments = params.get("arguments", {})
        
        if not tool_name or tool_name not in TOOLS:
            return {
                "jsonrpc": "2.0",
                "error": {"code": -32601, "message": f"Method not found: {tool_name}"},
                "id": req_id
            }
            
        # Execute the tool
        log(f"Executing tool '{tool_name}' with args: {json.dumps(arguments)}")
        handler = TOOLS[tool_name]["handler"]
        result = handler(arguments)
        
        # Format the result in the standard MCP structure
        if "error" in result:
            return {
                "jsonrpc": "2.0",
                "result": {
                    "content": [{"type": "text", "text": f"Error: {result['error']}"}],
                    "isError": True
                },
                "id": req_id
            }
        else:
            return {
                "jsonrpc": "2.0",
                "result": {
                    "content": [{"type": "text", "text": json.dumps(result)}],
                    "isError": False
                },
                "id": req_id
            }
            
    else:
        return {
            "jsonrpc": "2.0",
            "error": {"code": -32601, "message": f"Unknown method: {method}"},
            "id": req_id
        }

def main():
    log("BizPilot AI MCP Server started.")
    try:
        for line in sys.stdin:
            line = line.strip()
            if not line:
                continue
            try:
                request = json.loads(line)
                response = handle_request(request)
                # Write response to stdout as a single line
                print(json.dumps(response), flush=True)
            except json.JSONDecodeError:
                log("Received invalid JSON")
                print(json.dumps({
                    "jsonrpc": "2.0",
                    "error": {"code": -32700, "message": "Parse error"},
                    "id": None
                }), flush=True)
            except Exception as e:
                log(f"Unhandled exception: {str(e)}")
    except KeyboardInterrupt:
        log("BizPilot AI MCP Server stopped by user.")

if __name__ == "__main__":
    # Add project root to path to allow importing fallbacks
    sys.path.append(BASE_DIR)
    main()
