import { useState } from 'react';
import GameMenu from './GameMenu';
import ChessGame from './chess/ChessGame';
import FootballGame from './football/FootballGame';

export default function App() {
  const [currentGame, setCurrentGame] = useState(null); // null | 'chess' | 'football'

  if (currentGame === 'chess') {
    return <ChessGame onBack={() => setCurrentGame(null)} />;
  }

  if (currentGame === 'football') {
    return <FootballGame onBack={() => setCurrentGame(null)} />;
  }

  return <GameMenu onSelect={setCurrentGame} />;
}
