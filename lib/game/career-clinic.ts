import {problemAt} from './career-source.ts';

/** Read the clinic's restricted form as text. Never render a player's HTML. */
type Control = 'label' | 'input' | 'button';
type Span = { start: number; end: number };

function element(source: string, tag: Control | 'form') {
  const found = source.match(new RegExp('<' + tag + '\\b[^>]*>', 'i'));
  if (!found) throw new Error('format');
  const offset = found.index!;
  const attrs: Record<string, string> = Object.create(null);
  const ranges = new Map<string, Span>();
  const body = found[0].replace(/\/?\s*>$/, '');
  // Consume whole quoted values, including words that look like other attributes.
  const attr = /\s+([\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let match: RegExpExecArray | null;
  let end = tag.length + 1;
  while ((match = attr.exec(body))) {
    const name = match[1].toLowerCase();
    if (match.index !== end) throw new Error('format');
    if (Object.hasOwn(attrs, name)) {
      const start = offset + match.index + match[0].search(/\S/);
      throw problemAt('duplicate HTML attribute','booking.html',source,start,name.length);
    }
    attrs[name] = match[2] ?? match[3] ?? match[4] ?? '';
    end = attr.lastIndex;
    ranges.set(name, { start: offset + match.index, end: offset + end });
  }
  if (body.slice(end).trim()) throw new Error('format');
  if (Object.hasOwn(attrs, 'style')) throw new Error('inline CSS is outside the supported form grammar');
  return { attrs, ranges, insertAt: offset + body.length };
}

export function clinicForm(html: string) {
  if (typeof html !== 'string' || html.length > 20_000) throw new Error('missing or oversized file');
  const source = html.replace(/<!--[\s\S]*?-->/g, comment => comment.replace(/[^\r\n]/g,' '));
  if (/<\s*(script|iframe|object|embed|style)\b|\bon\w+\s*=|javascript\s*:|<\s*link\b/i.test(source)) {
    throw new Error('active HTML is not supported');
  }
  const body = source.match(/^\s*<form\b[^>]*>([\s\S]*)<\/form\s*>\s*$/i)?.[1];
  const captions = body?.match(/^\s*<label\b[^>]*>([^<]+)<\/label\s*>\s*<input\b[^>]*>\s*<button\b[^>]*>([^<]+)<\/button\s*>\s*$/i);
  if (!captions) throw new Error('supported form requires one label, input and button inside the same form');
  const form = element(source, 'form').attrs;
  const fields = { label: element(source, 'label'), input: element(source, 'input'), button: element(source, 'button') };
  const label = fields.label.attrs, input = fields.input.attrs, button = fields.button.attrs;
  const belongs = (attrs: Record<string, string>) => !Object.hasOwn(attrs, 'form') || (!!form.id && attrs.form === form.id);
  const visible = (attrs: Record<string, string>) => !Object.hasOwn(attrs, 'hidden') && !Object.hasOwn(attrs, 'inert');
  const usable = (attrs: Record<string, string>) => visible(form) && visible(attrs) && belongs(attrs)
    && !Object.hasOwn(attrs, 'disabled');
  const validation = !Object.hasOwn(form, 'novalidate') && !Object.hasOwn(button, 'formnovalidate');
  const labelText = captions[1].trim(), buttonText = captions[2].trim();
  const namedField = !!input.id && !/\s/.test(input.id) && label.for === input.id
    && ![form,label,button].some(element => element.id === input.id);
  const textInput = (input.type ?? 'text').toLowerCase() === 'text';
  const checks = {
    label: visible(label) && usable(input) && namedField && textInput && input.name === 'name' && !!labelText,
    input: usable(input) && validation && !Object.hasOwn(input, 'readonly') && Object.hasOwn(input, 'required') && textInput,
    // A button without a type submits its own form unless it is a command button.
    button: usable(button) && !!buttonText && (button.type?.toLowerCase() === 'submit'
      || (button.type === undefined && !Object.hasOwn(button,'command') && !Object.hasOwn(button,'commandfor'))),
  };
  return { fields, checks, labelText, buttonText };
}

export function clinicId(value: string) {
  return /^[\p{L}\p{M}\p{N}_.:-]+$/u.test(value);
}

export function clinicField(html: string, tag: Control, attribute: string, replacement?: boolean | string) {
  const parsed = clinicForm(html);
  const field = parsed.fields[tag];
  const current = attribute === 'required' ? Object.hasOwn(field.attrs, attribute) : field.attrs[attribute] ?? '';
  if (replacement === undefined || current === replacement) return { content: html, value: current, correct: parsed.checks[tag] };
  if (attribute === 'for' && (typeof replacement !== 'string' || !clinicId(replacement))) throw new Error('format');
  if (attribute === 'type' && (typeof replacement !== 'string' || !/^[a-z]+$/i.test(replacement))) throw new Error('format');
  const span = field.ranges.get(attribute) ?? { start: field.insertAt, end: field.insertAt };
  const change = attribute === 'required' ? (replacement ? ' required' : '') : ' ' + attribute + '="' + replacement + '"';
  const content = html.slice(0, span.start) + change + html.slice(span.end);
  return { content, value: replacement, correct: clinicForm(content).checks[tag] };
}
