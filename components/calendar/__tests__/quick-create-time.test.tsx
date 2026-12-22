import { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QuickCreatePopover, type QuickCreateDraft } from '../quick-create-popover';
import type { Calendar } from '@/lib/jmap/types';

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const type = (label: string, value: string) => {
  fireEvent.change(field(label), { target: { value } });
  fireEvent.blur(field(label));
};

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 21, 14, 20) }); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('the time in the quick editor', () => {
  const calendars = [{ id: 'cal', name: 'Work' }] as unknown as Calendar[];
  let draft: QuickCreateDraft;
  function Quick({ initial }: { initial: QuickCreateDraft }) {
    const [value, setValue] = useState(initial);
    draft = value;
    return <QuickCreatePopover draft={value} calendars={calendars} onChange={setValue} onSave={vi.fn()} onMoreOptions={vi.fn()} onClose={vi.fn()} />;
  }
  const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute);
  const timed = { start: at(22, 15), end: at(22, 16), title: '', calendarId: 'cal', allDay: false };

  it('moves the end with the start and sets the length by the end', () => {
    render(<Quick initial={timed} />);
    type('form.start_time', '10:00');
    expect(draft).toMatchObject({ start: at(22, 10), end: at(22, 11) });
    type('form.end_time', '12:30');
    expect(draft).toMatchObject({ start: at(22, 10), end: at(22, 12, 30) });
  });

  it('runs into the next day only for an end before the start, and comes back', () => {
    render(<Quick initial={timed} />);
    type('form.end_time', '02:00');
    expect(draft.end).toEqual(at(23, 2));
    type('form.end_time', '17:00');
    expect(draft.end).toEqual(at(22, 17));
  });

  it('switches to all day and back to a time on the same day', () => {
    render(<Quick initial={timed} />);
    fireEvent.click(screen.getByLabelText('events.all_day'));
    expect(draft).toMatchObject({ allDay: true, start: at(22, 0), end: at(22, 0) });
    expect(screen.queryByLabelText('form.start_time')).toBeNull();
    fireEvent.click(screen.getByLabelText('events.all_day'));
    expect(draft).toMatchObject({ allDay: false, start: at(22, 15), end: at(22, 16) });
  });

  it('keeps the focus in the time field while the time changes', async () => {
    render(<Quick initial={timed} />);
    await waitFor(() => expect(field('form.title')).toHaveFocus());
    field('form.start_time').focus();
    fireEvent.change(field('form.start_time'), { target: { value: '10:00' } });
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(field('form.start_time')).toHaveFocus();
  });
});
