import type { TaskRecord, TimeBlockRecord } from "./plannerApi";
export function localDay(date?: Date): string;
export function shift(day: string, offset: number): string;
export function week(day: string): string[];
export function minutes(time: string): number;
export function rangeError(
  start: string,
  end: string,
  blocks: TimeBlockRecord[],
): string;
export function stats(
  tasks: TaskRecord[],
  blocks: TimeBlockRecord[],
): {
  done: number;
  total: number;
  percent: number;
  planned: number;
  finished: number;
};
