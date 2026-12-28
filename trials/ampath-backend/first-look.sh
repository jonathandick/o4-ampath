#!/bin/bash
# The first look: what a freshly started trial backend holds, before anything of ours is loaded.
# Prints counts only, never a name or a value. Exits 1, and says STOP, if there is any patient,
# encounter or observation, or a person who belongs to no user.
#   trials/ampath-backend/first-look.sh
set -euo pipefail
cd "$(dirname "$0")"
sql() { docker compose exec -T db mariadb -uopenmrs -popenmrs -N -B openmrs -e "$1"; }
for t in patient person person_name person_address person_attribute patient_identifier visit \
  encounter obs orders users provider; do
  printf '%-20s %s\n' "$t" "$(sql "select count(*) from $t")"
done
strangers=$(sql 'select count(*) from person p where not exists (select 1 from users u where u.person_id = p.person_id) and not exists (select 1 from provider v where v.person_id = p.person_id)')
printf '%-20s %s\n' 'persons who are neither user nor provider' "$strangers"
if [ "$(sql 'select (select count(*) from patient) + (select count(*) from encounter) + (select count(*) from obs)')" != 0 ] ||
  [ "$strangers" != 0 ]; then
  echo 'STOP: this database is not empty of people. Shut it down and load nothing.'
  exit 1
fi
echo 'No patient, encounter or observation, and no person beyond the users and providers.'
