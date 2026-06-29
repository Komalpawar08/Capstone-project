import subprocess
import json
import os
import sys
import threading
import time

class MCPClient:
    def __init__(self):
        self.process = None
        self.request_id = 1
        self.pending_requests = {}
        self.lock = threading.Lock()
        self.log_callback = None

    def start(self):
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        server_script = os.path.join(base_dir, "mcp-server", "server.py")
        
        # Spawn the MCP server process
        self.process = subprocess.Popen(
            [sys.executable, "-u", server_script],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            bufsize=1,
            cwd=base_dir
        )

        # Start threads to read stdout and stderr
        threading.Thread(target=self._read_stdout, daemon=True).start()
        threading.Thread(target=self._read_stderr, daemon=True).start()

    def set_log_callback(self, callback):
        self.log_callback = callback

    def _read_stdout(self):
        for line in self.process.stdout:
            line = line.strip()
            if not line:
                continue
            try:
                response = json.loads(line)
                req_id = response.get("id")
                
                with self.lock:
                    if req_id in self.pending_requests:
                        event, result_holder = self.pending_requests[req_id]
                        
                        if "error" in response:
                            result_holder["error"] = response["error"].get("message", "Unknown error")
                        else:
                            result_holder["result"] = response.get("result")
                            
                        event.set()
            except Exception as e:
                print(f"[MCP Client Error] Failed to parse stdout line: {e}", file=sys.stderr)

    def _read_stderr(self):
        for line in self.process.stderr:
            line = line.strip()
            if self.log_callback:
                self.log_callback(line)
            else:
                print(f"[MCP Server Stderr] {line}", file=sys.stderr)

    def call_tool(self, name, arguments=None):
        if not self.process:
            raise RuntimeError("MCP Client is not started.")
            
        if arguments is None:
            arguments = {}
            
        with self.lock:
            req_id = self.request_id
            self.request_id += 1
            
            event = threading.Event()
            result_holder = {}
            self.pending_requests[req_id] = (event, result_holder)

        request = {
            "jsonrpc": "2.0",
            "method": "tools/call",
            "params": {
                "name": name,
                "arguments": arguments
            },
            "id": req_id
        }

        # Send request to MCP server
        self.process.stdin.write(json.dumps(request) + "\n")
        self.process.stdin.flush()

        # Wait for response (timeout after 10 seconds)
        if event.wait(timeout=10):
            with self.lock:
                self.pending_requests.pop(req_id, None)
                
            if "error" in result_holder:
                raise RuntimeError(result_holder["error"])
            return result_holder["result"]
        else:
            with self.lock:
                self.pending_requests.pop(req_id, None)
            raise TimeoutError(f"Tool call '{name}' timed out.")

    def stop(self):
        if self.process:
            self.process.terminate()
            self.process = None

mcp_client = MCPClient()
