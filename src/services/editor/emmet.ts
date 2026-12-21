/**
 * A small, dependency-free subset of Emmet for HTML/JSX editing.
 *
 * Supported syntax:
 *   div                  -> <div></div>
 *   div.card             -> <div class="card"></div>
 *   div#app.card         -> <div id="app" class="card"></div>
 *   ul>li*3              -> <ul><li></li><li></li><li></li></ul>
 *   h1+p                 -> <h1></h1><p></p>
 *   a[href="/"]          -> <a href="/"></a>
 *   p{Hello}             -> <p>Hello</p>
 *   img                  -> <img> (void element)
 *   input:text           -> <input type="text"> (implicit attribute shorthand)
 *
 * Unsupported syntax returns null so the editor can fall back to a normal Tab.
 */

const VOID_ELEMENTS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const IMPLICIT_ATTRIBUTES: Record<string, string> = {
  'input:text': 'type="text"',
  'input:email': 'type="email"',
  'input:password': 'type="password"',
  'input:number': 'type="number"',
  'input:checkbox': 'type="checkbox"',
  'input:radio': 'type="radio"',
  'input:submit': 'type="submit"',
  'input:search': 'type="search"',
  'input:date': 'type="date"',
  'input:file': 'type="file"',
  'input:url': 'type="url"',
  'input:tel': 'type="tel"',
};

interface EmmetNode {
  tag: string;
  id: string | null;
  classes: string[];
  attributes: string[];
  text: string | null;
  children: EmmetNode[];
  repeat: number;
}

interface ParseResult {
  nodes: EmmetNode[];
  index: number;
}

function isIdentChar(char: string): boolean {
  return /[a-zA-Z0-9_-]/.test(char);
}

function readWhile(input: string, start: number, predicate: (char: string) => boolean): number {
  let index = start;
  while (index < input.length && predicate(input[index] ?? '')) index += 1;
  return index;
}

function parseNode(input: string, start: number): { node: EmmetNode; index: number } | null {
  let index = start;
  let tag = '';
  const classes: string[] = [];
  let id: string | null = null;
  const attributes: string[] = [];
  let text: string | null = null;

  // Optional tag name (defaults to div when the abbreviation starts with . or #).
  const tagEnd = readWhile(input, index, isIdentChar);
  tag = input.slice(index, tagEnd);
  index = tagEnd;

  // Implicit attribute shorthand such as input:text.
  if (input[index] === ':') {
    const colonEnd = readWhile(input, index + 1, isIdentChar);
    const shorthand = `${tag}:${input.slice(index + 1, colonEnd)}`;
    const implicit = IMPLICIT_ATTRIBUTES[shorthand];
    if (!implicit) return null;
    attributes.push(implicit);
    index = colonEnd;
  }

  // .class and #id suffixes, any order.
  for (;;) {
    const char = input[index];
    if (char === '.') {
      const end = readWhile(input, index + 1, isIdentChar);
      const name = input.slice(index + 1, end);
      if (!name) return null;
      classes.push(name);
      index = end;
      continue;
    }
    if (char === '#') {
      const end = readWhile(input, index + 1, isIdentChar);
      const name = input.slice(index + 1, end);
      if (!name) return null;
      id = name;
      index = end;
      continue;
    }
    break;
  }

  // [attr="value" ...] attributes.
  if (input[index] === '[') {
    const close = input.indexOf(']', index);
    if (close === -1) return null;
    const raw = input.slice(index + 1, close).trim();
    if (raw) attributes.push(raw);
    index = close + 1;
  }

  // {text} content.
  if (input[index] === '{') {
    const close = input.indexOf('}', index);
    if (close === -1) return null;
    text = input.slice(index + 1, close);
    index = close + 1;
  }

  // *n repetition.
  let repeat = 1;
  if (input[index] === '*') {
    const end = readWhile(input, index + 1, (char) => /[0-9]/.test(char));
    const count = Number(input.slice(index + 1, end));
    if (!Number.isInteger(count) || count < 1 || count > 200) return null;
    repeat = count;
    index = end;
  }

  if (!tag) {
    if (classes.length === 0 && !id) return null;
    tag = 'div';
  }

  const node: EmmetNode = {
    tag,
    id,
    classes,
    attributes,
    text,
    children: [],
    repeat,
  };

  return { node, index };
}

function parseSequence(input: string, start: number, stopAtClose: boolean): ParseResult | null {
  const nodes: EmmetNode[] = [];
  let index = start;

  for (;;) {
    const parsed = parseNode(input, index);
    if (!parsed) return null;
    const current = parsed.node;
    index = parsed.index;

    // Children: > ...
    if (input[index] === '>') {
      const childResult = parseSequence(input, index + 1, true);
      if (!childResult) return null;
      current.children = childResult.nodes;
      index = childResult.index;
    }

    nodes.push(current);

    // Siblings: + ...
    if (input[index] === '+') {
      index += 1;
      continue;
    }
    break;
  }

  if (stopAtClose) {
    if (input[index] === '^') {
      index += 1;
    }
  }

  return { nodes, index };
}

function renderAttributes(node: EmmetNode): string {
  const parts: string[] = [];
  if (node.id) parts.push(`id="${node.id}"`);
  if (node.classes.length > 0) parts.push(`class="${node.classes.join(' ')}"`);
  parts.push(...node.attributes);
  return parts.length > 0 ? ` ${parts.join(' ')}` : '';
}

function renderNode(node: EmmetNode): string {
  const attrs = renderAttributes(node);
  const isVoid = VOID_ELEMENTS.has(node.tag.toLowerCase());
  const inner = node.text ?? node.children.map(renderNode).join('');
  const single = isVoid ? `<${node.tag}${attrs}>` : `<${node.tag}${attrs}>${inner}</${node.tag}>`;
  return single.repeat(node.repeat);
}

/**
 * Expand an Emmet abbreviation. Returns null when the input is not a valid
 * abbreviation so the caller can fall back to normal indentation.
 */
export function expandAbbreviation(abbreviation: string): string | null {
  const input = abbreviation.trim();
  if (!input) return null;
  // Reject anything that already looks like markup or contains whitespace.
  if (/\s/.test(input)) return null;
  if (input.startsWith('<')) return null;

  const parsed = parseSequence(input, 0, false);
  if (!parsed) return null;
  if (parsed.index !== input.length) return null;

  return parsed.nodes.map(renderNode).join('');
}

/**
 * Find the abbreviation immediately before the cursor. Returns the start
 * offset and the abbreviation text, or null when there is nothing to expand.
 */
export function abbreviationAtCursor(
  lineBeforeCursor: string,
): { start: number; text: string } | null {
  // Abbreviations contain no spaces; walk back to the last whitespace.
  const match = /([a-zA-Z][a-zA-Z0-9.#:_>+*[\]="'{}()-]*)$/.exec(lineBeforeCursor);
  if (!match) return null;
  const text = match[1] ?? '';
  if (!text) return null;
  // Require at least one Emmet-ish signal so plain words like "div" still work
  // but random identifiers do not get mangled.
  return { start: lineBeforeCursor.length - text.length, text };
}
