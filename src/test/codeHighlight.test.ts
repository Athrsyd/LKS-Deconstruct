import { describe, expect, it } from 'vitest';
import { tokenizeCode } from '../utils/codeHighlight';

describe('tokenizeCode', () => {
  it('memberi warna sintaks HTML dan mempertahankan seluruh karakter secara utuh', () => {
    const html = `<!-- Header -->\n<section id="hero" class="card">\n  <h1>Halo LKS</h1>\n</section>`;
    const tokens = tokenizeCode(html, 'html');

    expect(tokens.map((t) => t.text).join('')).toBe(html);
    expect(tokens.some((t) => t.text === 'section' && t.className.includes('rose'))).toBe(true);
    expect(tokens.some((t) => t.text === 'class' && t.className.includes('amber'))).toBe(true);
    expect(tokens.some((t) => t.text === '"card"' && t.className.includes('emerald'))).toBe(true);
    expect(tokens.some((t) => t.text === '<!-- Header -->' && t.className.includes('zinc-500'))).toBe(true);
  });

  it('mewarnai blok style dan script di dalam HTML serta mempertahankan teks asli', () => {
    const html = `<style>.box { display: grid; }</style>\n<script>const score = 10;</script>`;
    const tokens = tokenizeCode(html, 'html');

    expect(tokens.map((t) => t.text).join('')).toBe(html);
    expect(tokens.some((t) => t.text === 'display' && t.className.includes('sky'))).toBe(true);
    expect(tokens.some((t) => t.text === 'const' && t.className.includes('fuchsia'))).toBe(true);
  });

  it('memberi warna sintaks CSS dan JS secara utuh', () => {
    const css = `.grid { gap: 16px; color: #2563eb; }`;
    const cssTokens = tokenizeCode(css, 'css');
    expect(cssTokens.map((t) => t.text).join('')).toBe(css);
    expect(cssTokens.some((t) => t.text === 'gap' && t.className.includes('sky'))).toBe(true);

    const js = `function add(a) {\n  return a + 1;\n}`;
    const jsTokens = tokenizeCode(js, 'js');
    expect(jsTokens.map((t) => t.text).join('')).toBe(js);
    expect(jsTokens.some((t) => t.text === 'function' && t.className.includes('fuchsia'))).toBe(true);
  });
});
