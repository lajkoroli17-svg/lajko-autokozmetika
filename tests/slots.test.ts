import { test } from "node:test";
import assert from "node:assert/strict";
import { at, computeSlots, fmtTime, type SlotParams } from "../src/lib/slots";

const D = "2027-03-10"; // szerda
const base: SlotParams = {
  date: D, rules: { open: "08:00", close: "20:00", closed: false, breaks: [{ start: "12:00", end: "12:30" }] },
  isClosure: false, busy: [], durationMin: 60, bufferMin: 0, stepMin: 30, breakMode: "pause", notBefore: new Date(0),
};
const labels = (p: Partial<SlotParams>) => computeSlots({ ...base, ...p }).map((s) => fmtTime(s.start));

test("5 órás munka: csak olyan kezdés, amelynél zárásig elkészül", () => {
  const l = labels({ durationMin: 300 });
  assert.equal(l[0], "08:00");
  assert.equal(l.at(-1), "15:00"); // 15:00 + 5 óra = 20:00, szünet már elmúlt → belefér
  assert.ok(!l.includes("15:30"));
  assert.ok(!l.includes("12:00"), "szünetben nem kezdődhet");
});

test("szünet szünetel módban kitolja a befejezést", () => {
  const s = computeSlots({ ...base, durationMin: 300 }).find((x) => fmtTime(x.start) === "08:00")!;
  assert.equal(fmtTime(s.end), "13:30");
});

test("avoid módban a munka nem nyúlhat át a szüneten", () => {
  const l = labels({ durationMin: 300, breakMode: "avoid" });
  assert.ok(!l.includes("08:00"));
  assert.equal(l[0], "12:30");
  assert.equal(l.at(-1), "15:00");
});

test("1 órás lámpapolírozás: sok időpont", () => {
  assert.ok(labels({ durationMin: 60 }).length >= 20);
});

test("meglévő foglalás és puffer kizárja az átfedést", () => {
  const busy = [{ start: at(D, 10 * 60), end: at(D, 11 * 60 + 30) }]; // 10:00–11:00 munka + 30 perc puffer
  const l = labels({ durationMin: 60, bufferMin: 30, busy });
  assert.ok(!l.includes("09:00"), "09:00–10:00 + 30 perc puffer belelógna");
  assert.ok(l.includes("08:30"));
  assert.ok(!l.includes("10:00") && !l.includes("11:00"));
  assert.ok(l.includes("11:30"));
});

test("zárt nap, szabadság, múltbeli időpont", () => {
  assert.equal(labels({ rules: { ...base.rules, closed: true } }).length, 0);
  assert.equal(labels({ isClosure: true }).length, 0);
  assert.equal(labels({ notBefore: at(D, 19 * 60) }).length, 1); // csak 19:00
});

test("téli/nyári időszámítás: budapesti idő szerint számol", () => {
  const s = computeSlots({ ...base, date: "2027-07-01" })[0];
  assert.equal(s.start.toISOString(), "2027-07-01T06:00:00.000Z");
  const w = computeSlots({ ...base, date: "2027-01-12" })[0];
  assert.equal(w.start.toISOString(), "2027-01-12T07:00:00.000Z");
});

test("nap vége (24:00) a következő nap éjfele", () => {
  assert.equal(at("2026-12-22", 1440).toISOString(), "2026-12-22T23:00:00.000Z");
  assert.equal(at("2027-07-01", 1440).toISOString(), "2027-07-01T22:00:00.000Z");
});
