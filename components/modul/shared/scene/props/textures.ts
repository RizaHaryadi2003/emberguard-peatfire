import * as THREE from "three";
import { rng } from "./geometry";

// Tekstur benda yang digambar lewat kanvas 2D, tanpa berkas gambar: serat
// kayu (papan, tiang, sekat), anyaman goni (karung), dan seng bergelombang
// (atap). Ukurannya kecil (128-256 px) karena benda-benda ini kecil di layar.

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Kanvas 2D tidak tersedia");
  return { c, ctx };
}

function finish(c: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * Serat kayu: garis-garis memanjang bergelombang dengan mata kayu sesekali.
 * Warnanya hampir putih supaya warna titik geometri (cokelat muda, tua,
 * lapuk) yang menentukan rona, dan teksturnya hanya memberi serat.
 */
export function createWoodTexture(seed = 3): THREE.CanvasTexture {
  const r = rng(seed);
  const { c, ctx } = canvas(64, 256);
  ctx.fillStyle = "#e8e0d4";
  ctx.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 46; i++) {
    const x0 = r() * 64;
    const shade = 150 + Math.floor(r() * 70);
    ctx.strokeStyle = `rgba(${shade - 40},${shade - 60},${shade - 80},${0.25 + r() * 0.35})`;
    ctx.lineWidth = 0.6 + r() * 1.6;
    ctx.beginPath();
    for (let y = 0; y <= 256; y += 8) {
      const x = x0 + Math.sin(y / (18 + r() * 6) + i) * 1.6;
      if (y === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  for (let k = 0; k < 3; k++) {
    const x = 8 + r() * 48;
    const y = 20 + r() * 216;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 5);
    g.addColorStop(0, "rgba(70,45,25,0.7)");
    g.addColorStop(1, "rgba(70,45,25,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, 3, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return finish(c);
}

/** Anyaman goni: benang silang kasar dengan serabut yang mencuat. */
export function createBurlapTexture(seed = 5): THREE.CanvasTexture {
  const r = rng(seed);
  const { c, ctx } = canvas(128, 128);
  ctx.fillStyle = "#b39a6a";
  ctx.fillRect(0, 0, 128, 128);
  const step = 6;
  for (let y = 0; y < 128; y += step) {
    for (let x = 0; x < 128; x += step) {
      const over = ((x + y) / step) % 2 === 0;
      const l = 150 + Math.floor(r() * 50);
      ctx.fillStyle = `rgb(${l + 30},${l + 10},${l - 30})`;
      if (over) ctx.fillRect(x + 0.5, y + 1, step - 1, step - 2.5);
      else ctx.fillRect(x + 1, y + 0.5, step - 2.5, step - 1);
    }
  }
  ctx.strokeStyle = "rgba(90,70,40,0.35)";
  for (let i = 0; i < 40; i++) {
    const x = r() * 128;
    const y = r() * 128;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (r() - 0.5) * 10, y + (r() - 0.5) * 10);
    ctx.stroke();
  }
  return finish(c);
}

/** Seng bergelombang: lajur terang-gelap berulang dengan noda karat. */
export function createZincTexture(seed = 9): THREE.CanvasTexture {
  const r = rng(seed);
  const { c, ctx } = canvas(128, 128);
  for (let x = 0; x < 128; x++) {
    const k = 0.5 + 0.5 * Math.sin((x / 128) * Math.PI * 2 * 8);
    const l = Math.round(120 + 70 * k);
    ctx.fillStyle = `rgb(${l},${l + 4},${l + 8})`;
    ctx.fillRect(x, 0, 1, 128);
  }
  for (let i = 0; i < 14; i++) {
    const x = r() * 128;
    const y = r() * 128;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 6 + r() * 14);
    g.addColorStop(0, "rgba(140,70,30,0.55)");
    g.addColorStop(1, "rgba(140,70,30,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  // Garis karat yang meleleh ke bawah dari paku.
  for (let i = 0; i < 6; i++) {
    const x = r() * 128;
    ctx.fillStyle = "rgba(120,60,25,0.35)";
    ctx.fillRect(x, r() * 40, 1.5, 30 + r() * 60);
  }
  return finish(c);
}
