const DEFAULT_TEXT = '#c0bdc6';

function color(value: unknown, under: number[]): number[] | null {
  if (typeof value !== 'string' || !/^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.test(value.trim())) return null;
  let hex = value.trim().slice(1);
  if (hex.length <= 4) hex = [...hex].map(part => part + part).join('');
  const alpha = hex.length === 8 ? parseInt(hex.slice(6), 16) / 255 : 1;
  return [0, 2, 4].map((offset, index) => Math.round(parseInt(hex.slice(offset, offset + 2), 16) * alpha + under[index] * (1 - alpha)));
}
function luminance(rgb: number[]): number {
  const linear = rgb.map(value => { const s = value / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}
function contrast(a: number[], b: number[]): number {
  const first = luminance(a), second = luminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}
const hex = (rgb: number[]) => '#' + rgb.map(value => value.toString(16).padStart(2, '0')).join('');

export function footerColors(theme: any): { background: string; text: string } {
  const background = color(theme?.footer_background_color, [23, 16, 44]) || [23, 16, 44];
  const requested = color(theme?.footer_text_color || DEFAULT_TEXT, background);
  const dark = [23, 16, 44], light = [255, 255, 255];
  // Retain an accessible brand color; otherwise choose the higher-contrast foreground.
  const fallback = contrast(background, dark) >= contrast(background, light) ? dark : light;
  return { background: hex(background), text: hex(requested && contrast(background, requested) >= 4.5 ? requested : fallback) };
}

export function isPlaceholderColumn(column: any): boolean {
  return /^column\s*\d+$/i.test(String(column?.header || '').trim())
    && (!Array.isArray(column.items) || column.items.every((item: any) =>
      !item || /^(?:static\s*text|link\s*text)?$/i.test(String(item.label || '').trim())));
}
