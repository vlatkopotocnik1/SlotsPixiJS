import { SYMBOLS, PAYTABLE, SCATTER_PAYS, PAYLINES, REEL_STRIPS } from './config.js';

export function spinReels() {
  const result = [];
  for (let r = 0; r < 5; r++) {
    const strip = REEL_STRIPS[r];
    const len = strip.length;
    const stops = [];
    for (let row = 0; row < 3; row++) {
      const idx = Math.floor(Math.random() * len);
      stops.push({ symbol: strip[idx], stopIndex: idx });
    }
    result.push(stops);
  }
  return result;
}

export function evaluateWins(reels, betPerLine, linesActive) {
  const wins = [];
  let totalWin = 0;

  // Build visible matrix [reel][row]
  const matrix = reels.map((reel) => reel.map((s) => s.symbol));

  // Evaluate scatter (pays anywhere, not on paylines)
  const scatterCount = countScatters(matrix);
  if (scatterCount >= 3) {
    const scatterMultiplier = SCATTER_PAYS[scatterCount];
    const scatterWin = betPerLine * linesActive * scatterMultiplier;
    wins.push({
      type: 'scatter',
      symbol: SYMBOLS.SYM_SCATTER,
      count: scatterCount,
      amount: scatterWin,
      positions: getScatterPositions(matrix),
    });
    totalWin += scatterWin;
  }

  // Evaluate each payline
  for (let lineIdx = 0; lineIdx < linesActive && lineIdx < PAYLINES.length; lineIdx++) {
    const line = PAYLINES[lineIdx];
    const lineSymbols = line.map((row, reel) => matrix[reel][row]);

    const { symbol, count, win } = evaluateLine(lineSymbols);
    if (win > 0) {
      wins.push({
        type: 'line',
        lineIndex: lineIdx,
        symbol,
        count,
        amount: win * betPerLine,
        positions: line.map((row, reel) => ({ reel, row })),
      });
      totalWin += win * betPerLine;
    }
  }

  return { wins, totalWin };
}

function countScatters(matrix) {
  let count = 0;
  for (let r = 0; r < 5; r++) {
    for (let row = 0; row < 3; row++) {
      if (matrix[r][row] === SYMBOLS.SYM_SCATTER) count++;
    }
  }
  return count;
}

function getScatterPositions(matrix) {
  const pos = [];
  for (let r = 0; r < 5; r++) {
    for (let row = 0; row < 3; row++) {
      if (matrix[r][row] === SYMBOLS.SYM_SCATTER) pos.push({ reel: r, row });
    }
  }
  return pos;
}

function evaluateLine(symbols) {
  // Left to right, need at least 3 matching
  let matchSymbol = null;
  let matchCount = 0;

  for (let i = 0; i < 5; i++) {
    const sym = symbols[i];
    if (sym === SYMBOLS.SYM_WILD) {
      matchCount++;
      if (matchSymbol === null && i < 4) continue;
    } else if (matchSymbol === null) {
      matchSymbol = sym;
      matchCount = 1;
      if (matchSymbol === SYMBOLS.SYM_SCATTER) return { symbol: sym, count: 0, win: 0 };
    } else if (sym === matchSymbol) {
      matchCount++;
    } else if (sym === SYMBOLS.SYM_WILD) {
      matchCount++;
    } else {
      break;
    }
  }

  if (matchCount < 3 || matchSymbol === null || matchSymbol === SYMBOLS.SYM_SCATTER) {
    return { symbol: matchSymbol, count: matchCount, win: 0 };
  }

  const pays = PAYTABLE[matchSymbol];
  const win = pays ? (pays[matchCount - 3] || 0) : 0;
  return { symbol: matchSymbol, count: matchCount, win };
}
