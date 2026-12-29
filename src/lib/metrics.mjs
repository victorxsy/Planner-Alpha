export function localDay(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function shift(day, offset) {
  const d = new Date(day + "T12:00:00");
  d.setDate(d.getDate() + offset);
  return localDay(d);
}
export function week(day) {
  const monday = shift(day, -((new Date(day + "T12:00:00").getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => shift(monday, i));
}
export function minutes(time) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}
export function rangeError(start, end, blocks) {
  if (
    ![start, end].every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)) ||
    end <= start
  )
    return "结束时间须晚于开始时间";
  return blocks.some((b) => b.startTime < end && b.endTime > start)
    ? "这段时间已有安排，请调整起止时间"
    : "";
}
export function stats(tasks, blocks) {
  const done = tasks.filter((t) => t.checked).length;
  const duration = (b) => minutes(b.endTime) - minutes(b.startTime);
  const sum = (items) => items.reduce((total, b) => total + duration(b), 0);
  return {
    done,
    total: tasks.length,
    percent: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
    planned: sum(blocks),
    finished: sum(blocks.filter((b) => b.completed)),
  };
}
