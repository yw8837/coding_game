import {problemAt} from './career-source.ts';

/** A single .gallery rule. The guide, customer screen and delivery test share these declarations. */
export const GALLERY_SCREENS = [320, 768, 1200] as const;
type Declaration = { text: string; start: number; end: number };
type Bounds = { percent: number; pixels: number };
const file = 'gallery.css';

function declarations(css: string) {
  if (typeof css !== 'string' || css.length > 20_000) throw new Error('missing or oversized file');
  // Keep original character offsets, including comments next to the active value.
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, comment => ' '.repeat(comment.length));
  const rule = stripped.match(/^\s*\.gallery\s*\{([^{}]*)\}\s*$/);
  if (!rule) throw new Error('one .gallery rule required');
  const fields = new Map<string, Declaration>();
  let offset = stripped.indexOf('{') + 1;
  for (const part of rule[1].split(';')) {
    if (part.trim()) {
      const match = part.match(/^\s*(width|max-width|padding|box-sizing)\s*:\s*([^:;]+)$/i);
      if (!match || !match[2].trim()) {
        const start = offset + part.search(/\S/);
        const token = part.trim().split(/[\s:]/,1)[0];
        throw problemAt('unsupported CSS declaration',file,css,start,token.length);
      }
      const text = match[2].trim();
      const start = offset + part.length - match[2].trimStart().length;
      fields.set(match[1].toLowerCase(), { text, start, end: start + text.length });
    }
    offset += part.length + 1;
  }
  return fields;
}

// A responsive width is bounded by a share of the screen, a pixel length or both.
// The simulator never attaches a player-written rule to the game document.
function lengthValue(text: string): Bounds | null {
  const match = text.match(/^(\d+(?:\.\d+)?|\.\d+)(px|%)$/i);
  if (!match) return null;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount) || amount > 10_000_000) return null;
  return match[2] === '%' ? { percent: amount, pixels: Infinity } : { percent: Infinity, pixels: amount };
}

function both(a: Bounds, b: Bounds): Bounds {
  return { percent: Math.min(a.percent,b.percent), pixels: Math.min(a.pixels,b.pixels) };
}

function widthValue(text: string): Bounds | null {
  const min = text.match(/^min\(([^(),]+),([^(),]+)\)$/i);
  if (!min) return lengthValue(text);
  const left = lengthValue(min[1].trim()), right = lengthValue(min[2].trim());
  return left && right ? both(left,right) : null;
}

export function galleryRule(css: string) {
  const fields = declarations(css);
  const width = fields.get('width')?.text ?? '';
  const max = fields.get('max-width')?.text ?? 'none';
  const model = fields.get('box-sizing')?.text.toLowerCase();
  const reject = (key: string, message: string) => {
    const field = fields.get(key);
    return field ? problemAt(message,file,css,field.start,field.text.length) : new Error(message);
  };
  const size = widthValue(width);
  if (!size) throw reject('width','invalid gallery width');
  const cap = max.toLowerCase() === 'none' ? null : lengthValue(max);
  if (!cap && max.toLowerCase() !== 'none') throw reject('max-width','invalid gallery cap');
  const padding = lengthValue(fields.get('padding')?.text ?? '0px');
  if (!padding || !Number.isFinite(padding.pixels)) throw reject('padding','invalid gallery padding');
  if (model !== 'border-box' && model !== 'content-box') throw reject('box-sizing','invalid gallery model');
  return { width, max, model, bounds: cap ? both(size,cap) : size, pad: padding.pixels };
}

export function measureGallery(rule: ReturnType<typeof galleryRule>, screen: number) {
  const capped = Math.min(screen * rule.bounds.percent / 100, rule.bounds.pixels);
  const content = Math.max(0, capped - (rule.model === 'border-box' ? 2 * rule.pad : 0));
  const total = content + 2 * rule.pad;
  return { total, content, expected: Math.min(900, screen), spill: Math.max(0, total - screen) };
}

export function validGalleryInput(property: string, value: string) {
  if (property === 'box-sizing') return /^(?:content-box|border-box)$/i.test(value);
  return property === 'width' && widthValue(value) !== null;
}

export function galleryField(css: string, property: string, replacement?: string) {
  const field = declarations(css).get(property);
  if (!field) throw new Error('format');
  const value = replacement ?? field.text;
  const content = replacement === undefined ? css : css.slice(0, field.start) + value + css.slice(field.end);
  const rule = galleryRule(content);
  // This step tests the width before padding. The next step covers the box model.
  const correct = property === 'width'
    ? rule.bounds.percent === 100 && rule.bounds.pixels === 900
    : property === 'box-sizing' && rule.model === 'border-box';
  return { content, value, correct };
}
