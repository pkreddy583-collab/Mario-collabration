export type PieceColor = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface ChessPiece {
  id: number;
  color: PieceColor;
  type: PieceType;
}

export interface Square {
  r: number; // 0 = rank 8 (Black side), 7 = rank 1 (White side)
  c: number; // 0 = file a, 7 = file h
}

export interface ChessMove {
  from: Square;
  to: Square;
  capture?: boolean;
  promo?: PieceType;
  castle?: 'K' | 'Q';
  enPassant?: boolean;
}

export interface ChessState {
  board: (ChessPiece | null)[][];
  turn: PieceColor;
  castling: { wK: boolean; wQ: boolean; bK: boolean; bQ: boolean };
  epTarget: Square | null;
  halfmove: number;
  fullmove: number;
}

export type GameStatus = 'playing' | 'check' | 'checkmate' | 'stalemate';

export type LessonTier = 'basics' | 'tricks' | 'better' | 'attacks';

export type ChessStyleId = 'indian-royal' | 'crystal-palace' | 'neon-cyber' | 'grandmaster-gold';

export interface ChessWordEntry {
  term: string;
  category: 'Attack' | 'Trick' | 'Special Rule' | 'Strategy';
  meaning: string;
  example: string;
}

export interface ProgressionRank {
  title: string;
  minCount: number;
  badgeColor: string;
}

export interface LessonStep {
  coachPrompt: string;
  hintNote: string;
  expectedMoves: { from: string; to: string; promo?: PieceType }[];
  acceptAnyMate?: boolean;
  wrongMoveTip: string;
  reply?: { from: string; to: string; promo?: PieceType };
  replyBanner?: string;
}

export interface ChessLesson {
  id: string;
  number: number;
  tier: LessonTier;
  title: string;
  tagline: string;
  wordTerm: string;
  wordMeaning: string;
  fen: string;
  playerColor: PieceColor;
  rewardText: string;
  steps: LessonStep[];
}

export type BotDifficulty = 'easy' | 'medium' | 'hard';

const STORAGE_KEY = 'royal_chess_mastery_v1';
const STYLE_STORAGE_KEY = 'royal_chess_style_v1';

let nextPieceId = 1;

export function resetPieceIdCounter(): void {
  nextPieceId = 1;
}

export function sqName(r: number, c: number): string {
  return `${String.fromCharCode(97 + c)}${8 - r}`;
}

export function parseSq(name: string): Square {
  const c = name.charCodeAt(0) - 97;
  const r = 8 - parseInt(name[1], 10);
  return { r, c };
}

export function sameSq(a: Square | null, b: Square | null): boolean {
  return Boolean(a && b && a.r === b.r && a.c === b.c);
}

export function parseFen(fen: string): ChessState {
  const parts = fen.trim().split(/\s+/);
  const rows = parts[0].split('/');
  const board: (ChessPiece | null)[][] = Array.from({ length: 8 }, () =>
    Array<ChessPiece | null>(8).fill(null)
  );

  for (let r = 0; r < 8; r++) {
    let c = 0;
    for (const ch of rows[r] ?? '') {
      if (ch >= '1' && ch <= '8') {
        c += parseInt(ch, 10);
      } else {
        const color: PieceColor = ch === ch.toUpperCase() ? 'w' : 'b';
        const type = ch.toLowerCase() as PieceType;
        board[r][c] = { id: nextPieceId++, color, type };
        c++;
      }
    }
  }

  const turn: PieceColor = parts[1] === 'b' ? 'b' : 'w';
  const castleStr = parts[2] ?? '-';
  const castling = {
    wK: castleStr.includes('K'),
    wQ: castleStr.includes('Q'),
    bK: castleStr.includes('k'),
    bQ: castleStr.includes('q'),
  };
  const epStr = parts[3] ?? '-';
  const epTarget = epStr !== '-' ? parseSq(epStr) : null;
  const halfmove = parseInt(parts[4] ?? '0', 10) || 0;
  const fullmove = parseInt(parts[5] ?? '1', 10) || 1;

  return { board, turn, castling, epTarget, halfmove, fullmove };
}

