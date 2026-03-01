import * as PIXI from 'pixi.js';
import { loadAssets } from './assetLoader.js';
import { spinReels, evaluateWins } from './gameLogic.js';
import { spinRequest } from './api.js';
import {
  DEFAULT_BALANCE,
  BET_OPTIONS,
  LINES_ACTIVE,
  PAYLINES,
  SYMBOL_NAMES,
} from './config.js';

const REEL_WIDTH = 180;
const SYMBOL_SIZE = 140;
const MARGIN_X = 120;
const MARGIN_TOP = 220;

export class SlotGame {
  constructor() {
    this.app = null;
    this.assets = null;
    this.balance = DEFAULT_BALANCE;
    this.betIndex = 2; // Default bet 5
    this.betPerLine = BET_OPTIONS[this.betIndex];
    this.totalBet = this.betPerLine * LINES_ACTIVE;
    this.isSpinning = false;
    this.currentReels = null;
    this.reelContainers = [];
    this.symbolSprites = [];
    this.reelStartX = 0;
    this.reelCenterX = 0;
    this.winAmount = 0;
    this.pendingWin = 0;
    this.pendingBeResult = null; // BE response stored here when it arrives
    this.uiContainer = null;
    this.uiRefs = {};
  }

  async init() {
    const hideLoading = () => {
      const el = document.getElementById('loading');
      if (el) el.style.display = 'none';
    };
    const showGame = () => {
      const el = document.getElementById('game-container');
      if (el) el.style.visibility = 'visible';
    };

    try {
      const container = document.getElementById('game-container');
      const canvas = document.getElementById('game-canvas');

      this.app = new PIXI.Application();
      await this.app.init({
        canvas,
        resizeTo: container || window,
        backgroundColor: 0x1a5c2e,
        resolution: Math.min(2, window.devicePixelRatio || 1),
        autoDensity: true,
        width: container?.clientWidth || 800,
        height: container?.clientHeight || 600,
      });

      this.assets = loadAssets();
      this.setupStage();
      this.setupUI();
      this.setupReels();
      this.updateUI();
    } finally {
      hideLoading();
      showGame();
    }
  }

  setupStage() {
    const w = Math.max(100, this.app.screen.width);
    const h = Math.max(100, this.app.screen.height);
    const bg = new PIXI.Sprite(this.assets.bgTexture);
    bg.anchor.set(0.5);
    bg.x = w / 2;
    bg.y = h / 2;
    const scale = Math.max(w / bg.width, h / bg.height, 0.5);
    bg.scale.set(scale);
    this.app.stage.addChild(bg);
  }

