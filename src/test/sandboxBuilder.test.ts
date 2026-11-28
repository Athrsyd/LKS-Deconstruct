import { describe, expect, it } from 'vitest';
import { buildSandboxSrcDoc, escapeClosingScriptTag } from '../utils/sandboxBuilder';

describe('sandboxBuilder', () => {
  it('menggabungkan HTML, CSS, dan JS beserta console bridge dan CSP ketat', () => {
    const html = buildSandboxSrcDoc({
      html: '<div id="app">Halo</div>',
      css: '#app { color: red; }',
      js: 'console.log("ok");',
    });

    expect(html).toContain('<div id="app">Halo</div>');
    expect(html).toContain('<style>#app { color: red; }</style>');
    expect(html).toContain('console.log("ok");');
    expect(html).toContain("source: 'lks-sandbox'");
    expect(html).toContain('http-equiv="Content-Security-Policy"');
    expect(html).toContain("default-src 'none'");
  });

  it('meng-escape tag </script> di dalam JS agar tidak mematahkan srcDoc', () => {
    const escaped = escapeClosingScriptTag('const s = "</script><script>alert(1)</script>";');
    expect(escaped).not.toContain('</script>');
    expect(escaped).toContain('<\\/script>');
  });
});
