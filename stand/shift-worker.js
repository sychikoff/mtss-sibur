// The public site runs the same study files as the local Odoo dispatcher.
const files = [
  "shift/engine.py", "shift/detention.py", "shift/market_study.py", "shift/run.py",
  "shift/custom_shift.py", "shift/network_model.py", "shift/config.json", "shift/network-config.json", "research/results/forecast_holdout.csv"
];
let initializing;
async function loadRuntime() {
  const sources = ["https://cdn.jsdelivr.net/pyodide/v0.29.3/full/", "https://unpkg.com/pyodide@0.29.3/"];
  for (const indexURL of sources) {
    try {
      const {loadPyodide} = await import(indexURL + "pyodide.mjs");
      return await loadPyodide({indexURL});
    } catch (error) {
      if (indexURL === sources.at(-1)) throw error;
    }
  }
}
async function initialize() {
  const [py, contents] = await Promise.all([
    loadRuntime(),
    Promise.all(files.map(async file => {
      const response = await fetch(new URL(file, self.location.href));
      if (!response.ok) throw new Error("Missing packaged study file: " + file);
      return new Uint8Array(await response.arrayBuffer());
    }))
  ]);
  py.FS.mkdirTree("/study/shift");
  py.FS.mkdirTree("/study/research/results");
  files.forEach((name, i) => py.FS.writeFile("/study/" + name, contents[i]));
  py.runPython(`import sys, json
sys.path.insert(0, "/study/shift")
from custom_shift import parameters, calculate, InvalidField
def answer(path, data):
    try:
        if path == "/api/shift/parameters":
            result = parameters()
        elif path == "/api/shift/simulate":
            result = calculate(json.loads(data))
        else:
            return (404, "{}")
        return (200, json.dumps(result, ensure_ascii=False, allow_nan=False, separators=(",", ":")))
    except InvalidField as e:
        return (422, json.dumps({"field":e.field, "error":str(e)}, ensure_ascii=False))
`);
  return py;
}
self.onmessage = async ({data}) => {
  const {id, path, body} = data;
  try {
    if (!initializing) initializing = initialize().catch(error => { initializing = undefined; throw error; });
    const py = await initializing;
    const answer = py.globals.get("answer");
    try {
      const pair = answer(path, body || "{}");
      try {
        const [status, json] = pair.toJs();
        self.postMessage({id, status, json});
      } finally { pair.destroy(); }
    } finally { answer.destroy(); }
  } catch (error) {
    console.error("Shift worker", error);
    self.postMessage({id,status:503,json:JSON.stringify({error:"Расчётное ядро недоступно. Проверьте соединение и повторите запуск."})});
  }
};
