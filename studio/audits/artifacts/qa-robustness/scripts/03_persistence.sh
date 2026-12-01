#!/bin/zsh
# B. Persistence: each case = seed a storage file, then load the store in a FRESH process.
export PATH="/opt/homebrew/bin:$PATH"
cd /Users/prestonmagouirk/Desktop/Financial_Planning_Tool
A=studio/audits/artifacts/qa-robustness
run() { # name, seed-json, watch-json
  F=$A/storage/case.db; rm -f $F
  node --no-warnings --localstorage-file=$F $A/scripts/03_persist_seed.mjs "$2"
  echo "CASE: $1"; echo "  seeded: $2"
  echo "  result: $(node --no-warnings --localstorage-file=$F $A/scripts/03_persist_load.mts "$3" 2>&1 | tail -1)"
}
run "clean (nothing stored)" '{}' '["rent","retYear"]'
run "valid round trip" '{"finplan:rent":"2000","finplan:hasModifiedRetirement":"true"}' '["rent","hasModifiedRetirement","retHousing"]'
run "corrupted value (not JSON)" '{"finplan:rent":"2,000"}' '["rent"]'
run "corrupted value (truncated)" '{"finplan:retYear":"20"}' '["retYear"]'
run "empty string" '{"finplan:rent":""}' '["rent"]'
run "unknown extra key, valid JSON" '{"finplan:legacyField":"7"}' '["legacyField","rent"]'
run "unknown extra key, not JSON (e.g. a version tag)" '{"finplan:schema":"v2"}' '["rent"]'
run "string for a number (\"abc\")" '{"finplan:rent":"\"abc\""}' '["rent","retHousing"]'
run "numeric string for a number (\"2500\")" '{"finplan:rent":"\"2500\""}' '["rent","retHousing"]'
run "number for a boolean" '{"finplan:hasModifiedRetirement":"1","finplan:rent":"2000"}' '["hasModifiedRetirement","retHousing"]'
run "null for a number" '{"finplan:inflation":"null"}' '["inflation"]'
run "null for retYear" '{"finplan:retYear":"null"}' '["retYear"]'
run "object for a number" '{"finplan:rent":"{}"}' '["rent","retHousing"]'
run "array for a number" '{"finplan:retYear":"[]"}' '["retYear"]'
run "1e999" '{"finplan:currentPortfolio":"1e999"}' '["currentPortfolio"]'
run "-0" '{"finplan:rent":"-0"}' '["rent","retHousing"]'
run "negative" '{"finplan:rent":"-500","finplan:annualReturn":"-150"}' '["rent","retHousing","annualReturn"]'
run "fractional retYear" '{"finplan:retYear":"2049.5"}' '["retYear"]'
run "stale plan: retYear in the past" '{"finplan:retYear":"2024"}' '["retYear"]'
run "older schema: no phone/metro/household keys" '{"finplan:rent":"1800","finplan:groceries":"500"}' '["phone","metro","household","retHousing","retGroceries"]'
rm -f $A/storage/case.db
