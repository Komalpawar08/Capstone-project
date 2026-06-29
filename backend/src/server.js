import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import mcpClient from './mcp/client.js';
import agentCoordinator, { agentEvents } from './agents/agentSystem.js';
import { validateOnboardingInput, validateSecurePath } from './security/validator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '../../../');
const WORKSPACE_DIR = path.resolve(PROJECT_ROOT, 'workspace');

const app = express();
const PORT = process.env.PORT || 3001; // We'll run the API on 3001 and Vite on 3000

app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// List of active SSE clients
let sseClients = [];

// Start MCP Client on boot
async function init() {
  try {
    await mcpClient.start();
    console.log('[Server] Connected to Python MCP Server.');
  } catch (err) {
    console.error('[Server] Failed to connect to MCP Server:', err);
  }
}

// Subscribe to agent events and forward to SSE clients
agentEvents.on('log', (logData) => {
  const data = JSON.stringify(logData);
  sseClients.forEach(client => {
    client.write(`data: ${data}\n\n`);
  });
});

// SSE Endpoint for real-time terminal logs
app.get('/api/terminal-stream', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive'
  });

  res.write('data: {"message": "Terminal connection established."}\n\n');
  sseClients.push(res);

  req.on('close', () => {
    sseClients = sseClients.filter(client => client !== res);
  });
});

// API: Onboard a new client
app.post('/api/onboard', async (req, res) => {
  const { client_name, project_name, email, requirements, hourly_rate, token_saver } = req.body;

  // 1. Validate Input
  const validation = validateOnboardingInput({ client_name, project_name, email, requirements });
  if (!validation.isValid) {
    return res.status(400).json({ error: validation.errors.join(' ') });
  }

  // 2. Trigger Workflow asynchronously
  // We return a quick response to the client and let the agents run in the background
  res.json({ status: 'started', message: 'Agent workflow initialized.' });

  try {
    await agentCoordinator.runFullWorkflow({
      client_name,
      project_name,
      email,
      requirements,
      hourly_rate
    }, token_saver);
  } catch (err) {
    console.error('[Server] Workflow execution failed:', err);
  }
});

// API: Get list of all onboarded clients
app.get('/api/clients', async (req, res) => {
  try {
    const clients = [];
    const entries = await fs.readdir(WORKSPACE_DIR, { withFileTypes: true });
    
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const profilePath = path.join(WORKSPACE_DIR, entry.name, 'profile.json');
        try {
          const profileData = await fs.readFile(profilePath, 'utf8');
          const profile = JSON.parse(profileData);
          
          // Check for invoice files
          const clientFiles = await fs.readdir(path.join(WORKSPACE_DIR, entry.name));
          const invoiceFile = clientFiles.find(f => f.startsWith('invoice_') && f.endsWith('.json'));
          
          let invoice = null;
          if (invoiceFile) {
            const invoiceData = await fs.readFile(path.join(WORKSPACE_DIR, entry.name, invoiceFile), 'utf8');
            invoice = JSON.parse(invoiceData);
          }

          clients.push({
            name: profile.client_name,
            folder: entry.name,
            project: profile.project_name,
            email: profile.email,
            onboarded_at: profile.onboarded_at,
            status: profile.status,
            invoice: invoice ? {
              number: invoice.invoice_number,
              total: invoice.grand_total,
              text: invoice.invoice_text
            } : null
          });
        } catch (e) {
          // Skip directories without a valid profile.json
        }
      }
    }
    
    // Sort by onboarding date desc
    clients.sort((a, b) => new Date(b.onboarded_at) - new Date(a.onboarded_at));
    res.json(clients);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read client workspaces.' });
  }
});

// API: Get workspace files for a specific client
app.get('/api/clients/:name/workspace', async (req, res) => {
  const clientName = req.params.name;
  
  try {
    const clientDir = path.join(WORKSPACE_DIR, clientName);
    validateSecurePath(clientDir); // Prevent traversal
    
    const files = await fs.readdir(clientDir);
    const result = {
      profile: null,
      invoice: null,
      tasks: null,
      rawFiles: files
    };

    // Read profile
    try {
      const data = await fs.readFile(path.join(clientDir, 'profile.json'), 'utf8');
      result.profile = JSON.parse(data);
    } catch (e) {}

    // Read invoice (if exists)
    const invoiceFile = files.find(f => f.startsWith('invoice_') && f.endsWith('.json'));
    if (invoiceFile) {
      try {
        const data = await fs.readFile(path.join(clientDir, invoiceFile), 'utf8');
        result.invoice = JSON.parse(data);
      } catch (e) {}
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to retrieve client workspace.' });
  }
});

// Serve frontend static assets in production (optional, since we run concurrently)
const frontendDist = path.join(PROJECT_ROOT, 'frontend', 'dist');
app.use(express.static(frontendDist));

// For SPA routing
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(frontendDist, 'index.html')).catch(() => {
    // If frontend is not built, just send a simple HTML or let Vite handle it
    res.status(200).send('BizPilot AI API Server is running. Frontend dev server should be accessed at http://localhost:3000.');
  });
});

const server = app.listen(PORT, () => {
  console.log(`[Server] BizPilot AI Backend listening on http://localhost:${PORT}`);
  init();
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('[Server] Shutting down...');
  mcpClient.stop();
  server.close(() => {
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  console.log('[Server] Shutting down...');
  mcpClient.stop();
  server.close(() => {
    process.exit(0);
  });
});
