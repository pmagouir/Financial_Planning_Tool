# Compare the app's answers (engine.json) with the blind recompute (recompute.json).
# Usage: Rscript compare.R <dir>   Exits with status 1 if any value differs beyond tolerance.
suppressPackageStartupMessages({
  library(dplyr); library(purrr); library(tibble); library(readr); library(jsonlite)
})
dir <- commandArgs(trailingOnly = TRUE)[1]
tolerance <- 1e-6 # relative; absolute below 1

# Flatten one household to a table of (field, value). NULL becomes NA, so it is compared too.
flatten <- function(x, prefix = "") {
  if (is.null(x)) return(tibble(field = prefix, value = NA_real_))
  if (!is.list(x)) return(tibble(field = prefix, value = as.numeric(x)))
  if (length(x) == 0) return(tibble(field = character(), value = numeric()))
  keys <- names(x) %||% sprintf("%03d", seq_along(x) - 1L)
  map2(x, keys, \(v, k) flatten(v, if (prefix == "") k else paste0(prefix, "/", k))) |> list_rbind()
}
load <- function(file) {
  read_json(file.path(dir, file)) |>
    imap(\(rows, set) map(rows, \(row) {
      id <- row$id
      row$id <- NULL
      flatten(row) |> mutate(id = id, .before = 1)
    }) |> list_rbind()) |>
    list_rbind()
}

both <- full_join(load("engine.json"), load("recompute.json"),
                  by = c("id", "field"), suffix = c("_app", "_blind"), keep = FALSE) |>
  mutate(
    # The app reports the withdrawal rate as a fraction; the recompute reports percent.
    value_blind = if_else(field == "number/withdrawalRate", value_blind / 100, value_blind),
    difference = abs(value_app - value_blind),
    match = (is.na(value_app) & is.na(value_blind)) |
      coalesce(difference <= tolerance * pmax(1, abs(value_app)), FALSE),
    section = sub("/.*", "", field),
    measure = sub("/[0-9]+$", "", field)
  )

by_section <- both |>
  summarise(values = n(), matched = sum(match), differ = sum(!match), .by = section)
mismatches <- both |> filter(!match) |> select(id, field, value_app, value_blind, difference)

cat(sprintf("%s households and calculator cases, %s values compared, %s differ\n\n",
            n_distinct(both$id), format(nrow(both), big.mark = ","), format(nrow(mismatches), big.mark = ",")))
print(by_section, n = Inf)
if (nrow(mismatches) > 0) {
  cat("\nDiffering measures:\n")
  both |> filter(!match) |> summarise(values = n(), households = n_distinct(id), .by = measure) |>
    arrange(desc(households)) |> print(n = 40)
}
write_csv(mismatches, file.path(dir, "mismatches.csv"))
quit(status = as.integer(nrow(mismatches) > 0))
