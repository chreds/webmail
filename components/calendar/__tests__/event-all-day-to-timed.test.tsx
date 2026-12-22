import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EventModal } from '../event-modal';
import { defaultTimesOn } from '@/lib/calendar-event-length';
import type { CalendarEvent } from '@/lib/jmap/types';

// An all-day event was 00:00 to 23:59 in the form, so once it was timed, a
// start at 10:00 moved its end to 09:59 the next day.

const allDayEvent = {
  id: 'event', uid: 'event', '@type': 'Event', title: 'Costco',
  start: '2026-12-22T00:00:00', duration: 'P1D', timeZone: null,
  showWithoutTime: true, calendarIds: { cal: true },
  description: '', participants: null, alerts: null, recurrenceRules: null,
} as unknown as CalendarEvent;

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const type = (label: string, value: string) => {
  fireEvent.change(field(label), { target: { value } });
  fireEvent.blur(field(label));
};

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 21, 14, 20) }); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('turning an all-day event into a timed one', () => {
  function edit(event: CalendarEvent) {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<EventModal event={event} startInEditMode calendars={[]} onSave={onSave} onClose={vi.fn()} />);
    fireEvent.click(screen.getByLabelText('events.all_day'));
    return async () => {
      fireEvent.click(screen.getByRole('button', { name: 'form.save' }));
      await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
      return onSave.mock.calls[0][0];
    };
  }

  it('suggests a time on the same day and stays there when the start moves', async () => {
    const save = edit(allDayEvent);
    expect([field('form.start_time').value, field('form.end_time').value]).toEqual(['15:00', '16:00']);
    type('form.start_time', '10:00');
    expect(field('form.end_time').value).toBe('11:00');
    expect(screen.queryByLabelText('form.end_date')).toBeNull();
    expect(await save()).toMatchObject({ start: '2026-12-22T10:00:00', duration: 'PT1H', showWithoutTime: false });
  });

  it('keeps times already set when All day is ticked and unticked again', () => {
    edit(allDayEvent);
    type('form.start_time', '10:00');
    fireEvent.click(screen.getByLabelText('events.all_day'));
    fireEvent.click(screen.getByLabelText('events.all_day'));
    expect([field('form.start_time').value, field('form.end_time').value]).toEqual(['10:00', '11:00']);
  });

  it('keeps the days of an event over several days', () => {
    edit({ ...allDayEvent, duration: 'P3D' });
    expect(field('form.end_date').value).toBe('12/24/2026');
  });
});

describe('defaultTimesOn', () => {
  it('is the next full hour, or 9:00 when that would leave the day', () => {
    const day = new Date(2026, 11, 22);
    expect(defaultTimesOn(day, 60, new Date(2026, 11, 21, 14, 20)).start).toEqual(new Date(2026, 11, 22, 15));
    for (const hour of [22, 23]) {
      expect(defaultTimesOn(day, 60, new Date(2026, 11, 21, hour, 20)))
        .toEqual({ start: new Date(2026, 11, 22, 9), end: new Date(2026, 11, 22, 10) });
    }
  });
});
