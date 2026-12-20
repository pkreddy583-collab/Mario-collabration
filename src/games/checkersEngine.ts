export type CheckersColor = 'w' | 'b'; // 'w' = bottom player (Pearl Ivory / Saffron), 'b' = top player (Peacock Sapphire / Ruby)
export type CheckersStyleId = 'indian-royal' | 'crystal-palace' | 'emerald-jade' | 'grandmaster-gold';
export type CheckersDifficulty = 'easy' | 'medium' | 'hard';
export type CheckersLessonTier = 'basics' | 'jumps' | 'tricks';

export interface CheckersPiece {
  id: number;
  color: CheckersColor;
  king: boolean;
}

export interface Square {
  r: number;
  c: number;
}

export interface CheckersMove {
  from: Square;
  to: Square;
  /** Full path of squares visited (for multi-jump chains, length >= 2) */
  path: Square[];
  /** Captured piece coordinates along the jump(s) */
  captures: Square[];
  promotes: boolean;
}

export interface CheckersState {
  board: (CheckersPiece | null)[][];
  turn: CheckersColor;
}

export interface CheckersLessonStep {
  coachPrompt: string;
  wrongMoveTip: string;
  hintNote: string;
  expectedFrom: string;
  expectedTo: string;
  reply?: { from: string; to: string; banner?: string };
}

export interface CheckersLesson {
  id: string;
  tier: CheckersLessonTier;
  title: string;
  subtitle: string;
  playerColor: CheckersColor;
  wordTerm: string;
  wordMeaning: string;
  rewardText: string;
  setup: { sq: string; color: CheckersColor; king?: boolean }[];
  steps: CheckersLessonStep[];
}

export interface CheckersWordEntry {
  term: string;
  category: 'Rules' | 'Jumps' | 'Tricks';
  meaning: string;
  example: string;
}

const STORAGE_COMPLETED_KEY = 'checkers_academy_completed_v1';
const STORAGE_STYLE_KEY = 'checkers_academy_style_v1';

let nextCheckerPieceId = 1;

export function resetCheckersIdCounter(): void {
  nextCheckerPieceId = 1;
}

export function sqName(r: number, c: number): string {
  return `${String.fromCharCode(97 + c)}${8 - r}`;
}

export function parseSq(name: string): Square {
  const c = name.charCodeAt(0) - 97;
  const r = 8 - Number(name[1]);
  return { r, c };
}

export function sameSq(a: Square, b: Square): boolean {
  return a.r === b.r && a.c === b.c;
}

export function isDarkSquare(r: number, c: number): boolean {
  return (r + c) % 2 === 1;
}

export function createInitialCheckersState(): CheckersState {
  resetCheckersIdCounter();
  const board: (CheckersPiece | null)[][] = Array.from({ length: 8 }, () =>
    Array.from({ length: 8 }, () => null)
  );
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (!isDarkSquare(r, c)) continue;
      if (r <= 2) {
        board[r][c] = { id: nextCheckerPieceId++, color: 'b', king: false };
      } else if (r >= 5) {
        board[r][c] = { id: nextCheckerPieceId++, color: 'w', king: false };
      }
    }
  }
  return { board, turn: 'w' };
}

export function createStateFromSetup(
  setup: { sq: string; color: CheckersColor; king?: boolean }[],
  turn: CheckersColor = 'w'
): CheckersState {
  resetCheckersIdCounter();
  const board: (CheckersPiece | null)[][] = Array.from({ length: 8 }, () =>
    Array.from({ length: 8 }, () => null)
  );
  for (const item of setup) {
    const { r, c } = parseSq(item.sq);
    board[r][c] = { id: nextCheckerPieceId++, color: item.color, king: Boolean(item.king) };
  }
  return { board, turn };
}

