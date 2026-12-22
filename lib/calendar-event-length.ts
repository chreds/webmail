import { isSameDay } from 'date-fns';
import { formatTimedDuration } from './calendar-duration';

/**
 * How long a new event lasts when nothing says otherwise: a click on a slot,
 * the quick editor, a new event in the full editor (#1318). The user picks it
 * in Settings > Calendar, in minutes.
 */
export const EVENT_LENGTHS = [15, 30, 45, 60, 90, 120] as const;
export type EventLength = typeof EVENT_LENGTHS[number];
export const DEFAULT_EVENT_LENGTH: EventLength = 60;

export function isEventLength(value: unknown): value is EventLength {
  return typeof value === 'number' && (EVENT_LENGTHS as readonly number[]).includes(value);
}

/** The length in milliseconds; the default length when `minutes` is no length the setting offers. */
export function eventLengthMs(minutes: unknown): number {
  return (isEventLength(minutes) ? minutes : DEFAULT_EVENT_LENGTH) * 60_000;
}

/** `start` (a display date) that much later on the clock. */
export function endAfterEventLength(start: Date, minutes: unknown): Date {
  const end = new Date(start);
  end.setMinutes(end.getMinutes() + eventLengthMs(minutes) / 60_000);
  return end;
}

/**
 * The time suggested on `day` when none was picked: the next full hour, for
 * the default length, or 9:00 when that would run past midnight.
 */
export function defaultTimesOn(day: Date, minutes: unknown, now: Date): { start: Date; end: Date } {
  const at = (hour: number) => {
    const start = new Date(day);
    start.setHours(hour, 0, 0, 0);
    return { start, end: endAfterEventLength(start, minutes) };
  };
  const next = at(now.getHours() + 1);
  return isSameDay(next.start, day) && isSameDay(next.end, day) ? next : at(9);
}

/** The length as a JSCalendar duration ("PT30M", "PT1H30M"). */
export function eventLengthDuration(minutes: unknown): string {
  const length = isEventLength(minutes) ? minutes : DEFAULT_EVENT_LENGTH;
  return formatTimedDuration(length);
}
