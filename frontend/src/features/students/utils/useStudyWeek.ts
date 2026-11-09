import { useSearchParams } from "react-router-dom";
import { dateFromKey, dateKey, dateKeyInTimezone, mondayOf, shiftDate, todayInTimezone } from "./week";

export function validWeek(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = dateFromKey(value);
  return date.getFullYear() >= 2000 && date.getFullYear() <= 2100 && dateKey(date) === value && date.getDay() === 1;
}

export function taskWeek(value: string, timezone: string) {
  return dateKey(mondayOf(dateFromKey(dateKeyInTimezone(value, timezone))));
}

export function useStudyWeek(timezone: string) {
  const [search, setSearch] = useSearchParams();
  const currentWeek = dateKey(mondayOf(todayInTimezone(timezone)));
  const requested = search.get("week");
  const week = validWeek(requested) ? requested : currentWeek;
  const setWeek = (next: string) => {
    const params = new URLSearchParams(search);
    params.set("week", next); params.delete("task");
    setSearch(params);
  };
  return { week, currentWeek, weekEnd: dateKey(shiftDate(dateFromKey(week), 6)), setWeek };
}
