const cardBase = {
  background: 'rgba(255,255,255,0.06)',
  border: '2px solid rgba(255,255,255,0.10)',
  borderRadius: 20,
  padding: '36px 40px',
  cursor: 'pointer',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 14,
  width: 200,
  transition: 'all 0.2s',
  fontFamily: 'system-ui, sans-serif',
};

function GameCard({ emoji, title, subtitle, color, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        ...cardBase,
        borderColor: `${color}33`,
        background: `${color}11`,
      }}
      onMouseEnter={e => {
        e.currentTarget.style.background = `${color}22`;
        e.currentTarget.style.borderColor = `${color}88`;
        e.currentTarget.style.transform = 'translateY(-4px)';
        e.currentTarget.style.boxShadow = `0 12px 40px ${color}33`;
      }}
      onMouseLeave={e => {
        e.currentTarget.style.background = `${color}11`;
        e.currentTarget.style.borderColor = `${color}33`;
        e.currentTarget.style.transform = 'none';
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      <span style={{ fontSize: 56, lineHeight: 1 }}>{emoji}</span>
      <div>
        <div style={{ color: '#fff', fontSize: 18, fontWeight: 700, letterSpacing: 1, textAlign: 'center' }}>
          {title}
        </div>
        <div style={{ color: '#888', fontSize: 12, marginTop: 4, textAlign: 'center' }}>
          {subtitle}
        </div>
      </div>
      <div style={{
        background: color,
        color: '#fff',
        borderRadius: 20,
        padding: '6px 20px',
        fontSize: 13,
        fontWeight: 600,
        marginTop: 4,
        letterSpacing: 0.5,
      }}>
        Jugar
      </div>
    </button>
  );
}

export default function GameMenu({ onSelect }) {
  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0d0d1a 0%, #111827 50%, #0d1a0d 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'system-ui, sans-serif',
      gap: 48,
    }}>
      <div style={{ textAlign: 'center' }}>
        <h1 style={{
          color: '#fff',
          margin: 0,
          fontSize: 42,
          fontWeight: 200,
          letterSpacing: 8,
          textTransform: 'uppercase',
        }}>
          Arcade
        </h1>
        <p style={{ color: '#555', margin: '8px 0 0', fontSize: 14, letterSpacing: 2 }}>
          Selecciona un juego
        </p>
      </div>

      <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap', justifyContent: 'center' }}>
        <GameCard
          emoji="♟"
          title="Ajedrez"
          subtitle="vs CPU o 2 jugadores"
          color="#e94560"
          onClick={() => onSelect('chess')}
        />
        <GameCard
          emoji="⚽"
          title="Fútbol"
          subtitle="vs CPU o 2 jugadores"
          color="#43a047"
          onClick={() => onSelect('football')}
        />
      </div>

      <p style={{ color: '#333', fontSize: 12, margin: 0 }}>
        Más juegos próximamente...
      </p>
    </div>
  );
}
