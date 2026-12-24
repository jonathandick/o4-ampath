#!/usr/bin/env node
/* global process */
// Prints the census over a folder of forms. From the repo's root:
//   npm run --silent forms:census [forms folder] [dictionary file]
// The core reads no file; this command reads them and hands the text over.
import fs from 'node:fs';
import path from 'node:path';
import { forms } from './_load.mjs';

const dir = process.argv[2] ?? 'harness/forms/ampath';
const dictionaryFile = process.argv[3] ?? 'harness/forms-dictionary/ampath-dictionary.json';
const dictionary = JSON.parse(fs.readFileSync(dictionaryFile, 'utf8'));
const entries = fs
  .readdirSync(dir)
  .filter((name) => name.endsWith('.json'))
  .sort()
  .map((name) => ({
    file: name.replace(/\.json$/, ''),
    ...forms.readForm(fs.readFileSync(path.join(dir, name), 'utf8'), dictionary),
  }));

// The forms likely in use, by the survey's own table (S9-Sa); those of them in this folder.
const SURVEY = 'docs/proposals/survey-ampath-forms-in-use-22-dec.md';
const inUse = fs
  .readFileSync(SURVEY, 'utf8')
  .split('\n')
  .map((line) => line.split('|').map((cell) => cell.trim()))
  .filter((cells) => /^\d+$/.test(cells[1] ?? '') && cells[7] === 'Likely in use')
  .map((cells) => cells[2] ?? '');
// The screen reads a form with what the server gives for the concepts the core says it names; on a
// server that has every concept, that is the dictionary file's entry for each.
const onScreen = entries
  .filter((entry) => inUse.includes(entry.file) && entry.report.held.length === 0)
  .filter((entry) => {
    const text = fs.readFileSync(path.join(dir, `${entry.file}.json`), 'utf8');
    const given = forms
      .conceptsNamed(text)
      .flatMap((id) => (dictionary.concepts[id] ? [[id, dictionary.concepts[id]]] : []));
    return forms.readForm(text, { concepts: Object.fromEntries(given) }).report.held.length === 0;
  })
  .map((entry) => entry.file);

process.stdout.write(
  forms.printCensus(entries, `AMPATH's forms (${path.basename(dir)})`, { inUse, onScreen }),
);
