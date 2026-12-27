import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  MessageSquareWarning,
  PhoneCall,
  MonitorUp,
  GraduationCap,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../api';

export const ScamProtectionView: React.FC = () => {
  const [message, setMessage] = useState('');
  const [scanResult, setScanResult] = useState<{
    scam_probability: number;
    risk_classification: string;
    suspicious_phrases: string[];
    detected_categories: { category: string; label: string; explanation: string }[];
    explanation: string;
    recommended_action: string;
  } | null>(null);

  const [onCall, setOnCall] = useState(false);
  const [screenShare, setScreenShare] = useState(false);
  const [unexpectedOtp, setUnexpectedOtp] = useState(false);
  const [riskBoost, setRiskBoost] = useState(0);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [limitations, setLimitations] = useState('');

  const [scenarios, setScenarios] = useState<
    { id: string; sender: string; channel: string; message: string }[]
  >([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [trainingScore, setTrainingScore] = useState(0);
  const [trainingCount, setTrainingCount] = useState(0);
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    expected_indicators: string[];
    explanation: string;
  } | null>(null);

  const loadSignals = async () => {
    try {
      const s = await api.getThreatSignals();
      setOnCall(s.on_active_call);
      setScreenShare(s.screen_sharing_active);
      setUnexpectedOtp(s.unexpected_otp_alert);
      setRiskBoost(s.active_risk_boost);
      setWarnings(s.warnings);
      setLimitations(s.platform_limitations);
    } catch {
      // handled silently
    }
  };

  useEffect(() => {
    loadSignals();
    api
      .getTrainingScenarios()
      .then((list) => setScenarios(list))
      .catch(() => {});
  }, []);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.scanScamMessage(message);
      setScanResult(res);
      await loadSignals();
    } catch {
      // handled silently
    }
  };

  const toggleSignal = async (key: 'on_active_call' | 'screen_sharing_active' | 'unexpected_otp_alert', val: boolean) => {
    const res = await api.updateThreatSignals({ [key]: val, source: 'web_manual_toggle' });
    setOnCall(res.on_active_call);
    setScreenShare(res.screen_sharing_active);
    setUnexpectedOtp(res.unexpected_otp_alert);
    setRiskBoost(res.active_risk_boost);
    setWarnings(res.warnings);
  };

  const handleAnswer = async (markedSuspicious: boolean) => {
    const scenario = scenarios[currentIdx];
    if (!scenario) return;
    const res = await api.submitTrainingAnswer({
      scenario_id: scenario.id,
      user_marked_suspicious: markedSuspicious,
    });
    setFeedback(res);
    setTrainingCount((c) => c + 1);
    if (res.correct) setTrainingScore((s) => s + 100);
  };

  const activeScenario = scenarios[currentIdx];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Scam &amp; Device Threat Protection</h2>
          <p>Analyse suspicious SMS/chat messages, manage safety toggles, and practice spotting scams.</p>
        </div>
        <span className={`badge ${riskBoost > 0 ? 'badge-amber' : 'badge-green'}`}>
          Active Threat Boost: +{riskBoost}
        </span>
      </div>

      {limitations && (
        <div className="alert alert-info">
          <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            <strong>Platform &amp; Privacy Notice:</strong> {limitations}
          </span>
        </div>
      )}

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-title">
            <MessageSquareWarning size={18} color="var(--primary-dark)" /> AI Scam Message Detector
          </div>
          <form onSubmit={handleScan}>
            <div className="form-group">
              <label>Paste an SMS or Chat Message (No real OTPs/PINs)</label>
              <textarea
                className="input"
                rows={4}
                placeholder="e.g. URGENT: Your account will be blocked. Download AnyDesk and share your OTP..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Analyse Message
            </button>
          </form>

          {scanResult && (
            <div style={{ marginTop: 16, padding: 14, borderRadius: 12, background: 'var(--bg-page)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <strong>Scam Probability: {scanResult.scam_probability}%</strong>
                <span
                  className={`badge ${
                    scanResult.risk_classification === 'Low'
                      ? 'badge-green'
                      : scanResult.risk_classification === 'Medium'
                      ? 'badge-amber'
                      : 'badge-red'
                  }`}
                >
                  {scanResult.risk_classification} Risk
                </span>
              </div>
              {scanResult.suspicious_phrases.length > 0 && (
                <div style={{ fontSize: '0.82rem', marginBottom: 8 }}>
                  <strong>Suspicious phrases:</strong> {scanResult.suspicious_phrases.join(', ')}
                </div>
              )}
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 8 }}>
                {scanResult.explanation}
              </p>
              <p style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--primary-dark)' }}>
                Recommended action: {scanResult.recommended_action}
              </p>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title">
            <PhoneCall size={18} color="var(--primary-dark)" /> Manual Safety Toggles (Web)
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 14 }}>
            Active flags automatically elevate transaction risk in Module 3.
          </p>

          <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={onCall}
              onChange={(e) => toggleSignal('on_active_call', e.target.checked)}
            />
            <span>
              <strong>I am currently on a call</strong> — warn &amp; verify unexpected payment requests
            </span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={screenShare}
              onChange={(e) => toggleSignal('screen_sharing_active', e.target.checked)}
            />
            <span>
              <MonitorUp size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              <strong>Screen sharing may be active</strong> — stop sharing before paying
            </span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={unexpectedOtp}
              onChange={(e) => toggleSignal('unexpected_otp_alert', e.target.checked)}
            />
            <span>
              <strong>I received an unexpected OTP</strong> (never enter the OTP here)
            </span>
          </label>

          {warnings.length > 0 && (
            <div className="alert alert-error" style={{ flexDirection: 'column', gap: 6, marginBottom: 0 }}>
              {warnings.map((w, i) => (
                <div key={i} style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                  <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-title" style={{ justifyContent: 'space-between' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <GraduationCap size={18} color="var(--primary-dark)" /> Scam Awareness Training
          </span>
          <span className="badge badge-blue">
            Score: {trainingCount > 0 ? Math.round(trainingScore / trainingCount) : 0}% ({trainingCount} answered)
          </span>
        </div>

        {activeScenario && (
          <div>
            <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg-page)', marginBottom: 14 }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                {activeScenario.channel} • From: <strong>{activeScenario.sender}</strong>
              </div>
              <div style={{ fontSize: '0.94rem', fontWeight: 500 }}>{activeScenario.message}</div>
            </div>

            {!feedback ? (
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn btn-primary" onClick={() => handleAnswer(true)}>
                  Mark Suspicious
                </button>
                <button className="btn btn-outline" onClick={() => handleAnswer(false)}>
                  Mark Safe
                </button>
              </div>
            ) : (
              <div>
                <div className={`alert ${feedback.correct ? 'alert-success' : 'alert-error'}`}>
                  <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
                  <div>
                    <strong>{feedback.correct ? 'Correct!' : 'Not quite right.'}</strong>{' '}
                    {feedback.explanation}
                    {feedback.expected_indicators.length > 0 && (
                      <div style={{ marginTop: 6, fontSize: '0.82rem' }}>
                        <strong>Key indicators:</strong> {feedback.expected_indicators.join(' • ')}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setFeedback(null);
                    setCurrentIdx((i) => (i + 1) % scenarios.length);
                  }}
                >
                  Next Scenario
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
