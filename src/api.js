/**
 * Mock API - simulates backend spin endpoint.
 * Replace fetch() call with real backend URL when backend exists.
 */
import { spinReels, evaluateWins } from './gameLogic.js';
import { SYMBOL_NAMES } from './config.js';

const MOCK_DELAY_MS = 200; // Simulate network latency

/**
 * Mock spin API - returns same structure as real backend would.
 * Uses same game logic as frontend for consistent mock data.
 */
export async function spinRequest(totalBet, betPerLine, linesActive) {
  console.log('[API] spinRequest called', { totalBet, betPerLine, linesActive });
  const t0 = performance.now();
  await new Promise((r) => setTimeout(r, MOCK_DELAY_MS));

  const reels = spinReels();
  const { wins, totalWin } = evaluateWins(
    reels.map((r) => r.map((s) => ({ symbol: s.symbol }))),
    betPerLine,
    linesActive
  );

  const result = { reels, totalWin, wins };
  const elapsed = (performance.now() - t0).toFixed(0);
  console.log(`[API] Response received in ${elapsed}ms`);
  console.log('[API] BE reels (symbol indices):', JSON.stringify(reels.map((r) => r.map((s) => s.symbol))));
  console.log('[API] BE reels (symbol names):', reels.map((r, i) =>
    `Reel${i}: [${r.map((s) => SYMBOL_NAMES[s.symbol] || s.symbol).join(', ')}]`
  ).join(' | '));
  console.log('[API] totalWin:', totalWin, '| wins:', wins.length);
  return result;
}