function cloneBoard(board: (CheckersPiece | null)[][]): (CheckersPiece | null)[][] {
  return board.map((row) => row.map((p) => (p ? { ...p } : null)));
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function getMoveDirs(piece: CheckersPiece): [number, number][] {
  if (piece.king) {
    return [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ];
  }
  return piece.color === 'w'
    ? [
        [-1, -1],
        [-1, 1],
      ]
    : [
        [1, -1],
        [1, 1],
      ];
}

/**
 * Generates single-hop capture moves starting from `(r, c)` on `board`,
 * excluding any already-captured coordinates in `alreadyCaptured`.
 */
export function getSingleCapturesFrom(
  board: (CheckersPiece | null)[][],
  r: number,
  c: number,
  piece: CheckersPiece,
  alreadyCaptured: Square[] = []
): CheckersMove[] {
  const res: CheckersMove[] = [];
  const dirs = getMoveDirs(piece);
  for (const [dr, dc] of dirs) {
    const mr = r + dr;
    const mc = c + dc;
    const lr = r + dr * 2;
    const lc = c + dc * 2;
    if (!inBounds(lr, lc)) continue;
    const mid = board[mr][mc];
    if (!mid || mid.color === piece.color) continue;
    if (alreadyCaptured.some((s) => s.r === mr && s.c === mc)) continue;
    if (board[lr][lc] !== null) continue;

    const promotes = !piece.king && ((piece.color === 'w' && lr === 0) || (piece.color === 'b' && lr === 7));
    res.push({
      from: { r, c },
      to: { r: lr, c: lc },
      path: [{ r, c }, { r: lr, c: lc }],
      captures: [{ r: mr, c: mc }],
      promotes,
    });
  }
  return res;
}

/**
 * Expands full multi-jump capture trees from `(r, c)` for AI evaluation and Bot moves.
 */
function getFullCaptureChains(
  board: (CheckersPiece | null)[][],
  r: number,
  c: number,
  piece: CheckersPiece,
  origin: Square,
  path: Square[],
  captures: Square[]
): CheckersMove[] {
  const hops = getSingleCapturesFrom(board, r, c, piece, captures);
  if (hops.length === 0) {
    if (captures.length === 0) return [];
    const last = path[path.length - 1];
    const promotes = !piece.king && ((piece.color === 'w' && last.r === 0) || (piece.color === 'b' && last.r === 7));
    return [{ from: origin, to: last, path, captures, promotes }];
  }

  const out: CheckersMove[] = [];
  for (const hop of hops) {
    const nextPath = [...path, hop.to];
    const nextCaptures = [...captures, hop.captures[0]];
    const nextBoard = cloneBoard(board);
    nextBoard[r][c] = null;
    nextBoard[hop.captures[0].r][hop.captures[0].c] = null;
    const promotedNow =
      !piece.king && ((piece.color === 'w' && hop.to.r === 0) || (piece.color === 'b' && hop.to.r === 7));

    // Standard American Checkers: reaching King row crowns immediately and ends the jump turn
    if (promotedNow) {
      out.push({
        from: origin,
        to: hop.to,
        path: nextPath,
        captures: nextCaptures,
        promotes: true,
      });
    } else {
      nextBoard[hop.to.r][hop.to.c] = { ...piece };
      out.push(
        ...getFullCaptureChains(
          nextBoard,
          hop.to.r,
          hop.to.c,
          piece,
          origin,
          nextPath,
          nextCaptures
        )
      );
    }
  }
  return out;
}

export function getAllSimpleMoves(state: CheckersState): CheckersMove[] {
  const moves: CheckersMove[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p || p.color !== state.turn) continue;
      for (const [dr, dc] of getMoveDirs(p)) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc) || state.board[nr][nc] !== null) continue;
        const promotes = !p.king && ((p.color === 'w' && nr === 0) || (p.color === 'b' && nr === 7));
        moves.push({
          from: { r, c },
          to: { r: nr, c: nc },
          path: [{ r, c }, { r: nr, c: nc }],
          captures: [],
          promotes,
        });
      }
    }
  }
  return moves;
}

/**
 * Returns full multi-jump legal moves (enforcing mandatory capture if any capture exists).
 */
export function getAllLegalFullMoves(state: CheckersState): CheckersMove[] {
  const captures: CheckersMove[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p || p.color !== state.turn) continue;
      captures.push(...getFullCaptureChains(state.board, r, c, p, { r, c }, [{ r, c }], []));
    }
  }
  if (captures.length > 0) return captures;
  return getAllSimpleMoves(state);
}

/**
 * Returns single-step UI moves from `(r, c)` (allowing interactive hop-by-hop multi-jumps!).
 */
