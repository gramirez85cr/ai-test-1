import { UNICODE } from '../chess/pieces';

export default function CapturedPieces({ pieces, label }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, minHeight: 32 }}>
      <span style={{ fontSize: 12, color: '#666', width: 56 }}>{label}</span>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
        {pieces.map((p, i) => (
          <span key={i} style={{ fontSize: 22 }}>{UNICODE[p.color][p.type]}</span>
        ))}
      </div>
    </div>
  );
}
