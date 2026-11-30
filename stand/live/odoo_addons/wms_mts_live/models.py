import uuid

from odoo import api, fields, models
from odoo.exceptions import AccessError


def demo_sscc(run_number, pallet_number):
    """SSCC-shaped local labels with a check digit and a session-specific serial."""
    body = f"0460000{run_number:08d}{pallet_number:02d}"
    if len(body) != 17:
        raise ValueError("Demo barcode range exhausted")
    total = sum(int(char) * (3 if i % 2 == 0 else 1) for i, char in enumerate(body))
    return body + str(-total % 10)


class GateRun(models.Model):
    _name = "mts.live.run"
    _description = "Isolated gate demonstration session"
    _order = "id desc"

    name = fields.Char(required=True, index=True)
    revision = fields.Integer(default=0)
    _name_unique = models.Constraint("UNIQUE(name)", "Session keys must be unique.")

    def _require_role(self, role):
        if not self.env.user.has_group("wms_research.role_" + role):
            raise AccessError("This operation requires the assigned warehouse role.")

    @api.model
    def start_show(self, previous_run_id):
        self._require_role("tsd")
        # A concurrent reset must retry with a fresh transaction snapshot.
        self.env.cr.execute("UPDATE wms_research_mutex SET version=version+1 WHERE id=1")
        runs = self.sudo()
        current = runs.search([], limit=1)
        if (previous_run_id or False) != (current.name or False):
            return {"status": "stale_session", "run_id": current.name or None}
        run = runs.create({"name": "MTS-" + uuid.uuid4().hex[:16]})
        run._prepare_stock()
        run._record("run_started", None, None)
        return {"status": "created", "run_id": run.name, "revision": run.revision}

    def _prepare_stock(self):
        self.ensure_one()
        env = self.env
        warehouse = env["stock.warehouse"].search([], limit=1)
        reference_buffer = env["stock.location"].search([
            ("name", "=", "WMS-R Buffer"), ("location_id", "=", warehouse.lot_stock_id.id)], limit=1)
        if not reference_buffer:
            raise ValueError("The reference stock seed must run before the show")
        # Each replay has its own stock balances, including any unfinished older episode.
        buffer = env["stock.location"].create({
            "name": self.name, "usage": "internal", "location_id": reference_buffer.id})
        product = env["product.product"].search([("default_code", "=", "REF-01")], limit=1)
        supplier = env.ref("stock.stock_location_suppliers")
        pallets = env["wms.research.pallet"].with_context(mts_preparing=True)
        for i, order in enumerate(("A", "A", "A", "B"), 1):
            code = demo_sscc(self.id, i)
            address = f"STAGE-{i:02d}"
            location = env["stock.location"].create({
                "name": address, "usage": "internal", "location_id": buffer.id})
            env["wms.research.cell"].create({
                "run_id": self.name, "name": address, "storage_group": 0, "zone": "storage",
                "distance": i, "location_id": location.id,
            })
            lot = env["stock.lot"].create({"name": self.name + "-" + code,
                                          "product_id": product.id, "company_id": env.company.id})
            package = env["stock.package"].create({"name": code})
            receipt = pallets._new_picking(env, product, 1, supplier, buffer, warehouse.in_type_id, self.name)
            pallet = pallets.create({"run_id": self.name, "pallet_id": code, "product_id": product.id,
                                     "lot_id": lot.id, "package_id": package.id, "quantity": 1,
                                     "storage_group": 0, "quality": "released", "receipt_id": receipt.id,
                                     "mts_run_id": self.id, "mts_order": order, "mts_last": i == 3})
            steps = [("receive", pallet._expected()), ("reserve", {})]
            if i != 3:
                steps.append(("place", {"address": address}))
            for operation, payload in steps:
                result = pallet._apply(pallet._show_message(operation, payload), "TSD")
                if result["status"] != "applied":
                    raise ValueError(f"Cannot prepare {operation}: {result.get('reason')}")

    @api.model
    def scan_show(self, run_id, barcode):
        self._require_role("tsd")
        if not isinstance(barcode, str) or len(barcode) != 18 or not barcode.isascii() or not barcode.isdigit():
            return {"status": "invalid_barcode"}
        self.env.cr.execute("UPDATE wms_research_mutex SET version=version+1 WHERE id=1")
        run = self.sudo().search([], limit=1)
        if not run or run.name != run_id:
            return {"status": "stale_session"}
        pallet = self.env["wms.research.pallet"].sudo().search([
            ("mts_run_id", "=", run.id), ("pallet_id", "=", barcode)], limit=1)
        if not pallet:
            return {"status": "unknown_pallet"}
        if pallet._show_staged():
            return {"status": "duplicate", "run_id": run.name, "revision": run.revision,
                    "picking_id": pallet.transfer_id.id}
        if pallet.quality != "released" or not pallet.reserved_id or pallet.receipt_id.state != "done":
            return {"status": "pallet_blocked"}
        message = pallet._show_message("place", {"address": pallet.reserved_id.name})
        result = pallet._apply(message, "TSD")
        if result["status"] != "applied":
            return {"status": "pallet_blocked", "reason": result.get("reason")}
        return {"status": "accepted", "run_id": run.name, "revision": run.revision,
                "picking_id": result["picking_id"], "audit_id": result["audit_id"]}

    def _record(self, kind, pallet, audit_id):
        self.ensure_one()
        events = self.env["mts.live.outbox"].sudo()
        if audit_id and events.search_count([("audit_id", "=", audit_id)]):
            return
        all_pallets = self.env["wms.research.pallet"].sudo().search([("mts_run_id", "=", self.id)], order="id")
        orders = []
        for order, truck in (("A", "А"), ("B", "Б")):
            members = all_pallets.filtered(lambda p: p.mts_order == order)
            items = [{"barcode": p.pallet_id, "confirmed": p._show_staged()} for p in members]
            confirmed = sum(p["confirmed"] for p in items)
            orders.append({"id": order, "truck": truck, "required": len(items), "confirmed": confirmed,
                           "ready": bool(items) and len(items) == confirmed, "pallets": items})
        target = all_pallets.filtered("mts_last").ensure_one()
        self.revision += 1
        event = events.create({"run_id": self.id, "revision": self.revision, "audit_id": audit_id})
        event_data = {"id": event.id, "type": kind, "order_id": pallet.mts_order if pallet else None,
                      "barcode": pallet.pallet_id if pallet else None, "audit_id": audit_id,
                      "picking_id": pallet.transfer_id.id if pallet else None,
                      "actor": "TSD" if pallet else "Odoo",
                      "received_at": fields.Datetime.to_string(fields.Datetime.now()).replace(" ", "T") + "Z"}
        event.payload = {"run_id": self.name, "generation": self.id, "revision": self.revision,
                         "orders": orders, "scan_barcode": target.pallet_id,
                         "reserved_address": (target.reserved_id or target.cell_id).name,
                         "event": event_data}

    @api.model
    def next_dispatch_event(self, cursor):
        self._require_role("gateway")
        item = self.env["mts.live.outbox"].sudo().search([("id", ">", int(cursor))], order="id", limit=1)
        return item.payload if item else False


