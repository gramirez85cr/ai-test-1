export const PIECES = {
  KING: 'king',
  QUEEN: 'queen',
  ROOK: 'rook',
  BISHOP: 'bishop',
  KNIGHT: 'knight',
  PAWN: 'pawn',
};

export const COLORS = {
  WHITE: 'white',
  BLACK: 'black',
};

export const UNICODE = {
  white: { king: '♔', queen: '♕', rook: '♖', bishop: '♗', knight: '♘', pawn: '♙' },
  black: { king: '♚', queen: '♛', rook: '♜', bishop: '♝', knight: '♞', pawn: '♟' },
};

export function createInitialBoard() {
  const board = Array(8).fill(null).map(() => Array(8).fill(null));

  const backRow = [
    PIECES.ROOK, PIECES.KNIGHT, PIECES.BISHOP, PIECES.QUEEN,
    PIECES.KING, PIECES.BISHOP, PIECES.KNIGHT, PIECES.ROOK,
  ];

  for (let col = 0; col < 8; col++) {
    board[0][col] = { type: backRow[col], color: COLORS.BLACK };
    board[1][col] = { type: PIECES.PAWN, color: COLORS.BLACK };
    board[6][col] = { type: PIECES.PAWN, color: COLORS.WHITE };
    board[7][col] = { type: backRow[col], color: COLORS.WHITE };
  }

  return board;
}
