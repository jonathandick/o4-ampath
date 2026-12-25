-- Sitting E4, the large size: the wide table by E3's walk beside the one by the store's own words,
-- every column of every row. Two writings of the rules that share no code. MADE-UP DATA ONLY.
create or replace temp table equality as
select (select count(*) from visit_state) as "the walk's rows", (select count(*) from wide_by_sql) as "the store's own",
  (select count(*) from (select * from visit_state intersect all select * from wide_by_sql)) as "the same in every column";
