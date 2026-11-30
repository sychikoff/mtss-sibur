"use strict";

(() => {
  const loopback = ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname);
  const mode = location.protocol === "file:" ? "file" :
    loopback && location.port === "18185" ? "server" : "browser";
  window.shiftCalculationMode = mode;
  const pending = new Map();
  let worker, sequence = 0;
  function getWorker() {
    if (worker) return worker;
    worker = new Worker(new URL("shift-worker.js", document.baseURI), {type: "module"});
    worker.onmessage = ({data}) => {
      const request = pending.get(data.id);
      if (!request) return;
      request.finish();
      request.resolve(new Response(data.json, {
        status: data.status, headers: {"Content-Type": "application/json; charset=utf-8"}
      }));
    };
    worker.onerror = () => {
      for (const request of [...pending.values()]) {
        request.finish();
        request.reject(new Error("Не удалось запустить расчёт в браузере. Обновите страницу или откройте локальный стенд."));
      }
      worker.terminate();
      worker = undefined;
    };
    return worker;
  }
  window.shiftRequest = function (path, options = {}) {
    if (mode === "server") return fetch(path, options);
    if (mode !== "browser") return Promise.reject(new Error("Локальный файл содержит готовые сценарии."));
    if (options.signal?.aborted) return Promise.reject(new DOMException("Aborted", "AbortError"));
    return new Promise((resolve, reject) => {
      const target = getWorker();
      const id = ++sequence;
      function finish() {
        pending.delete(id);
        options.signal?.removeEventListener("abort", abort);
      }
      function abort() {
        finish();
        if (!pending.size) { target.terminate(); worker = undefined; }
        reject(new DOMException("Aborted", "AbortError"));
      }
      pending.set(id, {resolve, reject, finish});
      options.signal?.addEventListener("abort", abort, {once:true});
      target.postMessage({id, path, body:options.body});
    });
  };
})();