  setupUI() {
    this.uiContainer = new PIXI.Container();

    const w = Math.max(800, this.app.screen.width);
    const panelH = 80;
    const panel = new PIXI.Graphics();
    panel.roundRect(0, 0, w, panelH, 0);
    panel.fill({ color: 0x000000, alpha: 0.6 });
    this.uiContainer.addChild(panel);

    const balanceText = new PIXI.Text({
      text: `BALANCE: $${this.balance.toLocaleString()}`,
      style: { fontFamily: 'Arial', fontSize: 24, fill: 0xffffff, fontWeight: 'bold' },
    });
    balanceText.x = 30;
    balanceText.y = (panelH - balanceText.height) / 2;
    this.uiRefs.balanceText = balanceText;
    this.uiContainer.addChild(balanceText);

    const betText = new PIXI.Text({
      text: `BET: $${this.totalBet}`,
      style: { fontFamily: 'Arial', fontSize: 24, fill: 0xf1c40f, fontWeight: 'bold' },
    });
    betText.x = 350;
    betText.y = (panelH - betText.height) / 2;
    this.uiRefs.betText = betText;
    this.uiContainer.addChild(betText);

    const winText = new PIXI.Text({
      text: 'WIN: $0',
      style: { fontFamily: 'Arial', fontSize: 28, fill: 0x2ecc71, fontWeight: 'bold' },
    });
    winText.x = w / 2 - 80;
    winText.y = (panelH - winText.height) / 2;
    this.uiRefs.winText = winText;
    this.uiContainer.addChild(winText);

    const spinBtn = new PIXI.Graphics();
    const btnW = 160;
    const btnH = 50;
    spinBtn.roundRect(0, 0, btnW, btnH, 12);
    spinBtn.fill({ color: 0x27ae60 });
    spinBtn.stroke({ color: 0x2ecc71, width: 2 });
    spinBtn.x = w - btnW - 40;
    spinBtn.y = (panelH - btnH) / 2;
    spinBtn.eventMode = 'static';
    spinBtn.cursor = 'pointer';
    this.uiRefs.spinBtn = spinBtn;
    spinBtn.on('pointerdown', () => this.spin());

    const spinLabel = new PIXI.Text({
      text: 'SPIN',
      style: { fontFamily: 'Arial', fontSize: 24, fill: 0xffffff, fontWeight: 'bold' },
    });
    spinLabel.anchor.set(0.5);
    spinLabel.x = btnW / 2;
    spinLabel.y = btnH / 2;
    spinBtn.addChild(spinLabel);
    this.uiContainer.addChild(spinBtn);

    const betDown = this.createSmallButton('-', 30);
    betDown.x = 500;
    betDown.y = (panelH - 36) / 2;
    betDown.on('pointerdown', () => this.changeBet(-1));
    this.uiContainer.addChild(betDown);

    const betUp = this.createSmallButton('+', 30);
    betUp.x = 600;
    betUp.y = (panelH - 36) / 2;
    betUp.on('pointerdown', () => this.changeBet(1));
    this.uiContainer.addChild(betUp);

    this.app.stage.addChild(this.uiContainer);
  }

  createSmallButton(label, size) {
    const btn = new PIXI.Graphics();
    btn.roundRect(0, 0, size, size - 6, 6);
    btn.fill({ color: 0x34495e });
    btn.stroke({ color: 0x7f8c8d, width: 1 });
    btn.eventMode = 'static';
    btn.cursor = 'pointer';
    const t = new PIXI.Text({
      text: label,
      style: { fontFamily: 'Arial', fontSize: 18, fill: 0xffffff, fontWeight: 'bold' },
    });
    t.anchor.set(0.5);
    t.x = size / 2;
    t.y = (size - 6) / 2;
    btn.addChild(t);
    return btn;
  }

  changeBet(delta) {
    if (this.isSpinning) return;
    this.betIndex = Math.max(0, Math.min(BET_OPTIONS.length - 1, this.betIndex + delta));
    this.betPerLine = BET_OPTIONS[this.betIndex];
    this.totalBet = this.betPerLine * LINES_ACTIVE;
    this.updateUI();
  }

  setupReels() {
    const centerX = Math.max(400, this.app.screen.width) / 2;
    const reelsTotalWidth = 5 * REEL_WIDTH + 4 * 8;
    const startX = centerX - reelsTotalWidth / 2 + REEL_WIDTH / 2 + 4;
    this.reelCenterX = centerX;
    this.reelStartX = startX;

    const reelsContainer = new PIXI.Container();
    reelsContainer.y = MARGIN_TOP;

    for (let r = 0; r < 5; r++) {
      const container = new PIXI.Container();
      container.x = startX + r * (REEL_WIDTH + 8);
      container.y = SYMBOL_SIZE / 2 + 20;
      reelsContainer.addChild(container);
      this.reelContainers.push(container);
      this.symbolSprites.push([null, null, null]);
    }

    this.app.stage.addChild(reelsContainer);

    const frame = new PIXI.Graphics();
    frame.roundRect(centerX - reelsTotalWidth / 2 - 24, MARGIN_TOP - 4, reelsTotalWidth + 48, SYMBOL_SIZE * 3 + 48, 20);
    frame.stroke({ color: 0xc9a227, width: 4, alpha: 0.9 });
    this.app.stage.addChild(frame);

    const linesText = new PIXI.Text({
      text: '20 PAYLINES',
      style: { fontFamily: 'Arial', fontSize: 14, fill: 0xaaaaaa },
    });
    linesText.anchor.set(0.5);
    linesText.x = centerX;
    linesText.y = MARGIN_TOP + SYMBOL_SIZE * 3 + 50;
    this.app.stage.addChild(linesText);

    this.currentReels = spinReels();
    this.updateReelDisplay();
  }

