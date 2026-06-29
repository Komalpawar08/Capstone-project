import React, { useState } from 'react';
import { UserPlus, Sparkles, Zap, ShieldAlert } from 'lucide-react';

export default function OnboardingForm({ onSubmit, loading }) {
  const [clientName, setClientName] = useState('');
  const [projectName, setProjectName] = useState('');
  const [email, setEmail] = useState('');
  const [hourlyRate, setHourlyRate] = useState('120');
  const [requirements, setRequirements] = useState('');
  const [tokenSaver, setTokenSaver] = useState(true);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!clientName || !projectName || !requirements) return;
    
    onSubmit({
      client_name: clientName,
      project_name: projectName,
      email,
      hourly_rate: parseFloat(hourlyRate) || 100,
      requirements,
      token_saver: tokenSaver
    });
  };

  const loadTemplate = (type) => {
    if (type === 'ecommerce') {
      setClientName('Velo Trading');
      setProjectName('E-Commerce Web Platform');
      setEmail('operations@velotrading.com');
      setHourlyRate('125');
      setRequirements('Build a modern e-commerce web application with a responsive product catalog, user authentication, a secure shopping cart, and Stripe payment gateway integration. Need an admin dashboard to manage inventory.');
    } else if (type === 'landing') {
      setClientName('Nova Health');
      setProjectName('SaaS Product Landing Page');
      setEmail('marketing@novahealth.co');
      setHourlyRate('100');
      setRequirements('Create a high-converting, single-page landing website for our new health tracking mobile app. Needs a hero section, pricing table, contact form, and newsletter subscription box. Clean UI/UX is critical.');
    }
  };

  return (
    <div className="glass-card" style={{ padding: '24px', height: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
        <div style={{ padding: '8px', borderRadius: '8px', background: 'rgba(59, 130, 246, 0.1)', color: 'var(--accent-blue)' }}>
          <UserPlus size={18} />
        </div>
        <div>
          <h3 style={{ fontSize: '15px', fontWeight: '700' }}>New Client Onboarding</h3>
          <p style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Initialize the multi-agent pipeline</p>
        </div>
      </div>

      {/* Templates Row */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <button 
          type="button" 
          onClick={() => loadTemplate('ecommerce')}
          className="btn btn-secondary" 
          style={{ padding: '6px 12px', fontSize: '11px', flex: 1 }}
        >
          ⚡ Load E-Commerce
        </button>
        <button 
          type="button" 
          onClick={() => loadTemplate('landing')}
          className="btn btn-secondary" 
          style={{ padding: '6px 12px', fontSize: '11px', flex: 1 }}
        >
          ⚡ Load Landing Page
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div className="form-group">
          <label className="form-label">Client Name</label>
          <input 
            type="text" 
            className="input-field" 
            placeholder="e.g. Acme Corporation" 
            value={clientName} 
            onChange={(e) => setClientName(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Project Name</label>
          <input 
            type="text" 
            className="input-field" 
            placeholder="e.g. NextGen Web App" 
            value={projectName} 
            onChange={(e) => setProjectName(e.target.value)}
            required
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '12px' }}>
          <div className="form-group">
            <label className="form-label">Contact Email</label>
            <input 
              type="email" 
              className="input-field" 
              placeholder="billing@acme.com" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Hourly Rate ($)</label>
            <input 
              type="number" 
              className="input-field" 
              value={hourlyRate} 
              onChange={(e) => setHourlyRate(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Project Requirements</label>
          <textarea 
            className="input-field" 
            rows="4"
            placeholder="Describe the application features, technology stack, database requirements, or styling needed..."
            value={requirements}
            onChange={(e) => setRequirements(e.target.value)}
            style={{ resize: 'none', fontFamily: 'inherit' }}
            required
          />
        </div>

        {/* Token Saver Toggle */}
        <div style={{ 
          background: 'rgba(255, 255, 255, 0.02)', 
          border: '1px solid var(--border-color)', 
          borderRadius: 'var(--radius-sm)', 
          padding: '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Zap size={14} style={{ color: tokenSaver ? 'var(--accent-green)' : 'var(--text-muted)' }} />
              <div>
                <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-primary)' }}>Token-Saver Mode</span>
                <span style={{ display: 'block', fontSize: '9px', color: 'var(--text-muted)' }}>Uses local Python fallback scripts</span>
              </div>
            </div>
            <label className="switch" style={{ position: 'relative', display: 'inline-block', width: '36px', height: '20px' }}>
              <input 
                type="checkbox" 
                checked={tokenSaver} 
                onChange={(e) => setTokenSaver(e.target.checked)}
                style={{ opacity: 0, width: 0, height: 0 }}
              />
              <span className="slider" style={{
                position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0,
                backgroundColor: tokenSaver ? 'var(--accent-green)' : '#4b5563',
                transition: '.3s', borderRadius: '20px'
              }}>
                <span className="slider-button" style={{
                  position: 'absolute', content: '""', height: '14px', width: '14px', left: '3px', bottom: '3px',
                  backgroundColor: 'white', transition: '.3s', borderRadius: '50%',
                  transform: tokenSaver ? 'translateX(16px)' : 'none'
                }}></span>
              </span>
            </label>
          </div>
        </div>

        <button 
          type="submit" 
          className="btn btn-primary" 
          disabled={loading || !clientName || !projectName || !requirements}
          style={{ width: '100%', gap: '8px', marginTop: '4px' }}
        >
          {loading ? (
            <>Initializing Multi-Agent Pipeline...</>
          ) : (
            <>
              <Sparkles size={16} />
              Onboard Client & Run Agents
            </>
          )}
        </button>
      </form>
    </div>
  );
}
