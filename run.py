import subprocess
import sys
import os
import webbrowser
import time

def main():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    server_script = os.path.join(base_dir, "backend", "server.py")

    print("==================================================================")
    print("                      BIZPILOT AI RUNNER                          ")
    print("==================================================================")
    print("[Runner] Starting BizPilot AI full-stack system...")
    print("[Runner] Running Python Web Server on http://localhost:3000")
    print("[Runner] Initializing MCP Server & ADK Multi-Agent System...")

    # Start the backend server as a subprocess
    # It will automatically launch the MCP client and server inside it.
    try:
        server_process = subprocess.Popen(
            [sys.executable, "-u", server_script],
            cwd=base_dir
        )
    except Exception as e:
        print(f"[Runner Error] Failed to start server: {e}")
        sys.exit(1)

    # Wait a brief moment for the server to bind to port 3000
    time.sleep(1.5)

    # Open the browser to the dashboard
    print("[Runner] Opening web browser to http://localhost:3000...")
    webbrowser.open("http://localhost:3000")

    print("[Runner] BizPilot AI is running. Press Ctrl+C to stop.")
    
    try:
        # Keep the runner alive while the server is running
        server_process.wait()
    except KeyboardInterrupt:
        print("\n[Runner] Shutting down services...")
        server_process.terminate()
        try:
            server_process.wait(timeout=3)
        except subprocess.TimeoutExpired:
            server_process.kill()
        print("[Runner] Shutdown complete. Goodbye!")

if __name__ == "__main__":
    main()
