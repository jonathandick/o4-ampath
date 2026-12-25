#!/bin/bash
# Sitting E4 of docs/design/extraction.md, part 5, the column-store half: a BOXED TRIAL.
# docs/reports/steps/extraction-e4.md says what came of it. MADE-UP DATA ONLY.
#
#   first, as in E1 and E3: reports/1a.sh; reports/measure/e1.sh seed; e1.sh make 10000;
#   e1.sh load held; and for the comparisons e3.sh ampath, e3.sh narrow, e3.sh walk
#   reports/measure/e4.sh install   the column store, pinned, into reports/measure/e4/ only
#   reports/measure/e4.sh export    the record's three tables out of MySQL as files, timed
#   reports/measure/e4.sh export2   the same by two sessions at once (the server has two processors)
#   reports/measure/e4.sh store STAGE...   stages of e4/store.ts, each timed: copy narrow flat walk ...
#   reports/measure/e4.sh theirs    E3's and AMPATH's tables out of MySQL, to compare with
#   reports/measure/e4.sh back      the packed and wide tables loaded back into MySQL (database `e4`)
#   reports/measure/e4.sh back-narrow   the narrow table too
#   reports/measure/e4.sh ampath-flat   AMPATH's own packed table alone, for the large size's comparison
#   reports/measure/e4.sh sums | sums-packed   for the large size: rows fingerprinted and added up
#   reports/measure/e4.sh remove    the files and the store (never kept in git)
#
# The rows go as files because the store's own reader of MySQL is an add-on fetched from a site
# this machine may not reach. Free text is sent as hexadecimal digits, so that a tab, a line's end,
# a backslash or the word NULL inside a text cannot be mistaken for the file's own.
# Reads `amrs` only, no lock, no index asked for. O4_E4_SIZE names the size (small if not given).
set -uo pipefail
cd "$(dirname "$0")/../.."
HERE=reports/measure
OUT=$HERE/.out
export O4_E4_SIZE=${O4_E4_SIZE:-small}
export O4_E4_FOLDER="$PWD/$OUT/e4-$O4_E4_SIZE"
mkdir -p "$O4_E4_FOLDER" $HERE/.made/e4
stopped() { echo "E4: STOPPED: $*"; exit 1; }
out_of() { # file, then a question
  docker exec -e MYSQL_PWD=made-up o4-measure-held-1 mysql -uroot --default-character-set=utf8 \
    --batch --raw --quick --skip-column-names -e "$2" > "$O4_E4_FOLDER/$1" || stopped "$1"
}
timed() { # label, then a command
  local label=$1 from to seconds
  shift
  from=$(date +%s%N)
  "$@" || stopped "$label"
  to=$(date +%s%N)
  seconds=$(awk "BEGIN{printf \"%.2f\", ($to-$from)/1e9}")
  printf '%s\t%s\t%s\t%s\n' "$O4_E4_SIZE" "$label" "$seconds" "$(date -u +%FT%TZ)" >> $OUT/e4-times.tsv
  echo "E4 ($O4_E4_SIZE): $label  $seconds s"
}
into() { docker exec -i -e MYSQL_PWD=made-up o4-measure-held-1 mysql -uroot --default-character-set=utf8 --batch --skip-column-names < "$1"; }
ANSWERS="select obs_id, person_id, encounter_id, concept_id, value_coded, value_numeric, value_datetime, hex(value_text),
  value_drug, value_modifier, obs_datetime, obs_group_id, date_created, voided from amrs.obs"
