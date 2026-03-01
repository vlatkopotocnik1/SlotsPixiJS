import * as PIXI from 'pixi.js';
import { SYMBOL_NAMES } from './config.js';

export function loadAssets() {
  const symbolSprites = {};

  for (let i = 0; i < SYMBOL_NAMES.length; i++) {
    symbolSprites[i] = createPlaceholderSymbol(i, SYMBOL_NAMES[i]);
  }

  const bgTexture = createPlaceholderBg();

  return { symbolSprites, bgTexture, paylineTexture: null };
}

function createPlaceholderSymbol(id, label) {
  const colors = [
    0x4a90d9, 0x5cb85c, 0xf0ad4e, 0xd9534f, 0x9b59b6,
    0xe74c3c, 0x1abc9c, 0x3498db, 0xe67e22, 0xf1c40f,
    0x9b59b6,
  ];
  const size = 120;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = `#${colors[id % colors.length].toString(16).padStart(6, '0')}`;
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2;
  roundRect(ctx, 2, 2, size - 4, size - 4, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const displayLabel = label.replace(' Regular', '').replace('RG_', '').replace('LG_', '');
  ctx.fillText(displayLabel, size / 2, size / 2);

  const tex = PIXI.Texture.from(canvas);
  return new PIXI.Sprite(tex);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createPlaceholderBg() {
  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 1080);
  grad.addColorStop(0, '#0a3d1a');
  grad.addColorStop(0.5, '#1a5c2e');
  grad.addColorStop(1, '#0d2818');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1920, 1080);
  for (let i = 0; i < 80; i++) {
    ctx.beginPath();
    ctx.arc(Math.random() * 1920, Math.random() * 1080, 30 + Math.random() * 60, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(45,90,60,${0.2 + Math.random() * 0.2})`;
    ctx.fill();
  }
  return PIXI.Texture.from(canvas);
}