class GateOutbox(models.Model):
    _name = "mts.live.outbox"
    _description = "Committed stock event for dispatch"

    run_id = fields.Many2one("mts.live.run", required=True, index=True)
    revision = fields.Integer(required=True)
    audit_id = fields.Many2one("wms.research.event", index=True)
    payload = fields.Json()
    _revision_unique = models.Constraint("UNIQUE(run_id,revision)", "Only one event per revision.")
    _audit_unique = models.Constraint("UNIQUE(audit_id)", "This scan has already been published.")


class StagePallet(models.Model):
    _inherit = "wms.research.pallet"

    mts_run_id = fields.Many2one("mts.live.run", index=True)
    mts_order = fields.Selection([("A", "Заказ А"), ("B", "Заказ Б")])
    mts_last = fields.Boolean()

    def _show_message(self, operation, payload):
        self.ensure_one()
        return {"schema_version": 1, "event_id": f"{self.run_id}-{self.pallet_id}-{operation}",
                "run_id": self.run_id, "pallet_id": self.pallet_id, "device_id": "gate-tsd",
                "occurred_at": fields.Datetime.to_string(fields.Datetime.now()),
                "operation": operation, "payload": payload}

    def _show_staged(self):
        self.ensure_one()
        return bool(self.quality == "released" and self.receipt_id.state == "done"
                    and self.transfer_id.state == "done" and self.cell_id.zone == "storage")

    def _apply(self, message, source):
        if not self.env.context.get("mts_preparing") and message["run_id"].startswith("MTS-"):
            self.env.cr.execute("UPDATE wms_research_mutex SET version=version+1 WHERE id=1")
            current = self.env["mts.live.run"].sudo().search([], limit=1)
            if not current or message["run_id"] != current.name:
                return {"status": "rejected", "reason": "stale_session"}
        result = super()._apply(message, source)
        if (result["status"] == "applied" and source == "TSD"
                and message["operation"] in ("place", "final_place")
                and not self.env.context.get("mts_preparing")):
            pallet = self.search([("run_id", "=", message["run_id"]), ("pallet_id", "=", message["pallet_id"]),
                                  ("mts_run_id", "!=", False)], limit=1)
            if pallet and pallet._show_staged():
                pallet.mts_run_id._record("pallet_staged", pallet, result["audit_id"])
        return result