export function getStepMovesForPiece(
  state: CheckersState,
  r: number,
  c: number,
  chainLockedSquare: Square | null
): { moves: CheckersMove[]; mustJumpAny: boolean } {
  const piece = state.board[r][c];
  if (!piece || piece.color !== state.turn) return { moves: [], mustJumpAny: false };

  if (chainLockedSquare) {
    if (!sameSq(chainLockedSquare, { r, c })) {
      return { moves: [], mustJumpAny: true };
    }
    return {
      moves: getSingleCapturesFrom(state.board, r, c, piece),
      mustJumpAny: true,
    };
  }

  // Check if ANY piece of current side has a capture (mandatory capture rule)
  let anyCapture = false;
  for (let rr = 0; rr < 8 && !anyCapture; rr++) {
    for (let cc = 0; cc < 8; cc++) {
      const p = state.board[rr][cc];
      if (p && p.color === state.turn && getSingleCapturesFrom(state.board, rr, cc, p).length > 0) {
        anyCapture = true;
        break;
      }
    }
  }

  if (anyCapture) {
    return {
      moves: getSingleCapturesFrom(state.board, r, c, piece),
      mustJumpAny: true,
    };
  }

  const simple: CheckersMove[] = [];
  for (const [dr, dc] of getMoveDirs(piece)) {
    const nr = r + dr;
    const nc = c + dc;
    if (!inBounds(nr, nc) || state.board[nr][nc] !== null) continue;
    const promotes =
      !piece.king && ((piece.color === 'w' && nr === 0) || (piece.color === 'b' && nr === 7));
    simple.push({
      from: { r, c },
      to: { r: nr, c: nc },
      path: [{ r, c }, { r: nr, c: nc }],
      captures: [],
      promotes,
    });
  }
  return { moves: simple, mustJumpAny: false };
}

export function hasAnyCaptureForSide(state: CheckersState): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (p && p.color === state.turn && getSingleCapturesFrom(state.board, r, c, p).length > 0) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Applies a single-hop OR full-chain move. Returns `{ nextState, canContinueJump }`.
 */
export function applyCheckersStep(
  state: CheckersState,
  move: CheckersMove
): { nextState: CheckersState; canContinueJump: boolean; crowned: boolean } {
  const board = cloneBoard(state.board);
  const piece = board[move.from.r][move.from.c];
  if (!piece) {
    return { nextState: state, canContinueJump: false, crowned: false };
  }

  board[move.from.r][move.from.c] = null;
  for (const cap of move.captures) {
    board[cap.r][cap.c] = null;
  }

  const reachedKingRow =
    (piece.color === 'w' && move.to.r === 0) || (piece.color === 'b' && move.to.r === 7);
  const crowned = !piece.king && reachedKingRow;
  const movedPiece: CheckersPiece = {
    ...piece,
    king: piece.king || reachedKingRow,
  };
  board[move.to.r][move.to.c] = movedPiece;

  const canContinueJump =
    move.captures.length > 0 &&
    !crowned &&
    getSingleCapturesFrom(board, move.to.r, move.to.c, movedPiece).length > 0;

  return {
    nextState: {
      board,
      turn: canContinueJump ? state.turn : state.turn === 'w' ? 'b' : 'w',
    },
    canContinueJump,
    crowned,
  };
}

export function applyFullMove(state: CheckersState, move: CheckersMove): CheckersState {
  const board = cloneBoard(state.board);
  const piece = board[move.from.r][move.from.c];
  if (!piece) return state;
  board[move.from.r][move.from.c] = null;
  for (const cap of move.captures) {
    board[cap.r][cap.c] = null;
  }
  const reachedKingRow =
    (piece.color === 'w' && move.to.r === 0) || (piece.color === 'b' && move.to.r === 7);
  board[move.to.r][move.to.c] = {
    ...piece,
    king: piece.king || reachedKingRow,
  };
  return {
    board,
    turn: state.turn === 'w' ? 'b' : 'w',
  };
}

export function countPieces(board: (CheckersPiece | null)[][]): {
  wMen: number;
  wKings: number;
  bMen: number;
  bKings: number;
} {
  let wMen = 0;
  let wKings = 0;
  let bMen = 0;
  let bKings = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      if (p.color === 'w') {
        if (p.king) wKings++;
        else wMen++;
      } else {
        if (p.king) bKings++;
        else bMen++;
      }
    }
  }
  return { wMen, wKings, bMen, bKings };
}

export function getCheckersWinner(state: CheckersState): CheckersColor | null {
  const counts = countPieces(state.board);
  if (counts.wMen + counts.wKings === 0) return 'b';
  if (counts.bMen + counts.bKings === 0) return 'w';
  if (getAllLegalFullMoves(state).length === 0) {
    return state.turn === 'w' ? 'b' : 'w';
  }
  return null;
}

// ---------- Checkers AI Bot (Alpha-Beta Minimax) ----------

function evaluateBoard(board: (CheckersPiece | null)[][], perspective: CheckersColor): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const baseVal = p.king ? 330 : 120;
      const advancement = p.king
        ? 0
        : p.color === 'w'
        ? (7 - r) * 8
        : r * 8;
      const centerBonus = c >= 2 && c <= 5 && r >= 2 && r <= 5 ? 14 : 0;
      const backRankBonus =
        !p.king && ((p.color === 'w' && r === 7) || (p.color === 'b' && r === 0)) ? 16 : 0;
      const total = baseVal + advancement + centerBonus + backRankBonus;
      score += p.color === perspective ? total : -total;
    }
  }
  return score;
}

