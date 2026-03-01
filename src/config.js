// Symbol IDs matching Assets/Animations/symbols/
export const SYMBOLS = {
  SYM_10: 0,
  SYM_J: 1,
  SYM_Q: 2,
  SYM_K: 3,
  SYM_A: 4,
  SYM_HP1: 5,
  SYM_HP2: 6,
  SYM_HP3: 7,  // RG_HP3
  SYM_HP4: 8,
  SYM_SCATTER: 9,
  SYM_WILD: 10,
};

export const SYMBOL_NAMES = [
  '10', 'J', 'Q', 'K', 'A', 'HP1', 'HP2', 'RG_HP3', 'HP4', 'Scatter Regular', 'LG_Wild'
];

export const SYMBOL_FILES = [
  '10', 'J', 'Q', 'K', 'A', 'HP1', 'HP2', 'RG_HP3', 'HP4', 'Scatter Regular', 'LG_Wild'
];

// Paytable: [3-of-kind, 4-of-kind, 5-of-kind] - multiply by bet per line
export const PAYTABLE = {
  [SYMBOLS.SYM_10]: [2, 5, 20],
  [SYMBOLS.SYM_J]: [2, 5, 25],
  [SYMBOLS.SYM_Q]: [3, 8, 30],
  [SYMBOLS.SYM_K]: [3, 10, 40],
  [SYMBOLS.SYM_A]: [5, 15, 50],
  [SYMBOLS.SYM_HP1]: [8, 25, 80],
  [SYMBOLS.SYM_HP2]: [10, 30, 100],
  [SYMBOLS.SYM_HP3]: [15, 50, 150],
  [SYMBOLS.SYM_HP4]: [20, 75, 250],
  [SYMBOLS.SYM_SCATTER]: [0, 0, 0], // Scatter pays anywhere, handled separately
  [SYMBOLS.SYM_WILD]: [0, 0, 0], // Substitutes for others
};

// Scatter pays: 3 scatter = 5x total bet, 4 = 20x, 5 = 100x
export const SCATTER_PAYS = [0, 0, 5, 20, 100];

// Reel strips (symbol indices) - 5 reels
// Standard distribution: more low pays, fewer high pays
const LOW = [SYMBOLS.SYM_10, SYMBOLS.SYM_J, SYMBOLS.SYM_Q, SYMBOLS.SYM_K, SYMBOLS.SYM_A];
const HIGH = [SYMBOLS.SYM_HP1, SYMBOLS.SYM_HP2, SYMBOLS.SYM_HP3, SYMBOLS.SYM_HP4];
const SPECIAL = [SYMBOLS.SYM_SCATTER, SYMBOLS.SYM_WILD];

export const REEL_STRIPS = [
  [...LOW, ...LOW, ...LOW, ...LOW, ...LOW, ...LOW, ...LOW, SYMBOLS.SYM_Q, SYMBOLS.SYM_K, SYMBOLS.SYM_A, ...HIGH, ...SPECIAL],
  [...LOW, ...LOW, ...LOW, ...LOW, ...LOW, ...LOW, SYMBOLS.SYM_J, SYMBOLS.SYM_Q, SYMBOLS.SYM_K, SYMBOLS.SYM_A, ...HIGH, ...SPECIAL],
  [...LOW, ...LOW, ...LOW, ...LOW, ...LOW, SYMBOLS.SYM_10, SYMBOLS.SYM_J, SYMBOLS.SYM_Q, SYMBOLS.SYM_K, SYMBOLS.SYM_A, ...HIGH, ...SPECIAL],
  [...LOW, ...LOW, ...LOW, ...LOW, ...LOW, SYMBOLS.SYM_J, SYMBOLS.SYM_Q, SYMBOLS.SYM_K, SYMBOLS.SYM_A, ...HIGH, ...SPECIAL],
  [...LOW, ...LOW, ...LOW, ...LOW, ...LOW, ...LOW, SYMBOLS.SYM_Q, SYMBOLS.SYM_K, SYMBOLS.SYM_A, ...HIGH, ...SPECIAL],
];

// 20 paylines - each is array of [reel0_row, reel1_row, reel2_row, reel3_row, reel4_row]
// Rows: 0=top, 1=middle, 2=bottom
export const PAYLINES = [
  [1, 1, 1, 1, 1], // Line 1: middle
  [0, 0, 0, 0, 0], // Line 2: top
  [2, 2, 2, 2, 2], // Line 3: bottom
  [0, 1, 2, 1, 0], // Line 4: V
  [2, 1, 0, 1, 2], // Line 5: A
  [1, 0, 0, 0, 1], // Line 6
  [1, 2, 2, 2, 1], // Line 7
  [0, 1, 0, 1, 0], // Line 8
  [2, 1, 2, 1, 2], // Line 9
  [1, 0, 1, 0, 1], // Line 10
  [1, 2, 1, 2, 1], // Line 11
  [0, 0, 1, 0, 0], // Line 12
  [2, 2, 1, 2, 2], // Line 13
  [0, 1, 1, 1, 0], // Line 14
  [2, 1, 1, 1, 2], // Line 15
  [1, 1, 0, 1, 1], // Line 16
  [1, 1, 2, 1, 1], // Line 17
  [0, 2, 0, 2, 0], // Line 18
  [2, 0, 2, 0, 2], // Line 19
  [1, 0, 2, 0, 1], // Line 20
];

export const DEFAULT_BALANCE = 10000;
export const BET_OPTIONS = [1, 2, 5, 10, 20, 50, 100];
export const LINES_ACTIVE = 20;