export function cloneState(state: ChessState): ChessState {
  return {
    board: state.board.map((row) => row.map((cell) => (cell ? { ...cell } : null))),
    turn: state.turn,
    castling: { ...state.castling },
    epTarget: state.epTarget ? { ...state.epTarget } : null,
    halfmove: state.halfmove,
    fullmove: state.fullmove,
  };
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function isSquareAttacked(
  board: (ChessPiece | null)[][],
  targetR: number,
  targetC: number,
  byColor: PieceColor
): boolean {
  // Pawns
  const pawnDir = byColor === 'w' ? 1 : -1; // square where attacking pawn sits
  for (const dc of [-1, 1]) {
    const pr = targetR + pawnDir;
    const pc = targetC + dc;
    if (inBounds(pr, pc)) {
      const p = board[pr][pc];
      if (p && p.color === byColor && p.type === 'p') return true;
    }
  }

  // Knights
  const knightSteps = [
    [-2, -1],
    [-2, 1],
    [-1, -2],
    [-1, 2],
    [1, -2],
    [1, 2],
    [2, -1],
    [2, 1],
  ];
  for (const [dr, dc] of knightSteps) {
    const nr = targetR + dr;
    const nc = targetC + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // King
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = targetR + dr;
      const kc = targetC + dc;
      if (inBounds(kr, kc)) {
        const p = board[kr][kc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  // Rook / Queen orthogonal rays
  const ortho = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [dr, dc] of ortho) {
    let r = targetR + dr;
    let c = targetC + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Bishop / Queen diagonal rays
  const diag = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  for (const [dr, dc] of diag) {
    let r = targetR + dr;
    let c = targetC + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function findKing(board: (ChessPiece | null)[][], color: PieceColor): Square | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'k') return { r, c };
    }
  }
  return null;
}

export function isKingInCheck(state: ChessState, color: PieceColor): boolean {
  const k = findKing(state.board, color);
  if (!k) return false;
  return isSquareAttacked(state.board, k.r, k.c, color === 'w' ? 'b' : 'w');
}

export function applyMoveRaw(state: ChessState, move: ChessMove): ChessState {
  const next = cloneState(state);
  const piece = next.board[move.from.r][move.from.c];
  if (!piece) return next;

  const opp: PieceColor = piece.color === 'w' ? 'b' : 'w';
  const captured = next.board[move.to.r][move.to.c];

  next.board[move.from.r][move.from.c] = null;
  next.board[move.to.r][move.to.c] = piece;

  // En passant capture
  if (move.enPassant && piece.type === 'p') {
    next.board[move.from.r][move.to.c] = null;
  }

  // Promotion
  if (move.promo && piece.type === 'p') {
    piece.type = move.promo;
  }

  // Castling rook shift
  if (move.castle === 'K') {
    const r = move.from.r;
    next.board[r][5] = next.board[r][7];
    next.board[r][7] = null;
  } else if (move.castle === 'Q') {
    const r = move.from.r;
    next.board[r][3] = next.board[r][0];
    next.board[r][0] = null;
  }

  // Update castling rights
  if (piece.type === 'k') {
    if (piece.color === 'w') {
      next.castling.wK = false;
      next.castling.wQ = false;
    } else {
      next.castling.bK = false;
      next.castling.bQ = false;
    }
  }
  if (piece.type === 'r') {
    if (move.from.r === 7 && move.from.c === 7) next.castling.wK = false;
    if (move.from.r === 7 && move.from.c === 0) next.castling.wQ = false;
    if (move.from.r === 0 && move.from.c === 7) next.castling.bK = false;
    if (move.from.r === 0 && move.from.c === 0) next.castling.bQ = false;
  }
  if (captured && captured.type === 'r') {
    if (move.to.r === 7 && move.to.c === 7) next.castling.wK = false;
    if (move.to.r === 7 && move.to.c === 0) next.castling.wQ = false;
    if (move.to.r === 0 && move.to.c === 7) next.castling.bK = false;
    if (move.to.r === 0 && move.to.c === 0) next.castling.bQ = false;
  }

  // En passant target
  if (piece.type === 'p' && Math.abs(move.to.r - move.from.r) === 2) {
    next.epTarget = { r: (move.from.r + move.to.r) / 2, c: move.from.c };
  } else {
    next.epTarget = null;
  }

  next.halfmove = piece.type === 'p' || captured ? 0 : next.halfmove + 1;
  if (piece.color === 'b') next.fullmove++;
  next.turn = opp;
  return next;
}

function getPseudoMovesForSquare(state: ChessState, r: number, c: number): ChessMove[] {
  const piece = state.board[r][c];
  if (!piece || piece.color !== state.turn) return [];

  const moves: ChessMove[] = [];
  const opp: PieceColor = piece.color === 'w' ? 'b' : 'w';

  if (piece.type === 'p') {
    const dir = piece.color === 'w' ? -1 : 1;
    const startRow = piece.color === 'w' ? 6 : 1;
    const promoRow = piece.color === 'w' ? 0 : 7;

    const r1 = r + dir;
    if (inBounds(r1, c) && !state.board[r1][c]) {
      if (r1 === promoRow) {
        for (const promo of ['q', 'r', 'b', 'n'] as PieceType[]) {
          moves.push({ from: { r, c }, to: { r: r1, c }, promo });
        }
      } else {
        moves.push({ from: { r, c }, to: { r: r1, c } });
        const r2 = r + dir * 2;
        if (r === startRow && inBounds(r2, c) && !state.board[r2][c]) {
          moves.push({ from: { r, c }, to: { r: r2, c } });
        }
      }
    }

    for (const dc of [-1, 1]) {
      const nc = c + dc;
      if (!inBounds(r1, nc)) continue;
      const target = state.board[r1][nc];
      if (target && target.color === opp) {
        if (r1 === promoRow) {
          for (const promo of ['q', 'r', 'b', 'n'] as PieceType[]) {
            moves.push({ from: { r, c }, to: { r: r1, c: nc }, capture: true, promo });
          }
        } else {
          moves.push({ from: { r, c }, to: { r: r1, c: nc }, capture: true });
        }
      } else if (state.epTarget && state.epTarget.r === r1 && state.epTarget.c === nc) {
        moves.push({ from: { r, c }, to: { r: r1, c: nc }, capture: true, enPassant: true });
      }
    }
  } else if (piece.type === 'n') {
    const steps = [
      [-2, -1],
      [-2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2],
      [2, -1],
      [2, 1],
    ];
    for (const [dr, dc] of steps) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const target = state.board[nr][nc];
      if (!target || target.color === opp) {
        moves.push({ from: { r, c }, to: { r: nr, c: nc }, capture: Boolean(target) });
      }
    }
  } else if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
    const dirs: number[][] = [];
    if (piece.type === 'r' || piece.type === 'q') {
      dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    }
    if (piece.type === 'b' || piece.type === 'q') {
      dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    }
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const target = state.board[nr][nc];
        if (!target) {
          moves.push({ from: { r, c }, to: { r: nr, c: nc } });
        } else {
          if (target.color === opp) {
            moves.push({ from: { r, c }, to: { r: nr, c: nc }, capture: true });
          }
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  } else if (piece.type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const target = state.board[nr][nc];
        if (!target || target.color === opp) {
          moves.push({ from: { r, c }, to: { r: nr, c: nc }, capture: Boolean(target) });
        }
      }
    }

    // Castling
    const homeRow = piece.color === 'w' ? 7 : 0;
    if (r === homeRow && c === 4 && !isSquareAttacked(state.board, r, c, opp)) {
      const canK = piece.color === 'w' ? state.castling.wK : state.castling.bK;
      const canQ = piece.color === 'w' ? state.castling.wQ : state.castling.bQ;
      const rookK = state.board[homeRow][7];
      const rookQ = state.board[homeRow][0];

      if (
        canK &&
        rookK &&
        rookK.color === piece.color &&
        rookK.type === 'r' &&
        !state.board[homeRow][5] &&
        !state.board[homeRow][6] &&
        !isSquareAttacked(state.board, homeRow, 5, opp) &&
        !isSquareAttacked(state.board, homeRow, 6, opp)
      ) {
        moves.push({ from: { r, c }, to: { r: homeRow, c: 6 }, castle: 'K' });
      }

      if (
        canQ &&
        rookQ &&
        rookQ.color === piece.color &&
        rookQ.type === 'r' &&
        !state.board[homeRow][3] &&
        !state.board[homeRow][2] &&
        !state.board[homeRow][1] &&
        !isSquareAttacked(state.board, homeRow, 3, opp) &&
        !isSquareAttacked(state.board, homeRow, 2, opp)
      ) {
        moves.push({ from: { r, c }, to: { r: homeRow, c: 2 }, castle: 'Q' });
      }
    }
  }

  return moves;
}

export function getLegalMoves(state: ChessState, onlyR?: number, onlyC?: number): ChessMove[] {
  const legal: ChessMove[] = [];
  const movingColor = state.turn;

  const rStart = onlyR ?? 0;
  const rEnd = onlyR ?? 7;
  const cStart = onlyC ?? 0;
  const cEnd = onlyC ?? 7;

  for (let r = rStart; r <= rEnd; r++) {
    for (let c = cStart; c <= cEnd; c++) {
      const piece = state.board[r][c];
      if (!piece || piece.color !== movingColor) continue;
      const pseudo = getPseudoMovesForSquare(state, r, c);
      for (const mv of pseudo) {
        const next = applyMoveRaw(state, mv);
        if (!isKingInCheck(next, movingColor)) {
          legal.push(mv);
        }
      }
    }
  }
  return legal;
}

export function getGameStatus(state: ChessState): GameStatus {
  const inCheck = isKingInCheck(state, state.turn);
  const moves = getLegalMoves(state);
  if (moves.length === 0) {
    return inCheck ? 'checkmate' : 'stalemate';
  }
  return inCheck ? 'check' : 'playing';
}

// ---------- Bot AI & Kid Coach Hint Engine ----------

const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 335,
  r: 500,
  q: 900,
  k: 20000,
};

const PIECE_NAMES: Record<PieceType, string> = {
  p: 'Pawn',
  n: 'Knight',
  b: 'Bishop',
  r: 'Rook',
  q: 'Queen',
  k: 'King',
};

const CENTER_BONUS = [
  [0, 0, 2, 4, 4, 2, 0, 0],
  [0, 4, 8, 12, 12, 8, 4, 0],
  [2, 8, 16, 22, 22, 16, 8, 2],
  [4, 10, 22, 30, 30, 22, 10, 4],
  [4, 10, 22, 30, 30, 22, 10, 4],
  [2, 8, 16, 22, 22, 16, 8, 2],
  [0, 4, 8, 12, 12, 8, 4, 0],
  [0, 0, 2, 4, 4, 2, 0, 0],
];

export function evaluateBoardFor(state: ChessState, perspective: PieceColor): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) continue;
      let val = PIECE_VALUES[p.type];
      if (p.type === 'n' || p.type === 'b' || p.type === 'q') {
        val += CENTER_BONUS[r][c];
      } else if (p.type === 'p') {
        const adv = p.color === 'w' ? 7 - r : r;
        val += adv * 14 + CENTER_BONUS[r][c] * 0.4;
      }
      score += p.color === perspective ? val : -val;
    }
  }
  return score;
}

function scoreMoveOrder(state: ChessState, mv: ChessMove): number {
  let s = 0;
  const victim = state.board[mv.to.r][mv.to.c];
  const attacker = state.board[mv.from.r][mv.from.c];
  if (victim && attacker) {
    s += PIECE_VALUES[victim.type] * 10 - PIECE_VALUES[attacker.type];
  }
  if (mv.promo) s += PIECE_VALUES[mv.promo];
  if (mv.castle) s += 80;
  return s;
}

