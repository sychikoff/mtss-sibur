"""Loopback-only contest dispatch: committed Odoo stock -> MQTT QoS 1 -> local read model."""
import hashlib
import hmac
import json
import logging
import mimetypes
import os
import sqlite3
import sys
import threading
import time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, unquote

import paho.mqtt.client as mqtt
import requests


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "shift"))
import custom_shift

# Interactive experiments share the CPU with the live scan and MQTT projection.
SHIFT_SLOT = threading.BoundedSemaphore(1)
EPISODE = json.loads((ROOT / "live_economics/episode.json").read_text(encoding="utf-8-sig"))
TOPIC = "mts/demo/dispatch/staged/v1"
LOOPBACK = {"localhost", "127.0.0.1", "::1"}
LOGGER = logging.getLogger("gate")


def utc_now():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def decide(snapshot):
    """Choose the earliest feasible loading start using information available at 10:00."""
    starts = {}
    for order in snapshot["orders"]:
        key = order["id"]
        truck = EPISODE["trucks"][key]
        information = EPISODE["decisionMinute"] if order["ready"] else EPISODE["manualConfirmMinute"]
        starts[key] = max(EPISODE["decisionMinute"], information, truck["arrivalMinute"],
                          truck["physicalReadyMinute"])
    first = min(starts, key=lambda k: (starts[k], EPISODE["trucks"][k]["slotMinute"], k))
    return {"order_id": first, "truck": {"A": "А", "B": "Б"}[first], "start_minute": starts[first],
            "reason": "cargo_confirmed" if first == "A" else "awaiting_last_pallet",
            "status": "recommended", "episode": EPISODE["id"]}


class Odoo:
    def __init__(self):
        self.url = os.environ.get("ODOO_URL", "http://odoo:8069")
        self.local = threading.local()

    def rpc(self, role, method, args):
        # A session belongs to this thread and role; credentials never enter the browser.
        session = getattr(self.local, role, None)
        if session is None:
            session = requests.Session()
            response = self._post(session, "/web/session/authenticate", {
                "db": "mts_dispatch", "login": "research-" + role,
                "password": os.environ[role.upper() + "_PASSWORD"]})
            if not response.get("uid"):
                raise RuntimeError("Odoo service login unavailable")
            setattr(self.local, role, session)
        try:
            return self._post(session, "/web/dataset/call_kw/mts.live.run/" + method,
                              {"model": "mts.live.run", "method": method, "args": args, "kwargs": {}})
        except Exception:
            session.close()
            setattr(self.local, role, None)
            raise

    def _post(self, session, path, params):
        response = session.post(self.url + path, json={
            "jsonrpc": "2.0", "method": "call", "params": params, "id": 1}, timeout=(4, 60))
        response.raise_for_status()
        answer = response.json()
        if "error" in answer:
            error = answer["error"]
            LOGGER.warning("Odoo %s: %s", path, error.get("data", {}).get("name", error.get("code")))
            raise RuntimeError("Odoo declined the operation")
        return answer["result"]


