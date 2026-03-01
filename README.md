# SlotAny Casino - Garden Slots

A fully functional 5-reel, 3-row slot machine game using all assets from the Assets folder.

## Features

- **5 Reels × 3 Rows** with 20 active paylines
- **11 Symbol Types**: 10, J, Q, K, A (card symbols), HP1–HP4 (high pays), Scatter, Wild
- **Scatter Wins**: 3+ scatters anywhere pay 5x–100x total bet
- **Wild Substitution**: Wild substitutes for all symbols except Scatter
- **Bet Controls**: Adjust bet per line ($1–$100), 20 lines always active
- **Starting Balance**: $10,000
- **Win Highlighting**: Golden circles on winning symbol positions

## Quick Start

```bash
npm install
npm run dev
```

Then open http://localhost:5173 in your browser.

## Assets

The game loads from `Assets/Animations/`:

- **symbols/** – Slot symbols (10, J, Q, K, A, HP1, HP2, RG_HP3, HP4, Scatter Regular, LG_Wild)
- **background/** – BaseGame_BG
- **payline/** – paylines texture (optional overlay)

If PNG texture files are missing (e.g. not exported from Spine), the game uses styled placeholder graphics so it remains fully playable.

## Project Structure

```
SlotAny/
├── Assets/Animations/     # Spine assets (JSON + atlas + PNG)
├── src/
│   ├── main.js           # Entry point
│   ├── SlotGame.js       # Game logic & rendering
│   ├── config.js         # Paytable, reels, paylines
│   ├── gameLogic.js      # Spin & win evaluation
│   └── assetLoader.js    # Load textures, placeholder fallbacks
├── index.html
└── package.json
```

## Paytable

| Symbol | 3x | 4x | 5x |
|--------|-----|-----|-----|
| 10 | 2 | 5 | 20 |
| J | 2 | 5 | 25 |
| Q | 3 | 8 | 30 |
| K | 3 | 10 | 40 |
| A | 5 | 15 | 50 |
| HP1 | 8 | 25 | 80 |
| HP2 | 10 | 30 | 100 |
| HP3 | 15 | 50 | 150 |
| HP4 | 20 | 75 | 250 |
| Scatter | 5x bet | 20x bet | 100x bet |

All payline wins are multiplied by bet per line. Scatter pays multiply total bet (bet/line × 20).
