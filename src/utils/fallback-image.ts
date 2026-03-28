import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function splitHeadline(headline: string): string[] {
  const words = headline.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const nextLine = currentLine ? `${currentLine} ${word}` : word;
    if (nextLine.length > 22 && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = nextLine;
    }
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines.slice(0, 4);
}

export async function createFallbackIllustration(headline: string): Promise<{
  absolutePath: string;
  publicUrl: string;
}> {
  const uploadsDirectory = path.resolve(process.cwd(), 'uploads', 'generated-images');
  await mkdir(uploadsDirectory, { recursive: true });

  const fileName = `${randomUUID()}.svg`;
  const absolutePath = path.join(uploadsDirectory, fileName);
  const lines = splitHeadline(headline);

  const textLines = lines
    .map(
      (line, index) =>
        `<text x="64" y="${180 + index * 72}" fill="#f8fafc" font-family="Segoe UI, Arial, sans-serif" font-size="46" font-weight="700">${escapeHtml(line)}</text>`
    )
    .join('');

  const svg = `
<svg width="1024" height="1024" viewBox="0 0 1024 1024" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="1024" height="1024" fill="#020617"/>
  <rect width="1024" height="1024" fill="url(#paint0_linear)"/>
  <circle cx="864" cy="180" r="180" fill="#0EA5E9" fill-opacity="0.18"/>
  <circle cx="172" cy="812" r="210" fill="#F97316" fill-opacity="0.20"/>
  <rect x="48" y="48" width="928" height="928" rx="40" fill="#0F172A" fill-opacity="0.68" stroke="rgba(255,255,255,0.14)"/>
  <text x="64" y="112" fill="#7DD3FC" font-family="Segoe UI, Arial, sans-serif" font-size="24" font-weight="600" letter-spacing="6">NEWS TOPIC VISUALIZER</text>
  ${textLines}
  <text x="64" y="896" fill="#CBD5E1" font-family="Segoe UI, Arial, sans-serif" font-size="24">Fallback illustration generated locally from headline</text>
  <text x="64" y="936" fill="#94A3B8" font-family="Segoe UI, Arial, sans-serif" font-size="20">OpenAI image generation was unavailable for this request.</text>
  <defs>
    <linearGradient id="paint0_linear" x1="120" y1="96" x2="912" y2="928" gradientUnits="userSpaceOnUse">
      <stop stop-color="#0F172A"/>
      <stop offset="0.55" stop-color="#111827"/>
      <stop offset="1" stop-color="#1E293B"/>
    </linearGradient>
  </defs>
</svg>`.trim();

  await writeFile(absolutePath, svg, 'utf-8');

  return {
    absolutePath,
    publicUrl: `/uploads/generated-images/${fileName}`
  };
}
