/**
 * ValidityBanner — Governing Validity Display
 * ============================================
 * 
 * This banner governs the analysis display. It is NOT a tab.
 * It appears at the top of analysis results and cannot be dismissed.
 * 
 * Design principles:
 * - Complex internally, legible externally, auditable on demand
 * - Signals depth through precision, not information dumps
 * - Uses engineering language, not AI vibes
 * 
 * Component hierarchy:
 * - VerdictHeader (always visible, sticky, color-coded)
 *   - StateIndicator
 *   - VerdictSummary  
 *   - KeyFacts
 *   - ActionButtons
 *   - MethodologyFooter
 * - WhyBrokenPanel (expandable)
 * - HistoryPanel (expandable)
 */

import React, { useState, useEffect, useRef } from 'react';

// =============================================================================
// TYPES (matching frozen JSON contract)
// =============================================================================

interface RootCause {
  code: string;
  label: string;
  severity: number;
  is_root: boolean;
}

interface SecondaryFailure {
  code: string;
  label: string;
  severity: number;
}

interface HistoricalAnalogue {
  date: string;
  match_percent: number;
  duration_days: number;
  outcome: string;
}

interface ValidityData {
  validity: {
    state: 'VALID' | 'DEGRADED' | 'BROKEN';
    score: number;
    summary: string;
    root_cause: RootCause | null;
    confidence: number;
  };
  history: {
    similar_episodes: number;
    median_recovery_days: number | null;
    recovery_dispersion_days: number | null;
  };
  details: {
    secondary_failures: SecondaryFailure[];
    assessment_note: string;
    analogues: HistoricalAnalogue[];
    failure_probability: number | null;
  };
}

interface ValidityBannerProps {
  data: ValidityData;
}

// =============================================================================
// COLOR SCHEME
// =============================================================================

const COLORS = {
  VALID: {
    bg: 'rgba(0, 184, 148, 0.12)',
    border: 'rgba(0, 184, 148, 0.3)',
    text: '#00b894',
    icon: '✓',
  },
  DEGRADED: {
    bg: 'rgba(243, 156, 18, 0.12)',
    border: 'rgba(243, 156, 18, 0.3)',
    text: '#f39c12',
    icon: '⚠️',
  },
  BROKEN: {
    bg: 'rgba(231, 76, 60, 0.12)',
    border: 'rgba(231, 76, 60, 0.3)',
    text: '#e74c3c',
    icon: '✗',
  },
};

// =============================================================================
// CONFIDENCE TOOLTIP
// =============================================================================

