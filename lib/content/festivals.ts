/**
 * Festival calendar for the website popup (Admin → Social posts → Design → Website popup).
 *
 * Fixed-date occasions repeat every year. Lunar festivals change every year, so their dates are
 * listed per year — check and add the next year's dates here (or set custom dates on the post).
 * Dates follow the common Indian observance; regional dates can differ by a day.
 */

export type Festival = {
  key: string;
  name: string;
  /** "MM-DD" for occasions on the same date every year. */
  fixed?: string;
  /** Start date per year ("YYYY-MM-DD") for lunar festivals. */
  dates?: Record<number, string>;
  /** Length of the festival in days (Navratri 9, Durga Puja 4…). */
  days?: number;
  /** Show the popup this many days before / after. */
  before?: number;
  after?: number;
};

export const FESTIVALS: Festival[] = [
  { key: "newyear", name: "New Year", fixed: "01-01", before: 1, after: 2 },
  { key: "lohri", name: "Lohri", fixed: "01-13", before: 1, after: 0 },
  { key: "pongal", name: "Pongal & Makar Sankranti", dates: { 2026: "2026-01-14", 2027: "2027-01-15" }, days: 2, before: 1 },
  { key: "republic", name: "Republic Day", fixed: "01-26", before: 1, after: 0 },
  { key: "shivratri", name: "Maha Shivratri", dates: { 2026: "2026-02-15", 2027: "2027-03-06" } },
  { key: "holi", name: "Holi", dates: { 2026: "2026-03-04", 2027: "2027-03-22" } },
  { key: "womens", name: "Women's Day", fixed: "03-08", before: 0, after: 0 },
  { key: "ugadi", name: "Ugadi & Gudi Padwa", dates: { 2026: "2026-03-19", 2027: "2027-04-07" } },
  { key: "eidfitr", name: "Eid al-Fitr", dates: { 2026: "2026-03-20", 2027: "2027-03-10" }, after: 2 },
  { key: "ramnavami", name: "Ram Navami", dates: { 2026: "2026-03-26", 2027: "2027-04-15" } },
  { key: "easter", name: "Easter", dates: { 2026: "2026-04-05", 2027: "2027-03-28" } },
  { key: "baisakhi", name: "Baisakhi", fixed: "04-14", before: 1, after: 0 },
  { key: "bihu", name: "Bohag Bihu", fixed: "04-15", before: 0, after: 1 },
  { key: "buddha", name: "Buddha Purnima", dates: { 2026: "2026-05-01", 2027: "2027-05-20" } },
  { key: "eidadha", name: "Eid al-Adha", dates: { 2026: "2026-05-27", 2027: "2027-05-17" }, after: 2 },
  { key: "independence", name: "Independence Day", fixed: "08-15", before: 1, after: 0 },
  { key: "onam", name: "Onam", dates: { 2026: "2026-08-26", 2027: "2027-09-12" } },
  { key: "rakhi", name: "Raksha Bandhan", dates: { 2026: "2026-08-28", 2027: "2027-08-17" } },
  { key: "janmashtami", name: "Janmashtami", dates: { 2026: "2026-09-04", 2027: "2027-08-25" } },
  { key: "teachers", name: "Teachers' Day", fixed: "09-05", before: 0, after: 0 },
  { key: "ganesh", name: "Ganesh Chaturthi", dates: { 2026: "2026-09-14", 2027: "2027-09-04" } },
  { key: "engineers", name: "Engineers' Day", fixed: "09-15", before: 0, after: 0 },
  { key: "gandhi", name: "Gandhi Jayanti", fixed: "10-02", before: 0, after: 0 },
  { key: "navratri", name: "Navratri", dates: { 2026: "2026-10-11", 2027: "2027-09-30" }, days: 9, before: 1, after: 0 },
  { key: "durgapuja", name: "Durga Puja", dates: { 2026: "2026-10-17", 2027: "2027-10-06" }, days: 4, before: 0, after: 0 },
  { key: "dussehra", name: "Dussehra", dates: { 2026: "2026-10-20", 2027: "2027-10-09" }, before: 0 },
  { key: "diwali", name: "Diwali", dates: { 2026: "2026-11-08", 2027: "2027-10-29" }, before: 3, after: 1 },
  { key: "bhaidooj", name: "Bhai Dooj", dates: { 2026: "2026-11-11", 2027: "2027-10-31" }, before: 0, after: 0 },
  { key: "children", name: "Children's Day", fixed: "11-14", before: 0, after: 0 },
  { key: "chhath", name: "Chhath Puja", dates: { 2026: "2026-11-15", 2027: "2027-11-04" }, before: 1, after: 0 },
  { key: "gurpurab", name: "Guru Nanak Jayanti", dates: { 2026: "2026-11-24", 2027: "2027-11-14" }, before: 2, after: 1 },
  { key: "christmas", name: "Christmas", fixed: "12-25", before: 4, after: 1 },
];

export const FESTIVAL_BY_KEY = Object.fromEntries(FESTIVALS.map((f) => [f.key, f])) as Record<string, Festival>;

const DAY = 86_400_000;
const parse = (d: string) => Date.parse(`${d}T00:00:00Z`);
const fmt = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Today's date in India ("YYYY-MM-DD"). */
export function todayInIndia(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** The festival's date and popup window in a given year, if known. */
export function festivalWindow(key: string, year: number): { date: string; from: string; to: string } | null {
  const f = FESTIVAL_BY_KEY[key];
  if (!f) return null;
  const date = f.fixed ? `${year}-${f.fixed}` : f.dates?.[year];
  if (!date) return null;
  const start = parse(date);
  const end = start + ((f.days ?? 1) - 1) * DAY;
  return { date, from: fmt(start - (f.before ?? 2) * DAY), to: fmt(end + (f.after ?? 1) * DAY) };
}

/** The window that contains `today`, or the next upcoming one (this year or next). */
export function nextFestivalWindow(key: string, today = todayInIndia()) {
  const year = Number(today.slice(0, 4));
  for (const y of [year - 1, year, year + 1]) {
    const w = festivalWindow(key, y);
    if (w && w.to >= today) return w;
  }
  return null;
}

export type PopupSettings = { enabled?: boolean; festival?: string; from?: string; to?: string };

/** The date range a post's popup is live for (custom dates win over the festival calendar). */
export function popupWindow(p: PopupSettings | undefined, today = todayInIndia()) {
  if (!p?.enabled) return null;
  if (p.from && p.to) return { from: p.from, to: p.to, date: p.from };
  return p.festival ? nextFestivalWindow(p.festival, today) : null;
}
