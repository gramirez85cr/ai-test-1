import { PIECES, COLORS } from './pieces';
import { getLegalMoves } from './moves';

const PIECE_VALUE = {
  [PIECES.PAWN]: 100,
  [PIECES.KNIGHT]: 320,
  [PIECES.BISHOP]: 330,
  [PIECES.ROOK]: 500,
  [PIECES.QUEEN]: 900,
  [PIECES.KING]: 20000,
};

// Piece-square tables (white perspective, rows 0=black back rank, 7=white back rank)
const PST = {
  [PIECES.PAWN]: [
    [0,  0,  0,  0,  0,  0,  0,  0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [5,  5, 10, 25, 25, 10,  5,  5],
    [0,  0,  0, 20, 20,  0,  0,  0],
    [5, -5,-10,  0,  0,-10, -5,  5],
    [5, 10, 10,-20,-20, 10, 10,  5],
    [0,  0,  0,  0,  0,  0,  0,  0],
  ],
  [PIECES.KNIGHT]: [
    [-50,-40,-30,-30,-30,-30,-40,-50],
    [-40,-20,  0,  0,  0,  0,-20,-40],
    [-30,  0, 10, 15, 15, 10,  0,-30],
    [-30,  5, 15, 20, 20, 15,  5,-30],
    [-30,  0, 15, 20, 20, 15,  0,-30],
    [-30,  5, 10, 15, 15, 10,  5,-30],
    [-40,-20,  0,  5,  5,  0,-20,-40],
    [-50,-40,-30,-30,-30,-30,-40,-50],
  ],
  [PIECES.BISHOP]: [
    [-20,-10,-10,-10,-10,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5, 10, 10,  5,  0,-10],
    [-10,  5,  5, 10, 10,  5,  5,-10],
    [-10,  0, 10, 10, 10, 10,  0,-10],
    [-10, 10, 10, 10, 10, 10, 10,-10],
    [-10,  5,  0,  0,  0,  0,  5,-10],
    [-20,-10,-10,-10,-10,-10,-10,-20],
  ],
  [PIECES.ROOK]: [
    [0,  0,  0,  0,  0,  0,  0,  0],
    [5, 10, 10, 10, 10, 10, 10,  5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [0,  0,  0,  5,  5,  0,  0,  0],
  ],
  [PIECES.QUEEN]: [
    [-20,-10,-10, -5, -5,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5,  5,  5,  5,  0,-10],
    [-5,  0,  5,  5,  5,  5,  0, -5],
    [0,  0,  5,  5,  5,  5,  0, -5],
    [-10,  5,  5,  5,  5,  5,  0,-10],
    [-10,  0,  5,  0,  0,  0,  0,-10],
    [-20,-10,-10, -5, -5,-10,-10,-20],
  ],
  [PIECES.KING]: [
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-20,-30,-30,-40,-40,-30,-30,-20],
    [-10,-20,-20,-20,-20,-20,-20,-10],
    [20, 20,  0,  0,  0,  0, 20, 20],
    [20, 30, 10,  0,  0, 10, 30, 20],
  ],
};

function pstScore(piece, row, col) {
  const table = PST[piece.type];
  if (!table) return 0;
  // White uses the table as-is (row 7 = white back rank)
  // Black mirrors vertically
  const r = piece.color === COLORS.WHITE ? row : 7 - row;
  return table[r][col];
}

function evaluate(board) {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const val = PIECE_VALUE[p.type] + pstScore(p, r, c);
      score += p.color === COLORS.WHITE ? val : -val;
    }
  }
  return score;
}

function getAllMoves(board, color, enPassantTarget, castlingRights) {
  const moves = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.color === color) {
        const legal = getLegalMoves(board, r, c, enPassantTarget, castlingRights);
        for (const [tr, tc] of legal) {
          moves.push({ fromRow: r, fromCol: c, toRow: tr, toCol: tc });
        }
      }
    }
  }
  return moves;
}

function applyMoveSimple(board, fromRow, fromCol, toRow, toCol, enPassantTarget) {
  const newBoard = board.map(r => [...r]);
  const piece = newBoard[fromRow][fromCol];

  // en passant
  if (piece.type === PIECES.PAWN && enPassantTarget &&
      toRow === enPassantTarget[0] && toCol === enPassantTarget[1] &&
      !newBoard[toRow][toCol]) {
    newBoard[fromRow][toCol] = null;
  }

  // castling rook
  if (piece.type === PIECES.KING && Math.abs(toCol - fromCol) === 2) {
    const rookFromCol = toCol === 6 ? 7 : 0;
    const rookToCol = toCol === 6 ? 5 : 3;
    newBoard[fromRow][rookToCol] = newBoard[fromRow][rookFromCol];
    newBoard[fromRow][rookFromCol] = null;
  }

  newBoard[toRow][toCol] = piece;
  newBoard[fromRow][fromCol] = null;

  // auto-promote to queen
  if (piece.type === PIECES.PAWN && (toRow === 0 || toRow === 7)) {
    newBoard[toRow][toCol] = { type: PIECES.QUEEN, color: piece.color };
  }

  return newBoard;
}

function minimax(board, depth, alpha, beta, maximizing, enPassantTarget, castlingRights) {
  if (depth === 0) return evaluate(board);

  const color = maximizing ? COLORS.WHITE : COLORS.BLACK;
  const moves = getAllMoves(board, color, enPassantTarget, castlingRights);

  if (moves.length === 0) {
    // checkmate or stalemate — evaluate deeply
    return evaluate(board);
  }

  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      const nb = applyMoveSimple(board, m.fromRow, m.fromCol, m.toRow, m.toCol, enPassantTarget);
      const score = minimax(nb, depth - 1, alpha, beta, false, null, castlingRights);
      best = Math.max(best, score);
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      const nb = applyMoveSimple(board, m.fromRow, m.fromCol, m.toRow, m.toCol, enPassantTarget);
      const score = minimax(nb, depth - 1, alpha, beta, true, null, castlingRights);
      best = Math.min(best, score);
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function getBestMove(board, color, enPassantTarget, castlingRights, depth = 3) {
  const moves = getAllMoves(board, color, enPassantTarget, castlingRights);
  if (moves.length === 0) return null;

  const maximizing = color === COLORS.WHITE;
  let bestScore = maximizing ? -Infinity : Infinity;
  let bestMove = moves[0];

  // Shuffle for variety among equal moves
  for (let i = moves.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [moves[i], moves[j]] = [moves[j], moves[i]];
  }

  for (const m of moves) {
    const nb = applyMoveSimple(board, m.fromRow, m.fromCol, m.toRow, m.toCol, enPassantTarget);
    const score = minimax(nb, depth - 1, -Infinity, Infinity, !maximizing, null, castlingRights);
    if (maximizing ? score > bestScore : score < bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }

  return bestMove;
}
