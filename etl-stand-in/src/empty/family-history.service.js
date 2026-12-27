// An empty stand-in for a file of AMPATH's server that its reminders program imports and this
// repository does not keep: the family testing tables are not here, so nobody has a contact.
export class FamilyTestingService {
  getPatientContacts() {
    return Promise.resolve({ result: [] });
  }
}