function negamax(
  state: ChessState,
  depth: number,
  alpha: number,
  beta: number
): { score: number; move: ChessMove | null } {
  const moves = getLegalMoves(state);
  if (moves.length === 0) {
    if (isKingInCheck(state, state.turn)) {
      return { score: -90000 - depth * 100, move: null };
    }
    return { score: 0, move: null };
  }
  if (depth <= 0) {
    return { score: evaluateBoardFor(state, state.turn), move: null };
  }

  moves.sort((a, b) => scoreMoveOrder(state, b) - scoreMoveOrder(state, a));

  let bestScore = -Infinity;
  let bestMove = moves[0];

  for (const mv of moves) {
    const next = applyMoveRaw(state, mv);
    const res = -negamax(next, depth - 1, -beta, -alpha).score;
    if (res > bestScore) {
      bestScore = res;
      bestMove = mv;
    }
    if (res > alpha) alpha = res;
    if (alpha >= beta) break;
  }

  return { score: bestScore, move: bestMove };
}

export function chooseBotMove(state: ChessState, difficulty: BotDifficulty): ChessMove | null {
  const moves = getLegalMoves(state);
  if (moves.length === 0) return null;

  if (difficulty === 'easy') {
    // Easy Pawn Pup: prefers checks or captures 55% of the time, otherwise cheerful playful move
    const ranked = moves
      .map((mv) => {
        const next = applyMoveRaw(state, mv);
        const raw = evaluateBoardFor(next, state.turn === 'w' ? 'b' : 'w');
        const jitter = (Math.random() - 0.5) * 320;
        return { mv, val: raw + jitter };
      })
      .sort((a, b) => b.val - a.val);
    return ranked[0].mv;
  }

  const depth = difficulty === 'hard' ? 3 : 2;
  const best = negamax(state, depth, -Infinity, Infinity).move;
  return best ?? moves[0];
}

export function findCoachBestMove(state: ChessState): ChessMove | null {
  return negamax(state, 2, -Infinity, Infinity).move;
}

export function explainMoveForKid(state: ChessState, mv: ChessMove): string {
  const piece = state.board[mv.from.r][mv.from.c];
  if (!piece) return 'Try moving this piece to a stronger square!';
  const name = PIECE_NAMES[piece.type];
  const dest = sqName(mv.to.r, mv.to.c);
  const target = state.board[mv.to.r][mv.to.c];
  const next = applyMoveRaw(state, mv);
  const status = getGameStatus(next);

  if (status === 'checkmate') {
    return `Checkmate strike! Slide your ${name} to ${dest} to trap the King forever!`;
  }
  if (mv.castle) {
    return `Castle your King safely behind your Pawns with ${sqName(mv.from.r, mv.from.c)} -> ${dest}!`;
  }
  if (mv.promo) {
    return `Push your Pawn to ${dest} and crown a powerful ${PIECE_NAMES[mv.promo]}!`;
  }

  // Count how many higher-value/undefended enemy pieces the moved piece attacks from destination (fork check)
  const opp: PieceColor = piece.color === 'w' ? 'b' : 'w';
  const movedNextMoves = getLegalMoves({ ...next, turn: piece.color }, mv.to.r, mv.to.c);
  const attackedTargets = movedNextMoves
    .map((m) => next.board[m.to.r][m.to.c])
    .filter((p): p is ChessPiece => Boolean(p && p.color === opp && p.type !== 'p'));

  if (status === 'check' && attackedTargets.length >= 2) {
    return `Royal Fork! Moving your ${name} to ${dest} attacks the King AND another big piece at once!`;
  }
  if (status === 'check') {
    return `Check! Send your ${name} to ${dest} to put pressure on the enemy King!`;
  }
  if (target) {
    return `Great catch! Capture the enemy ${PIECE_NAMES[target.type]} on ${dest} with your ${name}!`;
  }
  if (attackedTargets.length >= 2) {
    return `Double threat! ${name} to ${dest} attacks ${attackedTargets.length} pieces at the same time!`;
  }
  return `Coach recommends ${name} from ${sqName(mv.from.r, mv.from.c)} to ${dest} for stronger board control!`;
}

// ---------- 18 Curated Kid-Friendly Lessons, Tricks & Better Tricks ----------

