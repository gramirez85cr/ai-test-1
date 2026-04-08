import { createInitialBoard, COLORS, PIECES } from './pieces';
import { getLegalMoves, isInCheck, hasAnyLegalMove } from './moves';

const initialCastlingRights = {
  [COLORS.WHITE]: { kingSide: true, queenSide: true },
  [COLORS.BLACK]: { kingSide: true, queenSide: true },
};

export function createInitialState() {
  return {
    board: createInitialBoard(),
    currentTurn: COLORS.WHITE,
    selectedSquare: null,
    legalMoves: [],
    enPassantTarget: null,
    castlingRights: initialCastlingRights,
    status: 'playing', // 'playing' | 'check' | 'checkmate' | 'stalemate'
    winner: null,
    promotionPending: null, // { toRow, toCol, fromRow, fromCol }
    capturedPieces: { [COLORS.WHITE]: [], [COLORS.BLACK]: [] },
    moveHistory: [],
  };
}

function updateCastlingRights(rights, piece, fromRow, fromCol) {
  const next = {
    white: { ...rights.white },
    black: { ...rights.black },
  };
  if (piece.type === PIECES.KING) {
    next[piece.color].kingSide = false;
    next[piece.color].queenSide = false;
  }
  if (piece.type === PIECES.ROOK) {
    if (fromCol === 7) next[piece.color].kingSide = false;
    if (fromCol === 0) next[piece.color].queenSide = false;
  }
  return next;
}

export function gameReducer(state, action) {
  switch (action.type) {
    case 'SELECT_SQUARE': {
      const { row, col } = action;
      const piece = state.board[row][col];

      // If a square is already selected
      if (state.selectedSquare) {
        const [selRow, selCol] = state.selectedSquare;

        // Clicked same square — deselect
        if (selRow === row && selCol === col) {
          return { ...state, selectedSquare: null, legalMoves: [] };
        }

        // Try to move
        const isLegal = state.legalMoves.some(([r, c]) => r === row && c === col);
        if (isLegal) {
          return makeMove(state, selRow, selCol, row, col);
        }

        // Select a different own piece
        if (piece?.color === state.currentTurn) {
          const legalMoves = getLegalMoves(
            state.board, row, col, state.enPassantTarget, state.castlingRights
          );
          return { ...state, selectedSquare: [row, col], legalMoves };
        }

        return { ...state, selectedSquare: null, legalMoves: [] };
      }

      // No square selected yet
      if (piece?.color === state.currentTurn) {
        const legalMoves = getLegalMoves(
          state.board, row, col, state.enPassantTarget, state.castlingRights
        );
        return { ...state, selectedSquare: [row, col], legalMoves };
      }

      return state;
    }

    case 'PROMOTE': {
      const { pieceType } = action;
      const { promotionPending, board } = state;
      if (!promotionPending) return state;

      const newBoard = board.map(r => [...r]);
      newBoard[promotionPending.toRow][promotionPending.toCol] = {
        type: pieceType,
        color: promotionPending.color,
      };

      const opponent = promotionPending.color === COLORS.WHITE ? COLORS.BLACK : COLORS.WHITE;
      const inCheck = isInCheck(newBoard, opponent);
      const canMove = hasAnyLegalMove(
        newBoard, opponent, state.enPassantTarget, state.castlingRights
      );

      let status = 'playing';
      let winner = null;
      if (!canMove) {
        status = inCheck ? 'checkmate' : 'stalemate';
        winner = inCheck ? promotionPending.color : null;
      } else if (inCheck) {
        status = 'check';
      }

      return {
        ...state,
        board: newBoard,
        promotionPending: null,
        currentTurn: opponent,
        selectedSquare: null,
        legalMoves: [],
        status,
        winner,
      };
    }

    case 'RESET':
      return createInitialState();

    default:
      return state;
  }
}

function makeMove(state, fromRow, fromCol, toRow, toCol) {
  const newBoard = state.board.map(r => [...r]);
  const piece = newBoard[fromRow][fromCol];
  const captured = newBoard[toRow][toCol];

  let enPassantTarget = null;
  let newCapturedPieces = {
    [COLORS.WHITE]: [...state.capturedPieces[COLORS.WHITE]],
    [COLORS.BLACK]: [...state.capturedPieces[COLORS.BLACK]],
  };

  // En passant capture
  let epCaptured = null;
  if (piece.type === PIECES.PAWN && state.enPassantTarget &&
      toRow === state.enPassantTarget[0] && toCol === state.enPassantTarget[1] &&
      !newBoard[toRow][toCol]) {
    epCaptured = newBoard[fromRow][toCol];
    newBoard[fromRow][toCol] = null;
  }

  // Regular capture
  if (captured) {
    newCapturedPieces[piece.color].push(captured);
  }
  if (epCaptured) {
    newCapturedPieces[piece.color].push(epCaptured);
  }

  // Castling move
  if (piece.type === PIECES.KING && Math.abs(toCol - fromCol) === 2) {
    const rookFromCol = toCol === 6 ? 7 : 0;
    const rookToCol = toCol === 6 ? 5 : 3;
    newBoard[fromRow][rookToCol] = newBoard[fromRow][rookFromCol];
    newBoard[fromRow][rookFromCol] = null;
  }

  newBoard[toRow][toCol] = piece;
  newBoard[fromRow][fromCol] = null;

  // En passant target for double pawn push
  if (piece.type === PIECES.PAWN && Math.abs(toRow - fromRow) === 2) {
    enPassantTarget = [(fromRow + toRow) / 2, toCol];
  }

  const newCastlingRights = updateCastlingRights(state.castlingRights, piece, fromRow, fromCol);

  // Pawn promotion
  if (piece.type === PIECES.PAWN && (toRow === 0 || toRow === 7)) {
    return {
      ...state,
      board: newBoard,
      promotionPending: { toRow, toCol, fromRow, fromCol, color: piece.color },
      enPassantTarget,
      castlingRights: newCastlingRights,
      capturedPieces: newCapturedPieces,
      selectedSquare: null,
      legalMoves: [],
    };
  }

  const opponent = piece.color === COLORS.WHITE ? COLORS.BLACK : COLORS.WHITE;
  const inCheck = isInCheck(newBoard, opponent);
  const canMove = hasAnyLegalMove(newBoard, opponent, enPassantTarget, newCastlingRights);

  let status = 'playing';
  let winner = null;
  if (!canMove) {
    status = inCheck ? 'checkmate' : 'stalemate';
    winner = inCheck ? piece.color : null;
  } else if (inCheck) {
    status = 'check';
  }

  const moveHistory = [...state.moveHistory, { fromRow, fromCol, toRow, toCol, piece }];

  return {
    ...state,
    board: newBoard,
    currentTurn: opponent,
    selectedSquare: null,
    legalMoves: [],
    enPassantTarget,
    castlingRights: newCastlingRights,
    capturedPieces: newCapturedPieces,
    moveHistory,
    status,
    winner,
  };
}
