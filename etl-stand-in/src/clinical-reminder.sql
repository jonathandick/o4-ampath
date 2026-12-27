SELECT
  CASE WHEN (ls.cur_arv_meds IS NULL) THEN 0 WHEN (TIMESTAMPDIFF(MONTH, ls.vl_1_date, DATE(?)) > 3) AND ls.vl_1 > 1000 AND ls.arv_start_date < ls.vl_1_date THEN 1 WHEN ls.vl_1 > 200 AND (TIMESTAMPDIFF(MONTH,ls.vl_1_date,DATE(?)) > 3) THEN 2 WHEN (TIMESTAMPDIFF(MONTH, ls.arv_start_date, ?) >= 12) AND (ls.vl_2 IS NULL) THEN 3 WHEN (ls.is_pregnant OR (t6.relationship = 2 AND TIMESTAMPDIFF(MONTH, t6.date_created, ?) BETWEEN 0 AND 24)) AND (TIMESTAMPDIFF(MONTH, ls.vl_1_date, ?) >= 6) THEN 4 WHEN (t1.is_pregnant OR (t6.relationship = 2 AND TIMESTAMPDIFF(MONTH, t6.date_created, ?) BETWEEN 0 AND 24)) AND ls.vl_1 >= 200 AND (TIMESTAMPDIFF(MONTH, ls.vl_1_date, ?) >= 3) THEN 5 WHEN (TIMESTAMPDIFF(MONTH, ls.arv_start_date, ?) = 3) AND (ls.vl_1_date IS NULL) THEN 6 WHEN (ls.cur_arv_meds <> ls.prev_arv_meds) AND ls.prev_arv_meds IS NOT NULL THEN 7 WHEN ls.vl_1 < 200  AND (TIMESTAMPDIFF(MONTH, ls.vl_1_date, DATE(?)) >= 12) THEN 8 ELSE 0 END AS `needs_vl_coded`,
  case when (timestampdiff(day,ls.vl_order_date, ?) >= 14) and (ls.vl_1_date is null or ls.vl_order_date > ls.vl_1_date) and t2.vl_error <> 1 then timestampdiff(day,ls.vl_order_date, ?) else 0 end AS `overdue_vl_lab_order`,
  DATE_ADD(ls.vl_1_date, INTERVAL 90 DAY) > NOW() AS `new_viral_load_present`,
  case when ls.cur_arv_meds is not null and ls.vl_1 > 1000 and timestampdiff(day,ls.cd4_1_date, ?) >= 90 then 1 when timestampdiff(month,ls.arv_start_date, ?) <= 12 and (ls.cd4_1_date is null or timestampdiff(month,ls.cd4_1_date, ?) > 6) then 2 when timestampdiff(month,ls.arv_start_date, ?) > 12 and (ls.cd4_1_date is null or timestampdiff(month,ls.cd4_1_date, ?) > 12) then 3 else 0 end AS `needs_cd4_count_coded`,
  TIMESTAMPDIFF(MONTH, ls.cd4_1_date,?) AS `months_since_cd4_count`,
  ls.cd4_2 AS `previous_cd4_count`,
  ls.cd4_1 AS `latest_cd4_count`,
  CASE WHEN ls.arv_start_date >= '2023-04-01' AND ls.cd4_1 IS NULL THEN 1 WHEN (ls.vl_1 > 1000) THEN 2 WHEN (TIMESTAMPDIFF(MONTH, ls.rtc_date, ?) >= 3) THEN 3 WHEN ( t11.on_cm_treatment = 1 AND t11.cm_treatment_end_date IS NULL) AND (TIMESTAMPDIFF(MONTH, ls.cd4_1_date, ?) >= 6) THEN 4 ELSE 0 END AS `get_cd4_count_coded`,
  timestampdiff(month,ls.vl_1_date, ?) AS `months_since_last_vl_date`,
  case when timestampdiff(day,ls.cd4_order_date, ?) > 30 and ls.cd4_1_date is null or ls.cd4_order_date > ls.cd4_1_date then timestampdiff(day,ls.cd4_order_date, ?) else 0 end  AS `overdue_cd4_count_lab_order`,
  TIMESTAMPDIFF(MONTH, ls.rtc_date, ?) AS `next_rtc_duration`,
  ls.ipt_start_date is not null  AS `is_on_inh_treatment`,
  case when t1.vl_1 < 200 and (timestampdiff(year,birthdate, date(?)) >= 20) and ((timestampdiff(month,t1.ipt_start_date,if(t1.ipt_completion_date is not null and (t1.tb_prophylaxis_duration = 6 or t1.tb_prophylaxis_duration is null),t1.ipt_completion_date,?)) >= 6) or (timestampdiff(month,t1.ipt_start_date,if(t1.ipt_completion_date is not null and t1.tb_prophylaxis_duration = 3,t1.ipt_completion_date,?)) >= 3)) and (timestampdiff(month,t1.vl_1_date,now()) <= 11 ) and (timestampdiff(month,t1.arv_start_date, ?) >= 12) AND p.program_id IS NULL and t10.program_id is null and DATE(t1.prev_rtc_date) = DATE(t1.encounter_datetime) then 1 else 0 end AS `qualifies_differenciated_care`,
  t1.encounter_datetime AS `last_encounter_date`,
  ls.cd4_1_date AS `latest_CD4_Date`,
  ls.ipt_start_date AS `ipt_start_date`,
  ls.ipt_stop_date AS `ipt_stop_date`,
  ls.on_ipt AS `on_ipt`,
  ls.ipt_completion_date AS `ipt_completion_date`,
  ls.tb_tx_start_date AS `tb_tx_start_date`,
  ls.tb_tx_end_date AS `tb_tx_end_date`,
  ls.on_tb_tx AS `on_tb_tx`,
  t5.birthdate AS `birth_date`,
  t5.gender AS `gender`,
  t1.person_id AS `person_id`,
  t1.uuid AS `person_uuid`,
  t1.arv_start_date AS `arv_start_date`,
  t1.cur_arv_meds AS `cur_arv_meds`,
  fli.vl_1 AS `viral_load`,
  t1.vl_order_date AS `vl_order_date`,
  fli.vl_1_date AS `last_vl_date`,
  t2.vl_error AS `vl_error`,
  t2.test_datetime AS `vl_error_date`,
  mwl.predicted_risk AS `predicted_risk`,
  mwl.predicted_prob_disengage AS `predicted_prob_disengage`,
  mwl.prediction_generated_date AS `prediction_generated_date`,
  pre_u.reschedule_appointment AS `reschedule_appointment`,
  pre_u.rescheduled_date AS `rescheduled_date`,
  DATE_FORMAT(t2.test_datetime,'%Y-%m-%d') AS `test_date`,
  t3.ordered_vl_has_error AS `ordered_vl_has_error`,
  t3.vl_error_order_date AS `vl_error_order_date`,
  case when t1.tb_prophylaxis_duration = 3 then DATE_ADD(t1.ipt_start_date, INTERVAL 90 DAY) else DATE_ADD(t1.ipt_start_date, INTERVAL 180 DAY) end AS `ipt_completion_date`,
  t1.ipt_start_date AS `ipt_start_date`,
  case when t1.tb_prophylaxis_duration = 3 then DATEDIFF(DATE_ADD(t1.ipt_start_date, INTERVAL 90 DAY), now()) else DATEDIFF(DATE_ADD(t1.ipt_start_date, INTERVAL 180 DAY), now()) end AS `inh_treatment_days_remaining`,
  case when t1.is_pregnant = 1 then 1 else 0 end AS `is_pregnant`,
  case when t6.relationship = 2 and timestampdiff(month,t6.date_created, ?) between 0 and 24 then 1 else 0 end AS `is_postnatal`,
  case when timestampdiff(month,t5.birthdate, ?) between 0 and 24 then 1 else 0 end AS `is_infant`,
  case when t9.program_id is not null AND s.antibody_screen is NULL and timestampdiff(month,t5.birthdate, ?) between 0 and 2 then 1 when t9.program_id is not null AND s.antibody_screen is NULL and timestampdiff(month,t5.birthdate, ?) = 6 then 2 when t9.program_id is not null AND s.antibody_screen is NULL and timestampdiff(month,t5.birthdate, ?) = 12 then 3 when t9.program_id is not null AND s.antibody_screen is NULL and timestampdiff(month,t5.birthdate, ?) between 18 and 24 then 4 else 0 end AS `dna_pcr_reminder`,
  case when t1.vl_1 >= 200 and (t7.program_id is null) then 1 when (t1.vl_1 < 200) and (t7.program_id is not null) then 2 when (t7.program_id is not null and t7.date_completed is null) and timestampdiff(month,t1.vl_1_date, ?) >= 3 then 3 else 0 end AS `qualifies_enhanced`,
  case when t3.gene_expert_image is not null then 1 else 0 end AS `has_gene_xpert_result`,
  case when t3.dst_image is not null then 1 else 0 end AS `has_dst_result`,
  case when ((t1.tb_prophylaxis_duration = 3 and TIMESTAMPDIFF(DAY,t1.ipt_start_date,CURDATE()) > 90) or (TIMESTAMPDIFF(DAY,t1.ipt_start_date,CURDATE()) > 180)) and t1.ipt_completion_date is null and t1.ipt_stop_date is null then 1 else 0 end AS `needs_ipt_completion`,
  t1.tb_prophylaxis_duration AS `tb_prophylaxis_duration`,
  t1.transfer_out_date AS `transfer_out_date`,
  t5.dead AS `death_status`,
  case when t1.patient_care_status in (10502,1287,9068,1593,159,5622,9083) then 1 else 0 end AS `hide_patient_reminder`,
  case when (t1.contraceptive_method in (9510,9511,9734,9735) AND t1.continue_on_fp = 1 and t1.on_modern_contraceptive is null and date(t1.encounter_datetime) not between t1.modern_contraceptive_reporting_date and date_add(t1.modern_contraceptive_reporting_date, interval 6 month)) OR (t1.contraceptive_method in (8300,5279) and t1.on_modern_contraceptive is null and date(t1.encounter_datetime) not between t1.modern_contraceptive_reporting_date and date_add(t1.modern_contraceptive_reporting_date, interval 3 month))  then 1 else 0 end AS `due_for_contraception_refill`,
  case when extract(year from (from_days(datediff(now(),t5.birthdate)))) between 10 and 49 and t5.gender = 'F' and t1.is_pregnant is null and t1.with_pregnancy_intentions is null and (t1.contraceptive_method IS NULL OR t1.contraceptive_method NOT IN (190 , 780, 907, 6218, 6217, 5841, 6717, 6718, 6725, 8134, 5274, 8300, 5279 , 5278, 5275, 5276, 6220, 6700, 6701, 9510, 9511, 9734, 9735, 10817)) then 1 else 0 end AS `not_on_modern_contraception`,
  t1.modern_contraceptive_reporting_date AS `modern_contraceptive_reporting_date`,
  t1.contraceptive_method AS `contraceptive_method`,
  date_format(t1.modern_contraceptive_method_start_date,'%d-%m-%Y') AS `modern_contraceptive_method_start_date`,
  t1.contraceptive_method AS `contraceptive_method`,
  case when t1.contraceptive_method = 9510 then '3-year implant' when t1.contraceptive_method = 9511 then '5-year implant' else null  end AS `contraception_method_name`,
  case when ((t1.contraceptive_method = 9510 AND TIMESTAMPDIFF(MONTH, t1.modern_contraceptive_method_start_date, t1.encounter_datetime) > 36) OR (t1.contraceptive_method = 9511 AND TIMESTAMPDIFF(MONTH, t1.modern_contraceptive_method_start_date, t1.encounter_datetime) > 60) OR (t1.contraceptive_method in (9734,9735) AND TIMESTAMPDIFF(MONTH, t1.modern_contraceptive_method_start_date, t1.encounter_datetime) > 120)) then 1 else 0 end AS `has_contraception_expired`,
  t12.encounter_datetime AS `last_encounter_datetime`,
  CASE WHEN t12.hpv_test_result = 1 AND TIMESTAMPDIFF(YEAR,t12.encounter_datetime, NOW()) >= 3 THEN 1 WHEN t12.hpv_test_result = 2 THEN 2 END AS `needs_hpv`,
  CASE WHEN t12.via_or_via_vili_test_result = 1 AND TIMESTAMPDIFF(YEAR,t12.encounter_datetime, NOW()) >= 1 THEN 1 WHEN t12.via_or_via_vili_test_result = 2 AND (t12.screening_method LIKE '%9434%' OR t12.screening_method LIKE '%10420%' OR t12.screening_method LIKE '%7383%') AND t12.treatment_method IN (2,3,4) THEN 2 WHEN t12.via_or_via_vili_test_result = 3 AND (t12.screening_method LIKE '%9434%' OR t12.screening_method LIKE '%10420%' OR t12.screening_method LIKE '%7383%') AND t12.treatment_method IN (2,3,4) THEN 3 END AS `needs_via_or_vili`
