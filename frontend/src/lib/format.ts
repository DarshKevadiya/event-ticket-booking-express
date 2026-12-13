import type { Category } from '../api/types';

const LOCALE = 'en-IN';

const rupees = (fractionDigits: number) =>
  new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
const wholeRupees = rupees(0);
const rupeesAndPaise = rupees(2);

export const formatMoney = (amount: number) =>
  (Number.isInteger(amount) ? wholeRupees : rupeesAndPaise).format(amount);

/** Like `formatMoney`, for something people pay for. */
export const formatPrice = (amount: number) => (amount === 0 ? 'Free' : formatMoney(amount));

const dateTime = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});
const time = new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit' });
const weekday = new Intl.DateTimeFormat(LOCALE, { weekday: 'short' });
const month = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' });

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));
export const formatTime = (iso: string) => time.format(new Date(iso));
export const formatWeekday = (iso: string) => weekday.format(new Date(iso));
export const formatMonth = (iso: string) => month.format(new Date(iso));

export const pluralize = (count: number, noun: string) =>
  `${count.toLocaleString(LOCALE)} ${noun}${count === 1 ? '' : 's'}`;

/** ISO instant -> value of an <input type="datetime-local"> in the user's time zone. */
export function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

/** The reverse of `toLocalInput`. */
export const fromLocalInput = (value: string) => new Date(value).toISOString();

export const formatCategory = (category: Category) =>
  category.charAt(0).toUpperCase() + category.slice(1);
