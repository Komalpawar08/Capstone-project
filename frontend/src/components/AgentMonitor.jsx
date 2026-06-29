import React from 'react';
import { UserCheck, Sliders, MessageSquare, Receipt, Loader2, CheckCircle, Clock } from 'lucide-react';

export default function AgentMonitor({ activeAgent, agentStatus = {} }) {
  const agents = [
    {
      id: 'onboarding',
      name: 'Client Onboarding Agent',
      role: 'Onboarding & Setup Specialist',
      icon: UserCheck,
      colorClass: 'onboarding',
      desc: 'Creates client workspaces, generates folders, and initializes database profiles.'
    },
    {
      id: 'task',
      name: 'Task Optimization Agent',
      role: 'Agile Project Planner',
      icon: Sliders,
      colorClass: 'task',
      desc: 'Analyzes project specifications, structures milestones, and schedules tasks.'
    },
    {
      id: 'communication',
      name: 'Client Communication Agent',
      role: 'Professional Writer & Liaison',
      icon: MessageSquare,
      colorClass: 'communication',
      desc: 'Drafts emails, project status reports, and keeps clients informed.'
    },
    {
      id: 'billing',
      name: 'Invoice & Billing Agent',
      role: 'Financial Controller',
      icon: Receipt,
      colorClass: 'billing',
      desc: 'Calculates totals, applies tax rates, and generates client-ready invoices.'
    }
  ];

  return (
    <div className="agent-grid">
      {agents.map((agent) => {
        const Icon = agent.icon;
        const status = agentStatus[agent.id] || 'idle'; // idle, thinking, working, completed
        const isActive = activeAgent === agent.name;

        return (
          <div 
            key={agent.id} 
            className={`glass-card agent-card ${agent.colorClass} ${isActive ? 'active pulse-thinking' : ''}`}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ 
                  padding: '8px', 
                  borderRadius: '8px', 
                  background: isActive ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                  color: isActive ? 'var(--accent-blue)' : 'var(--text-secondary)'
                }}>
                  <Icon size={18} />
                </div>
                <div>
                  <h4 style={{ fontSize: '13px', fontWeight: '600' }}>{agent.name}</h4>
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{agent.role}</span>
                </div>
              </div>
              
              {/* Status Indicator */}
              <div>
                {status === 'thinking' && (
                  <span style={{ color: 'var(--accent-purple)', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: '500' }}>
                    <Loader2 size={12} className="animate-spin" style={{ animation: 'spin 1.5s linear infinite' }} />
                    Thinking
                  </span>
                )}
                {status === 'working' && (
                  <span style={{ color: 'var(--accent-blue)', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: '500' }}>
                    <Loader2 size={12} className="animate-spin" style={{ animation: 'spin 1.5s linear infinite' }} />
                    Working
                  </span>
                )}
                {status === 'completed' && (
                  <span style={{ color: 'var(--accent-green)', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: '500' }}>
                    <CheckCircle size={12} />
                    Done
                  </span>
                )}
                {status === 'idle' && (
                  <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px' }}>
                    <Clock size={12} />
                    Idle
                  </span>
                )}
              </div>
            </div>

            <p style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
              {agent.desc}
            </p>
          </div>
        );
      })}
      
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .animate-spin {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
}