function ConfidenceTooltip({ confidence }: { confidence: number }) {
  const [show, setShow] = useState(false);
  
  const confidenceLabel = confidence >= 0.8 ? 'High' : confidence >= 0.6 ? 'Medium' : 'Low';
  
  return (
    <span 
      style={{ position: 'relative', cursor: 'help' }}
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      <span style={{ color: '#888' }}>
        Confidence: <span style={{ color: '#fff', fontWeight: 500 }}>{confidenceLabel}</span> ({(confidence * 100).toFixed(0)}%)
      </span>
      <span style={{ 
        marginLeft: 4, 
        color: '#4fc3f7', 
        fontSize: 12,
        opacity: 0.7,
      }}>
        [?]
      </span>
      
      {show && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          marginTop: 8,
          padding: '12px 16px',
          background: 'rgba(30, 42, 58, 0.98)',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          borderRadius: 8,
          width: 280,
          zIndex: 100,
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4)',
        }}>
          <div style={{ color: '#fff', fontSize: 13, lineHeight: 1.5 }}>
            Agreement across independent detectors and adequacy of historical context.
          </div>
        </div>
      )}
    </span>
  );
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export default function ValidityBanner({ data }: ValidityBannerProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [whyExpanded, setWhyExpanded] = useState(false);
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);
  
  const { validity, history, details } = data;
  const colors = COLORS[validity.state];
  
  // Handle scroll to collapse banner
  useEffect(() => {
    const handleScroll = () => {
      if (bannerRef.current) {
        const rect = bannerRef.current.getBoundingClientRect();
        setCollapsed(rect.top < -50);
      }
    };
    
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  
  // Collapsed state (sticky bar)
  if (collapsed) {
    return (
      <div style={{
        position: 'fixed',
        top: 64, // Below header
        left: 0,
        right: 0,
        zIndex: 40,
        padding: '12px 24px',
        background: colors.bg,
        borderBottom: `1px solid ${colors.border}`,
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 18 }}>{colors.icon}</span>
          <span style={{ color: colors.text, fontWeight: 700, fontSize: 14 }}>
            {validity.state} ({validity.score})
          </span>
          <span style={{ color: '#888', fontSize: 13 }}>
            — {validity.summary}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => { setWhyExpanded(!whyExpanded); setCollapsed(false); }}
            style={collapsedButtonStyle}
          >
            Why
          </button>
          <button
            onClick={() => { setHistoryExpanded(!historyExpanded); setCollapsed(false); }}
            style={collapsedButtonStyle}
          >
            History
          </button>
        </div>
      </div>
    );
  }
  
  return (
    <div 
      ref={bannerRef}
      style={{
        background: colors.bg,
        border: `1px solid ${colors.border}`,
        borderRadius: 16,
        overflow: 'hidden',
        marginBottom: 24,
      }}
    >
      {/* ========================================= */}
      {/* VERDICT HEADER (always visible) */}
      {/* ========================================= */}
      <div style={{ padding: '24px 28px' }}>
        
        {/* State + Summary Row */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'flex-start', 
          gap: 16,
          marginBottom: 20,
        }}>
          {/* State Indicator */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '8px 16px',
            background: 'rgba(0, 0, 0, 0.2)',
            borderRadius: 10,
          }}>
            <span style={{ fontSize: 20 }}>{colors.icon}</span>
            <div>
              <div style={{ 
                color: colors.text, 
                fontWeight: 700, 
                fontSize: 18,
                letterSpacing: 0.5,
              }}>
                {validity.state}
              </div>
              <div style={{ color: colors.text, fontSize: 24, fontWeight: 700 }}>
                {validity.score}
              </div>
            </div>
          </div>
          
          {/* Summary */}
          <div style={{ flex: 1 }}>
            <div style={{ 
              color: '#fff', 
              fontSize: 16, 
              fontWeight: 500,
              lineHeight: 1.4,
              marginBottom: 4,
            }}>
              {validity.summary}
            </div>
          </div>
        </div>
        
        {/* Key Facts */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 16,
          marginBottom: 20,
        }}>
          {/* Root Cause */}
          {validity.root_cause && (
            <div style={factBoxStyle}>
              <div style={{ color: '#888', fontSize: 11, marginBottom: 4 }}>Root cause</div>
              <div style={{ color: '#e74c3c', fontWeight: 600, fontSize: 14 }}>
                {validity.root_cause.code} — {validity.root_cause.label}
              </div>
            </div>
          )}
          
          {/* Confidence */}
          <div style={factBoxStyle}>
            <div style={{ color: '#888', fontSize: 11, marginBottom: 4 }}>
              <ConfidenceTooltip confidence={validity.confidence} />
            </div>
          </div>
          
          {/* Historical Analogues */}
          {history.similar_episodes > 0 && (
            <div style={factBoxStyle}>
              <div style={{ color: '#888', fontSize: 11, marginBottom: 4 }}>Historical analogues identified</div>
              <div style={{ color: '#fff', fontWeight: 600, fontSize: 14 }}>
                {history.similar_episodes}
              </div>
            </div>
          )}
          
          {/* Recovery Estimate */}
          {history.median_recovery_days && (
            <div style={factBoxStyle}>
              <div style={{ color: '#888', fontSize: 11, marginBottom: 4 }}>Median recovery</div>
              <div style={{ color: '#f39c12', fontWeight: 600, fontSize: 14 }}>
                {history.median_recovery_days} days
                {history.recovery_dispersion_days && (
                  <span style={{ color: '#888', fontWeight: 400, fontSize: 12 }}>
                    {' '}(±{history.recovery_dispersion_days})
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
        
        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
          {validity.state !== 'VALID' && (
            <button
              onClick={() => setWhyExpanded(!whyExpanded)}
              style={{
                ...actionButtonStyle,
                background: whyExpanded ? 'rgba(79, 195, 247, 0.2)' : 'rgba(79, 195, 247, 0.1)',
              }}
            >
              {whyExpanded ? 'Hide explanation' : 'Why is this broken?'}
            </button>
          )}
          {history.similar_episodes > 0 && (
            <button
              onClick={() => setHistoryExpanded(!historyExpanded)}
              style={{
                ...actionButtonStyle,
                background: historyExpanded ? 'rgba(79, 195, 247, 0.2)' : 'rgba(79, 195, 247, 0.1)',
              }}
            >
              {historyExpanded ? 'Hide history' : 'View history'}
            </button>
          )}
        </div>
        
        {/* Methodology Footer */}
        <div style={{ 
          color: '#666', 
          fontSize: 12, 
          lineHeight: 1.5,
          borderTop: '1px solid rgba(255, 255, 255, 0.05)',
          paddingTop: 12,
        }}>
          Assessment based on multi-detector analysis with historical pattern matching.
          <br />
          <span style={{ color: '#555' }}>
            Scope: structural integrity of the series (not strategy suitability).
          </span>
        </div>
      </div>
      
      {/* ========================================= */}
      {/* WHY BROKEN PANEL (expandable) */}
      {/* ========================================= */}
      {whyExpanded && validity.state !== 'VALID' && (
        <div style={{
          padding: '24px 28px',
          background: 'rgba(0, 0, 0, 0.15)',
          borderTop: `1px solid ${colors.border}`,
        }}>
          <div style={{ 
            color: '#fff', 
            fontSize: 14, 
            fontWeight: 600, 
            marginBottom: 16,
          }}>
            Root Cause Analysis
          </div>
          
          {/* Primary Failure */}
          {validity.root_cause && (
            <div style={{
              padding: 16,
              background: 'rgba(231, 76, 60, 0.1)',
              border: '1px solid rgba(231, 76, 60, 0.2)',
              borderRadius: 10,
              marginBottom: 16,
            }}>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                alignItems: 'center',
              }}>
                <div>
                  <span style={{
                    padding: '4px 8px',
                    background: 'rgba(231, 76, 60, 0.2)',
                    borderRadius: 4,
                    color: '#e74c3c',
                    fontSize: 11,
                    fontWeight: 600,
                    marginRight: 8,
                  }}>
                    {validity.root_cause.code}
                  </span>
                  <span style={{ color: '#fff', fontWeight: 600 }}>
                    {validity.root_cause.label}
                  </span>
                  <span style={{
                    marginLeft: 8,
                    padding: '2px 6px',
                    background: '#e74c3c',
                    borderRadius: 4,
                    color: '#fff',
                    fontSize: 10,
                    fontWeight: 700,
                  }}>
                    PRIMARY
                  </span>
                </div>
                <div style={{ 
                  color: '#e74c3c', 
                  fontWeight: 700, 
                  fontSize: 18,
                }}>
                  {validity.root_cause.severity}
                  <span style={{ fontSize: 11, fontWeight: 400, marginLeft: 4 }}>severity</span>
                </div>
              </div>
            </div>
          )}
          
          {/* Secondary Symptoms */}
          {details.secondary_failures.length > 0 && (
            <>
              <div style={{ color: '#888', fontSize: 12, marginBottom: 8 }}>
                Secondary symptoms:
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
                {details.secondary_failures.map((fm, i) => (
                  <div 
                    key={i}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 14px',
                      background: 'rgba(255, 255, 255, 0.03)',
                      borderRadius: 8,
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                    }}
                  >
                    <div>
                      <span style={{
                        padding: '3px 6px',
                        background: 'rgba(255, 255, 255, 0.1)',
                        borderRadius: 4,
                        color: '#888',
                        fontSize: 10,
                        fontWeight: 600,
                        marginRight: 8,
                      }}>
                        {fm.code}
                      </span>
                      <span style={{ color: '#aaa', fontSize: 13 }}>
                        {fm.label}
                      </span>
                    </div>
                    <span style={{ color: '#888', fontSize: 13 }}>
                      {fm.severity}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
          
          {/* Assessment Note */}
          <div style={{
            color: '#888',
            fontSize: 13,
            fontStyle: 'italic',
            marginBottom: 16,
          }}>
            "{details.assessment_note}"
          </div>
          
          {/* Audit Footer */}
          <div style={{
            padding: 12,
            background: 'rgba(0, 0, 0, 0.2)',
            borderRadius: 8,
            color: '#666',
            fontSize: 12,
            lineHeight: 1.5,
          }}>
            Bavella does not optimize or learn from outcomes. It evaluates structural integrity using fixed, auditable logic.
          </div>
        </div>
      )}
      
      {/* ========================================= */}
      {/* HISTORY PANEL (expandable) */}
      {/* ========================================= */}
      {historyExpanded && history.similar_episodes > 0 && (
        <div style={{
          padding: '24px 28px',
          background: 'rgba(0, 0, 0, 0.15)',
          borderTop: `1px solid ${colors.border}`,
        }}>
          <div style={{ 
            color: '#fff', 
            fontSize: 14, 
            fontWeight: 600, 
            marginBottom: 16,
          }}>
            Historical Analogues
          </div>
          
          {/* Analogues List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
            {details.analogues.map((analogue, i) => (
              <div 
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '14px 16px',
                  background: 'rgba(255, 255, 255, 0.03)',
                  borderRadius: 10,
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                }}
              >
                <div style={{ 
                  color: '#fff', 
                  fontWeight: 600, 
                  fontSize: 14,
                  minWidth: 80,
                }}>
                  {analogue.date}
                </div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  flex: 1,
                  marginLeft: 16,
                }}>
                  <span style={{ color: '#4fc3f7', fontSize: 13 }}>
                    Match: {analogue.match_percent}%
                  </span>
                  <span style={{ color: '#888', fontSize: 13 }}>
                    Duration: {analogue.duration_days} days
                  </span>
                  <span style={{ 
                    color: analogue.outcome.includes('Full') ? '#00b894' : 
                           analogue.outcome.includes('Partial') ? '#f39c12' : '#e74c3c',
                    fontSize: 13,
                  }}>
                    {analogue.outcome}
                  </span>
                </div>
              </div>
            ))}
          </div>
          
          {/* Recovery Summary */}
          <div style={{
            padding: 16,
            background: 'rgba(0, 0, 0, 0.2)',
            borderRadius: 10,
            marginBottom: 16,
          }}>
            <div style={{ color: '#888', fontSize: 12, marginBottom: 8 }}>
              Typical behavior:
            </div>
            <div style={{ display: 'flex', gap: 24 }}>
              {history.median_recovery_days && (
                <div>
                  <span style={{ color: '#fff', fontSize: 14, fontWeight: 600 }}>
                    Median recovery: {history.median_recovery_days} days
                  </span>
                </div>
              )}
              {details.failure_probability !== null && (
                <div>
                  <span style={{ color: '#e74c3c', fontSize: 14, fontWeight: 600 }}>
                    Failure probability: {Math.round(details.failure_probability * 100)}%
                  </span>
                </div>
              )}
            </div>
          </div>
          
          {/* Method Note */}
          <div style={{
            color: '#666',
            fontSize: 12,
            fontStyle: 'italic',
          }}>
            Analogues are identified by matching structural fingerprints, not price levels.
          </div>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// STYLES
// =============================================================================

const factBoxStyle: React.CSSProperties = {
  padding: '10px 14px',
  background: 'rgba(0, 0, 0, 0.15)',
  borderRadius: 8,
};

const actionButtonStyle: React.CSSProperties = {
  padding: '10px 18px',
  borderRadius: 8,
  border: '1px solid rgba(79, 195, 247, 0.3)',
  background: 'rgba(79, 195, 247, 0.1)',
  color: '#4fc3f7',
  fontSize: 13,
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'all 0.2s',
};

const collapsedButtonStyle: React.CSSProperties = {
  padding: '6px 12px',
  borderRadius: 6,
  border: '1px solid rgba(255, 255, 255, 0.2)',
  background: 'rgba(255, 255, 255, 0.05)',
  color: '#fff',
  fontSize: 12,
  cursor: 'pointer',
};
