// Classic worker in an opaque-origin frame. Never send source to the CDN.
self.onmessage = async ({data}) => {
  try {
    const indexURL = 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
    importScripts(indexURL + 'pyodide.js');
    const py = await self.loadPyodide({ indexURL });
    py.globals.set('_ca_code', data.code);
    py.globals.set('_ca_stdin', data.stdin);
    self.postMessage({ type: 'ready' });
    const result = JSON.parse(py.runPython(data.harness));
    self.postMessage({ type: 'result', result });
  } catch (err) {
    self.postMessage({ type: 'failed', error: String(err).slice(0, 350) });
  }
};
