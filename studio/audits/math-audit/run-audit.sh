#!/usr/bin/env bash
# Rebuild the households, run the app's engine, run the R recompute, compare. From the repo root:
#   npm run audit:math
# Needs Node, Python 3, and R with dplyr, purrr, tibble, readr and jsonlite.
set -euo pipefail
here=studio/audits/math-audit
bundle=$(mktemp -d)/engine.mjs
npx esbuild "$here/run_engine.mts" --bundle --platform=node --format=esm --outfile="$bundle" --log-level=warning
node "$bundle" "$here" --defaults
(cd "$here" && python3 make_cases.py)
node "$bundle" "$here"
Rscript "$here/recompute.R" "$here"
Rscript "$here/compare.R" "$here"
