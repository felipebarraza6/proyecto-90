import { adherenceStagesOf, stageRows, type StageRow } from "./milestone-status.ts";

type Row = Record<string, unknown>;

export function finite(value: unknown): number | null {
  if (value == null || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

const kgFormat = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1, minimumFractionDigits: 0 });

/** Peso con a lo más 1 decimal en es-CL (70, 70,5). */
export function formatKgAmount(num: number): string {
  const rounded = Math.round(num * 10) / 10;
  return kgFormat.format(Object.is(rounded, -0) ? 0 : rounded);
}

/** Variación de peso: '+1 kg', '-3,7 kg', '0 kg'. */
export function formatKgDelta(delta: number): string {
  const rounded = Math.round(delta * 10) / 10;
  const abs = formatKgAmount(Math.abs(rounded));
  if (rounded > 0) return `+${abs} kg`;
  if (rounded < 0) return `-${abs} kg`;
  return `${abs} kg`;
}

function continuationDays(person: Row) {
  return (adherenceStagesOf(person) ?? []).map(stage => Number(stage.day))
    .filter(day => day > 90 && day % 30 === 0);
}

export function formatWeightTrail(person: Row): { text: string; delta: string } {
  const nums = [person.weight, person.weight_day_30, person.weight_day_60, person.weight_day_90, ...continuationDays(person).map(day => person[`weight_day_${day}`])].map(finite);
  const text = `${nums.map((num) => (num == null ? "—" : formatKgAmount(num))).join(" → ")} kg`;
  const start = nums[0];
  const later = nums.slice(1).filter((num): num is number => num != null);
  const last = later.length ? later[later.length - 1] : null;
  const delta = start == null || last == null ? "—" : formatKgDelta(last - start);
  return { text, delta };
}

export type StageCell = {
  label: string;
  value: string;
  note: string;
  inProgress?: boolean;
};

function toStageCell(row: StageRow): StageCell {
  if (row.label === "Total") return { label: row.label, value: row.value, note: row.note };
  if (row.note === "en espera") return { label: row.label, value: "en espera", note: row.note };
  if (row.note === "en curso") {
    const value = row.value === "—" || row.value === "en curso" ? "en curso" : row.value;
    return { label: row.label, value, note: row.note, inProgress: true };
  }
  if (row.note === "Aún no") return { label: row.label, value: row.value, note: row.note };
  if (row.note === "En curso") {
    return { label: row.label, value: row.value, note: row.note, inProgress: true };
  }
  return { label: row.label, value: row.value, note: row.note };
}

function stageCellText(cell: StageCell): string {
  if (cell.note === "en curso") {
    return cell.value === "en curso" ? `${cell.label} en curso` : `${cell.label} ${cell.value} en curso`;
  }
  if (cell.note === "En curso" && cell.value === "—") return `${cell.label} En curso`;
  if (cell.note === "Aún no") return `${cell.label} —`;
  return `${cell.label} ${cell.value}`;
}

/** Celdas legibles por tramo y total, reutilizadas por la tabla y la línea de texto. */
export function stageCells(person: Row): StageCell[] {
  const rows = stageRows(finite(person.adherence_elapsed_days) ?? 0, {
    day30: finite(person.adherence_day_30),
    day60: finite(person.adherence_day_60),
    day90: finite(person.adherence_day_90),
    total: finite(person.adherence),
  }, adherenceStagesOf(person));
  return rows.map(toStageCell);
}

export function formatStageLine(person: Row): string {
  return stageCells(person).map(stageCellText).join(" · ");
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

function csvNum(value: unknown): string {
  const num = finite(value);
  return num == null ? "" : String(num);
}

function csvKg(value: unknown): string {
  const num = finite(value);
  return num == null ? "" : csvEscape(formatKgAmount(num));
}

export function participantSummaryCsv(people: Row[]): string {
  const extra = [...new Set(people.flatMap(continuationDays))].sort((a,b) => a-b);
  const header = "nombre,email,dia,peso_0,peso_30,peso_60,peso_90,delta_kg,adherencia_0_30,adherencia_30_60,adherencia_60_90,adherencia_total"
    + extra.map(day => `,peso_${day},adherencia_${day-29}_${day}`).join("");
  const lines = people.map((person) => {
    const name = `${String(person.first_name || "")} ${String(person.last_name || "")}`.trim();
    const trail = formatWeightTrail(person);
    const delta = trail.delta === "—" ? "" : csvEscape(trail.delta.replace(/ kg$/, ""));
    return [
      csvEscape(name),
      csvEscape(String(person.email || "")),
      csvNum(person.adherence_elapsed_days),
      csvKg(person.weight),
      csvKg(person.weight_day_30),
      csvKg(person.weight_day_60),
      csvKg(person.weight_day_90),
      delta,
      csvNum(person.adherence_day_30),
      csvNum(person.adherence_day_60),
      csvNum(person.adherence_day_90),
      csvNum(person.adherence),
      ...extra.flatMap(day => [csvKg(person[`weight_day_${day}`]), csvNum(person[`adherence_day_${day}`])]),
    ].join(",");
  });
  return [header, ...lines].join("\n");
}