FROM etl.flat_hiv_summary_v15b `t1` FORCE INDEX (person_uuid)
LEFT JOIN (SELECT fli.person_id, fli.hiv_viral_load as vl_1, fli.test_datetime as vl_1_date FROM etl.flat_labs_and_imaging fli INNER JOIN (SELECT person_id, MAX(test_datetime) AS max_vl_1_date,max(encounter_id) as encounter_id FROM etl.flat_labs_and_imaging fli where fli.hiv_viral_load is not null GROUP BY person_id) max_dates ON fli.person_id = max_dates.person_id AND fli.test_datetime = max_dates.max_vl_1_date AND fli.encounter_id = max_dates.encounter_id) `fli` ON (fli.person_id = t1.person_id)
LEFT JOIN etl.flat_labs_and_imaging `s` ON (s.person_id = t1.person_id AND s.antibody_screen IS NOT NULL)
LEFT JOIN etl.flat_labs_and_imaging `t2` ON (date(t1.encounter_datetime) = date(t2.test_datetime) and t1.person_id = t2.person_id)
LEFT JOIN etl.flat_hiv_summary_v15b `ls` ON ((t1.person_id = ls.person_id AND ls.next_encounter_datetime_hiv is NULL))
LEFT JOIN amrs.person `t5` ON (t5.person_id = t1.person_id)
LEFT JOIN amrs.patient_program `p` ON (t1.person_id = p.patient_id AND p.program_id = 9 AND date_completed IS NULL)
LEFT JOIN (
SELECT
  t1.uuid AS `person_uuid`,
  t1.test_datetime AS `vl_error_order_date`,
  case when vl_error= 1 then 1 else 0 end AS `ordered_vl_has_error`,
  t1.gene_expert_image AS `gene_expert_image`,
  t1.dst_image AS `dst_image`
FROM etl.flat_labs_and_imaging `t1`
WHERE (t1.uuid = ?) and (t1.test_datetime < ?)
ORDER BY test_datetime desc
) `t3` ON (t3.person_uuid = t1.uuid)
LEFT JOIN predictions.ml_weekly_predictions `mwl` ON (mwl.person_id = t1.person_id)
LEFT JOIN etl.pre_appointment_summary `pre_s` ON (mwl.person_id = pre_s.person_id )
LEFT JOIN (SELECT ps.* FROM etl.pre_appointment_summary ps JOIN ( SELECT MAX(encounter_datetime) AS max_encounter_datetime, person_id FROM etl.pre_appointment_summary GROUP BY person_id ) latest_dates ON ps.encounter_datetime = latest_dates.max_encounter_datetime AND ps.person_id = latest_dates.person_id) `pre_u` ON (pre_s.person_id = pre_u.person_id)
LEFT JOIN amrs.relationship `t6` ON (t6.person_a = t1.person_id)
LEFT JOIN amrs.patient_program `t9` ON (t1.person_id = t9.patient_id AND t9.program_id = 29 AND t9.date_completed IS NULL)
LEFT JOIN amrs.patient_program `t10` ON (t1.person_id = t10.patient_id AND t10.program_id = 4 AND t10.date_completed IS NULL)
LEFT JOIN amrs.patient_program `t7` ON (t1.person_id = t7.patient_id AND t7.program_id = 27 AND t7.date_completed IS NULL)
LEFT JOIN etl.flat_hiv_summary_ext `t11` ON (t11.encounter_id = t1.encounter_id )
LEFT JOIN (SELECT fccs.person_id, fccs.encounter_id, fccs.encounter_datetime, fccs.hpv_test_result, fccs.via_or_via_vili_test_result, fccs.screening_method, fccs.treatment_method FROM etl.flat_cervical_cancer_screening fccs INNER JOIN (SELECT MAX(encounter_datetime) AS encounter_datetime, person_id FROM etl.flat_cervical_cancer_screening WHERE (via_or_via_vili_test_result IS NOT NULL OR hpv_test_result IS NOT NULL) GROUP BY person_id) fccs1 ON fccs1.encounter_datetime = fccs.encounter_datetime AND fccs1.person_id = fccs.person_id GROUP BY fccs.person_id) `t12` ON (t12.person_id = t1.person_id)
WHERE (t1.uuid = ? and t1.is_clinical_encounter = 1) and (t1.encounter_datetime < ?)
ORDER BY t1.encounter_datetime desc, mwl.prediction_generated_date desc
LIMIT 1
