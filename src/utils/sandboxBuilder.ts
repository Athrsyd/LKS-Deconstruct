export interface SandboxCode {
  html: string;
  css: string;
  js: string;
}

export interface SandboxConsoleEntry {
  id: string;
  level: 'log' | 'warn' | 'error';
  message: string;
}

export const DEFAULT_SANDBOX_CODE: SandboxCode = {
  html: `<main class="container">
  <h1>Latihan LKS</h1>
  <p>Tulis struktur HTML Anda di sini.</p>
</main>`,
  css: `body {
  font-family: system-ui, sans-serif;
  margin: 0;
  padding: 20px;
  color: #18181b;
}

.container {
  max-width: 640px;
  margin: 0 auto;
}`,
  js: `// Tulis logika Vanilla JavaScript Anda di sini
console.log('Sandbox siap!');`,
};

export function escapeClosingScriptTag(code: string): string {
  return code.replace(/<\/script/gi, '<\\/script');
}

export function buildSandboxSrcDoc(code: SandboxCode): string {
  const safeJs = escapeClosingScriptTag(code.js);
  const safeCss = code.css.replace(/<\/style/gi, '<\\/style');

  const consoleBridge = `
(function() {
  function serialize(val) {
    if (typeof val === 'string') return val;
    if (val instanceof Error) return val.name + ': ' + val.message;
    try { return JSON.stringify(val); } catch (e) { return String(val); }
  }
  ['log', 'warn', 'error'].forEach(function(level) {
    var orig = console[level];
    console[level] = function() {
      var args = Array.prototype.slice.call(arguments).map(serialize);
      try {
        window.parent.postMessage({ source: 'lks-sandbox', level: level, message: args.join(' ') }, '*');
      } catch (e) {}
      if (orig) orig.apply(console, arguments);
    };
  });
  window.addEventListener('error', function(event) {
    try {
      window.parent.postMessage({
        source: 'lks-sandbox',
        level: 'error',
        message: event.message + (event.lineno ? ' (baris ' + event.lineno + ')' : '')
      }, '*');
    } catch (e) {}
  });
})();`;

  return `<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>${safeCss}</style>
    <script>${consoleBridge}<\/script>
  </head>
  <body>
    ${code.html}
    <script>${safeJs}<\/script>
  </body>
</html>`;
}