export const CHESS_LESSONS: ChessLesson[] = [
  // TIER 1: PIECE BASICS & SUPERPOWERS
  {
    id: 'lesson-1-pawn',
    number: 1,
    tier: 'basics',
    title: 'Pawn March & Crown',
    tagline: 'Capture diagonally & transform into a Queen!',
    wordTerm: 'Promotion',
    wordMeaning: 'When a Pawn reaches the very far row (8th rank), it transforms into a Queen, Rook, Bishop, or Knight!',
    fen: '7k/3n4/4P3/8/8/8/8/4K3 w - - 0 1',
    playerColor: 'w',
    rewardText: 'Pawns march straight forward, capture 1 step diagonally, and promote into ANY piece on the 8th rank!',
    steps: [
      {
        coachPrompt: 'Step 1: Pawns capture diagonally! Take the Black Knight on d7 with your Pawn.',
        hintNote: 'Tap your Pawn on e6, then capture diagonally up-left onto d7!',
        expectedMoves: [{ from: 'e6', to: 'd7' }],
        wrongMoveTip: 'Try capturing diagonally! Move your Pawn from e6 onto the Knight at d7.',
        reply: { from: 'h8', to: 'g8' },
        replyBanner: 'Awesome! Now the path to the last row is wide open!',
      },
      {
        coachPrompt: 'Step 2: Push your Pawn to the 8th rank (d8) to crown a brand-new Queen!',
        hintNote: 'Move your Pawn from d7 to d8 and pick the Queen!',
        expectedMoves: [{ from: 'd7', to: 'd8', promo: 'q' }],
        wrongMoveTip: 'March forward one square from d7 to d8 to promote into a Queen!',
      },
    ],
  },
  {
    id: 'lesson-2-rook',
    number: 2,
    tier: 'basics',
    title: 'Rook Highway',
    tagline: 'Zoom straight down files to trap the King!',
    wordTerm: 'File & Rank',
    wordMeaning: 'A File is a vertical column (a–h) and a Rank is a horizontal row (1–8). Rooks love open files!',
    fen: '7k/5ppp/8/1r6/8/8/8/1R2K3 w - - 0 1',
    playerColor: 'w',
    rewardText: 'Rooks dominate open files & ranks. Never leave your back rank unguarded!',
    steps: [
      {
        coachPrompt: 'Step 1: Rooks blast in straight lines! Capture the enemy Rook up on b5.',
        hintNote: 'Select your Rook on b1 and zoom straight up to b5!',
        expectedMoves: [{ from: 'b1', to: 'b5' }],
        wrongMoveTip: 'Use the open b-file! Slide Rook b1 straight up to capture on b5.',
        reply: { from: 'f7', to: 'f6' },
        replyBanner: 'Nice capture! Notice the Black King is boxed in behind his g7 and h7 pawns...',
      },
      {
        coachPrompt: 'Step 2: Zoom all the way up to the 8th rank (b8) for Checkmate!',
        hintNote: 'Slide your Rook from b5 to b8 to trap the King!',
        expectedMoves: [{ from: 'b5', to: 'b8' }],
        acceptAnyMate: true,
        wrongMoveTip: 'Slide your Rook up to b8 along the top edge for instant Checkmate!',
      },
    ],
  },
  {
    id: 'lesson-3-bishop',
    number: 3,
    tier: 'basics',
    title: 'Bishop Laser',
    tagline: 'Snipe across long colorful diagonals!',
    wordTerm: 'Diagonal',
    wordMeaning: 'A slanted line of same-colored squares stretching across the board—a Bishop’s favorite highway!',
    fen: 'k7/6q1/8/8/3r4/8/1B6/4K3 w - - 0 1',
    playerColor: 'w',
    rewardText: 'A Bishop stays on one square color all game—aim it down long open diagonals!',
    steps: [
      {
        coachPrompt: 'Step 1: Bishops glide diagonally! Snipe the Black Rook hiding on d4.',
        hintNote: 'Tap your Light-Square Bishop on b2 and capture on d4!',
        expectedMoves: [{ from: 'b2', to: 'd4' }],
        wrongMoveTip: 'Look up-right diagonally from b2—grab the Rook on d4!',
        reply: { from: 'a8', to: 'b8' },
        replyBanner: 'Boom! Keep riding that same golden diagonal!',
      },
      {
        coachPrompt: 'Step 2: Now snipe the undefended Black Queen on g7!',
        hintNote: 'Slide diagonally from d4 all the way to g7!',
        expectedMoves: [{ from: 'd4', to: 'g7' }],
        wrongMoveTip: 'Continue up-right along the diagonal from d4 to capture the Queen on g7!',
      },
    ],
  },
  {
    id: 'lesson-4-knight',
    number: 4,
    tier: 'basics',
    title: 'Knight L-Jump',
    tagline: 'Hop right OVER walls in an L-shape!',
    wordTerm: 'Leap / L-Jump',
    wordMeaning: 'Knights move 2 squares + 1 square sideways in an L-shape and can jump over any piece!',
    fen: '6k1/5ppp/8/4r3/8/3b4/1PPP4/2N1K3 w - - 0 1',
    playerColor: 'w',
    rewardText: 'The Knight is the ONLY piece that leaps over friends and foes in a 2+1 L-shape!',
    steps: [
      {
        coachPrompt: 'Step 1: Your pawns are blocking the front—good thing Knights JUMP! Capture d3!',
        hintNote: 'Hop your Knight from c1 over your pawns to capture the Bishop on d3!',
        expectedMoves: [{ from: 'c1', to: 'd3' }],
        wrongMoveTip: 'Make an L-shape (2 up, 1 right) from c1 to land on d3!',
        reply: { from: 'h7', to: 'h6' },
        replyBanner: 'Boing! Right over the wall! Look 2 up and 1 right again...',
      },
      {
        coachPrompt: 'Step 2: Make another L-jump from d3 to capture the Rook on e5!',
        hintNote: 'Hop from d3 to e5!',
        expectedMoves: [{ from: 'd3', to: 'e5' }],
        wrongMoveTip: 'Jump 2 squares up, 1 square right from d3 to capture e5!',
      },
    ],
  },
  {
    id: 'lesson-5-queen',
    number: 5,
    tier: 'basics',
    title: 'Queen Superpower',
    tagline: 'Rook + Bishop powers combined into Checkmate!',
    wordTerm: 'Checkmate',
    wordMeaning: 'The King is under Check with zero legal moves to escape, block, or capture—you WIN!',
    fen: '6k1/5p1p/6p1/8/8/2r5/1B6/2Q1K3 w - - 0 1',
    playerColor: 'w',
    rewardText: 'Your Queen combines straight Rook power with diagonal Bishop power—team her up with a helper!',
    steps: [
      {
        coachPrompt: 'Step 1: Use Rook-power first! Slide Queen straight up to capture the Rook on c3.',
        hintNote: 'Move your Queen from c1 straight up to c3!',
        expectedMoves: [{ from: 'c1', to: 'c3' }],
        wrongMoveTip: 'Capture the Rook straight ahead on c3!',
        reply: { from: 'f7', to: 'f5' },
        replyBanner: 'Now use Bishop-power! Your Bishop on b2 is backing up the g7 square!',
      },
      {
        coachPrompt: 'Step 2: Glide diagonally to g7 (guarded by your Bishop on b2!) for Checkmate!',
        hintNote: 'Move your Queen from c3 diagonally to g7!',
        expectedMoves: [{ from: 'c3', to: 'g7' }],
        acceptAnyMate: true,
        wrongMoveTip: 'Slide diagonally from c3 to g7! Your Bishop on b2 protects the Queen!',
      },
    ],
  },
  {
    id: 'lesson-6-castle',
    number: 6,
    tier: 'basics',
    title: 'King & Castle Shield',
    tagline: 'Clear the path & Castle to safety!',
    wordTerm: 'Castling (O-O)',
    wordMeaning: 'A special shield move where your King slides 2 squares toward a Rook and the Rook hops over to protect him!',
    fen: '3r1k2/8/8/8/8/8/5PPP/4KB1R w K - 0 1',
    playerColor: 'w',
    rewardText: 'Castling is the ONLY move where two pieces move at once—putting your King safe & Rook in play!',
    steps: [
      {
        coachPrompt: 'Step 1: Your Bishop is blocking Castling! Move Bishop f1 out to c4.',
        hintNote: 'Move your Bishop from f1 to c4 so the space between King and Rook is empty!',
        expectedMoves: [{ from: 'f1', to: 'c4' }],
        wrongMoveTip: 'Slide your Bishop out from f1 to c4 so your King can Castle!',
        reply: { from: 'f8', to: 'e7' },
        replyBanner: 'Path clear! Now do the special 2-square King Castling move!',
      },
      {
        coachPrompt: 'Step 2: Tap your King (e1) and move 2 squares right to g1 to Castle!',
        hintNote: 'Tap King e1 -> tap g1! Watch the Rook hop over automatically!',
        expectedMoves: [{ from: 'e1', to: 'g1' }],
        wrongMoveTip: 'Select King on e1 and tap g1 (2 squares right) to Castle!',
      },
    ],
  },

  // TIER 2: CLASSIC TACTICAL TRICKS
  {
    id: 'trick-7-fork',
    number: 7,
    tier: 'tricks',
    title: 'The Royal Fork!',
    tagline: 'Attack King AND Queen in one sneaky hop!',
    wordTerm: 'Fork',
    wordMeaning: 'One piece attacking TWO enemy targets at once so the opponent can only save one!',
    fen: '4k3/3q2pp/8/8/4N3/8/6PP/4K3 w - - 0 1',
    playerColor: 'w',
    rewardText: 'A Fork attacks two targets at once! Since the King MUST escape Check, the Queen is yours!',
    steps: [
      {
        coachPrompt: 'Step 1: Find the magic Knight square that attacks BOTH King (e8) and Queen (d7)!',
        hintNote: 'Jump your Knight from e4 to f6!',
        expectedMoves: [{ from: 'e4', to: 'f6' }],
        wrongMoveTip: 'Check your Knight jumps! Move e4 to f6 to fork King e8 and Queen d7!',
        reply: { from: 'e8', to: 'f8' },
        replyBanner: 'Royal Fork! The King had to run—now claim your prize!',
      },
      {
        coachPrompt: 'Step 2: Capture the helpless Black Queen on d7!',
        hintNote: 'Hop from f6 to d7!',
        expectedMoves: [{ from: 'f6', to: 'd7' }],
        wrongMoveTip: 'Grab the Queen! Jump from f6 onto d7!',
      },
    ],
  },
  {
    id: 'trick-8-pin',
    number: 8,
    tier: 'tricks',
    title: 'The Laser Pin!',
    tagline: 'Freeze a Queen right in front of her King!',
    wordTerm: 'Pin',
    wordMeaning: 'Freezing an enemy piece in place because moving it would uncover an attack on the King behind it!',
    fen: '4k3/5ppp/2q5/8/P7/8/4B3/6K1 w - - 0 1',
    playerColor: 'w',
    rewardText: 'A Pin freezes a piece because moving it would expose the King behind it!',
    steps: [
      {
        coachPrompt: 'Step 1: Freeze the Black Queen! Pin her against King e8 with your Bishop (guarded by Pawn a4!).',
        hintNote: 'Slide your Bishop from e2 to b5!',
        expectedMoves: [{ from: 'e2', to: 'b5' }],
        wrongMoveTip: 'Move Bishop e2 to b5! Because of King e8 behind c6, the Queen cannot move away!',
        reply: { from: 'e8', to: 'f8' },
        replyBanner: 'The Queen is pinned and trapped! Even when the King steps away, she falls!',
      },
      {
        coachPrompt: 'Step 2: Cash in your Pin—capture the Black Queen on c6!',
        hintNote: 'Capture on c6 with your Bishop!',
        expectedMoves: [{ from: 'b5', to: 'c6' }],
        wrongMoveTip: 'Grab the Queen! Move Bishop b5 to c6!',
      },
    ],
  },
  {
    id: 'trick-9-skewer',
    number: 9,
    tier: 'tricks',
    title: 'The X-Ray Skewer!',
    tagline: 'Blast the King aside to win the Queen behind!',
    wordTerm: 'Skewer',
    wordMeaning: 'Attacking a high-value piece (like the King) in front, forcing it to move so you win the piece behind it!',
    fen: '8/4k2q/5ppp/8/8/8/8/R5K1 w - - 0 1',
    playerColor: 'w',
    rewardText: 'A Skewer is a reverse Pin: attack the King first, force him to dodge, and take the piece behind!',
    steps: [
      {
        coachPrompt: 'Step 1: Fire an X-Ray Check along the 7th rank! Drive the King off rank 7.',
        hintNote: 'Zoom your Rook from a1 up to a7!',
        expectedMoves: [{ from: 'a1', to: 'a7' }],
        wrongMoveTip: 'Slide your Rook to a7 to Check the King on e7 and X-ray the Queen on h7!',
        reply: { from: 'e7', to: 'd8' },
        replyBanner: 'King dodged! Now the Queen on h7 has nobody protecting her!',
      },
      {
        coachPrompt: 'Step 2: Zip across the 7th rank to capture the Queen on h7!',
        hintNote: 'Slide your Rook from a7 all the way across to h7!',
        expectedMoves: [{ from: 'a7', to: 'h7' }],
        wrongMoveTip: 'Capture the Queen! Slide Rook a7 across to h7!',
      },
    ],
  },
  {
    id: 'trick-10-discovery',
    number: 10,
    tier: 'tricks',
    title: 'Peek-a-Boo Discovery!',
    tagline: 'Step aside to unleash a hidden Rook Check!',
    wordTerm: 'Discovered Attack',
    wordMeaning: 'Moving one piece out of the way to uncover a hidden check or attack from a Rook, Bishop, or Queen behind it!',
    fen: '4k3/3q1ppp/8/8/4N3/8/8/4R1K1 w - - 0 1',
    playerColor: 'w',
    rewardText: 'Discovered Attack: move one piece to attack a target while revealing a hidden Check behind it!',
    steps: [
      {
        coachPrompt: 'Step 1: Your Rook on e1 is hiding behind your Knight! Jump Knight to c5 to threaten Qd7 AND uncover Check!',
        hintNote: 'Jump your Knight from e4 to c5!',
        expectedMoves: [{ from: 'e4', to: 'c5' }],
        wrongMoveTip: 'Move Knight e4 to c5! That attacks Queen d7 while uncovering Rook Check on e8!',
        reply: { from: 'e8', to: 'f8' },
        replyBanner: 'Black had to rescue the King—leaving the Queen wide open!',
      },
      {
        coachPrompt: 'Step 2: Grab the Black Queen on d7!',
        hintNote: 'Jump from c5 to d7!',
        expectedMoves: [{ from: 'c5', to: 'd7' }],
        wrongMoveTip: 'Capture the Queen from c5 to d7!',
      },
    ],
  },
  {
    id: 'trick-11-backrank',
    number: 11,
    tier: 'tricks',
    title: 'Back-Rank Trap!',
    tagline: 'Sacrifice a Rook to smash the back door!',
    wordTerm: 'Back-Rank Mate',
    wordMeaning: 'Checkmating a King trapped on the top/bottom row behind a wall of its own unmoved Pawns!',
    fen: '4r1k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1',
    playerColor: 'w',
    rewardText: 'When a King hides behind 3 unmoved pawns, watch out for Back-Rank Checkmates!',
    steps: [
      {
        coachPrompt: 'Step 1: Send your Rook boldy onto the 8th rank (d8) to lure away Black’s guard!',
        hintNote: 'Slide Rook d1 up to d8!',
        expectedMoves: [{ from: 'd1', to: 'd8' }],
        wrongMoveTip: 'Push Rook d1 to d8! Your Queen on d2 is ready to jump right in behind it!',
        reply: { from: 'e8', to: 'd8' },
        replyBanner: 'Black took the bait! Now your Queen delivers the finishing blow!',
      },
      {
        coachPrompt: 'Step 2: Capture on d8 with your Queen for Back-Rank Checkmate!',
        hintNote: 'Zoom Queen d2 straight to d8!',
        expectedMoves: [{ from: 'd2', to: 'd8' }],
        acceptAnyMate: true,
        wrongMoveTip: 'Slide your Queen from d2 to d8 for Checkmate!',
      },
    ],
  },
  {
    id: 'trick-12-scholar',
    number: 12,
    tier: 'tricks',
    title: '4-Move Scholar Trick!',
    tagline: 'Team up Queen & Bishop on f7 (and learn to block it!)',
    wordTerm: 'Scholar’s Mate',
    wordMeaning: 'A sneaky 4-move opening attack aiming Queen + Bishop straight at the weak f7 (or f2) pawn!',
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq - 0 1',
    playerColor: 'w',
    rewardText: 'Remember: defend f7 with Nf6 or Qe7 if someone tries the Scholar Trick against YOU!',
    steps: [
      {
        coachPrompt: 'Step 1: Your Bishop aims at f7! Swing your Queen out to h5 to double-team f7!',
        hintNote: 'Move Queen d1 diagonally out to h5!',
        expectedMoves: [{ from: 'd1', to: 'h5' }],
        wrongMoveTip: 'Send Queen d1 diagonally out to h5 to aim at the weak f7 pawn!',
        reply: { from: 'f8', to: 'c5' },
        replyBanner: 'Uh-oh, Black missed the threat on f7! Strike now!',
      },
      {
        coachPrompt: 'Step 2: Capture on f7 with your Queen—protected by your Bishop on c4—for Checkmate!',
        hintNote: 'Move Queen h5 onto f7!',
        expectedMoves: [{ from: 'h5', to: 'f7' }],
        acceptAnyMate: true,
        wrongMoveTip: 'Take the f7 pawn with your Queen (h5 to f7) for Scholar’s Mate!',
      },
    ],
  },

  // TIER 3: BETTER TRICKS (ADVANCED KID-GRANDMASTER COMBOS)
  {
    id: 'better-13-smothered',
    number: 13,
    tier: 'better',
    title: 'Smothered Mate!',
    tagline: 'Sacrifice your Queen so Black blocks his own King!',
    wordTerm: 'Smothered Mate',
    wordMeaning: 'A Knight delivers Checkmate while the enemy King is boxed in by its own pieces—unable to move anywhere!',
    fen: '5rk1/5Npp/8/8/8/1Q6/8/6K1 w - - 0 1',
    playerColor: 'w',
    rewardText: 'The coolest combo in chess: sac the Queen on g8, force the Rook to trap the King, then Knight mates!',
    steps: [
      {
        coachPrompt: 'Step 1: Jump your Knight to h6 for a Double Check (Knight + Queen b3)!',
        hintNote: 'Move Knight f7 to h6!',
        expectedMoves: [{ from: 'f7', to: 'h6' }],
        wrongMoveTip: 'Hop Knight f7 to h6! Both the Knight and Queen b3 check the King at once!',
        reply: { from: 'g8', to: 'h8' },
        replyBanner: 'King cornered on h8! Now for the legendary Queen Sacrifice!',
      },
      {
        coachPrompt: 'Step 2: Fly your Queen right next to the King on g8! Your Knight guards it!',
        hintNote: 'Move Queen b3 diagonally to g8!',
        expectedMoves: [{ from: 'b3', to: 'g8' }],
        wrongMoveTip: 'Play Qg8! The King can’t take because Knight h6 guards g8—only the Rook can!',
        reply: { from: 'f8', to: 'g8' },
        replyBanner: 'Black’s own Rook just blocked the King’s last escape square! Finish it!',
      },
      {
        coachPrompt: 'Step 3: Leap Knight back to f7 for a legendary Smothered Checkmate!',
        hintNote: 'Move Knight h6 back to f7!',
        expectedMoves: [{ from: 'h6', to: 'f7' }],
        acceptAnyMate: true,
        wrongMoveTip: 'Jump Knight h6 to f7! The King is completely smothered by his own pieces!',
      },
    ],
  },
  {
    id: 'better-14-greekgift',
    number: 14,
    tier: 'better',
    title: 'Greek Gift Sacrifice!',
    tagline: 'Smash the castled King’s wall with Bxh7+!',
    wordTerm: 'Sacrifice',
    wordMeaning: 'Giving up a valuable piece on purpose to crack open the enemy King’s shield and start an unstoppable attack!',
    fen: '2r2rk1/pbqn1ppp/1p2p3/8/3P4/3BPN2/PP3PPP/R2Q1RK1 w - - 0 1',
    playerColor: 'w',
    rewardText: 'When a castled King has no Knight on f6, Bxh7+ cracks the castle wide open!',
    steps: [
      {
        coachPrompt: 'Step 1: Be fearless! Sacrifice your Bishop on h7 (Bxh7+) to drag the King out!',
        hintNote: 'Move Bishop d3 to capture h7!',
        expectedMoves: [{ from: 'd3', to: 'h7' }],
        wrongMoveTip: 'Sacrifice your Bishop! Capture h7 from d3 with Check!',
        reply: { from: 'g8', to: 'h7' },
        replyBanner: 'The King took the bait! Now leap your Knight in with Check!',
      },
      {
        coachPrompt: 'Step 2: Jump your Knight to g5 with Check (Ng5+)!',
        hintNote: 'Move Knight f3 to g5!',
        expectedMoves: [{ from: 'f3', to: 'g5' }],
        wrongMoveTip: 'Send Knight f3 to g5 for Check!',
        reply: { from: 'h7', to: 'g8' },
        replyBanner: 'Now bring the Queen down the h-file for an unstoppable attack!',
      },
      {
        coachPrompt: 'Step 3: Swing your Queen out to h5, teaming up with your Knight to threaten Mate!',
        hintNote: 'Move Queen d1 diagonally to h5!',
        expectedMoves: [{ from: 'd1', to: 'h5' }],
        wrongMoveTip: 'Fly Queen d1 to h5! Black’s castle wall is completely shattered!',
      },
    ],
  },
  {
    id: 'better-15-defender',
    number: 15,
    tier: 'better',
    title: 'Remove the Bodyguard!',
    tagline: 'Knock out the defender, then deliver Checkmate!',
    wordTerm: 'Deflection / Removing Guard',
    wordMeaning: 'Chasing away or capturing the single bodyguard piece protecting a key Checkmate square!',
    fen: '5rk1/pb1q1ppp/4pn2/6B1/8/3Q4/PPB2PPP/6K1 w - - 0 1',
    playerColor: 'w',
    rewardText: 'If one enemy piece is doing all the defending, trade or knock it off the board first!',
    steps: [
      {
        coachPrompt: 'Step 1: Your Queen+Bishop aim at h7, guarded ONLY by Knight f6! Knock out the Knight!',
        hintNote: 'Capture Knight f6 with your Bishop g5!',
        expectedMoves: [{ from: 'g5', to: 'f6' }],
        wrongMoveTip: 'Knock out the Bodyguard! Capture f6 with your Bishop on g5!',
        reply: { from: 'g7', to: 'f6' },
        replyBanner: 'The Bodyguard is gone AND the g7 wall cracked open! Strike h7!',
      },
      {
        coachPrompt: 'Step 2: Zoom your Queen to h7 (backed by Bishop c2!) for Checkmate!',
        hintNote: 'Move Queen d3 to h7!',
        expectedMoves: [{ from: 'd3', to: 'h7' }],
        acceptAnyMate: true,
        wrongMoveTip: 'Slide Queen d3 onto h7 for Checkmate!',
      },
    ],
  },
  {
    id: 'better-16-doublecheck',
    number: 16,
    tier: 'better',
    title: 'Double Check Boom!',
    tagline: 'Two checks at once—not even a Pawn can capture!',
    wordTerm: 'Double Check',
    wordMeaning: 'TWO pieces giving Check at the exact same moment! Nobody can block or take both—the King MUST move!',
    fen: '3rk3/5ppp/8/8/4N3/8/8/3QR1K1 w - - 0 1',
    playerColor: 'w',
    rewardText: 'In a Double Check, capturing or blocking ONE attacker is illegal—the King MUST run!',
    steps: [
      {
        coachPrompt: 'Step 1: Jump Knight to f6! Even though Pawn g7 eyes f6, Double Check makes taking it illegal!',
        hintNote: 'Jump Knight e4 to f6!',
        expectedMoves: [{ from: 'e4', to: 'f6' }],
        wrongMoveTip: 'Play Nf6+! Both Knight f6 and Rook e1 check the King at the exact same time!',
        reply: { from: 'e8', to: 'f8' },
        replyBanner: 'The King had to flee—leaving Rook d8 undefended on the back rank!',
      },
      {
        coachPrompt: 'Step 2: Smash through with Queen takes d8 for Checkmate!',
        hintNote: 'Zoom Queen d1 up to d8!',
        expectedMoves: [{ from: 'd1', to: 'd8' }],
        acceptAnyMate: true,
        wrongMoveTip: 'Slide Queen d1 to d8 for Checkmate!',
      },
    ],
  },
  {
    id: 'better-17-zwischenzug',
    number: 17,
    tier: 'better',
    title: 'Sneaky In-Between!',
    tagline: 'Slip in a surprise Check BEFORE capturing!',
    wordTerm: 'Zwischenzug (Tempo)',
    wordMeaning: 'A sneaky "In-Between Move" (like a surprise Check) played BEFORE recapturing to win extra material!',
    fen: '1r4k1/5ppp/8/8/8/7P/1q3PP1/1R2R1K1 w - - 0 1',
    playerColor: 'w',
    rewardText: 'Zwischenzug ("In-Between Move"): don’t recapture on autopilot—check if you have a stronger Check first!',
    steps: [
      {
        coachPrompt: 'Step 1: Black’s Queen took on b2, guarded by Rook b8. Don’t trade yet—fire a surprise Check on e8!',
        hintNote: 'Send Rook e1 straight up to e8!',
        expectedMoves: [{ from: 'e1', to: 'e8' }],
        wrongMoveTip: 'Wait before taking b2! First check the King with Rook e1 to e8!',
        reply: { from: 'b8', to: 'e8' },
        replyBanner: 'Black’s Rook had to abandon the Queen to block Check! Now grab the Queen!',
      },
      {
        coachPrompt: 'Step 2: Capture the unguarded Black Queen on b2 for a huge win!',
        hintNote: 'Capture Queen b2 with your Rook on b1!',
        expectedMoves: [{ from: 'b1', to: 'b2' }],
        wrongMoveTip: 'Now take the Queen on b2 with Rook b1!',
      },
    ],
  },
  {
    id: 'better-18-laddermate',
    number: 18,
    tier: 'better',
    title: 'Pawn Promotion Ladder!',
    tagline: 'Promote your Pawn into a Ladder Checkmate!',
    wordTerm: 'Ladder Mate',
    wordMeaning: 'Two heavy pieces (Queen + Rook or two Rooks) pushing the enemy King row-by-row to the edge!',
    fen: '6k1/R7/1P6/8/8/8/8/4K3 w - - 0 1',
    playerColor: 'w',
    rewardText: 'A Queen + Rook (or two Rooks) push the King edge-by-edge like a Ladder for an easy endgame win!',
    steps: [
      {
        coachPrompt: 'Step 1: Rook a7 traps the Black King on the back edge! March Pawn b6 forward to b7!',
        hintNote: 'Push Pawn b6 to b7!',
        expectedMoves: [{ from: 'b6', to: 'b7' }],
        wrongMoveTip: 'Push your Pawn from b6 to b7, one step from crowning!',
        reply: { from: 'g8', to: 'f8' },
        replyBanner: 'Now promote on b8 to finish the Ladder Checkmate!',
      },
      {
        coachPrompt: 'Step 2: Push Pawn b7 to b8 and crown a Queen (or Rook) for Ladder Checkmate!',
        hintNote: 'Push b7 to b8 and promote to Queen!',
        expectedMoves: [
          { from: 'b7', to: 'b8', promo: 'q' },
          { from: 'b7', to: 'b8', promo: 'r' },
        ],
        acceptAnyMate: true,
        wrongMoveTip: 'March Pawn b7 onto b8 and pick Queen for Checkmate!',
      },
    ],
  },

  // TIER 4: CLASSIC ATTACKS & OPENING TRAPS
  {
    id: 'attack-19-friedliver',
    number: 19,
    tier: 'attacks',
    title: 'Fried Liver Attack!',
    tagline: 'Sacrifice a Knight on f7 to hunt the King!',
    wordTerm: 'Fried Liver Attack',
    wordMeaning: 'A bold opening attack smashing f7 with your Knight (Nxf7!), pulling the enemy King straight into danger!',
    fen: 'r1bqkb1r/ppp2ppp/2n5/3np1N1/2B5/8/PPPP1PPP/RNBQK2R w KQkq - 0 1',
    playerColor: 'w',
    rewardText: 'In the Fried Liver Attack, Nxf7 forks Queen & Rook—if the King captures, Qf3+ pins and wins!',
    steps: [
      {
        coachPrompt: 'Step 1: Strike f7 with your Knight (Nxf7!), forking BOTH Queen d8 and Rook h8!',
        hintNote: 'Jump Knight g5 onto f7!',
        expectedMoves: [{ from: 'g5', to: 'f7' }],
        wrongMoveTip: 'Be bold! Jump Knight g5 onto f7—your Bishop on c4 can’t be touched yet!',
        reply: { from: 'e8', to: 'f7' },
        replyBanner: 'The King grabbed the Knight and walked right out into the open!',
      },
      {
        coachPrompt: 'Step 2: Bring your Queen out to f3 with Check, teaming up with Bishop c4 on Knight d5!',
        hintNote: 'Move Queen d1 out to f3!',
        expectedMoves: [{ from: 'd1', to: 'f3' }],
        wrongMoveTip: 'Fly Queen d1 to f3 to Check King f7 and attack Knight d5 twice!',
      },
    ],
  },
  {
    id: 'attack-20-center',
    number: 20,
    tier: 'attacks',
    title: 'Center Strike Opening!',
    tagline: 'Develop fast & smash the middle of the board!',
    wordTerm: 'Development & Center',
    wordMeaning: 'Bringing Knights & Bishops into the game early so they control the middle 4 squares (d4, d5, e4, e5)!',
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 1',
    playerColor: 'w',
    rewardText: 'Great attackers bring out Knights & Bishops quickly and fight for the center squares!',
    steps: [
      {
        coachPrompt: 'Step 1: Develop your Bishop to c4 (Italian Game), aiming toward Black’s weak f7 square!',
        hintNote: 'Slide Bishop f1 diagonally out to c4!',
        expectedMoves: [{ from: 'f1', to: 'c4' }],
        wrongMoveTip: 'Move Bishop f1 out to c4—putting pressure on the center and f7!',
        reply: { from: 'f8', to: 'c5' },
        replyBanner: 'Both Bishops are active! Now strike the center with a Pawn!',
      },
      {
        coachPrompt: 'Step 2: Push Pawn d2 two squares up to d4 to attack the center!',
        hintNote: 'Push Pawn d2 to d4!',
        expectedMoves: [{ from: 'd2', to: 'd4' }],
        wrongMoveTip: 'Push Pawn d2 forward to d4 to challenge e5 and open lines for your pieces!',
      },
    ],
  },
  {
    id: 'attack-21-battery',
    number: 21,
    tier: 'attacks',
    title: 'Queen + Bishop Battery!',
    tagline: 'Line up two attackers on one royal target!',
    wordTerm: 'Battery Attack',
    wordMeaning: 'Stacking two long-range pieces (like Queen + Bishop, or two Rooks) aiming together at the exact same square!',
    fen: '3r1rk1/ppp2ppp/2n5/3p4/3P4/2PB4/PP3PPP/R2QR1K1 w - - 0 1',
    playerColor: 'w',
    rewardText: 'When your Queen and Bishop form a Battery on h7, the King has nowhere to hide!',
    steps: [
      {
        coachPrompt: 'Step 1: Your Bishop aims at h7—bring your Queen up to h5 to build a Royal Battery!',
        hintNote: 'Move Queen d1 diagonally up to h5!',
        expectedMoves: [{ from: 'd1', to: 'h5' }],
        wrongMoveTip: 'Swing Queen d1 to h5 to team up with Bishop d3 against h7!',
        reply: { from: 'a7', to: 'a6' },
        replyBanner: 'Black missed the Battery! Smash through h7 for Checkmate!',
      },
      {
        coachPrompt: 'Step 2: Capture on h7 with your Queen (guarded by Bishop d3!) for Checkmate!',
        hintNote: 'Move Queen h5 onto h7!',
        expectedMoves: [{ from: 'h5', to: 'h7' }],
        acceptAnyMate: true,
        wrongMoveTip: 'Take h7 with Queen h5—your Bishop d3 protects her for Checkmate!',
      },
    ],
  },
  {
    id: 'attack-22-outpost',
    number: 22,
    tier: 'attacks',
    title: 'Knight Outpost Attack!',
    tagline: 'Park a Knight on a protected center square!',
    wordTerm: 'Outpost',
    wordMeaning: 'A super-safe forward square guarded by your own Pawn where no enemy Pawn can ever chase your piece away!',
    fen: '3r2k1/r5pp/2p5/3p1p2/3P4/3BPN2/PP3PPP/3R2K1 w - - 0 1',
    playerColor: 'w',
    rewardText: 'Planting a Knight on a Pawn-protected Outpost near the enemy camp creates winning Forks!',
    steps: [
      {
        coachPrompt: 'Step 1: Hop your Knight onto e5 (guarded by Pawn d4) so no Pawn can kick it out!',
        hintNote: 'Jump Knight f3 onto the Outpost square e5!',
        expectedMoves: [{ from: 'f3', to: 'e5' }],
        wrongMoveTip: 'Jump Knight f3 to e5—right in the middle of the board!',
        reply: { from: 'h7', to: 'h6' },
        replyBanner: 'Awesome Outpost! Now use it as a springboard for a Rook Fork!',
      },
      {
        coachPrompt: 'Step 2: Leap from your Outpost onto c6, forking BOTH Black Rooks (d8 & a7)!',
        hintNote: 'Jump Knight e5 onto c6!',
        expectedMoves: [{ from: 'e5', to: 'c6' }],
        wrongMoveTip: 'Capture c6 from e5 to fork Rook d8 and Rook a7 at once!',
      },
    ],
  },
  {
    id: 'attack-23-doublerooks',
    number: 23,
    tier: 'attacks',
    title: 'Double Rook Roller!',
    tagline: 'Stack two Rooks on an open file to break through!',
    wordTerm: 'Open File',
    wordMeaning: 'A column with zero Pawns blocking it—the fastest expressway for your Rooks to invade!',
    fen: '3r2k1/5ppp/8/8/8/8/1R3PPP/3R2K1 w - - 0 1',
    playerColor: 'w',
    rewardText: 'Two Rooks stacked on one open file double your attacking power—and protect each other!',
    steps: [
      {
        coachPrompt: 'Step 1: The d-file is wide open! Slide Rook b2 to d2 to stack BOTH Rooks on file d!',
        hintNote: 'Move Rook b2 right to d2!',
        expectedMoves: [{ from: 'b2', to: 'd2' }],
        wrongMoveTip: 'Line up both Rooks! Slide Rook b2 onto d2 behind Rook d8!',
        reply: { from: 'g7', to: 'g6' },
        replyBanner: 'Two Rooks vs one! Blast straight through to d8!',
      },
      {
        coachPrompt: 'Step 2: Smash through on d8 with Check—your bottom Rook backs you up!',
        hintNote: 'Capture Rook d8 with Rook d2!',
        expectedMoves: [{ from: 'd2', to: 'd8' }],
        wrongMoveTip: 'Zoom Rook d2 to d8 to capture with Check!',
      },
    ],
  },
  {
    id: 'attack-24-enpassant',
    number: 24,
    tier: 'attacks',
    title: 'Secret En Passant!',
    tagline: 'Catch a sneaky Pawn that tried to zoom past!',
    wordTerm: 'En Passant',
    wordMeaning: 'French for "in passing": if an enemy Pawn jumps 2 squares right past your Pawn, you can capture behind it on that turn!',
    fen: '6k1/5ppp/8/3pP3/8/8/8/4K3 w - d6 0 1',
    playerColor: 'w',
    rewardText: 'En Passant can ONLY be played on the very turn the enemy Pawn jumps past you—don’t miss it!',
    steps: [
      {
        coachPrompt: 'Step 1: Black’s d-Pawn just jumped 2 squares onto d5! Capture En Passant by moving e5 to d6!',
        hintNote: 'Move your Pawn from e5 diagonally up-left onto the empty d6 square!',
        expectedMoves: [{ from: 'e5', to: 'd6' }],
        wrongMoveTip: 'Tap Pawn e5 and step diagonally onto d6—watch the d5 Pawn vanish!',
        reply: { from: 'g8', to: 'f8' },
        replyBanner: 'Ninja capture! Now keep pushing your Passed Pawn!',
      },
      {
        coachPrompt: 'Step 2: Advance your Passed Pawn from d6 up to d7 toward a brand-new Queen!',
        hintNote: 'Push Pawn d6 forward to d7!',
        expectedMoves: [{ from: 'd6', to: 'd7' }],
        wrongMoveTip: 'March forward from d6 to d7!',
      },
    ],
  },
];

