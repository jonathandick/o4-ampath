-- Run by reports/chart.sh on the SITE's replica after each build. Made-up data only.
--
-- 1. The tables AMPATH's reminders query names (etl-stand-in/ampath/clinical-reminder-report.json)
--    and the replica does not build, each EMPTY and with only the columns the query names. With
--    them empty the unchanged query runs; the stand-in then lets through only the reminders whose
--    every input the replica truly holds (etl-stand-in/src/clinical/worked-out-here.json).
create table if not exists etl.flat_labs_and_imaging (
  person_id int, uuid char(38), encounter_id int, test_datetime datetime, hiv_viral_load double,
  vl_error int, antibody_screen int, gene_expert_image varchar(255), dst_image varchar(255)
) comment 'EMPTY, made by reports/chart.sh: the laboratory table is not built here';
create table if not exists etl.pre_appointment_summary (
  person_id int, encounter_datetime datetime, reschedule_appointment varchar(10),
  rescheduled_date datetime
) comment 'EMPTY, made by reports/chart.sh: no public program was found for it';
create table if not exists etl.flat_hiv_summary_ext (
  encounter_id int, on_cm_treatment int, cm_treatment_end_date datetime
) comment 'EMPTY, made by reports/chart.sh: no public program was found for it';
create table if not exists etl.flat_cervical_cancer_screening (
  person_id int, encounter_id int, encounter_datetime datetime, hpv_test_result int,
  via_or_via_vili_test_result int, screening_method varchar(255), treatment_method int
) comment 'EMPTY, made by reports/chart.sh: the screening table is not built here';
create table if not exists amrs.patient_program (
  patient_id int, program_id int, date_completed datetime
) comment 'EMPTY, made by reports/chart.sh: the copy of the record leaves enrolments out';
create table if not exists amrs.relationship (
  person_a int, relationship int, date_created datetime
) comment 'EMPTY, made by reports/chart.sh: the copy of the record leaves relationships out';
create database if not exists predictions;
create table if not exists predictions.ml_weekly_predictions (
  person_id int, predicted_risk varchar(40), predicted_prob_disengage double,
  prediction_generated_date datetime
) comment 'EMPTY, made by reports/chart.sh: no public program was found for it';

-- 2. The stand-in's login. It may READ the tables below and nothing else: of the person table
--    five named columns only (the four the design names, and `dead`, which AMPATH's query also
--    reads). A well-known test password; the replica answers inside Docker only. A production
--    site would not do this.
create user if not exists 'chart_reader'@'%' identified with mysql_native_password by 'ChartReader123';
grant select on etl.flat_hiv_summary_v15b to 'chart_reader'@'%';
grant select on etl.o4_copy to 'chart_reader'@'%';
grant select on etl.flat_labs_and_imaging to 'chart_reader'@'%';
grant select on etl.pre_appointment_summary to 'chart_reader'@'%';
grant select on etl.flat_hiv_summary_ext to 'chart_reader'@'%';
grant select on etl.flat_cervical_cancer_screening to 'chart_reader'@'%';
grant select on amrs.patient_program to 'chart_reader'@'%';
grant select on amrs.relationship to 'chart_reader'@'%';
grant select (person_id, uuid, birthdate, gender, dead) on amrs.person to 'chart_reader'@'%';
grant select on predictions.ml_weekly_predictions to 'chart_reader'@'%';
