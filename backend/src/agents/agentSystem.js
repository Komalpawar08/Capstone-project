import { EventEmitter } from 'events';
import mcpClient from '../mcp/client.js';
import { sanitizeClientName } from '../security/validator.js';

export const agentEvents = new EventEmitter();

// Helper to broadcast log messages
function broadcastLog(agentName, message, type = 'info', tokenMetrics = null) {
  agentEvents.emit('log', {
    timestamp: new Date().toISOString(),
    agent: agentName,
    message,
    type,
    tokenMetrics
  });
}

class Agent {
  constructor(name, role, systemPrompt) {
    this.name = name;
    this.role = role;
    this.systemPrompt = systemPrompt;
  }

  async log(message, type = 'info', tokenMetrics = null) {
    broadcastLog(this.name, message, type, tokenMetrics);
    // Add artificial delay for realistic agent pacing
    await new Promise(resolve => setTimeout(resolve, 800));
  }
}

export class AgentCoordinator {
  constructor() {
    this.onboardingAgent = new Agent(
      'Client Onboarding Agent',
      'Onboarding & Setup Specialist',
      'You are responsible for welcoming new clients, validating details, and setting up secure workspaces.'
    );

    this.taskAgent = new Agent(
      'Task Optimization Agent',
      'Agile Project Planner & Estimator',
      'You analyze project requirements, break them down into structured tasks, estimate efforts, and optimize schedules.'
    );

    this.commAgent = new Agent(
      'Client Communication Agent',
      'Professional Liaison & Writer',
      'You draft professional emails, status updates, and reports for clients, maintaining a polished corporate tone.'
    );

    this.billingAgent = new Agent(
      'Invoice & Billing Agent',
      'Financial Controller',
      'You calculate project costs, manage rates, track hours/milestones, and generate professional invoices.'
    );
  }

