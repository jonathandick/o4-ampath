-- Sitting E3 of docs/design/extraction.md, part 5: the narrow table of standing answers, made from
-- the copy of the record (`amrs`), and beside it one row for each visit record that has a standing
-- answer. An EXPERIMENT: nothing in the product reads these. MADE-UP DATA ONLY.
--
-- `o4.answer`: one row for each row of the record's table of answers that stands (not struck out,
-- in a visit record that is not struck out, of a person who is not struck out). A row that only
-- holds a group together (it has no value of its own) is kept, with `value_kind` 'group': AMPATH's
-- packed table takes its newest date of saving from those rows too, and a visit record whose only
-- standing rows are such rows still has a packed row.
--
-- Kept in order of patient, then the visit record's day, then the visit record, then the answer:
-- that order is the table's own (its primary key), so one patient's answers lie side by side and
-- are read oldest first with no sort.
drop database if exists o4;
create database o4 default character set utf8;

create table o4.answer (
  person_id int not null,
  encounter_datetime datetime not null,   -- the visit record's day and time
  encounter_id int not null,              -- the visit record
  obs_id int not null,                    -- the answer's own number in the record
  encounter_type int,                     -- the visit record's kind
  form_id int,                            -- the form it was entered through
  location_id int,
  visit_id int,
  concept_id int not null,                -- the question
  value_kind enum('coded','numeric','datetime','text','drug','modifier','group') not null,
  value_coded int,
  value_numeric double,
  value_datetime datetime,
  value_text text,
  value_drug int,
  value_modifier varchar(2),
  obs_datetime datetime not null,         -- the answer's own day
  obs_group_id int,                       -- the group it sits in, by that group's own number
  group_concept_id int,                   -- and that group's question
  date_created datetime not null,
  primary key (person_id, encounter_datetime, encounter_id, obs_id),
  key by_visit_record (encounter_id),
  key by_answer (obs_id)
) engine=InnoDB default charset=utf8;

insert into o4.answer
select o.person_id, e.encounter_datetime, o.encounter_id, o.obs_id, e.encounter_type, e.form_id,
  e.location_id, e.visit_id, o.concept_id,
  case when o.value_coded is not null then 'coded' when o.value_numeric is not null then 'numeric'
       when o.value_datetime is not null then 'datetime' when o.value_text is not null then 'text'
       when o.value_drug is not null then 'drug' when o.value_modifier is not null then 'modifier'
       else 'group' end,
  o.value_coded, o.value_numeric, o.value_datetime, o.value_text, o.value_drug, o.value_modifier,
  o.obs_datetime, o.obs_group_id, g.concept_id, o.date_created
from amrs.obs o
  join amrs.encounter e on e.encounter_id = o.encounter_id
  join amrs.person p on p.person_id = o.person_id
  left join amrs.obs g on g.obs_id = o.obs_group_id
where o.voided = 0 and e.voided = 0 and p.voided = 0
order by o.person_id, e.encounter_datetime, o.encounter_id, o.obs_id;

-- One row for each visit record that has a standing answer: what the walk takes as "a visit".
create table o4.visit_record (
  person_id int not null,
  encounter_datetime datetime not null,
  encounter_id int not null,
  encounter_type int,
  form_id int,
  location_id int,
  visit_id int,
  answers int not null,
  primary key (person_id, encounter_datetime, encounter_id),
  unique key by_visit_record (encounter_id)
) engine=InnoDB default charset=utf8;

insert into o4.visit_record
select person_id, encounter_datetime, encounter_id, min(encounter_type), min(form_id), min(location_id),
  min(visit_id), count(*)
from o4.answer group by person_id, encounter_datetime, encounter_id;
