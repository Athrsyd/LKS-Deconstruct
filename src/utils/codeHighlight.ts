export type HighlightLanguage = 'html' | 'css' | 'js';

export interface CodeToken {
  text: string;
  className: string;
}

const JS_KEYWORDS = new Set([
  'async',
  'await',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'default',
  'delete',
  'do',
  'else',
  'export',
  'extends',
  'false',
  'finally',
  'for',
  'from',
  'function',
  'if',
  'import',
  'in',
  'instanceof',
  'let',
  'new',
  'null',
  'of',
  'return',
  'static',
  'super',
  'switch',
  'this',
  'throw',
  'true',
  'try',
  'typeof',
  'undefined',
  'var',
  'void',
  'while',
  'yield',
]);

const COLOR = {
  plain: 'text-zinc-100',
  punctuation: 'text-zinc-400',
  comment: 'text-zinc-500 italic',
  tag: 'text-rose-400',
  attrName: 'text-amber-300',
  string: 'text-emerald-400',
  keyword: 'text-fuchsia-400',
  number: 'text-amber-300',
  fn: 'text-sky-400',
  cssProp: 'text-sky-400',
  cssSelector: 'text-amber-300',
  doctype: 'text-fuchsia-400',
} as const;

function pushToken(tokens: CodeToken[], text: string, className: string): void {
  if (!text) return;
  const last = tokens[tokens.length - 1];
  if (last && last.className === className) {
    last.text += text;
  } else {
    tokens.push({ text, className });
  }
}

function tokenizeJs(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let i = 0;

  while (i < code.length) {
    const ch = code[i];

    // Whitespace
    if (/\s/.test(ch)) {
      const start = i;
      while (i < code.length && /\s/.test(code[i])) i++;
      pushToken(tokens, code.slice(start, i), COLOR.plain);
      continue;
    }

    // Single-line comment
    if (ch === '/' && code[i + 1] === '/') {
      const end = code.indexOf('\n', i);
      const next = end === -1 ? code.length : end;
      pushToken(tokens, code.slice(i, next), COLOR.comment);
      i = next;
      continue;
    }

    // Multi-line comment
    if (ch === '/' && code[i + 1] === '*') {
      const end = code.indexOf('*/', i + 2);
      const next = end === -1 ? code.length : end + 2;
      pushToken(tokens, code.slice(i, next), COLOR.comment);
      i = next;
      continue;
    }

    // Strings & template literals
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      const start = i;
      i++;
      while (i < code.length) {
        if (code[i] === '\\') {
          i += 2;
          continue;
        }
        if (code[i] === quote) {
          i++;
          break;
        }
        i++;
      }
      pushToken(tokens, code.slice(start, i), COLOR.string);
      continue;
    }

    // Numbers
    if (/\d/.test(ch)) {
      const match = code.slice(i).match(/^(?:0x[\da-fA-F]+|\d+(?:\.\d+)?)/);
      if (match) {
        pushToken(tokens, match[0], COLOR.number);
        i += match[0].length;
        continue;
      }
    }

    // Identifiers & keywords
    if (/[a-zA-Z_$]/.test(ch)) {
      const match = code.slice(i).match(/^[a-zA-Z_$][\w$]*/);
      if (match) {
        const word = match[0];
        const nextChar = code.slice(i + word.length).match(/^\s*\(/);
        const className = JS_KEYWORDS.has(word)
          ? COLOR.keyword
          : nextChar
            ? COLOR.fn
            : COLOR.plain;
        pushToken(tokens, word, className);
        i += word.length;
        continue;
      }
    }

    // Punctuation & operators
    if (/[{}()[\].,:;+\-*/%=!<>&|?~^]/.test(ch)) {
      pushToken(tokens, ch, COLOR.punctuation);
      i++;
      continue;
    }

    pushToken(tokens, ch, COLOR.plain);
    i++;
  }

  return tokens;
}