  updateReelDisplay() {
    for (let r = 0; r < 5; r++) {
      const container = this.reelContainers[r];
      container.removeChildren();
      for (let row = 0; row < 3; row++) {
        const sym = this.currentReels[r][row].symbol;
        const sprite = this.assets.symbolSprites[sym];
        const clone = new PIXI.Sprite(sprite.texture);
        clone.anchor.set(0.5);
        clone.scale.set(Math.min(1, SYMBOL_SIZE / clone.width, SYMBOL_SIZE / clone.height));
        clone.y = (row - 1) * SYMBOL_SIZE;
        container.addChild(clone);
        this.symbolSprites[r][row] = clone;
      }
    }
  }

  updateUI() {
    const { balanceText, betText, winText, spinBtn } = this.uiRefs;
    if (balanceText) balanceText.text = `BALANCE: $${this.balance.toLocaleString()}`;
    if (betText) betText.text = `BET: $${this.totalBet}`;
    if (winText) winText.text = `WIN: $${(this.winAmount || this.pendingWin).toLocaleString()}`;
    if (spinBtn) {
      spinBtn.alpha = this.isSpinning || this.balance < this.totalBet ? 0.5 : 1;
      spinBtn.eventMode = this.isSpinning || this.balance < this.totalBet ? 'none' : 'static';
    }
  }

  async spin() {
    if (this.isSpinning || this.balance < this.totalBet) return;

    console.log('[FE] Spin clicked - starting immediately');
    this.isSpinning = true;
    this.winAmount = 0;
    this.pendingWin = 0;
    this.pendingBeResult = null;
    this.updateUI();

    this.balance -= this.totalBet;
    console.log('[FE] Bet deducted, balance:', this.balance);

    const spinDuration = 2200;
    const reelDelay = 200;
    const startTime = Date.now();

    spinRequest(this.totalBet, this.betPerLine, LINES_ACTIVE)
      .then((result) => {
        this.pendingBeResult = result;
        const beReelMs = (Date.now() - startTime).toFixed(0);
        console.log(`[FE] BE result received at ${beReelMs}ms - stored for animation end`);
      })
      .catch((err) => {
        console.error('[FE] BE spin failed:', err);
        this.balance += this.totalBet;
        this.isSpinning = false;
        this.updateUI();
      });

    const spinTick = () => {
      const elapsed = Date.now() - startTime;
      for (let r = 0; r < 5; r++) {
        const reelStart = r * reelDelay;
        if (elapsed < reelStart) continue;
        const reelElapsed = elapsed - reelStart;
        const reelDuration = spinDuration - r * reelDelay;
        const progress = Math.min(1, reelElapsed / reelDuration);

        for (let row = 0; row < 3; row++) {
          const sprite = this.symbolSprites[r][row];
          if (!sprite) continue;
          if (progress < 1) {
            const randomSym = Math.floor(Math.random() * 11);
            const randSprite = this.assets.symbolSprites[randomSym];
            sprite.texture = randSprite.texture;
          } else {
            const beReels = this.pendingBeResult?.reels;
            const sym = beReels ? beReels[r][row].symbol : Math.floor(Math.random() * 11);
            sprite.texture = this.assets.symbolSprites[sym].texture;
          }
        }
      }

      if (Date.now() - startTime < spinDuration) {
        requestAnimationFrame(spinTick);
      } else {
        this.applyBeResult();
      }
    };
    requestAnimationFrame(spinTick);
  }

