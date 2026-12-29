import assert from "node:assert/strict";
import { test } from "node:test";
import { controlDays, trackingDays } from "../app/continuity.ts";
import { buildPlanSyncMacroTargetBody } from "../app/weekly-panel/macroScore.ts";

test("El día 91 comienza el 30 de diciembre sin cambiar el 1 de octubre", () => {
  const start = new Date("2026-10-01T12:00:00Z");
  assert.equal(trackingDays(start, "2026-12-29", 90), 90);
  assert.equal(trackingDays(start, "2026-12-30", 90), 91);
  assert.equal(trackingDays(start, "2026-12-31", 90), 92);
  assert.equal(trackingDays(start, "2026-12-31", 60), 60);
});
test("Cada tramo suma un control y conserva los anteriores", () => {
  const days = [30, 60, 90];
  assert.deepEqual(controlDays(days, 90), days);
  assert.deepEqual(controlDays(days, 91), [...days, 120]);
  assert.deepEqual(controlDays(days, 120), [...days, 120]);
  assert.deepEqual(controlDays(days, 121), [...days, 120, 150]);
  assert.equal(controlDays(days, 366).at(-1), 390);
});
test("Las metas nuevas de continuidad se aplican por fecha", () => {
  const plan = { day: 91, calories: 1900, protein: 110, effective_from: "2026-12-30" };
  const target = buildPlanSyncMacroTargetBody(plan);
  assert.equal(target.period, null);
  assert.equal(target.effective_from, plan.effective_from);
});

import { participantSummaryCsv, stageCells } from "../app/participant-summary.ts";
test("El equipo ve y exporta peso y adherencia de continuidad, incluido un cero", () => {
  const person = { weight: 80, weight_day_120: 75, adherence_day_120: 0,
    adherence_stages: [{day:120, status:"done", pct:0}] };
  assert.equal(stageCells(person).find(cell => cell.label === "91–120").value, "0%");
  const csv = participantSummaryCsv([person]);
  assert.match(csv, /peso_120,adherencia_91_120/);
  assert.match(csv, /,75,0$/);
});
