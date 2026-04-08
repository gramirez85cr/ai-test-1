import { useState } from 'react';
import { UNICODE, COLORS } from '../chess/pieces';

const btnBase = {
  padding: '14px 32px',
  border: '2px solid transparent',
  borderRadius: 10,
  cursor: 'pointer',
  fontSize: 16,
  fontWeight: 600,
  transition: 'all 0.15s',
};

const cardStyle = {
  background: 'rgba(255,255,255,0.07)',
  border: '2px solid rgba(255,255,255,0.12)',
  borderRadius: 16,
  padding: '28px 36px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 20,
  minWidth: 320,
};

export default function SetupScreen({ onStart }) {
  const [step, setStep] = useState('mode'); // 'mode' | 'side'

  function handleMode(mode) {
    if (mode === 'two-player') {
      onStart({ mode: 'two-player', playerSide: null });
    } else {
      setStep('side');
    }
  }

  function handleSide(side) {
    onStart({ mode: 'vs-cpu', playerSide: side });
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'system-ui, sans-serif',
      gap: 32,
    }}>
      <h1 style={{ color: '#fff', margin: 0, fontSize: 36, letterSpacing: 4, fontWeight: 200 }}>
        AJEDREZ
      </h1>

      {step === 'mode' && (
        <div style={cardStyle}>
          <p style={{ color: '#aaa', margin: 0, fontSize: 14, textTransform: 'uppercase', letterSpacing: 2 }}>
            Modo de juego
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}>
            <button
              style={{ ...btnBase, background: '#e94560', color: '#fff', width: '100%' }}
              onClick={() => handleMode('vs-cpu')}
            >
              ♟ Jugar contra la computadora
            </button>
            <button
              style={{ ...btnBase, background: 'rgba(255,255,255,0.1)', color: '#e0e0e0', width: '100%', borderColor: 'rgba(255,255,255,0.2)' }}
              onClick={() => handleMode('two-player')}
            >
              ♙ Dos jugadores
            </button>
          </div>
        </div>
      )}

      {step === 'side' && (
        <div style={cardStyle}>
          <p style={{ color: '#aaa', margin: 0, fontSize: 14, textTransform: 'uppercase', letterSpacing: 2 }}>
            ¿Con qué piezas juegas?
          </p>
          <div style={{ display: 'flex', gap: 16 }}>
            <button
              onClick={() => handleSide(COLORS.WHITE)}
              style={{
                ...btnBase,
                background: '#f0d9b5',
                color: '#1a1a2e',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                width: 120, height: 120, fontSize: 48,
              }}
            >
              <span>{UNICODE.white.king}</span>
              <span style={{ fontSize: 13, fontWeight: 600 }}>Blancas</span>
            </button>
            <button
              onClick={() => handleSide(COLORS.BLACK)}
              style={{
                ...btnBase,
                background: '#b58863',
                color: '#fff',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                width: 120, height: 120, fontSize: 48,
              }}
            >
              <span>{UNICODE.black.king}</span>
              <span style={{ fontSize: 13, fontWeight: 600 }}>Negras</span>
            </button>
          </div>
          <button
            onClick={() => setStep('mode')}
            style={{ background: 'none', border: 'none', color: '#666', cursor: 'pointer', fontSize: 13 }}
          >
            ← Volver
          </button>
        </div>
      )}
    </div>
  );
}
