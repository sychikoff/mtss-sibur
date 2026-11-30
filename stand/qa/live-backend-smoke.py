"""Replay the local demo, including a real MQTT outage. Run while nobody is using the demo.

python qa/live-backend-smoke.py
Requires the isolated mts-dispatch-live Compose project on the default ports.
Creates three labelled demo sessions. Leaves the final session ready for a live scan.
"""
import concurrent.futures
import json
import re
import subprocess
import time
import urllib.error
import urllib.request


URL = "http://127.0.0.1:18185/api/live/"
PROJECT = "mts-dispatch-live"


def docker(*args, stdin=None):
    p = subprocess.run(["docker", *args], input=stdin, encoding="utf-8",
                       capture_output=True, check=True, timeout=60)
    return p.stdout.strip()


def container(service):
    name = f"{PROJECT}-{service}-1"
    actual = docker("inspect", "-f", '{{ index .Config.Labels "com.docker.compose.project" }}', name)
    assert actual == PROJECT, "Smoke tests may only operate on the isolated contest project"
    return name


def api(path, body=None, origin=None):
    req = urllib.request.Request(URL + path, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Content-Type": "application/json"})
    if origin:
        req.add_header("Origin", origin)
    try:
        response = urllib.request.urlopen(req, timeout=30)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        return response.status, json.load(response)


def state():
    code, value = api("state")
    assert code == 200
    return value


def wait(predicate, seconds=35):
    end = time.monotonic() + seconds
    while time.monotonic() < end:
        try:
            answer = predicate()
            if answer:
                return answer
        except (OSError, EOFError):
            pass
        time.sleep(.15)
    raise AssertionError("Timed out waiting for the local demo")


def new_session():
    code, response = api("session", {"previous_run_id": state()["run_id"]})
    assert code == 201 and response["projected"], response
    view = state()
    assert view["run_id"] == response["run_id"] and view["decision"]["order_id"] == "B"
    assert [(o["confirmed"], o["required"]) for o in view["orders"]] == [(2, 3), (1, 1)]
    return view


def ledger(db_container, view):
    run = view["run_id"]
    barcode = view["scan_barcode"]
    assert re.fullmatch(r"MTS-[a-f0-9]{16}", run) and re.fullmatch(r"\d{18}", barcode)
    # One row per stock transfer for this package, separately from its original receipt.
    sql = f"""
        SELECT json_build_object(
          'transfer_ids', COALESCE((SELECT json_agg(id ORDER BY id) FROM stock_picking
            WHERE origin='{barcode}' AND state='done'), '[]'),
          'move_ids', COALESCE((SELECT json_agg(m.id ORDER BY m.id) FROM stock_move m
            JOIN stock_picking p ON p.id=m.picking_id WHERE p.origin='{barcode}' AND m.state='done'), '[]'),
          'audit_ids', COALESCE((SELECT json_agg(id ORDER BY id) FROM wms_research_event
            WHERE run_id='{run}' AND pallet_id='{barcode}' AND operation='place' AND status='applied'), '[]'),
          'outbox', (SELECT count(*) FROM mts_live_outbox e JOIN mts_live_run r ON e.run_id=r.id
            WHERE r.name='{run}'),
          'stock', (SELECT COALESCE(sum(q.quantity),0) FROM stock_quant q
            JOIN wms_research_pallet p ON p.package_id=q.package_id JOIN wms_research_cell c ON c.id=p.cell_id
            WHERE p.run_id='{run}' AND p.pallet_id='{barcode}' AND q.location_id=c.location_id)
        )
    """
    result = docker("exec", "-i", db_container, "psql", "-XAt", "-v", "ON_ERROR_STOP=1",
                    "-U", "odoo", "-d", "mts_dispatch", stdin=sql)
    return json.loads(result)


NATIVE_TSD = """
import datetime, json, os, sys, requests
url='http://odoo:8069'
session=requests.Session()
run,barcode,cell=sys.argv[1:]
credentials={'db':'mts_dispatch','login':'research-tsd','password':os.environ['TSD_PASSWORD']}
login=session.post(url+'/web/session/authenticate',json={'jsonrpc':'2.0','method':'call','id':1,'params':credentials},timeout=10)
assert login.json()['result']['uid']
csrf=session.get(url+'/wms/session',timeout=10).json()['csrf']
assert session.get(url+'/wms/tsd',timeout=10).ok
message={'schema_version':1,'event_id':'original-tsd-'+run+'-'+barcode,'device_id':'native-tsd-smoke',
         'run_id':run,'pallet_id':barcode,'occurred_at':datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M:%S'),
         'operation':'place','payload':{'address':cell}}
reply=session.post(url+'/wms/event',data={'message':json.dumps(message),'csrf_token':csrf},timeout=20)
print(json.dumps([reply.status_code,reply.json()]))
"""


def native_tsd(dispatch, view):
    return json.loads(docker("exec", "-i", dispatch, "python", "-", view["run_id"],
                             view["scan_barcode"], view["reserved_address"], stdin=NATIVE_TSD))


def confirmed(view, db, response):
    after = wait(lambda: (v if (v := state())["revision"] == 2 and v["run_id"] == view["run_id"] else False))
    assert after["orders"][0]["confirmed"] == 3 and after["decision"]["order_id"] == "A"
    assert len(after["events"]) == 2 and after["events"][-1]["topic"] == "mts/demo/dispatch/staged/v1"
    row = ledger(db, view)
    assert row["transfer_ids"] == [response["picking_id"]] and row["audit_ids"] == [response["audit_id"]]
    assert len(row["move_ids"]) == 1 and row["outbox"] == 2 and row["stock"] == 1
    assert after["events"][-1]["picking_id"] == response["picking_id"]
    return row


def main():
    dispatch, broker, db = (container(s) for s in ("dispatch", "broker", "db"))
    wait(lambda: api("health")[0] == 200)
    assert api("session", {"previous_run_id": None}, "https://other.invalid")[0] == 403
    view = new_session()
    data = {"run_id": view["run_id"], "barcode": view["scan_barcode"]}
    assert api("scan", {**data, "barcode": "0"*18})[0] == 404
    assert api("scan", {**data, "barcode": "abc"})[0] == 400
    assert ledger(db, view) == dict(transfer_ids=[], move_ids=[], audit_ids=[], outbox=1, stock=0)

    # Concurrent identical scans during an outage still commit one Odoo movement.
    try:
        docker("stop", broker)
        wait(lambda: not state()["bridge"]["mqtt_connected"])
        with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
            replies = list(pool.map(lambda _: api("scan", data), range(2)))
        assert all(code == 200 and not r["projected"] for code, r in replies), replies
        assert sorted(r["status"] for _, r in replies) == ["accepted", "duplicate"], replies
        accepted = next(r for _, r in replies if r["status"] == "accepted")
        assert state()["revision"] == 1 and state()["decision"]["order_id"] == "B"
        assert ledger(db, view)["transfer_ids"] == [accepted["picking_id"]]
    finally:
        docker("start", broker)
    wait(lambda: api("health")[0] == 200)
    first = confirmed(view, db, accepted)
    assert api("scan", data)[1]["status"] == "duplicate"
    docker("restart", dispatch)
    wait(lambda: api("health")[0] == 200)
    assert confirmed(view, db, accepted) == first

    # A native Odoo TSD placement (the existing /wms/event route) reaches the same topic.
    second = new_session()
    assert api("scan", data)[0] == 409
    assert api("session", {"previous_run_id": view["run_id"]})[0] == 409
    assert api("scan", {**data, "run_id": second["run_id"]})[0] == 404
    old_code, old_native = native_tsd(dispatch, view)
    assert old_code == 422 and old_native["reason"] == "stale_session", old_native
    native_code, original = native_tsd(dispatch, second)
    assert native_code == 200 and original["status"] == "applied", original
    native_row = confirmed(second, db, original)
    assert native_tsd(dispatch, second)[1]["picking_id"] == original["picking_id"]
    assert ledger(db, second) == native_row
    standby = new_session()
    print(json.dumps({"scan_with_mqtt_outage": {"run": view["run_id"], **first},
                      "native_odoo_tsd": {"run": second["run_id"], **native_row},
                      "ready_for_show": standby["run_id"]}, indent=2))


if __name__ == "__main__":
    main()