  applyBeResult() {
    const waitForBe = (retries = 0) => {
      if (this.pendingBeResult) {
        this.finishSpinWithBeResult();
        return;
      }
      if (retries < 100) {
        setTimeout(() => waitForBe(retries + 1), 50);
      } else {
        console.error('[FE] BE result never arrived - restoring bet');
        this.balance += this.totalBet;
        this.isSpinning = false;
        this.updateUI();
      }
    };
    waitForBe();
  }

  finishSpinWithBeResult() {
    const { reels: beReels, totalWin, wins } = this.pendingBeResult;
    this.pendingBeResult = null;

    this.currentReels = beReels;
    this.updateReelDisplay();

    const beMatrix = beReels.map((r) => r.map((s) => s.symbol));
    const displayedMatrix = this.currentReels.map((r) => r.map((s) => s.symbol));
    const match = JSON.stringify(beMatrix) === JSON.stringify(displayedMatrix);

    console.log('[FE] === BE vs DISPLAYED VERIFICATION ===');
    console.log('[FE] BE reels (indices):', JSON.stringify(beMatrix));
    console.log('[FE] Displayed reels (from currentReels):', JSON.stringify(displayedMatrix));
    console.log('[FE] MATCH:', match ? 'YES - BE result matches what user sees' : 'NO - MISMATCH!');
    if (!match) {
      for (let r = 0; r < 5; r++) {
        for (let row = 0; row < 3; row++) {
          if (beMatrix[r][row] !== displayedMatrix[r][row]) {
            console.log(`[FE] Mismatch at reel=${r} row=${row}: BE=${beMatrix[r][row]} (${SYMBOL_NAMES[beMatrix[r][row]]}) vs displayed=${displayedMatrix[r][row]} (${SYMBOL_NAMES[displayedMatrix[r][row]]})`);
          }
        }
      }
    }
    console.log('[FE] totalWin:', totalWin, '| balance:', this.balance + totalWin);

    this.balance += totalWin;
    this.winAmount = totalWin;
    this.isSpinning = false;
    this.updateUI();
    if (totalWin > 0) {
      this.animateWinningTiles(wins, totalWin);
    }
  }

