/**
 * Personalized watermark system for Noctra.
 *
 * Applies a visible watermark to protected chapter images before
 * delivering them to the reader. The watermark contains:
 *   - Noctra branding
 *   - Username
 *   - A non-sensitive internal user identifier (first 8 chars of user id)
 *   - Timestamp
 *
 * Security properties:
 *   - Watermark is generated server-side — never trusts browser input.
 *   - Watermark position and opacity are varied per-image to discourage
 *     simple cropping.
 *   - Watermarked images are NEVER cached across users (Cache-Control:
 *     private, no-store).
 *   - The original un-watermarked image is never exposed through any
 *     endpoint — only the watermarked version is served.
 *
 * Limitations (acknowledged):
 *   - A web application cannot prevent screenshots or device photography.
 *   - This is a deterrence and traceability measure, not absolute DRM.
 */
import "server-only";
import sharp from "sharp";
import crypto from "crypto";

export interface WatermarkInfo {
  username: string;
  userId: string; // full id for internal use
  userShortId: string; // first 8 chars — non-sensitive, for display
  timestamp: number;
}

// ----------------------------------------------------------------------- //
//  SVG watermark overlay
// ----------------------------------------------------------------------- //

/**
 * Generate an SVG watermark overlay. The watermark is positioned
 * semi-randomly (seeded by user id + timestamp) to vary its position
 * across pages and discourage simple cropping.
 */
function watermarkSVG(
  imgWidth: number,
  imgHeight: number,
  info: WatermarkInfo,
  seed: number,
): Buffer {
  // Seeded pseudo-random for position variation.
  const rng = mulberry32(seed);
  const margin = 40;
  const blockWidth = Math.min(320, imgWidth * 0.4);
  const blockHeight = 56;

  // Position: 3 possible zones (top, middle, bottom) × left/center/right
  const zoneY = Math.floor(rng() * 3); // 0, 1, 2
  const zoneX = Math.floor(rng() * 3); // 0, 1, 2
  const x = margin + zoneX * ((imgWidth - 2 * margin - blockWidth) / 2);
  const y = margin + zoneY * ((imgHeight - 2 * margin - blockHeight) / 2);

  // Opacity varies between 0.35 and 0.6
  const opacity = 0.35 + rng() * 0.25;

  // Rotation: slight tilt to make cropping harder
  const rotation = (rng() - 0.5) * 8; // -4 to +4 degrees

  const dateStr = new Date(info.timestamp).toISOString().slice(0, 16).replace("T", " ");
  const label = `${info.username} · ${info.userShortId} · ${dateStr}`;

  const svg = `<svg width="${imgWidth}" height="${imgHeight}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <filter id="wm-blur" x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur stdDeviation="0.5"/>
    </filter>
  </defs>
  <g transform="rotate(${rotation} ${x + blockWidth / 2} ${y + blockHeight / 2})" opacity="${opacity}">
    <rect x="${x}" y="${y}" width="${blockWidth}" height="${blockHeight}" rx="8" fill="#000" opacity="0.5"/>
    <text x="${x + 12}" y="${y + 22}" font-family="sans-serif" font-size="14" font-weight="700" fill="#fff" filter="url(#wm-blur)">Noctra</text>
    <text x="${x + 12}" y="${y + 42}" font-family="sans-serif" font-size="11" fill="#ddd" filter="url(#wm-blur)">${escapeXml(label)}</text>
  </g>
</svg>`;

  return Buffer.from(svg);
}

function escapeXml(s: string): string {
  return s.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case "<": return "&lt;";
      case ">": return "&gt;";
      case "&": return "&amp;";
      case "'": return "&apos;";
      case '"': return "&quot;";
    }
    return c;
  });
}

// Seeded PRNG (deterministic but varied).
function mulberry32(seed: number): () => number {
  return function () {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ----------------------------------------------------------------------- //
//  Apply watermark
// ----------------------------------------------------------------------- //

/**
 * Apply a personalized watermark to an image buffer.
 *
 * @param imageBuffer - The original image (PNG, WebP, JPEG, etc.)
 * @param info - Watermark info (from server-side session, never client)
 * @param pageNumber - The page number (used for seed variation)
 * @returns Watermarked image buffer in WebP format
 */
export async function applyWatermark(
  imageBuffer: Buffer,
  info: WatermarkInfo,
  pageNumber: number,
): Promise<Buffer> {
  // Load the image to get its dimensions.
  const metadata = await sharp(imageBuffer).metadata();
  const width = metadata.width || 800;
  const height = metadata.height || 1200;

  // Seed combines user id hash + page number + timestamp bucket (hour)
  // so the position changes per page but is stable within a reading session.
  const userHash = crypto.createHash("md5").update(info.userId).digest().readUInt32LE(0);
  const hourBucket = Math.floor(info.timestamp / 3_600_000);
  const seed = (userHash ^ (pageNumber * 2654435761) ^ hourBucket) >>> 0;

  const overlay = watermarkSVG(width, height, info, seed);

  // Composite the watermark over the image and output as WebP.
  return sharp(imageBuffer)
    .composite([{ input: overlay, blend: "over" }])
    .webp({ quality: 82 })
    .toBuffer();
}

/**
 * Create a WatermarkInfo object from a user record.
 * This is called server-side only — the browser never supplies this.
 */
export function makeWatermarkInfo(user: { id: string; name: string }): WatermarkInfo {
  return {
    username: user.name,
    userId: user.id,
    userShortId: user.id.slice(0, 8),
    timestamp: Date.now(),
  };
}
