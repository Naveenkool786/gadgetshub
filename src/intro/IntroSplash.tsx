/**
 * Opening sequence: the three GadgetsHub logos in turn (about 1.5 s each),
 * a short loading screen with a tip, then the game. Tap anywhere to skip.
 * The game loads underneath while this plays.
 */
import { useEffect, useState } from 'react';
import '@fontsource/lilita-one/latin-400.css';
import { LogoCandy, LogoCircuit, LogoOrbit } from './Logos';
import './intro.css';

type Phase = 'a' | 'b' | 'c' | 'loading' | 'leaving' | 'gone';

const LOGO_MS = 1500;
const LOADING_MS = 1600;
const LEAVE_MS = 450;

const TIPS = [
  'Match 4 in a row to make a power-up!',
  'Swap two power-ups together for a big blast.',
  'Spend stars to build and decorate your venues.',
  'Tap anything Tara built to change its style.',
  'Win levels to unlock new worlds.',
];

export function IntroSplash() {
  const [phase, setPhase] = useState<Phase>('a');
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);

  useEffect(() => {
    const steps: [Phase, number][] = [
      ['b', LOGO_MS],
      ['c', LOGO_MS * 2],
      ['loading', LOGO_MS * 3],
      ['leaving', LOGO_MS * 3 + LOADING_MS],
      ['gone', LOGO_MS * 3 + LOADING_MS + LEAVE_MS],
    ];
    const timers = steps.map(([p, ms]) => window.setTimeout(() => setPhase((cur) => (order(cur) < order(p) ? p : cur)), ms));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  const skip = () => {
    if (phase === 'leaving' || phase === 'gone') return;
    setPhase('leaving');
    window.setTimeout(() => setPhase('gone'), LEAVE_MS);
  };

  if (phase === 'gone') return null;
  return (
    <div className={`splash${phase === 'leaving' ? ' is-leaving' : ''}`} onClick={skip} role="presentation">
      <div className="splash__rays" aria-hidden="true" />
      <div className="splash__stage">
        {phase === 'a' && (
          <div className="splash__logo is-in" key="a">
            <LogoCircuit />
          </div>
        )}
        {phase === 'b' && (
          <div className="splash__logo is-in" key="b">
            <LogoCandy />
          </div>
        )}
        {phase === 'c' && (
          <div className="splash__logo is-in" key="c">
            <LogoOrbit />
          </div>
        )}
        {(phase === 'loading' || phase === 'leaving') && (
          <div className="splash__loading" key="loading">
            <div className="splash__logo splash__logo--small">
              <LogoCandy id="l" />
            </div>
            <div className="splash__bar" role="progressbar" aria-label="Loading">
              <div className="splash__fill" style={{ animationDuration: `${LOADING_MS}ms` }} />
            </div>
            <p className="splash__tip">
              <b>Tip:</b> {tip}
            </p>
          </div>
        )}
      </div>
      <p className="splash__skip">Tap to skip</p>
    </div>
  );
}

function order(p: Phase): number {
  return ['a', 'b', 'c', 'loading', 'leaving', 'gone'].indexOf(p);
}
