-- Sitting E4: the column store's packed and wide tables loaded back into MySQL, into tables of the
-- same shape and keys as sitting E3's, in a database of their own. MADE-UP DATA ONLY.
drop database if exists e4;
create database e4 default character set utf8;
create table e4.flat_obs like o4.flat_obs;
create table e4.visit_state like o4.visit_state;
load data infile '/made/e4/flat.tsv' into table e4.flat_obs character set utf8;
load data infile '/made/e4/wide.tsv' into table e4.visit_state character set utf8;
