import { getVolunteerCoverage } from "./volunteer-coverage.mjs";
import { boardStatuses, exportTasks, importTasks, maxCsvBytes, maxTaskLength, maxTasks, maxVolunteerLength } from "./csv.mjs";

const storageKey = "realisyncc.volunteer-coverage.v1";
const byId = (id) => document.getElementById(id);
const form = byId("task-form");
const taskInput = byId("task");
const volunteerInput = byId("volunteer");
const statusInput = byId("status");
const filter = byId("filter");
const tasksList = byId("tasks");
const picker = byId("csv-file");
const notice = byId("notice");
const undo = byId("undo");

const sampleTasks = [
  { task: "Set up the check-in desk", volunteer: "Welcome team", status: "In progress" },
  { task: "Print directional signs", volunteer: "Logistics team", status: "Done" },
  { task: "Staff the information booth", volunteer: "", status: "To do" },
  { task: "Do a microphone check", volunteer: "AV team", status: "To do" },
  { task: "Collect feedback cards", volunteer: "", status: "To do" },
];

taskInput.maxLength = maxTaskLength;
volunteerInput.maxLength = maxVolunteerLength;
for (const status of boardStatuses) statusInput.append(new Option(status, status));

let tasks = loadTasks();
let editingId = null;
let lastRemoval = null;

function say(message, isError = false) {
  notice.textContent = message;
  notice.dataset.error = String(isError);
}

function loadTasks() {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved ? JSON.parse(saved) : [];
  } catch {
    say("Saved tasks could not be opened. You can still use the board in this session.", true);
    return [];
  }
}

function updateTasks(next, message) {
  tasks = next;
  say(message);
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    say(`${message} Browser storage is unavailable. Export a CSV to keep a copy.`, true);
  }
  renderBoard();
}

function appendTasks(values, message) {
  if (tasks.length + values.length > maxTasks) {
    say(`This board can hold up to ${maxTasks} tasks.`, true);
    return;
  }
  filter.value = "all";
  updateTasks([...tasks, ...values.map((row) => ({ id: crypto.randomUUID(), values: row }))], message);
}

function selectTask(row = null) {
  editingId = row?.id ?? null;
  taskInput.value = row?.values.task ?? "";
  volunteerInput.value = row?.values.volunteer ?? "";
  statusInput.value = row?.values.status ?? boardStatuses[0];
  byId("editor-title").textContent = row ? "Edit task" : "Add a task";
  byId("save").textContent = row ? "Save task" : "Add task";
  byId("cancel").hidden = !row;
  taskInput.focus();
}

function removeTask(row) {
  lastRemoval = { row, index: tasks.indexOf(row) };
  if (row.id === editingId) selectTask();
  updateTasks(tasks.filter(({ id }) => id !== row.id), `Removed ${row.values.task}.`);
  undo.hidden = false;
  undo.focus();
}

function renderBoard() {
  const coverage = getVolunteerCoverage(tasks);
  const unassigned = new Set(coverage.needsVolunteer.map(({ id }) => id));
  byId("unassigned").textContent = unassigned.size;
  byId("assigned").textContent = coverage.assigned;
  byId("completed").textContent = coverage.completed;
  byId("export").disabled = tasks.length === 0;

  const rows = document.createDocumentFragment();
  for (const row of tasks) {
    const { task, volunteer, status } = row.values;
    const kind = unassigned.has(row.id) ? "unassigned" : status === "Done" ? "completed" : "assigned";
    if (filter.value !== "all" && filter.value !== kind) continue;

    const item = byId("task-row").content.firstElementChild.cloneNode(true);
    item.querySelector("h3").textContent = task;
    item.querySelector("p").textContent = volunteer || (kind === "completed" ? "No volunteer listed" : "Needs a volunteer");
    const badge = item.querySelector(".task-state");
    badge.textContent = status;
    badge.dataset.kind = kind;
    const editButton = item.querySelector(".edit");
    editButton.setAttribute("aria-label", `Edit ${task}`);
    editButton.addEventListener("click", () => selectTask(row));
    const removeButton = item.querySelector(".remove");
    removeButton.setAttribute("aria-label", `Remove ${task}`);
    removeButton.addEventListener("click", () => removeTask(row));
    rows.append(item);
  }

  const empty = byId("empty");
  empty.hidden = rows.childElementCount > 0;
  empty.textContent = tasks.length ? "No tasks match this filter." : "Add a task, import a CSV, or try the sample tasks.";
  tasksList.replaceChildren(rows);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const task = taskInput.value.trim();
  if (!task) {
    say("Enter a task title.", true);
    taskInput.focus();
    return;
  }
  if (!editingId && tasks.length >= maxTasks) {
    say(`This board can hold up to ${maxTasks} tasks.`, true);
    return;
  }
  const id = editingId;
  const values = { task, volunteer: volunteerInput.value.trim(), status: statusInput.value };
  const next = id ? tasks.map((row) => row.id === id ? { id, values } : row) : [...tasks, { id: crypto.randomUUID(), values }];
  filter.value = "all";
  updateTasks(next, id ? `Saved ${task}.` : `Added ${task}.`);
  selectTask();
});

byId("cancel").addEventListener("click", () => selectTask());
filter.addEventListener("change", renderBoard);
byId("sample").addEventListener("click", () => appendTasks(sampleTasks, "Added five sample tasks."));
byId("import").addEventListener("click", () => picker.click());
picker.addEventListener("change", async () => {
  const [file] = picker.files;
  if (!file) return;
  try {
    if (file.size > maxCsvBytes) throw new Error("Choose a CSV file under 512 KB.");
    const csv = await file.text();
    const values = importTasks(csv, maxTasks - tasks.length);
    appendTasks(values, `Imported ${values.length} ${values.length === 1 ? "task" : "tasks"}.`);
  } catch (error) {
    say(error.message, true);
  } finally {
    picker.value = "";
  }
});

byId("export").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([exportTasks(tasks)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "realisyncc-volunteer-tasks.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  say("Exported the full board to CSV.");
});

undo.addEventListener("click", () => {
  if (!lastRemoval) return;
  if (tasks.length >= maxTasks) {
    say("Remove an assignment to make room for the task you want to restore.", true);
    return;
  }
  const { row, index } = lastRemoval;
  const next = [...tasks];
  next.splice(index, 0, row);
  lastRemoval = null;
  undo.hidden = true;
  filter.value = "all";
  updateTasks(next, `Restored ${row.values.task}.`);
  filter.focus();
});

renderBoard();
