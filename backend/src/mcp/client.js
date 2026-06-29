import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '../../../');

class MCPClient {
  constructor() {
    this.process = null;
    this.requestId = 1;
    this.pendingRequests = new Map();
    this.stdoutBuffer = '';
    this.onLogCallback = null;
  }

  start() {
    return new Promise((resolve, reject) => {
      const serverScript = path.join(PROJECT_ROOT, 'mcp-server', 'server.py');
      console.log(`[MCP Client] Spawning MCP Server: python ${serverScript}`);
      
      this.process = spawn('python', ['-u', serverScript], {
        cwd: PROJECT_ROOT,
        env: { ...process.env, PYTHONPATH: PROJECT_ROOT }
      });

      this.process.stdout.on('data', (data) => {
        this.stdoutBuffer += data.toString();
        this.processBuffer();
      });

      this.process.stderr.on('data', (data) => {
        const msg = data.toString().trim();
        if (this.onLogCallback) {
          this.onLogCallback(msg);
        } else {
          console.log(`[MCP Server Stderr] ${msg}`);
        }
      });

      this.process.on('close', (code) => {
        console.log(`[MCP Client] MCP Server exited with code ${code}`);
        this.rejectAllPending(`MCP Server closed unexpectedly with code ${code}`);
      });

      this.process.on('error', (err) => {
        console.error('[MCP Client] Failed to start MCP Server:', err);
        reject(err);
      });

      // Give it a brief moment to initialize
      setTimeout(() => {
        resolve(true);
      }, 1000);
    });
  }

  onLog(callback) {
    this.onLogCallback = callback;
  }

  processBuffer() {
    let newlineIndex;
    while ((newlineIndex = this.stdoutBuffer.indexOf('\n')) !== -1) {
      const line = this.stdoutBuffer.substring(0, newlineIndex).trim();
      this.stdoutBuffer = this.stdoutBuffer.substring(newlineIndex + 1);
      
      if (!line) continue;
      
      try {
        const response = JSON.parse(line);
        const id = response.id;
        
        if (id && this.pendingRequests.has(id)) {
          const { resolve, reject } = this.pendingRequests.get(id);
          this.pendingRequests.delete(id);
          
          if (response.error) {
            reject(new Error(response.error.message || 'Unknown JSON-RPC error'));
          } else {
            resolve(response.result);
          }
        }
      } catch (err) {
        console.error('[MCP Client] Error parsing JSON-RPC line:', err, 'Line:', line);
      }
    }
  }

  callTool(name, arguments_ = {}) {
    return new Promise((resolve, reject) => {
      if (!this.process) {
        return reject(new Error('MCP Server is not running.'));
      }

      const id = this.requestId++;
      const request = {
        jsonrpc: '2.0',
        method: 'tools/call',
        params: {
          name,
          arguments: arguments_
        },
        id
      };

      this.pendingRequests.set(id, { resolve, reject });
      
      // Write to stdin as a single line
      this.process.stdin.write(JSON.stringify(request) + '\n');
    });
  }

  listTools() {
    return new Promise((resolve, reject) => {
      if (!this.process) {
        return reject(new Error('MCP Server is not running.'));
      }

      const id = this.requestId++;
      const request = {
        jsonrpc: '2.0',
        method: 'tools/list',
        id
      };

      this.pendingRequests.set(id, { resolve, reject });
      this.process.stdin.write(JSON.stringify(request) + '\n');
    });
  }

  rejectAllPending(reason) {
    for (const [id, { reject }] of this.pendingRequests.entries()) {
      reject(new Error(reason));
    }
    this.pendingRequests.clear();
  }

  stop() {
    if (this.process) {
      this.process.kill();
      this.process = null;
    }
  }
}

export const mcpClient = new MCPClient();
export default mcpClient;
