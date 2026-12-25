-- Sitting E4: the store's narrow table as a file MySQL's own loader reads. MADE-UP DATA ONLY.
copy (select * replace (replace(replace(replace(value_text, chr(92), chr(92) || chr(92)), chr(9), chr(92) || 't'), chr(10), chr(92) || 'n') as value_text)
    from answer order by person_id, encounter_datetime, encounter_id, obs_id)
  to '../../.made/e4/answer.tsv' (format csv, header false, delimiter '\t', quote '', escape '', nullstr '\N');
