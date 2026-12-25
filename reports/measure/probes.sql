-- Sitting E1: two small questions asked beside AMPATH's programs, not in them. Made-up data only.
--   docker exec -i o4-measure-unheld-1 mysql -uroot -pmade-up -vvv < reports/measure/probes.sql
-- 1. What one search of the packed text costs, over every visit record: a pattern as the summary
--    writes them, the same question without a pattern, and a pattern put together afresh each row.
select sum(length(obs)) from etl.flat_obs;
select sum(obs regexp '!!5096=') from etl.flat_obs;
select sum(obs regexp '!!99999999=') from etl.flat_obs;
select sum(locate('!!5096=', obs) > 0) from etl.flat_obs;
select sum(obs regexp concat('!!', person_id * 0 + 1088, '=(6965|792|625)!!')) from etl.flat_obs;
-- 2. The search for struck-out answers as the flattening writes it, before and after an index on the
--    date of striking out. The index is taken away again.
select count(*) from amrs.obs where voided=1 and date_voided > '2026-12-25' and date_created <= '2026-12-25';
alter table amrs.obs add key o4_probe (date_voided);
select count(*) from amrs.obs where voided=1 and date_voided > '2026-12-25' and date_created <= '2026-12-25';
alter table amrs.obs drop key o4_probe;
