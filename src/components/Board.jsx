import Square from './Square';
import { COLORS, PIECES } from '../chess/pieces';
import { isInCheck } from '../chess/moves';

export default function Board({ state, dispatch, flipped = false }) {
  const { board, selectedSquare, legalMoves, currentTurn } = state;

  const inCheckColor = isInCheck(board, currentTurn) ? currentTurn : null;

  function findKingSquare(color) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c]?.type === PIECES.KING && board[r][c]?.color === color) return [r, c];
      }
    }
    return null;
  }

  const checkKingPos = inCheckColor ? findKingSquare(inCheckColor) : null;

  const rows = flipped ? [...Array(8).keys()].reverse() : [...Array(8).keys()];
  const cols = flipped ? [...Array(8).keys()].reverse() : [...Array(8).keys()];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', border: '2px solid #444' }}>
      {rows.map((rowIdx) => (
        <div key={rowIdx} style={{ display: 'flex' }}>
          {cols.map((colIdx) => {
            const piece = board[rowIdx][colIdx];
            const isLight = (rowIdx + colIdx) % 2 === 0;
            const isSelected = selectedSquare?.[0] === rowIdx && selectedSquare?.[1] === colIdx;
            const isLegal = legalMoves.some(([r, c]) => r === rowIdx && c === colIdx);
            const isCheck = checkKingPos?.[0] === rowIdx && checkKingPos?.[1] === colIdx;

            return (
              <Square
                key={colIdx}
                piece={piece}
                isLight={isLight}
                isSelected={isSelected}
                isLegal={isLegal}
                isCheck={isCheck}
                onClick={() => dispatch({ type: 'SELECT_SQUARE', row: rowIdx, col: colIdx })}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
