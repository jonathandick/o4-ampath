// What the chart's reminders rest on, asked of the stand-in for AMPATH's report server at the one
// address it answers: the same address, with the same day, that AMPATH's reminders module asks.
// So the line speaks of exactly the answer the reminders beside it were drawn from. The reminders
// themselves are not read here.
import { callBackend } from '@o4/backend';

/**
 * Gives one of:
 *   { state: 'answered', o4 }     the stand-in's own block beside AMPATH's answer
 *   { state: 'no table' }         it failed because no copy of the record has been taken
 *   { state: 'could not be read' } it failed otherwise, and said so itself
 *   { state: 'not answering' }    something else answered in its place, or nothing did
 */
export async function basisOfReminders(patientUuid, day, signal) {
  try {
    const answer = await callBackend(`/etl/patient/${patientUuid}/hiv-clinical-reminder/${day}`, {
      signal,
    });
    return answer?.o4?.standIn === true
      ? { state: 'answered', o4: answer.o4 }
      : { state: 'not answering' };
  } catch (refused) {
    const said = refused?.responseBody?.o4;
    if (said?.standIn !== true) return { state: 'not answering' };
    return { state: said.basis?.state === 'no table' ? 'no table' : 'could not be read' };
  }
}