// ---------- Common Chess Words Glossary & Progression Ranks ----------

export const CHESS_WORDS: ChessWordEntry[] = [
  {
    term: 'Check',
    category: 'Attack',
    meaning: 'Saying "Watch out!" when an enemy King is directly attacked—it MUST escape immediately.',
    example: 'Rescue a King in Check by Stepping away, Blocking, or Capturing the attacker!',
  },
  {
    term: 'Checkmate',
    category: 'Attack',
    meaning: 'The King is in Check with zero legal moves left—you win the game immediately!',
    example: 'Look for Queen + helper Batteries or Back-Rank traps to deliver Checkmate.',
  },
  {
    term: 'Stalemate',
    category: 'Special Rule',
    meaning: 'It’s someone’s turn with ZERO legal moves, yet their King is NOT in Check—the game ends in a tie!',
    example: 'When winning big, make sure every move either gives Check or leaves the King a square!',
  },
  {
    term: 'Fork',
    category: 'Trick',
    meaning: 'One piece attacking TWO enemy pieces at the exact same time so one gets won for free.',
    example: 'Knights are the ultimate Fork masters—especially checking King + Queen at once!',
  },
  {
    term: 'Pin',
    category: 'Trick',
    meaning: 'Freezing an enemy piece because moving it would expose the King (or Queen) behind it.',
    example: 'Aim Bishops or Rooks down long lines to Pin pieces to the enemy King!',
  },
  {
    term: 'Skewer',
    category: 'Trick',
    meaning: 'A reverse Pin! Attack a big piece in front, forcing it to run so you win the piece behind it.',
    example: 'Checking a King with a Rook when the Queen is standing behind him!',
  },
  {
    term: 'Discovered Attack',
    category: 'Trick',
    meaning: 'Moving a blocking piece out of the way to unleash a hidden laser attack from behind!',
    example: 'Move your Knight with a threat while uncovering your Rook’s Check!',
  },
  {
    term: 'Battery',
    category: 'Attack',
    meaning: 'Lining up two pieces on the same diagonal or file (like Queen + Bishop) to double your power.',
    example: 'Queen in front + Bishop behind aiming at h7 is one of chess’s deadliest Attacks!',
  },
  {
    term: 'Sacrifice',
    category: 'Attack',
    meaning: 'Giving away a piece on purpose to break open the King’s castle wall for Checkmate.',
    example: 'The Greek Gift (Bxh7+) and Smothered Mate Queen sacrifice!',
  },
  {
    term: 'Outpost',
    category: 'Strategy',
    meaning: 'A forward square guarded by your own Pawn where enemy Pawns can never kick your Knight away.',
    example: 'Parking a Knight on e5 supported by a d4 Pawn dominates the whole board!',
  },
  {
    term: 'Zwischenzug',
    category: 'Trick',
    meaning: 'An "In-Between" surprise move (usually Check) played BEFORE recapturing a piece.',
    example: 'Wait before trading—always check if a sneaky Check wins even more!',
  },
  {
    term: 'Castling (O-O)',
    category: 'Special Rule',
    meaning: 'King slides 2 squares toward a Rook and the Rook hops over—your best defense + Rook activation!',
    example: 'Clear your Knight and Bishop out early so you can Castle safely!',
  },
  {
    term: 'Promotion',
    category: 'Special Rule',
    meaning: 'A Pawn reaching the far end (8th row) transforms into a super Queen, Rook, Bishop, or Knight!',
    example: 'In endgames, push your Passed Pawns like future Queens!',
  },
  {
    term: 'En Passant',
    category: 'Special Rule',
    meaning: 'Capturing an enemy Pawn diagonally "in passing" right after it sprints 2 squares past yours.',
    example: 'Must be played immediately on the very next move!',
  },
];

