import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const SCRATCH_ANSYS =
  process.env.ANSYS_DIR ??
  "C:\\Users\\mateu\\.gemini\\antigravity\\brain\\6781f0ca-89e2-4115-a22c-cdb96c695024\\scratch\\ansys";

const OUT_PATH = join(
  process.cwd(),
  "src",
  "content",
  "airfoil",
  "convergence.json"
);

// Folder -> variant mapping verified against final values in NACA4412_CFD_Charts(Charts).csv
const VARIANTS = [
  { key: "v1", folder: "FFF-3" }, // 30 m/s | 0° | 58 iterations
  { key: "v2", folder: "FFF" },   // 60 m/s | 0° | 59 iterations
  { key: "v3", folder: "FFF-1" }, // 30 m/s | 10° | 108 iterations
  { key: "v4", folder: "FFF-2" }, // 30 m/s | 20° | 400 iterations
];

function parseRfile(filePath) {
  const raw = readFileSync(filePath, "utf8");
  const lines = raw.split(/\r?\n/).slice(3); // Skip 3 header lines
  const points = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(/\s+/);
    if (parts.length < 2) continue;
    const iter = Number.parseInt(parts[0], 10);
    const value = Number.parseFloat(parts[1]);
    if (Number.isFinite(iter) && Number.isFinite(value)) {
      points.push([iter, Number(value.toFixed(6))]);
    }
  }
  return points;
}

const result = {};

for (const { key, folder } of VARIANTS) {
  const clFile = join(
    SCRATCH_ANSYS,
    `AnsysAirfoilSimulation_Airfoil_simulation_files_dp0_${folder}_Fluent_downforce-coeff-rfile.out`
  );
  const cdFile = join(
    SCRATCH_ANSYS,
    `AnsysAirfoilSimulation_Airfoil_simulation_files_dp0_${folder}_Fluent_drag-coeff-rfile.out`
  );
  result[key] = {
    cl: parseRfile(clFile),
    cd: parseRfile(cdFile),
  };
  console.log(
    `${key} (${folder}): cl=${result[key].cl.length} pts (final ${result[key].cl.at(-1)?.[1]}), cd=${result[key].cd.length} pts (final ${result[key].cd.at(-1)?.[1]})`
  );
}

mkdirSync(dirname(OUT_PATH), { recursive: true });
writeFileSync(OUT_PATH, JSON.stringify(result), "utf8");
console.log(`Wrote ${OUT_PATH}`);
