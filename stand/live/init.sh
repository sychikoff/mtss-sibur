#!/bin/bash
set -eu
/entrypoint.sh odoo -d mts_dispatch -i wms_mts_live --without-demo=all --no-http --stop-after-init --max-cron-threads=0
/entrypoint.sh odoo shell -d mts_dispatch --no-http --max-cron-threads=0 < /live/base/seed_odoo.py