function tokenizeCss(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let i = 0;
  let braceDepth = 0;

  while (i < code.length) {
    const ch = code[i];

    if (/\s/.test(ch)) {
      const start = i;
      while (i < code.length && /\s/.test(code[i])) i++;
      pushToken(tokens, code.slice(start, i), COLOR.plain);
      continue;
    }

    if (ch === '/' && code[i + 1] === '*') {
      const end = code.indexOf('*/', i + 2);
      const next = end === -1 ? code.length : end + 2;
      pushToken(tokens, code.slice(i, next), COLOR.comment);
      i = next;
      continue;
    }

    if (ch === '"' || ch === "'") {
      const quote = ch;
      const start = i;
      i++;
      while (i < code.length) {
        if (code[i] === '\\') {
          i += 2;
          continue;
        }
        if (code[i] === quote) {
          i++;
          break;
        }
        i++;
      }
      pushToken(tokens, code.slice(start, i), COLOR.string);
      continue;
    }

    if (ch === '{') {
      braceDepth++;
      pushToken(tokens, ch, COLOR.punctuation);
      i++;
      continue;
    }

    if (ch === '}') {
      braceDepth = Math.max(0, braceDepth - 1);
      pushToken(tokens, ch, COLOR.punctuation);
      i++;
      continue;
    }

    if (ch === '@') {
      const match = code.slice(i).match(/^@[a-zA-Z-]+/);
      if (match) {
        pushToken(tokens, match[0], COLOR.keyword);
        i += match[0].length;
        continue;
      }
    }

    if (ch === ':' || ch === ';' || ch === ',') {
      pushToken(tokens, ch, COLOR.punctuation);
      i++;
      continue;
    }

    if (braceDepth === 0) {
      const selectorMatch = code.slice(i).match(/^[^/{}@"';\s]+/);
      if (selectorMatch) {
        pushToken(tokens, selectorMatch[0], COLOR.cssSelector);
        i += selectorMatch[0].length;
        continue;
      }
    } else {
      // Property name inside declaration block (followed by colon before semicolon/newline)
      const propMatch = code.slice(i).match(/^(--?[a-zA-Z0-9_-]+|[a-zA-Z-]+)(?=\s*:)/);
      if (propMatch) {
        pushToken(tokens, propMatch[0], COLOR.cssProp);
        i += propMatch[0].length;
        continue;
      }

      // Hex colors or numbers with units
      const valueNumMatch = code
        .slice(i)
        .match(/^(?:#[\da-fA-F]{3,8}|-?\d+(?:\.\d+)?(?:px|rem|em|vh|vw|%|s|ms|fr|deg)?)/);
      if (valueNumMatch) {
        pushToken(tokens, valueNumMatch[0], COLOR.number);
        i += valueNumMatch[0].length;
        continue;
      }

      const wordMatch = code.slice(i).match(/^[a-zA-Z_-][\w-]*/);
      if (wordMatch) {
        const nextParen = code[i + wordMatch[0].length] === '(';
        pushToken(tokens, wordMatch[0], nextParen ? COLOR.fn : COLOR.string);
        i += wordMatch[0].length;
        continue;
      }
    }

    pushToken(tokens, ch, COLOR.plain);
    i++;
  }

  return tokens;
}

function tokenizeHtmlTag(tagSource: string): {
  tokens: CodeToken[];
  tagName: string;
  isClosing: boolean;
  isSelfClosing: boolean;
} {
  const tokens: CodeToken[] = [];
  let i = 0;

  const openMatch = tagSource.match(/^<\/?/);
  const openBracket = openMatch ? openMatch[0] : '<';
  const isClosing = openBracket === '</';
  pushToken(tokens, openBracket, COLOR.punctuation);
  i += openBracket.length;

  const nameMatch = tagSource.slice(i).match(/^[a-zA-Z][a-zA-Z0-9:-]*/);
  const tagName = nameMatch ? nameMatch[0].toLowerCase() : '';
  if (nameMatch) {
    pushToken(tokens, nameMatch[0], COLOR.tag);
    i += nameMatch[0].length;
  }

  while (i < tagSource.length) {
    const ch = tagSource[i];

    if (/\s/.test(ch)) {
      const start = i;
      while (i < tagSource.length && /\s/.test(tagSource[i])) i++;
      pushToken(tokens, tagSource.slice(start, i), COLOR.plain);
      continue;
    }

    if (tagSource.slice(i) === '/>' || tagSource.slice(i) === '>') {
      pushToken(tokens, tagSource.slice(i), COLOR.punctuation);
      i = tagSource.length;
      break;
    }

    if (ch === '=') {
      pushToken(tokens, '=', COLOR.punctuation);
      i++;
      continue;
    }

    if (ch === '"' || ch === "'") {
      const quote = ch;
      const start = i;
      i++;
      while (i < tagSource.length) {
        if (tagSource[i] === quote) {
          i++;
          break;
        }
        i++;
      }
      pushToken(tokens, tagSource.slice(start, i), COLOR.string);
      continue;
    }

    const attrMatch = tagSource.slice(i).match(/^[a-zA-Z_:@.][\w:.-]*/);
    if (attrMatch) {
      pushToken(tokens, attrMatch[0], COLOR.attrName);
      i += attrMatch[0].length;
      continue;
    }

    pushToken(tokens, ch, COLOR.punctuation);
    i++;
  }

  return {
    tokens,
    tagName,
    isClosing,
    isSelfClosing: tagSource.endsWith('/>'),
  };
}

function findTagEnd(code: string, startIndex: number): number {
  let i = startIndex + 1;
  let quote: '"' | "'" | null = null;
  while (i < code.length) {
    const ch = code[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '>') {
      return i + 1;
    }
    i++;
  }
  return code.length;
}

function tokenizeHtml(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let i = 0;

  while (i < code.length) {
    if (code.startsWith('<!--', i)) {
      const end = code.indexOf('-->', i + 4);
      const next = end === -1 ? code.length : end + 3;
      pushToken(tokens, code.slice(i, next), COLOR.comment);
      i = next;
      continue;
    }

    if (/^<!doctype/i.test(code.slice(i))) {
      const end = findTagEnd(code, i);
      pushToken(tokens, code.slice(i, end), COLOR.doctype);
      i = end;
      continue;
    }

    if (code[i] === '<' && /^<\/?[a-zA-Z]/.test(code.slice(i))) {
      const tagEnd = findTagEnd(code, i);
      const tagSource = code.slice(i, tagEnd);
      const parsedTag = tokenizeHtmlTag(tagSource);
      for (const token of parsedTag.tokens) {
        pushToken(tokens, token.text, token.className);
      }
      i = tagEnd;

      // Highlight embedded <script> or <style> contents
      if (
        !parsedTag.isClosing &&
        !parsedTag.isSelfClosing &&
        (parsedTag.tagName === 'script' || parsedTag.tagName === 'style')
      ) {
        const closeRegex = new RegExp(`</${parsedTag.tagName}\\s*>`, 'i');
        const rest = code.slice(i);
        const closeMatch = rest.match(closeRegex);
        if (closeMatch && typeof closeMatch.index === 'number') {
          const innerCode = rest.slice(0, closeMatch.index);
          const innerTokens =
            parsedTag.tagName === 'script' ? tokenizeJs(innerCode) : tokenizeCss(innerCode);
          for (const token of innerTokens) {
            pushToken(tokens, token.text, token.className);
          }
          i += closeMatch.index;
        }
      }
      continue;
    }

    const nextTag = code.indexOf('<', i + 1);
    const next = nextTag === -1 ? code.length : nextTag;
    pushToken(tokens, code.slice(i, next), COLOR.plain);
    i = next;
  }

  return tokens;
}

export function tokenizeCode(code: string, language: HighlightLanguage): CodeToken[] {
  switch (language) {
    case 'html':
      return tokenizeHtml(code);
    case 'css':
      return tokenizeCss(code);
    case 'js':
      return tokenizeJs(code);
  }
}
