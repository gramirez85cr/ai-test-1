import { useReducer, useState, useEffect, useRef } from 'react';
import Board from '../components/Board';
import PromotionModal from '../components/PromotionModal';
import CapturedPieces from '../components/CapturedPieces';
import SetupScreen from '../components/SetupScreen';
import { gameReducer, createInitialState } from './gameReducer';
import { COLORS } from './pieces';
import { getBestMove } from './ai';

export default function ChessGame({ onBack }) {
  const [gameConfig, setGameConfig] = useState(null);
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialState);
  const aiThinking = useRef(false);

  const { status, winner, currentTurn, capturedPieces, promotionPending, board, enPassantTarget, castlingRights } = state;

  const isCpuTurn =
    gameConfig?.mode === 'vs-cpu' &&
    currentTurn !== gameConfig.playerSide &&
    status === 'playing' &&
    !promotionPending;

  useEffect(() => {
    if (!isCpuTurn || aiThinking.current) return;
    aiThinking.current = true;
    const timer = setTimeout(() => {
      const move = getBestMove(board, currentTurn, enPassantTarget, castlingRights, 3);
      if (move) {
        dispatch({ type: 'SELECT_SQUARE', row: move.fromRow, col: move.fromCol });
        setTimeout(() => {
          dispatch({ type: 'SELECT_SQUARE', row: move.toRow, col: move.toCol });
          aiThinking.current = false;
        }, 30);
      } else {
        aiThinking.current = false;
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [isCpuTurn, board, currentTurn, enPassantTarget, castlingRights]);

  function handleStart(config) {
    setGameConfig(config);
    dispatch({ type: 'RESET' });
  }

  function handleNewGame() {
    setGameConfig(null);
    dispatch({ type: 'RESET' });
  }

  function statusText() {
    if (status === 'checkmate') return `¡Jaque mate! Ganan las ${winner === COLORS.WHITE ? 'blancas' : 'negras'}`;
    if (status === 'stalemate') return 'Ahogado — empate';
    const turnLabel = currentTurn === COLORS.WHITE ? 'Blancas ♙' : 'Negras ♟';
    if (status === 'check') return `¡Jaque! Turno de ${turnLabel}`;
    if (isCpuTurn) return 'Computadora pensando…';
    return `Turno: ${turnLabel}`;
  }

  const gameOver = status === 'checkmate' || status === 'stalemate';
  const playerLabel =
    gameConfig?.mode === 'vs-cpu'
      ? `Tú: ${gameConfig.playerSide === COLORS.WHITE ? 'Blancas ♙' : 'Negras ♟'}`
      : 'Dos jugadores';

  if (!gameConfig) {
    return (
      <div style={{ position: 'relative' }}>
        <button
          onClick={onBack}
          style={{
            position: 'fixed', top: 20, left: 20,
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.2)',
            color: '#fff', borderRadius: 8,
            padding: '8px 16px', cursor: 'pointer',
            fontSize: 14, zIndex: 100,
          }}
        >
          ← Menú
        </button>
        <SetupScreen onStart={handleStart} />
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'system-ui, sans-serif',
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <h1 style={{ color: '#fff', margin: 0, fontSize: 28, letterSpacing: 2, fontWeight: 300 }}>
            AJEDREZ
          </h1>
          <span style={{ color: '#666', fontSize: 13 }}>{playerLabel}</span>
        </div>

        <CapturedPieces pieces={capturedPieces[COLORS.WHITE]} label="Negras capturadas:" />

        <div style={{ position: 'relative', opacity: isCpuTurn ? 0.85 : 1, transition: 'opacity 0.2s' }}>
          <Board
            state={state}
            dispatch={isCpuTurn ? () => {} : dispatch}
            flipped={gameConfig?.playerSide === COLORS.BLACK}
          />
          <div style={{ display: 'flex', marginTop: 4 }}>
            {['a','b','c','d','e','f','g','h'].map(l => (
              <div key={l} style={{ width: 72, textAlign: 'center', color: '#aaa', fontSize: 12 }}>
                {l}
              </div>
            ))}
          </div>
        </div>

        <CapturedPieces pieces={capturedPieces[COLORS.BLACK]} label="Blancas capturadas:" />

        <div style={{
          color: gameOver ? '#ffd700' : status === 'check' ? '#ff6b6b' : isCpuTurn ? '#90caf9' : '#e0e0e0',
          fontSize: 16,
          fontWeight: gameOver ? 700 : 400,
          padding: '8px 16px',
          background: 'rgba(255,255,255,0.05)',
          borderRadius: 8,
          minWidth: 280,
          textAlign: 'center',
        }}>
          {statusText()}
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={onBack}
            style={{
              padding: '10px 20px',
              background: 'rgba(255,255,255,0.1)',
              color: '#ccc',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            ← Menú
          </button>
          <button
            onClick={handleNewGame}
            style={{
              padding: '10px 28px',
              background: '#e94560',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 14,
              fontWeight: 600,
              letterSpacing: 1,
            }}
          >
            Nueva partida
          </button>
        </div>
      </div>

      {promotionPending && (
        <PromotionModal
          color={promotionPending.color}
          onSelect={(pieceType) => dispatch({ type: 'PROMOTE', pieceType })}
        />
      )}
    </div>
  );
}
