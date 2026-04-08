import { PIECES, COLORS } from './pieces';

function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function slide(board, row, col, directions) {
  const piece = board[row][col];
  const moves = [];
  for (const [dr, dc] of directions) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      if (board[r][c]) {
        if (board[r][c].color !== piece.color) moves.push([r, c]);
        break;
      }
      moves.push([r, c]);
      r += dr;
      c += dc;
    }
  }
  return moves;
}

function getRawMoves(board, row, col, enPassantTarget) {
  const piece = board[row][col];
  if (!piece) return [];
  const { type, color } = piece;
  const moves = [];

  if (type === PIECES.ROOK) {
    return slide(board, row, col, [[1,0],[-1,0],[0,1],[0,-1]]);
  }

  if (type === PIECES.BISHOP) {
    return slide(board, row, col, [[1,1],[1,-1],[-1,1],[-1,-1]]);
  }

  if (type === PIECES.QUEEN) {
    return slide(board, row, col, [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]);
  }

  if (type === PIECES.KNIGHT) {
    for (const [dr, dc] of [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]]) {
      const r = row + dr, c = col + dc;
      if (inBounds(r, c) && board[r][c]?.color !== color) moves.push([r, c]);
    }
    return moves;
  }

  if (type === PIECES.KING) {
    for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const r = row + dr, c = col + dc;
      if (inBounds(r, c) && board[r][c]?.color !== color) moves.push([r, c]);
    }
    return moves;
  }

  if (type === PIECES.PAWN) {
    const dir = color === COLORS.WHITE ? -1 : 1;
    const startRow = color === COLORS.WHITE ? 6 : 1;

    // forward
    if (inBounds(row + dir, col) && !board[row + dir][col]) {
      moves.push([row + dir, col]);
      if (row === startRow && !board[row + 2 * dir][col]) {
        moves.push([row + 2 * dir, col]);
      }
    }

    // captures
    for (const dc of [-1, 1]) {
      const r = row + dir, c = col + dc;
      if (inBounds(r, c)) {
        if (board[r][c]?.color && board[r][c].color !== color) moves.push([r, c]);
        // en passant
        if (enPassantTarget && enPassantTarget[0] === r && enPassantTarget[1] === c) {
          moves.push([r, c]);
        }
      }
    }

    return moves;
  }

  return moves;
}

export function isSquareAttacked(board, row, col, byColor) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece?.color === byColor) {
        const raw = getRawMoves(board, r, c, null);
        if (raw.some(([mr, mc]) => mr === row && mc === col)) return true;
      }
    }
  }
  return false;
}

function findKing(board, color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.type === PIECES.KING && board[r][c]?.color === color) return [r, c];
    }
  }
  return null;
}

function applyMove(board, fromRow, fromCol, toRow, toCol, enPassantTarget) {
  const newBoard = board.map(row => [...row]);
  const piece = newBoard[fromRow][fromCol];

  // en passant capture
  if (piece.type === PIECES.PAWN && enPassantTarget &&
      toRow === enPassantTarget[0] && toCol === enPassantTarget[1] &&
      !newBoard[toRow][toCol]) {
    const capturedRow = fromRow;
    newBoard[capturedRow][toCol] = null;
  }

  newBoard[toRow][toCol] = piece;
  newBoard[fromRow][fromCol] = null;
  return newBoard;
}

export function getLegalMoves(board, row, col, enPassantTarget, castlingRights) {
  const piece = board[row][col];
  if (!piece) return [];

  const raw = getRawMoves(board, row, col, enPassantTarget);
  const legal = [];

  for (const [r, c] of raw) {
    const testBoard = applyMove(board, row, col, r, c, enPassantTarget);
    const kingPos = findKing(testBoard, piece.color);
    if (kingPos) {
      const opponent = piece.color === COLORS.WHITE ? COLORS.BLACK : COLORS.WHITE;
      if (!isSquareAttacked(testBoard, kingPos[0], kingPos[1], opponent)) {
        legal.push([r, c]);
      }
    }
  }

  // castling
  if (piece.type === PIECES.KING) {
    const opponent = piece.color === COLORS.WHITE ? COLORS.BLACK : COLORS.WHITE;
    const kingRow = piece.color === COLORS.WHITE ? 7 : 0;

    if (row === kingRow && col === 4) {
      // kingside
      if (castlingRights[piece.color].kingSide &&
          !board[kingRow][5] && !board[kingRow][6] &&
          !isSquareAttacked(board, kingRow, 4, opponent) &&
          !isSquareAttacked(board, kingRow, 5, opponent) &&
          !isSquareAttacked(board, kingRow, 6, opponent)) {
        legal.push([kingRow, 6]);
      }
      // queenside
      if (castlingRights[piece.color].queenSide &&
          !board[kingRow][3] && !board[kingRow][2] && !board[kingRow][1] &&
          !isSquareAttacked(board, kingRow, 4, opponent) &&
          !isSquareAttacked(board, kingRow, 3, opponent) &&
          !isSquareAttacked(board, kingRow, 2, opponent)) {
        legal.push([kingRow, 2]);
      }
    }
  }

  return legal;
}

export function isInCheck(board, color) {
  const kingPos = findKing(board, color);
  if (!kingPos) return false;
  const opponent = color === COLORS.WHITE ? COLORS.BLACK : COLORS.WHITE;
  return isSquareAttacked(board, kingPos[0], kingPos[1], opponent);
}

export function hasAnyLegalMove(board, color, enPassantTarget, castlingRights) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.color === color) {
        if (getLegalMoves(board, r, c, enPassantTarget, castlingRights).length > 0) return true;
      }
    }
  }
  return false;
}