function minimaxCheckers(
  state: CheckersState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  botColor: CheckersColor
): number {
  const winner = getCheckersWinner(state);
  if (winner) {
    return winner === botColor ? 10000 + depth * 20 : -10000 - depth * 20;
  }
  if (depth <= 0) {
    return evaluateBoard(state.board, botColor);
  }

  const moves = getAllLegalFullMoves(state);
  if (maximizing) {
    let best = -Infinity;
    for (const mv of moves) {
      const val = minimaxCheckers(applyFullMove(state, mv), depth - 1, alpha, beta, false, botColor);
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const mv of moves) {
      const val = minimaxCheckers(applyFullMove(state, mv), depth - 1, alpha, beta, true, botColor);
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function chooseCheckersBotMove(
  state: CheckersState,
  difficulty: CheckersDifficulty
): CheckersMove | null {
  const moves = getAllLegalFullMoves(state);
  if (moves.length === 0) return null;

  if (difficulty === 'easy') {
    // Prefer jumps, otherwise pick among reasonable random moves
    const captures = moves.filter((m) => m.captures.length > 0);
    const pool = captures.length > 0 ? captures : moves;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const depth = difficulty === 'hard' ? 5 : 2;
  const botColor = state.turn;
  let bestMove = moves[0];
  let bestScore = -Infinity;

  for (const mv of moves) {
    const score =
      minimaxCheckers(applyFullMove(state, mv), depth - 1, -Infinity, Infinity, false, botColor) +
      (Math.random() - 0.5) * 4;
    if (score > bestScore) {
      bestScore = score;
      bestMove = mv;
    }
  }
  return bestMove;
}

export function findCheckersHintMove(
  state: CheckersState,
  lockedSq: Square | null
): CheckersMove | null {
  if (lockedSq) {
    const piece = state.board[lockedSq.r][lockedSq.c];
    if (!piece) return null;
    const hops = getSingleCapturesFrom(state.board, lockedSq.r, lockedSq.c, piece);
    return hops[0] ?? null;
  }
  const full = chooseCheckersBotMove(state, 'medium');
  if (!full) return null;
  // Return just the first hop of a multi-jump so the UI highlights the immediate jump cleanly
  if (full.path.length > 2) {
    return {
      from: full.from,
      to: full.path[1],
      path: [full.from, full.path[1]],
      captures: full.captures.slice(0, 1),
      promotes: false,
    };
  }
  return full;
}

// ---------- Kid-Friendly Checkers Academy: 12 Lessons + 10 Checkers Words ----------

export const CHECKERS_WORDS: CheckersWordEntry[] = [
  {
    term: 'Diagonal Slide',
    category: 'Rules',
    meaning: 'Regular checkers move only 1 dark square diagonally forward—never straight or sideways!',
    example: 'Slide forward from c3 to d4 to claim the middle of the board!',
  },
  {
    term: 'Forced Jump',
    category: 'Jumps',
    meaning: 'Whenever an enemy checker is right next to yours with an empty square behind it, you MUST jump over and capture it!',
    example: 'Spot the glowing red capture ring—checkers rules require taking jumps first!',
  },
  {
    term: 'Double Jump',
    category: 'Jumps',
    meaning: 'After capturing one checker, if you immediately land next to another jumpable enemy, keep hopping in the exact same turn!',
    example: 'Chain two hops together to win 2 pieces with a single move!',
  },
  {
    term: 'Triple Jump',
    category: 'Jumps',
    meaning: 'An epic 3-capture combo across the board in one turn when enemy pieces leave gaps behind them.',
    example: 'Set up zig-zag traps so your opponent steps into a Triple Jump!',
  },
  {
    term: 'King Row',
    category: 'Rules',
    meaning: 'The very far row on the opponent’s side (row 8 for Ivory, row 1 for Sapphire).',
    example: 'Reach the King Row to earn your glowing Golden Maharaja Crown!',
  },
  {
    term: 'Crowning (King)',
    category: 'Rules',
    meaning: 'A crowned King wears a second golden ring and can move & jump both FORWARD and BACKWARD!',
    example: 'Kings are the superheroes of Checkers—protect them and hunt down stragglers!',
  },
  {
    term: 'Back Rank Guard',
    category: 'Tricks',
    meaning: 'Keeping your home-row checkers parked at the back stops your opponent from making easy Kings!',
    example: 'Wait before moving your corner home pieces—keep the wall closed!',
  },
  {
    term: 'Pitch (Sacrifice)',
    category: 'Tricks',
    meaning: 'Offering 1 checker on purpose to force your opponent into a jump that opens up a Double Jump for you!',
    example: '2-for-1 Shot: give 1 checker to win 2 back immediately!',
  },
  {
    term: 'Bridge Trap',
    category: 'Tricks',
    meaning: 'Keeping two back-row guards spaced apart creates a bridge that can ambush invading checkers.',
    example: 'Lure them forward, then spring the Bridge double-capture!',
  },
  {
    term: 'Center Control',
    category: 'Tricks',
    meaning: 'Controlling the center squares (d4, e5, c5, f4) gives your checkers more safe paths and protects teammates.',
    example: 'Move toward the middle early instead of sticking only to the edges!',
  },
];

export const CHECKERS_LESSONS: CheckersLesson[] = [
  {
    id: 'ck-1-slide',
    tier: 'basics',
    title: 'First Diagonal Step',
    subtitle: 'Move your Ivory checker forward onto a dark square',
    playerColor: 'w',
    wordTerm: 'Diagonal Slide',
    wordMeaning: 'Checkers live and move only on the dark emerald squares!',
    rewardText: 'Awesome start! Always look toward the center dark squares.',
    setup: [
      { sq: 'c3', color: 'w' },
      { sq: 'f6', color: 'b' },
    ],
    steps: [
      {
        coachPrompt: 'Tap your Pearl checker on c3, then slide it forward-right to d4 to take the center!',
        wrongMoveTip: 'Try moving c3 diagonally up-right to d4!',
        hintNote: 'Tap c3, then tap the bright emerald dot at d4.',
        expectedFrom: 'c3',
        expectedTo: 'd4',
      },
    ],
  },
  {
    id: 'ck-2-jump',
    tier: 'basics',
    title: 'Your First Capture Jump',
    subtitle: 'Hop over an enemy checker to capture it',
    playerColor: 'w',
    wordTerm: 'Forced Jump',
    wordMeaning: 'Jump diagonally over an adjacent enemy into the empty square behind it!',
    rewardText: 'Pow! You captured your first checker!',
    setup: [
      { sq: 'c3', color: 'w' },
      { sq: 'd4', color: 'b' },
    ],
    steps: [
      {
        coachPrompt: 'An enemy checker landed on d4 with an open space on e5! Jump from c3 to e5 to capture it!',
        wrongMoveTip: 'Tap c3, then tap the capture ring at e5!',
        hintNote: 'Jump diagonally over d4 right onto e5!',
        expectedFrom: 'c3',
        expectedTo: 'e5',
      },
    ],
  },
  {
    id: 'ck-3-king',
    tier: 'basics',
    title: 'Reach the King Row!',
    subtitle: 'Earn a gleaming Golden Maharaja Crown',
    playerColor: 'w',
    wordTerm: 'Crowning (King)',
    wordMeaning: 'Step onto the top row to become a King that moves forward AND backward!',
    rewardText: 'Long live the Royal King! Now you can retreat or ambush from behind!',
    setup: [
      { sq: 'e7', color: 'w' },
      { sq: 'a5', color: 'b' },
    ],
    steps: [
      {
        coachPrompt: 'Your checker at e7 is one step from glory! Step onto d8 or f8 to be Crowned King!',
        wrongMoveTip: 'Move e7 up onto the top row (f8 or d8)!',
        hintNote: 'Tap e7 and step forward onto f8!',
        expectedFrom: 'e7',
        expectedTo: 'f8',
      },
    ],
  },
  {
    id: 'ck-4-king-back',
    tier: 'basics',
    title: 'King’s Backward Jump',
    subtitle: 'Only Kings can leap backward to strike!',
    playerColor: 'w',
    wordTerm: 'Crowning (King)',
    wordMeaning: 'A crowned King can fly backward diagonally over enemies!',
    rewardText: 'Sneaky! That backward jump caught them completely off guard!',
    setup: [
      { sq: 'f6', color: 'w', king: true },
      { sq: 'e5', color: 'b' },
    ],
    steps: [
      {
        coachPrompt: 'Use your Royal King at f6 to jump BACKWARD over the enemy on e5 onto d4!',
        wrongMoveTip: 'Jump backward from f6 over e5 to d4!',
        hintNote: 'Tap your crowned King at f6, then tap d4!',
        expectedFrom: 'f6',
        expectedTo: 'd4',
      },
    ],
  },
  {
    id: 'ck-5-double-jump',
    tier: 'jumps',
    title: 'Double Jump Combo!',
    subtitle: 'Capture 2 checkers in a single sweeping turn',
    playerColor: 'w',
    wordTerm: 'Double Jump',
    wordMeaning: 'Chain two hops together when enemies leave empty landing squares behind them!',
    rewardText: 'BOOM! Two captures in one turn!',
    setup: [
      { sq: 'b2', color: 'w' },
      { sq: 'c3', color: 'b' },
      { sq: 'e5', color: 'b' },
    ],
    steps: [
      {
        coachPrompt: 'Hop 1 of 2: Jump your checker on b2 over c3 onto d4!',
        wrongMoveTip: 'Start the Double Jump by hopping b2 -> d4!',
        hintNote: 'Tap b2 and jump to d4 first!',
        expectedFrom: 'b2',
        expectedTo: 'd4',
      },
      {
        coachPrompt: 'Hop 2 of 2: Keep going! Jump d4 over e5 onto f6!',
        wrongMoveTip: 'Finish the chain by jumping d4 -> f6!',
        hintNote: 'Tap f6 to snatch the second checker!',
        expectedFrom: 'd4',
        expectedTo: 'f6',
      },
    ],
  },
  {
    id: 'ck-6-triple-jump',
    tier: 'jumps',
    title: 'Zig-Zag Triple Jump!',
    subtitle: 'Sweep across the whole board for 3 captures!',
    playerColor: 'w',
    wordTerm: 'Triple Jump',
    wordMeaning: 'Follow zig-zag diagonals across the board in one unstoppable turn!',
    rewardText: 'UNSTOPPABLE! A textbook Triple Jump sweep!',
    setup: [
      { sq: 'a1', color: 'w' },
      { sq: 'b2', color: 'b' },
      { sq: 'd4', color: 'b' },
      { sq: 'd6', color: 'b' },
    ],
    steps: [
      {
        coachPrompt: 'Hop 1: Jump a1 over b2 to c3!',
        wrongMoveTip: 'Jump a1 -> c3!',
        hintNote: 'Tap a1, then c3.',
        expectedFrom: 'a1',
        expectedTo: 'c3',
      },
      {
        coachPrompt: 'Hop 2: Keep hopping! Jump c3 over d4 to e5!',
        wrongMoveTip: 'Jump c3 -> e5!',
        hintNote: 'Tap e5 to continue your chain!',
        expectedFrom: 'c3',
        expectedTo: 'e5',
      },
      {
        coachPrompt: 'Hop 3: Turn left and jump e5 over d6 to c7!',
        wrongMoveTip: 'Finish the Triple Jump from e5 -> c7!',
        hintNote: 'Tap c7 to capture the 3rd piece!',
        expectedFrom: 'e5',
        expectedTo: 'c7',
      },
    ],
  },
  {
    id: 'ck-7-king-chain',
    tier: 'jumps',
    title: 'King’s Loop-Around Jump',
    subtitle: 'Combine forward and backward hops with a King',
    playerColor: 'w',
    wordTerm: 'Crowning (King)',
    wordMeaning: 'Kings can change direction mid-jump—forward then backward!',
    rewardText: 'Super agile! Changing directions mid-chain is a King’s superpower!',
    setup: [
      { sq: 'b4', color: 'w', king: true },
      { sq: 'c5', color: 'b' },
      { sq: 'e5', color: 'b' },
    ],
    steps: [
      {
        coachPrompt: 'Hop 1: Jump forward-right from b4 over c5 onto d6!',
        wrongMoveTip: 'Start by jumping b4 -> d6!',
        hintNote: 'Tap your King at b4, then tap d6!',
        expectedFrom: 'b4',
        expectedTo: 'd6',
      },
      {
        coachPrompt: 'Hop 2: Spin backward-right from d6 over e5 onto f4!',
        wrongMoveTip: 'Now jump backward from d6 -> f4!',
        hintNote: 'Tap f4 to finish the loop!',
        expectedFrom: 'd6',
        expectedTo: 'f4',
      },
    ],
  },
  {
    id: 'ck-8-forced-trap',
    tier: 'jumps',
    title: 'Block the Jump Hole!',
    subtitle: 'Protect a teammate by closing the landing square',
    playerColor: 'w',
    wordTerm: 'Forced Jump',
    wordMeaning: 'A checker can only be jumped if the landing square behind it is empty!',
    rewardText: 'Smart defense! Filling the landing square saves your checker!',
    setup: [
      { sq: 'e3', color: 'w' },
      { sq: 'c1', color: 'w' },
      { sq: 'f4', color: 'b' },
      { sq: 'g5', color: 'b' },
    ],
    steps: [
      {
        coachPrompt:
          'Watch out! Black on f4 wants to jump your checker on e3 onto d2! Step c1 forward to d2 to plug the hole!',
        wrongMoveTip: 'Move c1 diagonally up-right to d2 so Black has nowhere to land!',
        hintNote: 'Tap c1, then tap d2!',
        expectedFrom: 'c1',
        expectedTo: 'd2',
      },
    ],
  },
  {
    id: 'ck-9-pitch',
    tier: 'tricks',
    title: '2-for-1 Pitch Shot!',
    subtitle: 'Give 1 checker on purpose to win 2 back!',
    playerColor: 'w',
    wordTerm: 'Pitch (Sacrifice)',
    wordMeaning: 'Offer 1 checker so the forced jump lines up a Double Jump for you!',
    rewardText: 'Brilliant 2-for-1 Shot! You traded 1 checker for 2!',
    setup: [
      { sq: 'a1', color: 'w' },
      { sq: 'b2', color: 'w' },
      { sq: 'c3', color: 'w' },
      { sq: 'e3', color: 'w' },
      { sq: 'e5', color: 'b' },
      { sq: 'c5', color: 'b' },
    ],
    steps: [
      {
        coachPrompt:
          'Trick Shot! Pitch c3 forward to d4! Jumps are mandatory, so Black on e5 will have to jump onto c3!',
        wrongMoveTip: 'Slide c3 diagonally up-right to d4 to spring the 2-for-1 shot!',
        hintNote: 'Tap c3, then tap d4!',
        expectedFrom: 'c3',
        expectedTo: 'd4',
        reply: {
          from: 'e5',
          to: 'c3',
          banner: 'Black took the forced bait e5 -> c3! Now smash them with a Double Jump from b2!',
        },
      },
      {
        coachPrompt: 'Hop 1 of 2: Jump b2 over c3 onto d4!',
        wrongMoveTip: 'Jump b2 -> d4 first!',
        hintNote: 'Tap b2, then tap d4!',
        expectedFrom: 'b2',
        expectedTo: 'd4',
      },
      {
        coachPrompt: 'Hop 2 of 2: Keep hopping! Jump d4 over c5 onto b6!',
        wrongMoveTip: 'Finish the Double Jump from d4 -> b6!',
        hintNote: 'Tap b6 to win both pieces!',
        expectedFrom: 'd4',
        expectedTo: 'b6',
      },
    ],
  },
  {
    id: 'ck-10-bridge',
    tier: 'tricks',
    title: 'Spring the Bridge Trap!',
    subtitle: 'Guard your back rank and counter-jump',
    playerColor: 'w',
    wordTerm: 'Bridge Trap',
    wordMeaning: 'Bait a forced jump onto your back rank, then leap out from the corner!',
    rewardText: 'Masterful Defense! Your Back-Rank Bridge protected the King Row!',
    setup: [
      { sq: 'a1', color: 'w' },
      { sq: 'e1', color: 'w' },
      { sq: 'b2', color: 'w' },
      { sq: 'd4', color: 'b' },
    ],
    steps: [
      {
        coachPrompt: 'Slide b2 forward to c3! Black on d4 is forced to jump right in front of a1!',
        wrongMoveTip: 'Move b2 -> c3 to bait the forced jump!',
        hintNote: 'Tap b2 and slide to c3!',
        expectedFrom: 'b2',
        expectedTo: 'c3',
        reply: {
          from: 'd4',
          to: 'b2',
          banner: 'Black was forced to jump d4 -> b2! Now unleash your counter-jump from a1!',
        },
      },
      {
        coachPrompt: 'Spring the trap! Jump a1 over b2 onto c3!',
        wrongMoveTip: 'Jump a1 -> c3!',
        hintNote: 'Tap a1, then jump to c3!',
        expectedFrom: 'a1',
        expectedTo: 'c3',
      },
    ],
  },
  {
    id: 'ck-11-squeeze',
    tier: 'tricks',
    title: 'Edge Pin Squeeze!',
    subtitle: 'Trap an enemy on the side wall with your King',
    playerColor: 'w',
    wordTerm: 'Center Control',
    wordMeaning: 'Edge pieces have half as many escape squares—squeeze them to win!',
    rewardText: 'Squeezed! The trapped checker had zero safe escapes!',
    setup: [
      { sq: 'e5', color: 'w', king: true },
      { sq: 'g5', color: 'w', king: true },
      { sq: 'h8', color: 'b' },
    ],
    steps: [
      {
        coachPrompt: 'March your King from e5 to f6 to box in Black on h8!',
        wrongMoveTip: 'Move your King e5 -> f6!',
        hintNote: 'Tap e5 and slide to f6!',
        expectedFrom: 'e5',
        expectedTo: 'f6',
        reply: {
          from: 'h8',
          to: 'g7',
          banner: 'Black stepped out to g7—finish the capture!',
        },
      },
      {
        coachPrompt: 'Strike! Jump f6 over g7 onto h8!',
        wrongMoveTip: 'Jump f6 -> h8!',
        hintNote: 'Tap f6 and jump to h8!',
        expectedFrom: 'f6',
        expectedTo: 'h8',
      },
    ],
  },
  {
    id: 'ck-12-grand-shot',
    tier: 'tricks',
    title: 'Grand Maharaja 3-for-1 Shot!',
    subtitle: 'Sacrifice 1 checker for a Triple Jump straight to King Row!',
    playerColor: 'w',
    wordTerm: 'Triple Jump',
    wordMeaning: 'Set up 3 captures in a row leading right into the King Row!',
    rewardText: 'GRANDMASTER SHOT! Pitch 1, Triple Jump 3, and Crown a King!',
    setup: [
      { sq: 'a1', color: 'w' },
      { sq: 'b2', color: 'w' },
      { sq: 'c3', color: 'w' },
      { sq: 'e3', color: 'w' },
      { sq: 'e5', color: 'b' },
      { sq: 'c5', color: 'b' },
      { sq: 'c7', color: 'b' },
    ],
    steps: [
      {
        coachPrompt: 'Pitch c3 to d4! Force Black on e5 to jump into your Triple Jump path!',
        wrongMoveTip: 'Move c3 -> d4 right in front of Black!',
        hintNote: 'Tap c3 and move forward to d4!',
        expectedFrom: 'c3',
        expectedTo: 'd4',
        reply: {
          from: 'e5',
          to: 'c3',
          banner: 'Black took the bait e5 -> c3! Now fly across the board from b2!',
        },
      },
      {
        coachPrompt: 'Hop 1 of 3: Jump b2 over c3 onto d4!',
        wrongMoveTip: 'Jump b2 -> d4!',
        hintNote: 'Tap b2, then tap d4!',
        expectedFrom: 'b2',
        expectedTo: 'd4',
      },
      {
        coachPrompt: 'Hop 2 of 3: Jump d4 over c5 onto b6!',
        wrongMoveTip: 'Jump d4 -> b6!',
        hintNote: 'Tap b6 to continue the sweep!',
        expectedFrom: 'd4',
        expectedTo: 'b6',
      },
      {
        coachPrompt: 'Hop 3 of 3 + CROWN: Jump b6 over c7 onto d8 to win and become KING!',
        wrongMoveTip: 'Finish the Triple Jump from b6 -> d8!',
        hintNote: 'Tap d8 to crown your King!',
        expectedFrom: 'b6',
        expectedTo: 'd8',
      },
    ],
  },
];

export function getCheckersRank(completedCount: number): { title: string; badgeColor: string } {
  if (completedCount >= 11) return { title: 'Grand Maharaja', badgeColor: '#facc15' };
  if (completedCount >= 8) return { title: 'Royal Tactician', badgeColor: '#c084fc' };
  if (completedCount >= 5) return { title: 'Jump Master', badgeColor: '#38bdf8' };
  if (completedCount >= 2) return { title: 'Palace Scout', badgeColor: '#34d399' };
  return { title: 'Checkers Sprout', badgeColor: '#fb923c' };
}

export function loadCompletedCheckersIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_COMPLETED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveCompletedCheckersId(id: string): string[] {
  const curr = loadCompletedCheckersIds();
  if (!curr.includes(id)) {
    const next = [...curr, id];
    try {
      localStorage.setItem(STORAGE_COMPLETED_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
    return next;
  }
  return curr;
}

export function loadSavedCheckersStyle(): CheckersStyleId {
  try {
    const raw = localStorage.getItem(STORAGE_STYLE_KEY);
    if (
      raw === 'indian-royal' ||
      raw === 'crystal-palace' ||
      raw === 'emerald-jade' ||
      raw === 'grandmaster-gold'
    ) {
      return raw;
    }
  } catch {
    // ignore storage issues
  }
  return 'indian-royal';
}

export function saveCheckersStyle(style: CheckersStyleId): void {
  try {
    localStorage.setItem(STORAGE_STYLE_KEY, style);
  } catch {
    // ignore storage issues
  }
}
