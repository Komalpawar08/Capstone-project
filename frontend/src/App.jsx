import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Users, UserPlus, FileText, Mail, FileSignature, Layers, Settings, Globe, Shield, RefreshCw } from 'lucide-react';
import AgentMonitor from './components/AgentMonitor';
import Terminal from './components/Terminal';
import OnboardingForm from './components/OnboardingForm';
import TaskBoard from './components/TaskBoard';
import InvoiceViewer from './components/InvoiceViewer';

export default function App() {
  const [clients, setClients] = useState([]);
  const [selectedClient, setSelectedClient] = useState(null);
  const [selectedClientData, setSelectedClientData] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState([]);
  const [activeAgent, setActiveAgent] = useState(null);
  const [agentStatus, setAgentStatus] = useState({
    onboarding: 'idle',
    task: 'idle',
    communication: 'idle',
    billing: 'idle'
  });
  
  const [tokenMetrics, setTokenMetrics] = useState(null);
  const [tokenSaverActive, setTokenSaverActive] = useState(true);
  const [activeTab, setActiveTab] = useState('tasks'); // tasks, invoice, email
  const [showOnboarding, setShowOnboarding] = useState(true);

  // Fetch all clients on load
  const fetchClients = async () => {
    try {
      const res = await fetch('/api/clients');
      if (res.ok) {
        const data = await res.json();
        setClients(data);
      }
    } catch (err) {
      console.error('Failed to fetch clients:', err);
    }
  };

  useEffect(() => {
    fetchClients();
    setupSSE();
  }, []);

  // Set up Server-Sent Events for live logs
  const setupSSE = () => {
    const eventSource = new EventSource('/api/terminal-stream');

    eventSource.onmessage = (event) => {
      try {
        const log = JSON.parse(event.data);
        if (log.message === 'Terminal connection established.') return;

        setLogs((prev) => [...prev, log]);

        // Update active agent based on log data
        if (log.agent) {
          setActiveAgent(log.agent);
          
          // Map agent name to ID
          let agentId = null;
          if (log.agent.includes('Onboarding')) agentId = 'onboarding';
          else if (log.agent.includes('Task')) agentId = 'task';
          else if (log.agent.includes('Communication')) agentId = 'communication';
          else if (log.agent.includes('Invoice') || log.agent.includes('Billing')) agentId = 'billing';

          if (agentId) {
            setAgentStatus(prev => ({
              ...prev,
              [agentId]: log.type === 'success' ? 'completed' : log.type === 'error' ? 'idle' : 'working'
            }));
          }
        }

        // Capture token metrics at the end of the workflow
        if (log.tokenMetrics) {
          setTokenMetrics(log.tokenMetrics);
          setLoading(false);
          fetchClients(); // Refresh client list
        }
      } catch (e) {
        console.error('Error parsing log:', e);
      }
    };

    eventSource.onerror = (err) => {
      console.error('SSE Error:', err);
      eventSource.close();
      // Reconnect after 3 seconds
      setTimeout(setupSSE, 3000);
    };

    return () => {
      eventSource.close();
    };
  };

  // Handle client selection from sidebar
  const handleSelectClient = async (client) => {
    setSelectedClient(client);
    setShowOnboarding(false);
    try {
      const res = await fetch(`/api/clients/${client.folder}/workspace`);
      if (res.ok) {
        const data = await res.json();
        setSelectedClientData(data);
        
        // Reset status for selected client view
        setAgentStatus({
          onboarding: 'completed',
          task: 'completed',
          communication: 'completed',
          billing: 'completed'
        });
        setActiveAgent(null);
      }
    } catch (err) {
      console.error('Failed to fetch client workspace:', err);
    }
  };

  // Handle onboarding form submission
  const handleOnboardSubmit = async (formData) => {
    setLoading(true);
    setLogs([]);
    setTokenMetrics(null);
    setTokenSaverActive(formData.token_saver);
    
    // Reset agent statuses
    setAgentStatus({
      onboarding: 'working',
      task: 'idle',
      communication: 'idle',
      billing: 'idle'
    });

    try {
      const res = await fetch('/api/onboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      if (!res.ok) {
        const data = await res.json();
        alert(`Error: ${data.error}`);
        setLoading(false);
      }
    } catch (err) {
      console.error('Failed to submit onboarding:', err);
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {/* Top Header */}
      <header style={{ 
        height: '64px', 
        borderBottom: '1px solid var(--border-color)', 
        padding: '0 24px', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        background: 'rgba(11, 15, 25, 0.8)',
        backdropFilter: 'blur(12px)',
        position: 'sticky',
        top: 0,
        zIndex: 10
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ 
            background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-purple))', 
            width: '32px', 
            height: '32px', 
            borderRadius: '8px', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            boxShadow: '0 0 12px rgba(59, 130, 246, 0.4)'
          }}>
            <Globe size={18} style={{ color: 'white' }} />
          </div>
          <div>
            <h1 style={{ fontSize: '16px', fontWeight: '800', background: 'linear-gradient(to right, #ffffff, #9ca3af)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              BizPilot AI
            </h1>
            <span style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Enterprise Multi-Agent Orchestrator
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-secondary)' }}>
            <Shield size={12} style={{ color: 'var(--accent-green)' }} />
            <span>Secure Mode Enabled</span>
          </div>
          
          <button 
            onClick={fetchClients} 
            className="btn btn-secondary" 
            style={{ padding: '6px', borderRadius: '6px' }}
            title="Refresh Client List"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </header>

      {/* Main Dashboard Layout */}
      <div className="dashboard-grid" style={{ flex: 1 }}>
        {/* Sidebar */}
        <aside className="glass-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px', height: '100%', overflowY: 'auto' }}>
          <button 
            onClick={() => {
              setSelectedClient(null);
              setSelectedClientData(null);
              setShowOnboarding(true);
              setLogs([]);
              setTokenMetrics(null);
              setAgentStatus({
                onboarding: 'idle',
                task: 'idle',
                communication: 'idle',
                billing: 'idle'
              });
            }}
            className={`btn ${showOnboarding ? 'btn-primary' : 'btn-secondary'}`}
            style={{ width: '100%', gap: '8px' }}
          >
            <UserPlus size={14} />
            Onboard New Client
          </button>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span className="form-label" style={{ fontSize: '10px', display: 'block', marginBottom: '4px' }}>
              Active Client Workspaces
            </span>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto', maxHeight: 'calc(100vh - 250px)' }}>
              {clients.map((client) => {
                const isSelected = selectedClient?.folder === client.folder;
                return (
                  <button
                    key={client.folder}
                    onClick={() => handleSelectClient(client)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '10px 12px',
                      background: isSelected ? 'rgba(59, 130, 246, 0.1)' : 'rgba(255, 255, 255, 0.02)',
                      border: `1px solid ${isSelected ? 'var(--accent-blue)' : 'var(--border-color)'}`,
                      borderRadius: '8px',
                      cursor: 'pointer',
                      transition: 'var(--transition-smooth)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                      <span style={{ fontSize: '12px', fontWeight: '600', color: isSelected ? 'var(--accent-blue)' : 'var(--text-primary)' }}>
                        {client.name}
                      </span>
                      <span style={{ fontSize: '8px', color: 'var(--text-muted)' }}>
                        {new Date(client.onboarded_at).toLocaleDateString()}
                      </span>
                    </div>
                    <span style={{ display: 'block', fontSize: '10px', color: 'var(--text-secondary)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                      {client.project}
                    </span>
                  </button>
                );
              })}

              {clients.length === 0 && (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '11px', marginTop: '20px', padding: '12px', border: '1px dashed var(--border-color)', borderRadius: '8px' }}>
                  No clients onboarded yet.
                </div>
              )}
            </div>
          </div>

          {/* Sidebar Footer Info */}
          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', fontSize: '10px', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div>MCP Server: <span style={{ color: 'var(--accent-green)' }}>● Online</span></div>
            <div>Python Fallbacks: <span style={{ color: 'var(--accent-green)' }}>● Configured</span></div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="main-content">
          {/* Agent Status Bar */}
          <AgentMonitor activeAgent={activeAgent} agentStatus={agentStatus} />

          {/* Primary Workspace Panels */}
          <div className="workspace-grid">
            {/* Left Workspace Panel */}
            <div className="left-panel">
              {showOnboarding ? (
                <OnboardingForm onSubmit={handleOnboardSubmit} loading={loading} />
              ) : (
                <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '16px' }}>
                  {/* Tabs Header */}
                  <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '16px' }}>
                    <button 
                      onClick={() => setActiveTab('tasks')}
                      className={`btn ${activeTab === 'tasks' ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ padding: '6px 14px', fontSize: '11px', gap: '4px' }}
                    >
                      <Layers size={12} />
                      Project Roadmap
                    </button>
                    <button 
                      onClick={() => setActiveTab('invoice')}
                      className={`btn ${activeTab === 'invoice' ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ padding: '6px 14px', fontSize: '11px', gap: '4px' }}
                    >
                      <FileText size={12} />
                      Invoice & Billing
                    </button>
                    <button 
                      onClick={() => setActiveTab('email')}
                      className={`btn ${activeTab === 'email' ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ padding: '6px 14px', fontSize: '11px', gap: '4px' }}
                    >
                      <Mail size={12} />
                      Welcome Email
                    </button>
                  </div>

                  {/* Tab Content */}
                  <div style={{ flex: 1, overflowY: 'auto' }}>
                    {activeTab === 'tasks' && (
                      <TaskBoard 
                        tasks={selectedClientData?.tasks || selectedClient?.invoice?.items || []} 
                        metrics={selectedClientData?.metrics || null} 
                      />
                    )}
                    {activeTab === 'invoice' && (
                      <InvoiceViewer invoice={selectedClientData?.invoice || selectedClient?.invoice} />
                    )}
                    {activeTab === 'email' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', height: '100%' }}>
                        <div>
                          <h4 style={{ fontSize: '13px', fontWeight: '700', marginBottom: '2px' }}>Welcome Email Draft</h4>
                          <p style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>Generated by Client Communication Agent</p>
                        </div>
                        <pre style={{ 
                          flex: 1, 
                          background: 'rgba(255, 255, 255, 0.02)', 
                          border: '1px solid var(--border-color)', 
                          borderRadius: '6px', 
                          padding: '12px', 
                          color: 'var(--text-primary)', 
                          fontFamily: 'JetBrains Mono, monospace', 
                          fontSize: '11px', 
                          lineHeight: '1.4', 
                          overflowY: 'auto',
                          whiteSpace: 'pre-wrap'
                        }}>
                          {selectedClientData?.invoice?.email_draft || `Subject: Welcome to BizPilot AI - Onboarding for ${selectedClient?.project}\n\nHi ${selectedClient?.name},\n\nWelcome to BizPilot AI! We are thrilled to partner with you on "${selectedClient?.project}".\n\nOur systems have initialized your dedicated workspace. Over the next few days, we will begin laying down the foundation for the project.\n\nBest regards,\nThe BizPilot AI Team`}
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right Workspace Panel (Terminal Console) */}
            <div className="right-panel">
              <Terminal logs={logs} tokenMetrics={tokenMetrics} tokenSaver={tokenSaverActive} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
