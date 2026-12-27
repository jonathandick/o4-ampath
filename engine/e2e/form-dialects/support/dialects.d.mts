// The types of dialects.mjs, which is plain JavaScript because the command is run by node alone.
import type { Kept, Reading } from './measure.js';

interface Reader {
  readForm(...args: never[]): unknown;
}
export const suiteDir: string;
export const demoDir: string;
export const ampathDir: string;
export function readJson(name: string): unknown;
export const madeUpDictionary: { about: string; concepts: Record<string, { source: string }> };
export const ampathDictionary: unknown;
export function filesIn(dir: string): string[];
export function readText(
  forms: Reader,
  file: string,
  text: string,
  dictionary: unknown,
  dialect?: string,
): Reading;
export function readDemo(forms: Reader, dialect?: string): Reading[];
export function readAmpath(forms: Reader, dialect?: string): Reading[];
export function keep(readings: Reading[]): Kept;
export const STATES: string[];
export function statesOf(readings: Reading[]): number[];
export function drawings(): Record<string, string>;
