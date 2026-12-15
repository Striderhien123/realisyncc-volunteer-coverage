import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { exportTasks, importTasks } from "./csv.mjs";
import { getVolunteerCoverage } from "./volunteer-coverage.mjs";

const wrapped = (tasks) => tasks.map((values, index) => ({ id: String(index + 1), values }));

test("the sample CSV calculates coverage using the original RealiSynCC rules", async () => {
  const sample = await readFile(new URL("sample-tasks.csv", import.meta.url), "utf8");
  assert.deepEqual(getVolunteerCoverage(wrapped(importTasks(sample))), {
    assigned: 2,
    completed: 1,
    needsVolunteer: [
      { id: "3", task: "Staff the information booth" },
      { id: "5", task: "Collect feedback cards" },
    ],
  });
});

test("imports reordered headings, a BOM, escaped quotes, line breaks and missing statuses", () => {
  const csv = '\uFEFFSTATUS,Volunteer,Task\r\n,Welcome team,"Set up \"\"desk\"\", zone A\nCheck supplies"\r\n\r\n';
  assert.deepEqual(importTasks(csv), [{ task: 'Set up "desk", zone A\nCheck supplies', volunteer: "Welcome team", status: "To do" }]);
});

test("rejects malformed input and board overflow", () => {
  assert.throws(() => importTasks("Task,Status\nSet up,Done"), /three columns/);
  assert.throws(() => importTasks('Task,Volunteer,Status\n"Set up,,Done'), /closing quote/);
  assert.throws(() => importTasks('Task,Volunteer,Status\n"Set up"now,,Done'), /must end/);
  assert.throws(() => importTasks("Task,Volunteer,Status\nSet up,,Working"), /invalid status/);
  assert.throws(() => importTasks("Task,Volunteer,Status\n,Jess,Done"), /needs a title/);
  assert.throws(() => importTasks("Task,Volunteer,Status\nSet up,,Done", 0), /room for 0/);
});

test("exports regular records losslessly and protects spreadsheet cells that could be formulas", () => {
  const plain = { task: 'Set up "desk", zone A', volunteer: "Welcome team", status: "In progress" };
  assert.deepEqual(importTasks(exportTasks(wrapped([plain]))), [plain]);
  const risky = { task: "=1+1", volunteer: "  @checkin", status: "To do" };
  const exported = exportTasks(wrapped([risky]));
  assert.ok(exported.includes(`"'=1+1","'  @checkin"`));
});