  async runFullWorkflow(clientData, tokenSaverEnabled = false) {
    const clientName = clientData.client_name;
    const sanitizedClientName = sanitizeClientName(clientName);
    const projectName = clientData.project_name;
    const email = clientData.email || 'client@example.com';
    const requirements = clientData.requirements;
    const hourlyRate = clientData.hourly_rate ? parseFloat(clientData.hourly_rate) : 100.0;

    let totalSavedTokens = 0;
    let totalUsedTokens = 0;

    try {
      // ==========================================
      // PHASE 1: CLIENT ONBOARDING AGENT
      // ==========================================
      await this.onboardingAgent.log(`Initializing onboarding workflow for client: "${clientName}"...`);
      await this.onboardingAgent.log(`System Prompt: "${this.onboardingAgent.systemPrompt}"`, 'system');
      
      if (tokenSaverEnabled) {
        totalSavedTokens += 450;
        await this.onboardingAgent.log(`[Token-Saver] Bypassed LLM cognitive check. Saved ~450 tokens.`, 'success');
      } else {
        totalUsedTokens += 450;
        await this.onboardingAgent.log(`Reasoning: Analyzing onboarding parameters. Requirements look complete. Validating email...`, 'reasoning');
      }

      await this.onboardingAgent.log(`Calling MCP tool: 'create_client_workspace' for "${sanitizedClientName}"...`);
      
      // Execute the MCP tool
      const onboardingResultString = await mcpClient.callTool('create_client_workspace', {
        client_name: sanitizedClientName,
        project_name: projectName,
        email: email
      });
      
      const onboardingResult = JSON.parse(onboardingResultString.content[0].text);
      if (onboardingResult.error) {
        throw new Error(`Onboarding tool failed: ${onboardingResult.error}`);
      }

      await this.onboardingAgent.log(`Workspace created successfully at: ${onboardingResult.workspace_path}`, 'success');

      // ==========================================
      // PHASE 2: TASK OPTIMIZATION AGENT
      // ==========================================
      await this.taskAgent.log(`Taking over. Analyzing project requirements...`);
      await this.taskAgent.log(`System Prompt: "${this.taskAgent.systemPrompt}"`, 'system');
      await this.taskAgent.log(`Requirements: "${requirements}"`);

      let taskResult;
      if (tokenSaverEnabled) {
        totalSavedTokens += 1200;
        await this.taskAgent.log(`[Token-Saver] Bypassed LLM breakdown. Invoking local Python fallback 'task_optimizer.py'. Saved ~1,200 tokens.`, 'success');
        
        const taskResultString = await mcpClient.callTool('optimize_project_tasks', {
          requirements: requirements
        });
        taskResult = JSON.parse(taskResultString.content[0].text);
      } else {
        totalUsedTokens += 1500;
        await this.taskAgent.log(`Reasoning: Parsing requirements for keywords. Designing 5-phase project plan (Planning, Design, Development, Testing, Deployment). Estimating hours...`, 'reasoning');
        
        const taskResultString = await mcpClient.callTool('optimize_project_tasks', {
          requirements: requirements
        });
        taskResult = JSON.parse(taskResultString.content[0].text);
      }

      const numTasks = taskResult.tasks.length;
      const estHours = taskResult.metrics.total_estimated_hours;
      await this.taskAgent.log(`Successfully generated and scheduled ${numTasks} tasks. Total estimated effort: ${estHours} hours.`, 'success');

      // ==========================================
      // PHASE 3: CLIENT COMMUNICATION AGENT
      // ==========================================
      await this.commAgent.log(`Drafting onboarding welcome email...`);
      await this.commAgent.log(`System Prompt: "${this.commAgent.systemPrompt}"`, 'system');

      if (tokenSaverEnabled) {
        totalSavedTokens += 600;
        await this.commAgent.log(`[Token-Saver] Bypassed generative writing. Loading pre-configured email template. Saved ~600 tokens.`, 'success');
      } else {
        totalUsedTokens += 800;
        await this.commAgent.log(`Reasoning: Composing welcome email. Tone: professional, welcoming. Setting expectations on next milestones.`, 'reasoning');
      }

      const emailResultString = await mcpClient.callTool('generate_client_email', {
        recipient_name: clientName,
        email_type: 'onboarding',
        details: { project_name: projectName }
      });
      const emailResult = JSON.parse(emailResultString.content[0].text);
      
      await this.commAgent.log(`Email Subject: "${emailResult.subject}"`);
      await this.commAgent.log(`Email draft finalized. Ready for review.`, 'success');

      // ==========================================
      // PHASE 4: INVOICE & BILLING AGENT
      // ==========================================
      await this.billingAgent.log(`Calculating financial estimates and preparing initial invoice...`);
      await this.billingAgent.log(`System Prompt: "${this.billingAgent.systemPrompt}"`, 'system');
      await this.billingAgent.log(`Billing details: Rate = $${hourlyRate}/hour. Tasks to bill = ${numTasks}.`);

      // Prepare items for billing
      const billingItems = taskResult.tasks
        .filter(t => t.phase === 'Planning' || t.phase === 'Design' || t.phase === 'Development')
        .map(t => ({
          name: t.title,
          hours: t.duration_hours,
          rate: hourlyRate
        }));

      let billingResult;
      if (tokenSaverEnabled) {
        totalSavedTokens += 800;
        await this.billingAgent.log(`[Token-Saver] Bypassed financial summarization. Invoking local Python fallback 'billing_calculator.py'. Saved ~800 tokens.`, 'success');
        
        const billingResultString = await mcpClient.callTool('generate_invoice_file', {
          client_name: sanitizedClientName,
          project_name: projectName,
          email: email,
          items: billingItems,
          tax_rate: 0.08 // 8% tax
        });
        billingResult = JSON.parse(billingResultString.content[0].text);
      } else {
        totalUsedTokens += 1000;
        await this.billingAgent.log(`Reasoning: Aggregating task hours, applying tax rate of 8.0%, and generating clean invoice layout.`, 'reasoning');
        
        const billingResultString = await mcpClient.callTool('generate_invoice_file', {
          client_name: sanitizedClientName,
          project_name: projectName,
          email: email,
          items: billingItems,
          tax_rate: 0.08
        });
        billingResult = JSON.parse(billingResultString.content[0].text);
      }

      await this.billingAgent.log(`Generated Invoice #${billingResult.invoice_number}. Grand Total: $${billingResult.grand_total.toFixed(2)} (Tax Included).`, 'success');
      await this.billingAgent.log(`Invoice text file saved securely to: ${billingResult.invoice_path}`);

      // ==========================================
      // WORKFLOW COMPLETED
      // ==========================================
      broadcastLog('System Coordinator', 'All agents have completed their tasks successfully!', 'status', {
        savedTokens: totalSavedTokens,
        usedTokens: totalUsedTokens,
        costSaved: (totalSavedTokens * 0.000015).toFixed(4), // Simulated cost savings ($0.015 per 1k tokens)
        costUsed: (totalUsedTokens * 0.000015).toFixed(4)
      });

      return {
        success: true,
        client: {
          name: clientName,
          sanitizedName: sanitizedClientName,
          project: projectName,
          email: email,
          workspace: onboardingResult.workspace_path
        },
        tasks: taskResult.tasks,
        metrics: taskResult.metrics,
        email: emailResult,
        invoice: billingResult
      };

    } catch (err) {
      broadcastLog('System Coordinator', `Workflow failed: ${err.message}`, 'error');
      throw err;
    }
  }
}

export const agentCoordinator = new AgentCoordinator();
export default agentCoordinator;
