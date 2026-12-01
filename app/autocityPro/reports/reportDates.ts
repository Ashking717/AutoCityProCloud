import { format, startOfMonth, startOfYear } from 'date-fns';

export function reportDateRange(period: 'day' | 'month' | 'year', today = new Date()) {
  const start = period === 'month' ? startOfMonth(today) : period === 'year' ? startOfYear(today) : today;

  // HTML date inputs carry calendar dates in the user's local time zone.
  return { fromDate: format(start, 'yyyy-MM-dd'), toDate: format(today, 'yyyy-MM-dd') };
}
