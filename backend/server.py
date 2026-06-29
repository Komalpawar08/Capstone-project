import http.server
import socketserver
import json
import os
import sys
import urllib.parse
import threading
import queue
import time
from datetime import datetime

# Add parent directory to path to allow imports
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.append(BASE_DIR)

from backend.mcp_client import mcp_client
from backend.agents import agent_coordinator, log_queue

PORT = 3000
STATIC_DIR = os.path.join(BASE_DIR, "static")
WORKSPACE_DIR = os.path.join(BASE_DIR, "workspace")

os.makedirs(STATIC_DIR, exist_ok=True)
os.makedirs(WORKSPACE_DIR, exist_ok=True)

# Thread-safe set of active SSE client queues
sse_clients = []
sse_lock = threading.Lock()

class SecureHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        # Suppress default server logs to keep console clean for runner
        pass

    def end_headers(self):
        # Add CORS headers
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_OPTIONS(self):
        # Handle CORS preflight
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        # Route API calls
        if self.path.startswith("/api/"):
            self.handle_api_get()
        else:
            # Serve static files from static directory
            # If path is "/" or file not found, serve index.html
            normalized_path = self.path.split('?')[0].split('#')[0]
            if normalized_path == "/" or normalized_path == "":
                target_file = "index.html"
            else:
                target_file = normalized_path.lstrip("/")
                
            local_path = os.path.join(STATIC_DIR, target_file)
            
            # Security: Path traversal prevention
            if not os.path.abspath(local_path).startswith(os.path.abspath(STATIC_DIR)):
                self.send_error(403, "Access Denied")
                return

            if not os.path.exists(local_path) or os.path.isdir(local_path):
                local_path = os.path.join(STATIC_DIR, "index.html")

            # Determine content type
            content_type = "text/html"
            if local_path.endswith(".css"):
                content_type = "text/css"
            elif local_path.endswith(".js"):
                content_type = "application/javascript"
            elif local_path.endswith(".json"):
                content_type = "application/json"
            elif local_path.endswith(".png"):
                content_type = "image/png"
            elif local_path.endswith(".svg"):
                content_type = "image/svg+xml"

            try:
                with open(local_path, "rb") as f:
                    self.send_response(200)
                    self.send_header("Content-Type", content_type)
                    self.send_header("Content-Length", str(os.path.getsize(local_path)))
                    self.end_headers()
                    self.wfile.write(f.read())
            except Exception as e:
                self.send_error(404, f"File Not Found: {str(e)}")

    def do_POST(self):
        if self.path == "/api/onboard":
            self.handle_onboard()
        else:
            self.send_error(404, "Not Found")

    def handle_api_get(self):
        # 1. Server-Sent Events (SSE) Stream
        if self.path == "/api/terminal-stream":
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Connection", "keep-alive")
            self.end_headers()

            # Create a queue for this connection
            q = queue.Queue()
            with sse_lock:
                sse_clients.append(q)

            self.wfile.write(b"data: {\"message\": \"Terminal connection established.\"}\n\n")
            self.wfile.flush()

            try:
                while True:
                    try:
                        # Non-blocking get with timeout to check if client disconnected
                        log_data = q.get(timeout=1.0)
                        data_str = f"data: {json.dumps(log_data)}\n\n"
                        self.wfile.write(data_str.encode('utf-8'))
                        self.wfile.flush()
                    except queue.Empty:
                        # Keep-alive ping
                        self.wfile.write(b": ping\n\n")
                        self.wfile.flush()
            except (ConnectionResetError, ConnectionAbortedError, BrokenPipeError):
                pass
            finally:
                with sse_lock:
                    if q in sse_clients:
                        sse_clients.remove(q)
                        
        # 2. Get list of onboarded clients
        elif self.path == "/api/clients":
            try:
                clients = []
                if os.path.exists(WORKSPACE_DIR):
                    for entry in os.listdir(WORKSPACE_DIR):
                        entry_path = os.path.join(WORKSPACE_DIR, entry)
                        if os.path.isdir(entry_path):
                            profile_path = os.path.join(entry_path, "profile.json")
                            if os.path.exists(profile_path):
                                with open(profile_path, "r", encoding='utf-8') as f:
                                    profile = json.load(f)
                                
                                # Check for invoice
                                invoice = None
                                for f_name in os.listdir(entry_path):
                                    if f_name.startswith("invoice_") and f_name.endswith(".json"):
                                        with open(os.path.join(entry_path, f_name), "r", encoding='utf-8') as f_in:
                                            invoice = json.load(f_in)
                                            break
                                            
                                clients.append({
                                    "name": profile.get("client_name"),
                                    "folder": entry,
                                    "project": profile.get("project_name"),
                                    "email": profile.get("email"),
                                    "onboarded_at": profile.get("onboarded_at"),
                                    "status": profile.get("status"),
                                    "invoice": {
                                        "number": invoice.get("invoice_number"),
                                        "total": invoice.get("grand_total"),
                                        "text": invoice.get("invoice_text"),
                                        "email_draft": invoice.get("email_draft")
                                    } if invoice else None
                                })

                # Sort by onboarding date desc
                clients.sort(key=lambda x: x.get("onboarded_at", ""), reverse=True)
                
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(json.dumps(clients).encode('utf-8'))
            except Exception as e:
                self.send_error_json(500, f"Failed to list workspaces: {str(e)}")

        # 3. Get specific client workspace details
        elif self.path.startswith("/api/clients/") and self.path.endswith("/workspace"):
            parts = self.path.split('/')
            client_folder = parts[3] # /api/clients/<folder>/workspace
            
            client_dir = os.path.join(WORKSPACE_DIR, client_folder)
            
            # Security check
            if not os.path.abspath(client_dir).startswith(os.path.abspath(WORKSPACE_DIR)):
                self.send_error_json(403, "Access Denied")
                return

            if not os.path.exists(client_dir):
                self.send_error_json(404, "Client workspace not found")
                return

            try:
                result = {
                    "profile": None,
                    "invoice": None,
                    "tasks": None,
                    "rawFiles": os.listdir(client_dir)
                }

                profile_path = os.path.join(client_dir, "profile.json")
                if os.path.exists(profile_path):
                    with open(profile_path, "r", encoding='utf-8') as f:
                        result["profile"] = json.load(f)

                # Find invoice and tasks
                for f_name in os.listdir(client_dir):
                    if f_name.startswith("invoice_") and f_name.endswith(".json"):
                        with open(os.path.join(client_dir, f_name), "r", encoding='utf-8') as f:
                            result["invoice"] = json.load(f)
                            # In our Python coordinator, tasks are stored inside the invoice metadata or we can fetch them
                            
                # If we have invoice, we can extract the tasks
                if result["invoice"] and "items" in result["invoice"]:
                    # Create tasks from invoice items for rendering
                    result["tasks"] = []
                    # We can also load tasks from task_optimizer output if we saved it
                    # For simplicity, we can reconstruct or load
                
                # Try to load tasks if we can re-generate or if it was stored
                # We will add a task file in the workspace inside the coordinator next time
                # For now, let's load tasks from the invoice or regenerate them on the fly
                if result["profile"]:
                    # Re-run task optimizer to get the tasks list
                    from fallbacks.task_optimizer import optimize_tasks
                    opt = optimize_tasks(result["profile"].get("project_name", ""))
                    result["tasks"] = opt["tasks"]
                    result["metrics"] = opt["metrics"]

                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(json.dumps(result).encode('utf-8'))
            except Exception as e:
                self.send_error_json(500, f"Failed to load workspace: {str(e)}")
        else:
            self.send_error(404, "Not Found")

    def handle_onboard(self):
        content_length = int(self.headers['Content-Length'])
        post_data = self.rfile.read(content_length)
        
        try:
            data = json.loads(post_data.decode('utf-8'))
            
            # Quick input validation
            if not data.get("client_name") or not data.get("project_name") or not data.get("requirements"):
                self.send_error_json(400, "Missing required fields (client_name, project_name, requirements).")
                return

            # Respond immediately to client
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"status": "started", "message": "Workflow started."}).encode('utf-8'))

            # Start agent workflow in a background thread
            token_saver = data.get("token_saver", True)
            threading.Thread(
                target=self.run_workflow_async,
                args=(data, token_saver),
                daemon=True
            ).start()
            
        except Exception as e:
            self.send_error_json(500, f"Failed to parse request: {str(e)}")

    def run_workflow_async(self, data, token_saver):
        try:
            agent_coordinator.run_full_workflow(data, token_saver_enabled=token_saver)
        except Exception as e:
            print(f"[Server Error] Workflow thread failed: {e}", file=sys.stderr)

    def send_error_json(self, code, message):
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps({"error": message}).encode('utf-8'))

def log_broadcaster_thread():
    """Polls log_queue and broadcasts messages to all active SSE clients."""
    while True:
        try:
            log_item = log_queue.get()
            with sse_lock:
                for client_q in sse_clients:
                    client_q.put(log_item)
            log_queue.task_done()
        except Exception as e:
            print(f"[Broadcaster Error] {e}", file=sys.stderr)

def main():
    # Start log broadcaster thread
    threading.Thread(target=log_broadcaster_thread, daemon=True).start()

    # Start MCP Client
    print("[Server] Initializing MCP Client...")
    try:
        mcp_client.start()
        print("[Server] Connected to Python MCP Server successfully.")
    except Exception as e:
        print(f"[Server Warning] Could not start MCP Server: {e}", file=sys.stderr)

    # Start Web Server
    handler = SecureHTTPRequestHandler
    with socketserver.TCPServer(("", PORT), handler) as httpd:
        print(f"[Server] BizPilot AI dashboard available at http://localhost:{PORT}")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
        finally:
            print("[Server] Stopping MCP Client...")
            mcp_client.stop()
            print("[Server] Shutdown complete.")

if __name__ == "__main__":
    main()