small_tables() {
  out_of encounter.tsv "select encounter_id, encounter_datetime, encounter_type, form_id, location_id, visit_id, voided from amrs.encounter"
  out_of person.tsv "select person_id, gender, birthdate, dead, death_date, voided from amrs.person"
}
one() { out_of obs-1.tsv "$ANSWERS" && small_tables; }
two() { # the answers in halves by their number, one session each
  local half first second
  half=$(docker exec -e MYSQL_PWD=made-up o4-measure-held-1 mysql -uroot --batch --skip-column-names -e "select max(obs_id) div 2 from amrs.obs")
  out_of obs-1.tsv "$ANSWERS where obs_id <= $half" &
  first=$!
  out_of obs-2.tsv "$ANSWERS where obs_id > $half" &
  second=$!
  wait $first && wait $second && small_tables
}
packing() {
  docker exec -i -e MYSQL_PWD=made-up o4-measure-held-1 mysql -uroot --default-character-set=utf8 etl \
    < reports/step-1b/.fetched/etl/etl-scripts/flat_tables/flat_obs_v1.3.sql > $OUT/e4-last.log
}
four() { # not a measure of MySQL: the check only, so the server is lent the whole machine for it
  local most part jobs=()
  docker update --cpus 4 o4-measure-held-1 > /dev/null
  most=$(docker exec -e MYSQL_PWD=made-up o4-measure-held-1 mysql -uroot --batch --skip-column-names -e "select max(obs_id) from amrs.obs")
  for part in 0 1 2 3; do
    { echo "set @after = $((most * part / 4)), @up_to = $((most * (part + 1) / 4));"; cat $HERE/e4/sums-record.sql; } |
      into /dev/stdin > "$O4_E4_FOLDER/sums-$part.tsv" &
    jobs+=($!)
  done
  for part in "${jobs[@]}"; do wait "$part" || stopped "a part of the sums"; done
  docker update --cpus 2 o4-measure-held-1 > /dev/null
  cat "$O4_E4_FOLDER"/sums-[0-3].tsv | node $HERE/e4/add.mjs
}
theirs() {
  out_of theirs-answer.tsv "select person_id, encounter_datetime, encounter_id, obs_id, encounter_type, form_id, location_id, visit_id, concept_id,
    value_kind, value_coded, value_numeric, value_datetime, hex(value_text), value_drug, value_modifier, obs_datetime, obs_group_id, group_concept_id, date_created from o4.answer"
  out_of theirs-visits.tsv "select person_id, encounter_datetime, encounter_id, encounter_type, form_id, location_id, visit_id, answers from o4.visit_record"
  out_of theirs-flat.tsv "select person_id, visit_id, encounter_id, encounter_datetime, encounter_type, location_id, hex(convert(obs using utf8)), hex(convert(obs_datetimes using utf8)), max_date_created from etl.flat_obs"
  out_of theirs-wide.tsv "select encounter_id, person_id, encounter_datetime, encounter_type, location_id, is_clinical, not_read, return_date, return_date_obs, death_date, regimen_on_record, art_start_date, art_start_rule, art_start_location_id from o4.visit_state"
}
case "${1:-}" in
  install) (cd $HERE/e4 && npm ci --ignore-scripts --no-audit --no-fund) ;;
  export) rm -f "$O4_E4_FOLDER"/obs-*.tsv; timed "export, one session" one ;;
  export2) rm -f "$O4_E4_FOLDER"/obs-*.tsv; timed "export, two sessions" two ;;
  store)
    shift
    taskset -c 0,1 node $HERE/e4/store.ts "$@"
    ;;
  theirs) theirs ;;
  back)
    timed "loaded back into MySQL: packed and wide" into $HERE/e4/back.sql
    into $HERE/e4/back-equal.sql
    ;;
  back-narrow)
    timed "loaded back into MySQL: narrow" into $HERE/e4/back-narrow.sql
    into $HERE/e4/back-narrow-equal.sql
    ;;
  sums) timed "sums over the record, by MySQL, four sessions on four processors" four ;;
  ampath-flat)
    # AMPATH's own packed table alone, UNCHANGED, from an empty `etl`, as e1.sh and e3.sh make it.
    S=reports/step-1b/.fetched/etl
    [ "$(git -C $S rev-parse HEAD)" = f2c02d9669978faa1ad926c99184a51b267ac2b7 ] && [ -z "$(git -C $S status --porcelain)" ] ||
      stopped "AMPATH's files are not the commit's (e3.sh ampath fetches them)"
    into $HERE/e4/empty-etl.sql && docker exec -i -e MYSQL_PWD=made-up o4-measure-held-1 mysql -uroot --default-character-set=utf8 etl \
      < $S/etl-scripts/flat_tables/flat_log_v1.0.sql > /dev/null || stopped "the log"
    timed "AMPATH's flat_obs" packing
    ;;
  sums-packed) timed "the packed text by MySQL, one patient in fifty" into $HERE/e4/sums-packed.sql ;;
  remove) rm -rf $OUT/e4-*/ $HERE/.made/e4 ;;
  *) sed -n '2,28p' "$0"; exit 64 ;;
esac
