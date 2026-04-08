import { PIECES, UNICODE } from '../chess/pieces';

const PROMO_PIECES = [PIECES.QUEEN, PIECES.ROOK, PIECES.BISHOP, PIECES.KNIGHT];

export default function PromotionModal({ color, onSelect }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
    }}>
      <div style={{
        background: '#fff', borderRadius: 12, padding: 24,
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16,
        boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
      }}>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Promoción — elige pieza</h3>
        <div style={{ display: 'flex', gap: 8 }}>
          {PROMO_PIECES.map(p => (
            <button
              key={p}
              onClick={() => onSelect(p)}
              style={{
                width: 64, height: 64, fontSize: 42, border: '2px solid #ccc',
                borderRadius: 8, cursor: 'pointer', background: '#f9f9f9',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              {UNICODE[color][p]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
