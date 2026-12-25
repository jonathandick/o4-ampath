# Which database server the replica is built on, for reports/1b.sh, 2.sh and 2b.sh. Not run by
# itself: those read it with `.` from the repository's top, after setting O4_REPLICA to
#   mysql     the default: the throwaway MySQL 5.7.44 of reports/replica/docker-compose.yml, fed by
#             a copy of the tables AMPATH's programs read
#   mariadb   the way before 25 Dec 2026, kept for comparison: two databases made in the test
#             backend's own MariaDB. AMPATH's programs let one patient's value through to the next
#             patient there (docs/reports/steps/start-date-crossing.md)
# docs/reports/steps/replica-on-mysql.md says more.
export O4_REPLICA="${O4_REPLICA:-mysql}"
REPLICA_COMPOSE=reports/replica/docker-compose.yml

case "$O4_REPLICA" in
  mysql)
    # The client's character set is named: AMPATH's own is read from its public files as utf8.
    db() {
      docker compose -f $REPLICA_COMPOSE exec -T -e MYSQL_PWD=openmrs db \
        mysql --default-character-set=utf8 -uroot "$@"
    }
    ;;
  mariadb)
    db() { docker compose -f engine/openmrs/docker-compose.yml exec -T db mysql -uroot -popenmrs "$@"; }
    ;;
  *) echo "O4_REPLICA is mysql or mariadb, not $O4_REPLICA"; exit 64 ;;
esac

# Brings the replica's server up and, on MySQL, copies the tables afresh. On MariaDB nothing is
# copied: the layer's views read the backend's own tables.
replica_ready() {
  docker compose -f engine/openmrs/docker-compose.yml exec -T db mysql -uroot -popenmrs -e 'select 1' > /dev/null 2>&1 ||
    { say "STOPPED: the test backend's database does not answer. Run reports/1a.sh first."; return 1; }
  if [ "$O4_REPLICA" = mysql ]; then
    docker compose -f $REPLICA_COMPOSE up -d > reports/replica/.up.log 2>&1 ||
      { say "STOPPED: the replica's MySQL could not be started:"; tail -3 reports/replica/.up.log; return 1; }
    # The image starts a first server by itself to set its password, then the real one: the
    # real one is process 1, and only then may it be asked.
    local waited=0
    until docker compose -f $REPLICA_COMPOSE exec -T db sh -c '[ "$(cat /proc/1/comm)" = mysqld ]' 2> /dev/null &&
      db -e 'select 1' > /dev/null 2>&1; do
      waited=$((waited + 1))
      [ $waited -gt 90 ] && { say "STOPPED: the replica's MySQL does not answer"; return 1; }
      sleep 1
    done
    node reports/replica/copy.mjs > reports/replica/.copy.sql && db < reports/replica/.copy.sql ||
      { say "STOPPED: the tables could not be copied from the test backend"; return 1; }
  fi
  say "the replica's database server: $(db --batch --skip-column-names -e 'select version(), @@sql_mode' | tr '\t' ' ')"
}

# Removes what the commands made on that server.
replica_remove() {
  if [ "$O4_REPLICA" = mysql ]; then
    docker compose -f $REPLICA_COMPOSE down --volumes 2> /dev/null &&
      say "the replica's MySQL is removed with all it held; the test backend was never written"
  else
    db -e "drop database if exists etl; drop database if exists amrs; drop user if exists 'replication'@'%';" &&
      say "the databases amrs and etl and the login replication are removed; the backend's own database was never written"
  fi
}

# The guard (reports/replica/guard.mjs), after each build of the summary. On MariaDB the fault it
# looks for is known, and that way is kept to be compared with: it is said, and the run goes on.
guard() {
  node reports/replica/guard.mjs && return 0
  [ "$O4_REPLICA" = mariadb ] || { say "STOPPED: the guard refuses this build"; return 1; }
  say "  (MariaDB, kept for comparison: the run goes on)"
}

# Seventy-two numbers from 0, in words both servers take.
SEVENTY_TWO="(select a.n * 9 + b.n as n from
  (select 0 as n union select 1 union select 2 union select 3 union select 4 union select 5 union select 6 union select 7) a
  cross join (select 0 as n union select 1 union select 2 union select 3 union select 4 union select 5 union select 6 union select 7 union select 8) b) months"
