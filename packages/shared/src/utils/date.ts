const MS_PER_DAY = 86_400_000;

export function toIsoDate(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function parseIsoDateUtc(isoDate: string): Date {
  const datePart = isoDate.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!match) {
    throw new Error(`Invalid ISO date string: "${isoDate}"`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return new Date(Date.UTC(year, month - 1, day));
}

export function addDaysToIsoDate(isoDate: string, days: number): string {
  const utc = parseIsoDateUtc(isoDate);
  utc.setUTCDate(utc.getUTCDate() + days);
  return toIsoDate(utc);
}

export function daysBetweenIsoDates(fromIsoDate: string, toIsoDateStr: string): number {
  const fromUtc = parseIsoDateUtc(fromIsoDate).getTime();
  const toUtc = parseIsoDateUtc(toIsoDateStr).getTime();
  return Math.round((toUtc - fromUtc) / MS_PER_DAY);
}

export function isDatePastDue(dueDate: string | null, todayIsoDate: string = toIsoDate()): boolean {
  if (!dueDate) {
    return false;
  }
  return daysBetweenIsoDates(dueDate, todayIsoDate) > 0;
}

export function getLastNDaysIsoDates(days: number, endIsoDate: string = toIsoDate()): string[] {
  if (days <= 0) {
    return [];
  }
  const dates: string[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    dates.push(addDaysToIsoDate(endIsoDate, -offset));
  }
  return dates;
}
