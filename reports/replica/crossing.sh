#!/bin/bash
# The demonstrations of docs/reports/steps/start-date-crossing.md, on the replica's own server and on the
# test backend's, for each pair of character sets. In a throwaway database, dropped at the end.
# Made-up rows. Run after reports/2b.sh, which brings the server up and fetches GetValues.
#
#   reports/replica/crossing.sh            MySQL 5.7 and MariaDB
#   reports/replica/crossing.sh mysql80    MySQL 8.0, after reports/2b.sh --mysql80
#   reports/replica/crossing.sh mysql56    MySQL 5.6, after reports/2b.sh --mysql56
#
# Three rows each. "The start date": patient 8 has a typed date, patient 9 two visits and none.
# "The care status": patient 8 a transfer, patient 9 a visit and then a laboratory record.
# "No value": the HIV start date's rule; patients 8 and 9 one visit each, patient 10 two.
# What is printed is whether the last row shows patient 8's value.
# Exit 0: nothing crosses on MySQL 5.7, or 8.0 if asked, in any pair. 1: something does.
set -uo pipefail
cd "$(dirname "$0")/../.."
GET_VALUES=reports/step-1b/.fetched/etl/etl-scripts/functions/get_values.sql
status=0
for O4_REPLICA in ${1:-mysql mariadb}; do
  . reports/replica/server.sh
  echo "crossing: $O4_REPLICA $(db -N -e 'select version()')"
  for obs in latin1 utf8 utf8mb4; do
    for client in latin1 utf8 utf8mb4; do
      ask() { db --default-character-set=$client -N "$@"; }
      ask -e "drop database if exists o4_scratch; create database o4_scratch character set $obs;" &&
        ask o4_scratch < $GET_VALUES || exit 1
      said=$(ask o4_scratch << 'SQL' | tail -3 | cut -f4 | tr '\n' ' '
create table t (n int primary key, p int, d datetime, kind int, obs varchar(5000));
insert into t values
  (1, 8, '2026-03-02', 2, '!!1499=2025-06-02 00:00:00!! ## !!1088=6964!!'),
  (2, 9, '2026-01-08', 2, '!!1088=6964!!'), (3, 9, '2026-03-10', 2, '!!1088=6964!!'),
  (4, 8, '2026-03-02', 2, '!!1285=1287!!'), (5, 9, '2026-01-08', 2, '!!1088=6964!!'),
  (6, 9, '2026-03-10', 99999, '!!856=20!!'),
  (7, 8, '2026-02-10', 2, 'a'), (8, 9, '2026-02-11', 2, 'a'), (9, 10, '2026-02-12', 2, 'a'),
  (10, 10, '2026-02-13', 2, 'a');
set @p = -1, @c = -1, @v = null;
create table a as select n, @p := @c as pp, @c := p as cc,
  case when @p != @c and obs regexp "!!1499=" then @v := GetValues(obs, 1499)
       when @p != @c and obs regexp "!!1088=" then @v := "1900-01-01"
       when @v = "1900-01-01" and obs regexp "!!1499=" then @v := replace(obs, "!!", "")
       when @p = @c then @v
       else @v := null end as v from t where n <= 3 order by n;
set @p = -1, @c = -1, @v = null, @sep = " ## ";
create table b as select n, @p := @c as pp, @c := p as cc,
  case when obs regexp "!!1946=1065!!" then @v := 9036
       when obs regexp "!!1285=" then @v := replace(replace((substring_index(substring(obs, locate("!!1285=", obs)), @sep, 1)), "!!1285=", ""), "!!", "")
       when kind = 99999 and @c != @p then @v := null
       when kind = 99999 and @c = @p then @v
       else @v := 6101 end as v from t where n between 4 and 6 order by n;
set @p = -1, @c = -1, @v = null;
create table c as select n, @p := @c as pp, @c := p as cc,
  case when obs regexp "!!9203=" then @v := replace(obs, "!!", "")
       when @v is null then @v := date(d)
       when @p = @c then @v
       else @v := null end as v from t where n >= 7 order by n;
select 'start', n, '', if(v like '2025-06-02%', 'CROSSES', 'no') from a where n = 3
union all select 'care', n, '', if(v = '1287', 'CROSSES', 'no') from b where n = 6
union all select 'none', n, '', if(v = '2026-02-10', 'CROSSES', 'no') from c where n = 10;
SQL
      )
      read -r start care none <<< "$said"
      printf 'crossing:   obs %-8s client %-8s the start date: %-8s the care status: %-8s "no value": %s\n' \
        "$obs" "$client" "$start" "$care" "$none"
      case "$O4_REPLICA" in mysql | mysql80) [ "$start$care$none" = nonono ] || status=1 ;; esac
    done
  done
  db -e 'drop database if exists o4_scratch'
done
exit $status
