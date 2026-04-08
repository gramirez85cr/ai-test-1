import { UNICODE } from '../chess/pieces';

export default function Square({ piece, isLight, isSelected, isLegal, isCheck, onClick }) {
  let bg = isLight ? '#f0d9b5' : '#b58863';
  if (isSelected) bg = '#f6f669';
  else if (isLegal) bg = isLight ? '#cdd16e' : '#aaa23a';

  const ringStyle = isCheck ? { boxShadow: 'inset 0 0 0 3px red' } : {};

  return (
    <div
      onClick={onClick}
      style={{
        width: 72,
        height: 72,
        backgroundColor: bg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: piece || isLegal ? 'pointer' : 'default',
        fontSize: 48,
        lineHeight: 1,
        userSelect: 'none',
        position: 'relative',
        ...ringStyle,
      }}
    >
      {isLegal && !piece && (
        <div style={{
          width: 22,
          height: 22,
          borderRadius: '50%',
          backgroundColor: 'rgba(0,0,0,0.18)',
        }} />
      )}
      {isLegal && piece && (
        <div style={{
          position: 'absolute', inset: 0, border: '3px solid rgba(0,0,0,0.2)',
          borderRadius: '50%', boxSizing: 'border-box',
        }} />
      )}
      {piece && (
        <span style={{ position: 'relative', zIndex: 1, lineHeight: 1 }}>
          {UNICODE[piece.color][piece.type]}
        </span>
      )}
    </div>
  );
}
