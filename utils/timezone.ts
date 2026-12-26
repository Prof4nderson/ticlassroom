export const RIO_TIME_ZONE = 'America/Sao_Paulo';

export type DateLike = string | number | Date | null | undefined;

type DateParts = {
  year: number;
  month: number;
  day: number;
  hour?: number;
  minute?: number;
  second?: number;
  millisecond?: number;
};

const LOCAL_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const LOCAL_DATE_TIME_RE = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?$/;
const DATE_TIME_INPUT_RE = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?$/;

const rioPartsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: RIO_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function partsInRio(date: Date): DateParts {
  const parts = rioPartsFormatter.formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value || 0);
  return {
    year: value('year'),
    month: value('month'),
    day: value('day'),
    hour: value('hour'),
    minute: value('minute'),
    second: value('second'),
  };
}

function utcFromParts(parts: DateParts): number {
  const date = new Date(0);
  date.setUTCFullYear(parts.year, parts.month - 1, parts.day);
  date.setUTCHours(parts.hour || 0, parts.minute || 0, parts.second || 0, parts.millisecond || 0);
  return date.getTime();
}

function offsetAt(epochMs: number): number {
  const wholeSecond = Math.floor(epochMs / 1000) * 1000;
  return utcFromParts(partsInRio(new Date(wholeSecond))) - wholeSecond;
}

/** Interpreta componentes sem offset como horário de parede do Rio de Janeiro. */
function instantFromRioWallTime(parts: DateParts): Date | null {
  const check = new Date(0);
  check.setUTCFullYear(parts.year, parts.month - 1, parts.day);
  check.setUTCHours(parts.hour || 0, parts.minute || 0, parts.second || 0, parts.millisecond || 0);
  if (check.getUTCFullYear() !== parts.year || check.getUTCMonth() !== parts.month - 1
      || check.getUTCDate() !== parts.day || check.getUTCHours() !== (parts.hour || 0)
      || check.getUTCMinutes() !== (parts.minute || 0) || check.getUTCSeconds() !== (parts.second || 0)) return null;
  const nominalUtc = utcFromParts(parts);
  let instant = nominalUtc - offsetAt(nominalUtc);
  instant = nominalUtc - offsetAt(instant);
  return new Date(instant);
}

export function parseDateTimeInRio(value: DateLike): Date | null {
  if (value == null || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const text = String(value).trim();
  const localDateTime = text.match(LOCAL_DATE_TIME_RE);
  if (localDateTime) {
    return instantFromRioWallTime({
      year: Number(localDateTime[1]),
      month: Number(localDateTime[2]),
      day: Number(localDateTime[3]),
      hour: Number(localDateTime[4]),
      minute: Number(localDateTime[5]),
      second: Number(localDateTime[6] || 0),
      millisecond: Number((localDateTime[7] || '').padEnd(3, '0').slice(0, 3) || 0),
    });
  }

  const localDate = text.match(LOCAL_DATE_RE);
  if (localDate) {
    return instantFromRioWallTime({
      year: Number(localDate[1]),
      month: Number(localDate[2]),
      day: Number(localDate[3]),
    });
  }

  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDateTimeRio(
  value: DateLike,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'short', timeStyle: 'short' },
  fallback = '—',
): string {
  const date = parseDateTimeInRio(value);
  if (!date) return fallback;
  return new Intl.DateTimeFormat('pt-BR', { ...options, timeZone: RIO_TIME_ZONE }).format(date);
}

export function formatDateRio(value: DateLike, fallback = '—'): string {
  return formatDateTimeRio(value, { day: '2-digit', month: '2-digit', year: 'numeric' }, fallback);
}

export function formatTimeRio(
  value: DateLike,
  options: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' },
  fallback = '—',
): string {
  return formatDateTimeRio(value, options, fallback);
}

/** Devolve o valor de parede esperado por um input datetime-local no fuso do Rio. */
export function toDateTimeLocalRio(value: DateLike): string {
  const date = parseDateTimeInRio(value);
  if (!date) return '';
  const parts = partsInRio(date);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour || 0)}:${pad(parts.minute || 0)}`;
}

/** Serializa o valor de datetime-local como LocalDateTime sem atribuir UTC ao horário civil. */
export function toApiLocalDateTimeRio(value: string | null | undefined): string | null {
  const text = value?.trim();
  if (!text) return null;
  const match = text.match(DATE_TIME_INPUT_RE);
  if (!match) return null;
  const seconds = match[4] || '00';
  return `${match[1]}T${match[2]}:${match[3]}:${seconds}${match[5] ? `.${match[5]}` : ''}`;
}

/** Uma Date de calendário no fuso do navegador, posicionada no dia civil de hoje no Rio. */
export function rioCalendarToday(now: Date = new Date()): Date {
  const parts = partsInRio(now);
  return new Date(parts.year, parts.month - 1, parts.day, 12, 0, 0, 0);
}

export function rioDateKey(value: DateLike): string | null {
  const date = parseDateTimeInRio(value);
  if (!date) return null;
  const p = partsInRio(date);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

export function rioDateTimeLocalNow(now: Date = new Date()): string {
  return toDateTimeLocalRio(now);
}
