#!/usr/bin/env node
// For the eleven modules of AMPATH's that build but had nothing behind them (site/LEFT-OUT.md):
// does the address each one calls answer on a running backend? Reads only (GET), logged in with
// the test login, and names no patient. "there": the route exists (any answer but 404, or a 404
// that is about the made-up identifier and not about the route).
//   node trials/ampath-backend/endpoints.mjs [address of the backend]
// The addresses were read on 28 Dec 2026 in the modules' public source on GitHub; the critical care
// module's source was not found there, so its rows come from AMPATH's public settings for it.
import { Buffer } from 'node:buffer';
import console from 'node:console';
import process from 'node:process';

const { fetch, AbortSignal } = globalThis;
const base = process.argv[2] ?? 'http://localhost:8090/openmrs';
const auth = `Basic ${Buffer.from('admin:Admin123').toString('base64')}`;
const none = '00000000-0000-4000-8000-000000000000';
const R = '/ws/rest/v1';
const F = '/ws/fhir2/R4';
const rows = [
  ['dispensing', `${F}/Encounter?_query=encountersWithMedicationRequests&_count=1`],
  ['dispensing', `${F}/MedicationRequest?_count=1`],
  ['dispensing', `${F}/MedicationDispense?_count=1`],
  ['dispensing', `${R}/orderentryconfig`],
  ['dispensing', `${R}/stockmanagement/stockiteminventory?limit=1`],
  ['dispensing', `${R}/stockmanagement/dispenserequest`],
  ['dispensing', `${R}/billing/bill?limit=1`],
  ['dispensing', `${R}/queue?limit=1`],
  ['dispensing', `/etl/queue-entry`],
  ['laboratory', `${R}/order?orderTypes=53eb4768-1359-11df-a1f1-0026b9348838&limit=1`],
  ['laboratory', `${R}/ordertype/53eb4768-1359-11df-a1f1-0026b9348838`],
  ['laboratory', `${R}/order/${none}/fulfillerdetails/`],
  ['labour care', `${R}/encountertype/26eeda6e-d490-47f3-bacd-058684be6d97`],
  ['labour care', `${R}/concept/a8aff9b4-1350-11df-a1f1-0026b9348838`],
  ['labour care', `${R}/concept/8f435457-3d4f-4831-9f4c-b8dec1550137`],
  ['HIE registry', '/hie/facility/search'],
  ['HIE registry', '/hie/eligibility'],
  ['procedures', `${R}/procedure?limit=1`],
  ['procedures', `${R}/proceduretype`],
  ['procedures', `${R}/ordertype/2315ab24-9a4e-4b36-b189-8e74d2c77394`],
  ['radiology', `${R}/ordertype/ff4485a4-f071-4423-aeb2-db6efce52b83`],
  ['radiology', `${R}/radiology`],
  ['radiology', `${R}/order?limit=1`],
  ['reports', '/etl/moh-740'],
  [
    'operation theatre',
    `${R}/surgicalBlock?startDatetime=2026-12-28T00:00:00.000&endDatetime=2026-12-29T00:00:00.000`,
  ],
  ['operation theatre', `${R}/surgicalAppointment/${none}`],
  ['operation theatre', `${R}/surgicalAppointmentAttributeType`],
  ['supply orders', `${R}/ordertype/58ea528c-8f62-45f0-86a2-f7d1327b8c56`],
  ['supply orders', `${R}/ordertype/a965e782-4aec-4d2a-bd29-4051dc132725`],
  ['medical supply', `${R}/commoditydispense/${none}`],
  ['medical supply', `${R}/commoditydispense?order=${none}`],
  ['medical supply', '/etl/odoo/inventory/batches'],
  ['critical care', `${R}/encountertype/27552a91-c1af-4e2e-ab60-61acc848bb41`],
  ['critical care', `${R}/encountertype/0d845779-7eb5-4ed1-89a7-435e0ab05b2c`],
  ['critical care', `${R}/visittype/be7c422a-9f7d-4817-95d0-0e4d451ad153`],
  ['critical care', `${R}/concept/a8a65f12-1350-11df-a1f1-0026b9348838`],
  ['critical care', `${R}/concept/51b77834-5396-41dc-b9d5-2e818eb7f5d6`],
];
for (const [module, path] of rows) {
  let status = 'no answer';
  let said = '';
  try {
    const res = await fetch(base + path, {
      headers: { Authorization: auth, Accept: 'application/json' },
      redirect: 'manual',
      signal: AbortSignal.timeout(20_000),
    });
    status = res.status;
    const text = await res.text();
    try {
      const body = JSON.parse(text);
      said = body.error?.message ?? body.issue?.[0]?.diagnostics ?? '';
    } catch {
      said = 'not JSON';
    }
  } catch (e) {
    said = e.name;
  }
  console.log([module, status, path, said.replaceAll(/\s+/g, ' ').slice(0, 140)].join(' | '));
}
