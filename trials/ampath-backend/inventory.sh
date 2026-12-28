#!/bin/bash
# What the trial backend holds: core version, modules, counts, and how many of the concept
# identifiers that AMPATH's 125 form files name are in it (the list is the engine's own,
# engine/harness/forms-dictionary/ampath-dictionary.json; its content is not used, only its keys).
# Reads only, but for one temporary table. Prints counts and versions, never a person.
#   trials/ampath-backend/inventory.sh
set -euo pipefail
cd "$(dirname "$0")"
url="${OPENMRS_URL:-http://localhost:8090/openmrs}"
sql() { docker compose exec -T db mariadb -uopenmrs -popenmrs -N -B openmrs "$@"; }
get() { curl -s -m 60 -u admin:Admin123 "$url/ws/rest/v1/$1"; }

echo '== core'
get systeminformation | grep -oE '"SystemInfo.OpenMRSInstallation.openmrsVersion": *"[^"]*"|openmrsVersion[^,]*' | head -1
echo '== modules'
get 'module?v=custom:(uuid,version,started)&limit=100' | node -e '
  const { results } = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
  results.sort((a, b) => a.uuid.localeCompare(b.uuid));
  for (const m of results) console.log(`${m.uuid} ${m.version} ${m.started ? "started" : "NOT STARTED"}`);
  console.log(`${results.length} modules, ${results.filter((m) => m.started).length} started`);'
echo '== counts (all / not retired)'
for t in concept form encounter_type location order_type visit_type drug privilege role; do
  if [ "$t" = privilege ] || [ "$t" = role ]; then
    printf '%-16s %s\n' "$t" "$(sql -e "select count(*) from $t")"
  else
    printf '%-16s %s\n' "$t" "$(sql -e "select concat(count(*), ' / ', sum(retired = 0)) from $t")"
  fi
done
echo '== the concepts AMPATH'"'"'s 125 forms name'
{
  echo 'create temporary table named (id varchar(80) collate utf8mb4_general_ci, source varchar(30));'
  node -e '
    const { concepts } = JSON.parse(require("node:fs").readFileSync("../../engine/harness/forms-dictionary/ampath-dictionary.json", "utf8"));
    const q = (s) => `\x27${s.replaceAll("\x27", "\x27\x27")}\x27`;
    const rows = Object.entries(concepts).map(([id, c]) => `(${q(id)},${q(c.source)})`);
    console.log(`insert into named values ${rows.join(",")};`);'
  cat <<'SQL'
select concat_ws(' ', rpad(source, 20, ' '), count(*), 'named,', sum(found), 'found') from (
  select n.source, (
    exists (select 1 from concept c where c.uuid = n.id collate utf8mb4_general_ci)
    or exists (
      select 1 from concept_reference_map m
      join concept_reference_term t on t.concept_reference_term_id = m.concept_reference_term_id
      join concept_reference_source s on s.concept_source_id = t.concept_source_id
      join concept_map_type mt on mt.concept_map_type_id = m.concept_map_type_id
      where n.id like '%:%' and mt.name = 'SAME-AS'
        and concat(s.name, ':', t.code) = n.id collate utf8mb4_general_ci)
  ) as found from named n) x group by source with rollup;
SQL
} | sql
