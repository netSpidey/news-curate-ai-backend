import { z } from 'zod';

import { DateRangePreset, DateRangeValue } from '../db/documents';

export const dateRangeInputSchema = z.object({
  preset: z.enum(['last_10_days', 'last_30_days', 'custom']),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional()
}).superRefine((value, ctx) => {
  if (value.preset === 'custom' && (!value.from || !value.to)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Custom date range requires both from and to values.'
    });
  }
});

export type DateRangeInput = z.infer<typeof dateRangeInputSchema>;

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export function resolveDateRange(input: DateRangeInput): DateRangeValue {
  const now = new Date();

  if (input.preset === 'custom' && input.from && input.to) {
    return {
      preset: input.preset,
      from: new Date(input.from).toISOString(),
      to: new Date(input.to).toISOString()
    };
  }

  const dayCountByPreset: Record<Exclude<DateRangePreset, 'custom'>, number> = {
    last_10_days: 10,
    last_30_days: 30
  };

  const days = dayCountByPreset[input.preset as Exclude<DateRangePreset, 'custom'>];
  const from = new Date(now.getTime() - days * DAY_IN_MS);

  return {
    preset: input.preset,
    from: from.toISOString(),
    to: now.toISOString()
  };
}

export function isDateWithinRange(date: string | Date, range: DateRangeValue): boolean {
  const value = new Date(date).getTime();
  return value >= new Date(range.from).getTime() && value <= new Date(range.to).getTime();
}
