import React from 'react';
import { ArrowRight } from 'lucide-react';
import { AsyncStatus, ResearcherRole } from '@/shared';

interface AuthLoginPresenterProps {
  status: AsyncStatus;
  error: string | null;
  onLogin: (role: ResearcherRole) => void;
}

const ROLE_CARDS: Array<{
  role: ResearcherRole;
  subtitle: string;
}> = [
  {
    role: 'Lead ML Researcher',
    subtitle: 'Full access to telemetry charts, detection thresholds, and model benchmarks.',
  },
  {
    role: 'Fleet Safety Operator',
    subtitle: 'Monitor active vehicles, review drowsiness alerts, and acknowledge incidents.',
  },
  {
    role: 'Embedded Edge Engineer',
    subtitle: 'Manage edge hardware, deploy quantized models, and calibrate baselines.',
  },
];

export const AuthLoginPresenter: React.FC<AuthLoginPresenterProps> = ({
  status,
  error,
  onLogin,
}) => {
  return (
    <div className="auth-gate-shell">
      <div className="auth-gate-card reveal-1">
        <div className="auth-brand">
          <div className="accent-line" />
          <h1>Sign in to EdgeDrowse</h1>
          <p>Drowsiness monitoring &amp; edge telemetry console</p>
        </div>

        <p className="auth-lead">Select a role to continue:</p>

        {error && (
          <div className="inline-alert inline-alert-danger" role="alert">
            {error}
          </div>
        )}

        <div className="role-list">
          {ROLE_CARDS.map((card) => (
            <button
              key={card.role}
              type="button"
              disabled={status === 'loading'}
              className="role-row-btn"
              onClick={() => onLogin(card.role)}
            >
              <div>
                <strong>{card.role}</strong>
                <p>{card.subtitle}</p>
              </div>
              <ArrowRight size={15} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