export const PROGRESSION_RANKS: ProgressionRank[] = [
  { title: 'Chess Sprout', minCount: 0, badgeColor: 'text-emerald-300 border-emerald-400/40' },
  { title: 'Curious Pawn', minCount: 3, badgeColor: 'text-sky-300 border-sky-400/40' },
  { title: 'Brave Knight', minCount: 8, badgeColor: 'text-cyan-300 border-cyan-400/45' },
  { title: 'Royal Tactician', minCount: 14, badgeColor: 'text-amber-300 border-amber-400/50' },
  { title: 'Attack Superstar', minCount: 20, badgeColor: 'text-rose-300 border-rose-400/55' },
  { title: 'Grandmaster Star', minCount: 24, badgeColor: 'text-yellow-300 border-yellow-300/80' },
];

export function getProgressionRank(completedCount: number): ProgressionRank {
  let current = PROGRESSION_RANKS[0];
  for (const r of PROGRESSION_RANKS) {
    if (completedCount >= r.minCount) current = r;
  }
  return current;
}

// ---------- Local Mastery & Style Persistence ----------

export function loadCompletedLessonIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveCompletedLessonId(id: string): string[] {
  const current = loadCompletedLessonIds();
  if (!current.includes(id)) {
    const next = [...current, id];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
    return next;
  }
  return current;
}

export function loadSavedChessStyle(): ChessStyleId {
  try {
    const raw = localStorage.getItem(STYLE_STORAGE_KEY);
    if (
      raw === 'indian-royal' ||
      raw === 'crystal-palace' ||
      raw === 'neon-cyber' ||
      raw === 'grandmaster-gold'
    ) {
      return raw;
    }
  } catch {
    // Ignore storage issues
  }
  return 'indian-royal';
}

export function saveChessStyle(style: ChessStyleId): void {
  try {
    localStorage.setItem(STYLE_STORAGE_KEY, style);
  } catch {
    // Ignore storage issues
  }
}
