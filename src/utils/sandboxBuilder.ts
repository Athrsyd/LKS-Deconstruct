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
  var sentCount = 0;
  var MAX_LOGS = 50;
  function serialize(val) {
    var out;
    if (typeof val === 'string') out = val;
    else if (val instanceof Error) out = val.name + ': ' + val.message;
    else {
      try { out = JSON.stringify(val); } catch (e) { out = String(val); }
    }
    return out.length > 500 ? out.slice(0, 500) + '...' : out;
  }
  function emit(level, message) {
    if (sentCount >= MAX_LOGS) return;
    sentCount += 1;
    try {
      window.parent.postMessage({ source: 'lks-sandbox', level: level, message: message }, '*');
    } catch (e) {}
  }
  ['log', 'warn', 'error'].forEach(function(level) {
    var orig = console[level];
    console[level] = function() {
      var args = Array.prototype.slice.call(arguments).map(serialize);
      emit(level, args.join(' '));
      if (orig) orig.apply(console, arguments);
    };
  });
  window.addEventListener('error', function(event) {
    emit('error', event.message + (event.lineno ? ' (baris ' + event.lineno + ')' : ''));
  });
})();`;

  return `<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:;" />
    <style>${safeCss}</style>
    <script>${consoleBridge}<\/script>
  </head>
  <body>
    ${code.html}
    <script>${safeJs}<\/script>
  </body>
</html>`;
}
