-- Sitting E4: the column store's narrow table loaded back into MySQL, already in the order of its
-- key, with the same three keys as sitting E3's. MADE-UP DATA ONLY.
drop table if exists e4.answer;
create table e4.answer like o4.answer;
load data infile '/made/e4/answer.tsv' into table e4.answer character set utf8;
