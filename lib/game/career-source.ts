/** A location comes from the reader that found the error, never from a guessed filename. */
export type CareerSourceTarget = {file: string; line?: number; column?: number; length?: number};

export class CareerSourceError extends Error {
  readonly target: CareerSourceTarget;

  constructor(message: string, target: CareerSourceTarget) {
    super(message);
    this.target = target;
  }
}

/** The editor normalizes CRLF to LF. Count offsets in UTF-16, as textarea does. */
export function problemAt(message: string, file: string, source: string, offset: number, length = 0) {
  if (!Number.isInteger(offset) || offset < 0 || offset > source.length) {
    return new CareerSourceError(message, {file});
  }
  const prefix = source.slice(0,offset).split(/\r\n|\n|\r/);
  const line = prefix.length, column = prefix[line-1].length + 1;
  const token = source.slice(offset,offset+length).split(/[\r\n]/,1)[0];
  return new CareerSourceError(message,{file,line,column,length: token.length});
}

// Some engines include a fragment of the player's document instead of an offset.
// Only diagnose unambiguous adjacent separators, ignoring quoted text and escapes.
function missingValue(path: string, source: string) {
  let quoted = false;
  let previous = -1;
  for (let i=0; i<source.length; i++) {
    const ch = source[i];
    if (quoted && ch === '\\') { i++; continue; }
    if (ch === '"') { quoted = !quoted; previous = i; continue; }
    if (quoted || /\s/.test(ch)) continue;
    if (source[previous] === ':' && ',}]'.includes(ch)) {
      return problemAt('missing JSON value',path,source,i,1);
    }
    if (source[previous] === ',' && '}]'.includes(ch)) {
      return problemAt('extra JSON comma',path,source,previous,1);
    }
    previous = i;
  }
}

export function readJobJson(path: string, source: string): unknown {
  try {
    return JSON.parse(source);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    const missing = missingValue(path,source);
    if (missing) throw missing;
    // Engines need not include offsets. Keep the real file even if there is no exact position.
    const at = error.message.match(/\bposition (\d+)(?:\s+\(line \d+ column \d+\))?$/);
    if (at && Number(at[1]) < source.length) throw problemAt('invalid JSON',path,source,Number(at[1]),1);
    throw new CareerSourceError('invalid JSON',{file:path});
  }
}
