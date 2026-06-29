import React, { useEffect, useRef } from 'react';
import { Terminal as TermIcon, ShieldCheck, Zap } from 'lucide-react';

export default function Terminal({ logs = [], tokenMetrics = null, tokenSaver = false }) {
  const terminalEndRef = useRef(null);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="glass-card" style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      height: '100%', 
      background: 'rgba(5, 8, 16, 0.95)',
      border: '1px solid rgba(59, 130, 246, 0.2)',
      borderRadius: 'var(--radius-md)',
      overflow: 'hidden'
    }}>
      {/* Terminal Header */}
      <div style={{ 
        padding: '10px 16px', 
        background: 'rgba(255, 255, 255, 0.02)', 
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <TermIcon size={14} style={{ color: 'var(--accent-blue)' }} />
          <span style={{ fontFamily: 'JetBrains Mono', fontSize: '11px', fontWeight: '700', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>
            BIZPILOT_AI // AGENT_ORCHESTRATOR
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', background: tokenSaver ? 'rgba(16, 185, 129, 0.1)' : 'rgba(59, 130, 246, 0.1)', padding: '2px 8px', borderRadius: '12px', border: `1px solid ${tokenSaver ? 'rgba(16, 185, 129, 0.2)' : 'rgba(59, 130, 246, 0.2)'}` }}>
            <Zap size={10} style={{ color: tokenSaver ? 'var(--accent-green)' : 'var(--accent-blue)' }} />
            <span style={{ color: tokenSaver ? 'var(--accent-green)' : 'var(--accent-blue)', fontWeight: '600' }}>
              {tokenSaver ? 'TOKEN-SAVER ACTIVE' : 'LLM COGNITIVE MODE'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', background: 'rgba(16, 185, 129, 0.1)', padding: '2px 8px', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
            <ShieldCheck size={10} style={{ color: 'var(--accent-green)' }} />
            <span style={{ color: 'var(--accent-green)', fontWeight: '600' }}>SECURE_SANDBOX</span>
          </div>
        </div>
      </div>

      {/* Logs Body */}
      <div style={{ 
        flex: 1, 
        padding: '16px', 
        overflowY: 'auto', 
        fontFamily: 'JetBrains Mono, monospace', 
        fontSize: '11px',
        lineHeight: '1.6',
        color: '#d1d5db'
      }}>
        {logs.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: '40px' }}>
            &gt; Waiting for workflow initialization...<br/>
            &gt; Onboard a client to trigger the ADK multi-agent pipeline.
          </div>
        ) : (
          logs.map((log, index) => {
            let color = '#d1d5db';
            let prefix = `[${new Date(log.timestamp).toLocaleTimeString()}] `;
            let bg = 'transparent';
            let borderLeft = 'none';
            let paddingLeft = '0';

            if (log.type === 'system') {
              color = 'var(--accent-purple)';
              prefix += `[SYSTEM] `;
            } else if (log.type === 'reasoning') {
              color = 'var(--accent-yellow)';
              prefix += `[REASONING] `;
              bg = 'rgba(245, 158, 11, 0.02)';
              borderLeft = '2px solid var(--accent-yellow)';
              paddingLeft = '8px';
            } else if (log.type === 'success') {
              color = 'var(--accent-green)';
              prefix += `[SUCCESS] `;
            } else if (log.type === 'error') {
              color = 'var(--accent-red)';
              prefix += `[ERROR] `;
              bg = 'rgba(239, 68, 68, 0.05)';
              borderLeft = '2px solid var(--accent-red)';
              paddingLeft = '8px';
            } else if (log.type === 'status') {
              color = 'var(--accent-cyan)';
              prefix += `[STATUS] `;
              bg = 'rgba(6, 182, 212, 0.05)';
              borderLeft = '2px solid var(--accent-cyan)';
              paddingLeft = '8px';
            } else {
              prefix += `[${log.agent}] `;
            }

            return (
              <div 
                key={index} 
                style={{ 
                  color, 
                  backgroundColor: bg, 
                  borderLeft, 
                  paddingLeft,
                  marginBottom: '6px',
                  paddingTop: bg !== 'transparent' ? '4px' : '0',
                  paddingBottom: bg !== 'transparent' ? '4px' : '0',
                  borderRadius: '2px'
                }}
              >
                <span style={{ color: 'var(--text-muted)' }}>{prefix}</span>
                {log.message}
              </div>
            );
          })
        )}
        <div ref={terminalEndRef} />
      </div>

      {/* Token & Budget Panel */}
      {tokenMetrics && (
        <div style={{ 
          padding: '12px 16px', 
          background: 'rgba(255, 255, 255, 0.02)', 
          borderTop: '1px solid rgba(255, 255, 255, 0.05)',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '16px',
          fontSize: '11px',
          fontFamily: 'JetBrains Mono'
        }}>
          <div style={{ borderRight: '1px solid rgba(255, 255, 255, 0.05)', paddingRight: '16px' }}>
            <span style={{ color: 'var(--accent-green)', fontWeight: '700', display: 'block', marginBottom: '4px' }}>
              ✓ QUOTA OPTIMIZATION METRICS
            </span>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
              <span>Saved Tokens (Fallback):</span>
              <span style={{ color: 'var(--accent-green)', fontWeight: '700' }}>+{tokenMetrics.savedTokens.toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
              <span>Simulated Cost Saved:</span>
              <span style={{ color: 'var(--accent-green)' }}>${tokenMetrics.costSaved}</span>
            </div>
          </div>
          <div>
            <span style={{ color: 'var(--accent-blue)', fontWeight: '700', display: 'block', marginBottom: '4px' }}>
              ℹ COGNITIVE USAGE METRICS
            </span>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
              <span>Used Tokens (Cognitive):</span>
              <span style={{ color: 'var(--accent-blue)', fontWeight: '700' }}>{tokenMetrics.usedTokens.toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
              <span>Simulated Cost incurred:</span>
              <span style={{ color: 'var(--text-secondary)' }}>${tokenMetrics.costUsed}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
