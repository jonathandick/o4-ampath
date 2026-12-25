-- Sitting E4: an empty `etl` for AMPATH's own program, as e1.sh and e3.sh make it. MADE-UP DATA ONLY.
drop database if exists etl;
create database etl;
create user if not exists 'replication'@'%' identified by 'made-up' account lock;
grant all on etl.* to 'replication'@'%';
grant select on amrs.* to 'replication'@'%';