  showWinPopup(totalWin) {
    const w = this.app.screen.width;
    const h = this.app.screen.height;
    const popup = new PIXI.Container();
    popup.eventMode = 'static';

    const overlay = new PIXI.Graphics();
    overlay.rect(0, 0, w * 6, h * 6);
    overlay.fill({ color: 0x000000, alpha: 0.72 });
    overlay.x = -w * 3;
    overlay.y = -h * 3;
    popup.addChild(overlay);

    const cardW = 420;
    const cardH = 240;
    const cardX = w / 2 - cardW / 2;
    const cardY = h / 2 - cardH / 2;

    const outerGlow = new PIXI.Graphics();
    outerGlow.roundRect(-24, -24, cardW + 48, cardH + 48, 32);
    outerGlow.fill({ color: 0xffd700, alpha: 0.15 });
    outerGlow.stroke({ color: 0xffd700, width: 6, alpha: 0.5 });
    outerGlow.x = cardX;
    outerGlow.y = cardY;
    popup.addChild(outerGlow);

    const card = new PIXI.Graphics();
    card.x = cardX;
    card.y = cardY;
    card.roundRect(0, 0, cardW, cardH, 20);
    card.fill({ color: 0x0d2818, alpha: 0.98 });
    card.stroke({ color: 0xc9a227, width: 5 });
    popup.addChild(card);

    const innerGlow = new PIXI.Graphics();
    innerGlow.roundRect(-12, -12, cardW + 24, cardH + 24, 28);
    innerGlow.stroke({ color: 0xffec8b, width: 3, alpha: 0.4 });
    innerGlow.x = cardX;
    innerGlow.y = cardY;
    popup.addChild(innerGlow);

    const title = new PIXI.Text({
      text: 'YOU WIN!',
      style: {
        fontFamily: 'Arial',
        fontSize: 52,
        fill: 0xffd700,
        fontWeight: 'bold',
        dropShadow: { color: 0x000000, blur: 6, distance: 3 },
        letterSpacing: 6,
      },
    });
    title.anchor.set(0.5);
    title.x = w / 2;
    title.y = h / 2 - 65;
    popup.addChild(title);

    const amountText = new PIXI.Text({
      text: `$${totalWin.toLocaleString()}`,
      style: {
        fontFamily: 'Arial',
        fontSize: 68,
        fill: 0x7dd99b,
        fontWeight: 'bold',
        dropShadow: { color: 0x000000, blur: 8, distance: 4 },
      },
    });
    amountText.anchor.set(0.5);
    amountText.x = w / 2;
    amountText.y = h / 2 + 15;
    popup.addChild(amountText);

    const subText = new PIXI.Text({
      text: 'Click to continue',
      style: { fontFamily: 'Arial', fontSize: 14, fill: 0xaaaaaa },
    });
    subText.anchor.set(0.5);
    subText.x = w / 2;
    subText.y = h / 2 + 75;
    popup.addChild(subText);

    const particles = [];
    const count = 48;
    for (let i = 0; i < count; i++) {
      const p = new PIXI.Graphics();
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.8;
      const dist = 100 + Math.random() * 60;
      const size = 5 + Math.random() * 6;
      p.circle(0, 0, size);
      p.fill({ color: [0xffd700, 0xffec8b, 0x7dd99b, 0xffdf5f, 0x5dd3ff][Math.floor(Math.random() * 5)] });
      p.x = w / 2 + Math.cos(angle) * dist;
      p.y = h / 2 + Math.sin(angle) * dist;
      p.vx = Math.cos(angle) * (4 + Math.random() * 5);
      p.vy = Math.sin(angle) * (4 + Math.random() * 5) - 3;
      p.alpha = 1;
      popup.addChild(p);
      particles.push({ g: p, vx: p.vx, vy: p.vy });
    }

    popup.scale.set(0.2);
    popup.alpha = 0;
    this.app.stage.addChild(popup);

    let pulseTime = 0;
    const pulseTick = () => {
      if (!popup.destroyed) {
        pulseTime += 0.08;
        outerGlow.alpha = 0.5 + 0.25 * Math.sin(pulseTime);
        innerGlow.alpha = 0.3 + 0.2 * Math.sin(pulseTime + 0.5);
      }
    };

    const duration = 450;
    const startTime = Date.now();
    const animateIn = () => {
      const t = Math.min(1, (Date.now() - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      popup.scale.set(0.2 + eased * 0.8);
      popup.alpha = eased;
      if (t < 1) {
        requestAnimationFrame(animateIn);
      } else {
        this.animatePopupParticles(popup, particles);
        this.app.ticker.add(pulseTick);
      }
    };
    requestAnimationFrame(animateIn);

    const dismiss = () => {
      this.app.ticker.remove(pulseTick);
      popup.eventMode = 'none';
      const fadeStart = Date.now();
      const fadeOut = () => {
        const t = (Date.now() - fadeStart) / 300;
        popup.alpha = Math.max(0, 1 - t);
        if (t < 1) requestAnimationFrame(fadeOut);
        else popup.destroy({ children: true });
      };
      requestAnimationFrame(fadeOut);
    };

    popup.on('pointerdown', dismiss);
    setTimeout(dismiss, 3200);
  }

  animatePopupParticles(popup, particles) {
    const tick = () => {
      let allDone = true;
      for (const p of particles) {
        p.vy += 0.15;
        p.g.x += p.vx;
        p.g.y += p.vy;
        p.g.alpha -= 0.012;
        if (p.g.alpha > 0) allDone = false;
      }
      if (!allDone) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  animateWinningTiles(wins, totalWin) {
    const seen = new Set();
    const positions = [];
    for (const w of wins) {
      if (w.positions) {
        for (const p of w.positions) {
          const k = `${p.reel}-${p.row}`;
          if (seen.has(k)) continue;
          seen.add(k);
          positions.push(p);
        }
      }
    }
    if (positions.length === 0) {
      this.showWinPopup(totalWin);
      return;
    }

    const cellH = SYMBOL_SIZE + 8;
    const overlay = new PIXI.Container();
    const dimGraphics = new PIXI.Graphics();
    const lineGraphics = new PIXI.Graphics();
    const glowGraphics = new PIXI.Graphics();
    const borderGraphics = new PIXI.Graphics();
    dimGraphics.rect(0, 0, this.app.screen.width * 2, this.app.screen.height * 2);
    dimGraphics.fill({ color: 0x000000, alpha: 0.35 });
    dimGraphics.x = -this.app.screen.width / 2;
    dimGraphics.y = -this.app.screen.height / 2;
    overlay.addChild(dimGraphics);
    overlay.addChild(lineGraphics);
    overlay.addChild(glowGraphics);
    overlay.addChild(borderGraphics);

    const baseScales = [];
    for (const p of positions) {
      const sprite = this.symbolSprites[p.reel]?.[p.row];
      if (sprite) baseScales.push({ sprite, scale: sprite.scale.x });
    }

    let animTime = 0;
    const duration = 2;
    const tick = (delta) => {
      animTime += delta / 60;
      if (animTime >= duration) {
        this.app.ticker.remove(tick);
        overlay.destroy({ children: true });
        for (const { sprite, scale } of baseScales) {
          if (sprite && !sprite.destroyed) sprite.scale.set(scale);
        }
        this.showWinPopup(totalWin);
        return;
      }

      lineGraphics.clear();
      glowGraphics.clear();
      borderGraphics.clear();

      const pulse = 0.7 + 0.4 * Math.sin(animTime * 12);
      const borderPulse = 0.8 + 0.5 * Math.sin(animTime * 8 + 0.5);
      const scaleBounce = 1 + 0.1 * Math.sin(animTime * 10);
      const lineAlpha = 0.5 + 0.3 * Math.sin(animTime * 6);

      for (const w of wins) {
        if (w.type === 'line' && w.positions && w.positions.length >= 2) {
          const sorted = [...w.positions].sort((a, b) => a.reel - b.reel);
          lineGraphics.moveTo(
            this.reelStartX + sorted[0].reel * (REEL_WIDTH + 8),
            MARGIN_TOP + SYMBOL_SIZE / 2 + 20 + (sorted[0].row - 1) * SYMBOL_SIZE
          );
          for (let i = 1; i < sorted.length; i++) {
            lineGraphics.lineTo(
              this.reelStartX + sorted[i].reel * (REEL_WIDTH + 8),
              MARGIN_TOP + SYMBOL_SIZE / 2 + 20 + (sorted[i].row - 1) * SYMBOL_SIZE
            );
          }
          lineGraphics.stroke({ color: 0xffd700, width: 8, alpha: lineAlpha });
        }
      }

      for (const p of positions) {
        const cx = this.reelStartX + p.reel * (REEL_WIDTH + 8);
        const cy = MARGIN_TOP + SYMBOL_SIZE / 2 + 20 + (p.row - 1) * SYMBOL_SIZE;

        glowGraphics.circle(cx, cy, SYMBOL_SIZE * 0.7);
        glowGraphics.fill({ color: 0xffd700, alpha: 0.3 * pulse });
        glowGraphics.circle(cx, cy, SYMBOL_SIZE * 0.6);
        glowGraphics.fill({ color: 0xffec8b, alpha: 0.2 * pulse });

        borderGraphics.roundRect(cx - SYMBOL_SIZE / 2 - 8, cy - SYMBOL_SIZE / 2 - 8, SYMBOL_SIZE + 16, SYMBOL_SIZE + 16, 14);
        borderGraphics.stroke({ color: 0xffd700, width: 4 * borderPulse, alpha: 0.95 });
      }

      for (const { sprite, scale } of baseScales) {
        if (sprite && !sprite.destroyed) sprite.scale.set(scale * scaleBounce);
      }
    };

    this.app.stage.addChild(overlay);
    this.app.ticker.add(tick);
  }

}