class Projection:
    def __init__(self, path):
        self.path = path
        with sqlite3.connect(path) as db:
            db.execute("PRAGMA journal_mode=WAL")
            db.execute("""CREATE TABLE IF NOT EXISTS events (
                seq INTEGER PRIMARY KEY, generation INTEGER NOT NULL, revision INTEGER NOT NULL,
                run_id TEXT NOT NULL, body TEXT NOT NULL, received TEXT NOT NULL,
                UNIQUE(run_id, revision))""")
            db.execute("CREATE INDEX IF NOT EXISTS active_run ON events(generation DESC, revision DESC)")

    def cursor(self):
        with sqlite3.connect(self.path) as db:
            return db.execute("SELECT COALESCE(MAX(seq),0) FROM events").fetchone()[0]

    def accept(self, packet):
        body = json.dumps(packet, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
        with sqlite3.connect(self.path, timeout=10) as db:
            seq = packet["event"]["id"]
            old = db.execute("SELECT body FROM events WHERE seq=?", (seq,)).fetchone()
            if old:
                if old[0] != body:
                    raise ValueError("Changed payload under an existing event ID")
                return
            db.execute("INSERT INTO events VALUES(?,?,?,?,?,?)", (
                seq, packet["generation"], packet["revision"], packet["run_id"], body, utc_now()))

    def state(self):
        with sqlite3.connect(self.path) as db:
            row = db.execute("SELECT run_id, body FROM events ORDER BY generation DESC, revision DESC LIMIT 1").fetchone()
            if not row:
                return {"run_id": None, "revision": 0, "generation": 0, "orders": [], "events": []}
            run, raw = row
            state = json.loads(raw)
            state.pop("event", None)
            state["events"] = []
            for body, at in db.execute("SELECT body,received FROM events WHERE run_id=? ORDER BY revision", (run,)):
                entry = json.loads(body)["event"]
                state["events"].append({**entry, "mqtt_received_at": at, "topic": TOPIC})
            state["decision"] = decide(state)
            state["links"] = {"tsd": "/tsd?run_id=" + run}
            return state


class Pipeline:
    def __init__(self, db, odoo):
        self.db = db
        self.odoo = odoo
        self.subscribed = threading.Event()
        self.odoo_ok = 0.0
        self.changed = threading.Condition()
        self.secret = os.environ["GATEWAY_PASSWORD"].encode()
        self.client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="mts-dispatch-read-model",
                                  clean_session=False, manual_ack=True)
        self.client.on_connect = self.on_connect
        self.client.on_disconnect = lambda *_: self.subscribed.clear()
        self.client.on_subscribe = self.on_subscribe
        self.client.on_message = self.on_message

    def on_connect(self, client, userdata, flags, reason, properties):
        if not reason.is_failure:
            client.subscribe(TOPIC, qos=1)

    def on_subscribe(self, client, userdata, mid, reasons, properties):
        if reasons and not any(r.is_failure for r in reasons):
            self.subscribed.set()

    def on_message(self, client, userdata, message):
        try:
            wrapper = json.loads(message.payload)
            payload = wrapper["payload"].encode()
            expected = hmac.new(self.secret, payload, hashlib.sha256).hexdigest()
            if not hmac.compare_digest(expected, wrapper["signature"]):
                raise ValueError("Invalid source signature")
            self.db.accept(json.loads(payload))
            with self.changed:
                self.changed.notify_all()
        except sqlite3.Error:
            LOGGER.exception("Storage temporarily unavailable; event remains in Odoo")
            return
        except (ValueError, KeyError, TypeError):
            LOGGER.warning("Ignored malformed message on dispatch topic")
        client.ack(message.mid, message.qos)

    def start(self):
        self.client.connect_async(os.environ.get("MQTT_HOST", "broker"), 1883, keepalive=20)
        self.client.loop_start()
        threading.Thread(target=self.worker, daemon=True).start()

    def health(self):
        mqtt_ok = self.subscribed.is_set()
        odoo_ok = time.monotonic() - self.odoo_ok < 12 if self.odoo_ok else False
        return {"mqtt_connected": mqtt_ok, "odoo_connected": odoo_ok, "healthy": mqtt_ok and odoo_ok}

    def worker(self):
        # The cursor advances only after our MQTT subscriber commits to SQLite.
        # Lost packets, reconnects and a reboot all replay from the same Odoo outbox.
        while True:
            try:
                cursor = self.db.cursor()
                event = self.odoo.rpc("gateway", "next_dispatch_event", [cursor])
                self.odoo_ok = time.monotonic()
                if not event or not self.subscribed.is_set():
                    time.sleep(.25 if event else .40)
                    continue
                body = json.dumps(event, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
                wrapper = {"payload": body, "signature": hmac.new(self.secret, body.encode(), hashlib.sha256).hexdigest()}
                self.client.publish(TOPIC, json.dumps(wrapper), qos=1).wait_for_publish(timeout=3)
                with self.changed:
                    self.changed.wait_for(lambda: self.db.cursor() >= event["event"]["id"], timeout=1.5)
            except Exception as error:
                LOGGER.warning("Outbox polling will retry (%s)", type(error).__name__)
                time.sleep(1)

    def state(self):
        return {**self.db.state(), "bridge": self.health()}

    def wait_for_revision(self, run_id, revision):
        def reached():
            state = self.db.state()
            return state["run_id"] == run_id and state["revision"] >= revision
        with self.changed:
            return self.changed.wait_for(reached, timeout=2.5)


class Handler(BaseHTTPRequestHandler):
    server_version = "MTS-local"

    def reply(self, body, mime, status=200):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def result(self, body, status=200):
        self.reply(json.dumps(body, ensure_ascii=False).encode(), "application/json; charset=utf-8", status)

    def permitted_host(self):
        try:
            return urlsplit("http://" + self.headers["Host"]).hostname in LOOPBACK
        except (TypeError, ValueError):
            return False

    def do_GET(self):
        if not self.permitted_host():
            return self.result({"status": "invalid_host"}, 403)
        path = unquote(urlsplit(self.path).path)
        if path == "/api/shift/parameters":
            return self.result(custom_shift.parameters())
        if path == "/api/live/state":
            return self.result(self.server.pipe.state())
        if path == "/api/live/health":
            h = self.server.pipe.health()
            return self.result(h, 200 if h["healthy"] else 503)
        if path == "/tsd":
            file = ROOT / "live/terminal.html"
        else:
            rel = path.lstrip("/") or "index.html"
            file = (ROOT / rel).resolve()
            if (not file.is_relative_to(ROOT) or file.suffix.lower() not in {
                    ".html", ".js", ".css", ".ttf", ".csv", ".json", ".png", ".svg", ".md"}
                    or any(p.startswith(".") for p in Path(rel).parts)
                    or ("/" in rel and rel.split("/")[0] not in {"assets", "research", "shift", "live_economics"})):
                return self.result({"status": "not_found"}, 404)
        if not file.is_file():
            return self.result({"status": "not_found"}, 404)
        self.reply(file.read_bytes(), mimetypes.guess_type(file.name)[0] or "application/octet-stream")

    def do_POST(self):
        origin = self.headers.get("Origin")
        if (not self.permitted_host() or (origin is not None and origin != "http://" + self.headers.get("Host", ""))
                or self.headers.get("Sec-Fetch-Site") == "cross-site"):
            return self.result({"status": "forbidden_origin"}, 403)
        if self.headers.get_content_type() != "application/json":
            return self.result({"status": "json_required"}, 415)
        path = urlsplit(self.path).path
        try:
            n = int(self.headers.get("Content-Length", "0"))
            if n < 2 or n > (32_768 if path == "/api/shift/simulate" else 2048):
                raise ValueError()
            data = json.loads(self.rfile.read(n))
            if not isinstance(data, dict):
                raise ValueError()
        except (ValueError, TypeError):
            return self.result({"status": "invalid_request"}, 400)
        if path == "/api/shift/simulate":
            if not SHIFT_SLOT.acquire(blocking=False):
                return self.result({"error": "Идёт другой расчёт смены. Повторите после его завершения."}, 429)
            try:
                report = custom_shift.calculate(data)
            except custom_shift.InvalidField as error:
                return self.result({"field": error.field, "error": str(error)}, 422)
            finally:
                SHIFT_SLOT.release()
            return self.result(report)
        pipe = self.server.pipe
        try:
            if path == "/api/live/session":
                if "previous_run_id" not in data:
                    return self.result({"status": "previous_run_required"}, 400)
                response = pipe.odoo.rpc("tsd", "start_show", [data["previous_run_id"] or False])
            elif path == "/api/live/scan":
                response = pipe.odoo.rpc("tsd", "scan_show", [data.get("run_id"), data.get("barcode")])
            else:
                return self.result({"status": "not_found"}, 404)
            code = {"created": 201, "accepted": 200, "duplicate": 200,
                    "stale_session": 409, "unknown_pallet": 404, "pallet_blocked": 422,
                    "invalid_barcode": 400}.get(response["status"], 500)
            if code < 300:
                response["projected"] = pipe.wait_for_revision(response["run_id"], response["revision"])
            return self.result(response, code)
        except (requests.RequestException, RuntimeError):
            return self.result({"status": "odoo_unavailable"}, 503)

    def log_message(self, *_):
        pass


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    state = Projection("/state/projection.db")
    pipeline = Pipeline(state, Odoo())
    pipeline.start()
    http = ThreadingHTTPServer(("0.0.0.0", 8185), Handler)
    http.pipe = pipeline
    http.serve_forever()
