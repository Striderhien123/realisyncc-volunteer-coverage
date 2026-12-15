import { volunteerBoardFields } from "./volunteer-coverage.mjs";

export const boardStatuses = volunteerBoardFields.find((field) => field.key === "status").options;
export const maxTasks = 500;
export const maxCsvBytes = 512 * 1024;
export const maxTaskLength = 140;
export const maxVolunteerLength = 100;

const headers = ["task", "volunteer", "status"];

function parseRows(source) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  let quoteClosed = false;

  function finishField() {
    row.push(field);
    field = "";
    quoteClosed = false;
  }

  function finishRow() {
    finishField();
    if (row.some((value) => value.trim())) rows.push(row);
    row = [];
  }

  for (let index = 0; index < source.length; index++) {
    const character = source[index];
    if (quoted) {
      if (character === '"') {
        if (source[index + 1] === '"') {
          field += '"';
          index++;
        } else {
          quoted = false;
          quoteClosed = true;
        }
      } else {
        field += character;
      }
    } else if (character === ",") {
      finishField();
    } else if (character === "\r" || character === "\n") {
      if (character === "\r" && source[index + 1] === "\n") index++;
      finishRow();
    } else if (quoteClosed) {
      throw new Error("Each quoted CSV field must end with a comma or a new line.");
    } else if (character === '"') {
      if (field) throw new Error("Quotes inside a CSV field must be escaped as two double quotes.");
      quoted = true;
    } else {
      field += character;
    }
  }

  if (quoted) throw new Error("A quoted CSV field is missing its closing quote.");
  finishRow();
  return rows;
}

export function importTasks(csv, remaining = maxTasks) {
  if (new TextEncoder().encode(csv).byteLength > maxCsvBytes) throw new Error("Choose a CSV file under 512 KB.");
  const [heading = [], ...rows] = parseRows(csv.replace(/^\uFEFF/, ""));
  const columns = heading.map((value) => value.trim().toLowerCase());
  if (columns.length !== headers.length || headers.some((header) => !columns.includes(header))) {
    throw new Error("Your CSV needs exactly three columns named Task, Volunteer, and Status.");
  }
  if (!rows.length) throw new Error("Add at least one task to your CSV.");
  if (rows.length > remaining) throw new Error(`This board can hold up to ${maxTasks} tasks. There is room for ${remaining} more.`);

  const [taskIndex, volunteerIndex, statusIndex] = headers.map((header) => columns.indexOf(header));
  return rows.map((row, index) => {
    const label = `Task row ${index + 1}`;
    if (row.length !== columns.length) throw new Error(`${label} must have three columns.`);
    const task = row[taskIndex].trim();
    const volunteer = row[volunteerIndex].trim();
    const status = row[statusIndex].trim().toLowerCase();
    const normalizedStatus = boardStatuses.find((option) => option.toLowerCase() === status);
    if (!task || task.length > maxTaskLength) throw new Error(`${label} needs a title of 1 to ${maxTaskLength} characters.`);
    if (volunteer.length > maxVolunteerLength) throw new Error(`${label} has a volunteer name longer than ${maxVolunteerLength} characters.`);
    if (status && !normalizedStatus) throw new Error(`${label} has an invalid status. Use To do, In progress, or Done.`);
    return { task, volunteer, status: normalizedStatus ?? boardStatuses[0] };
  });
}

function csvField(value) {
  const safe = /^[\s\uFEFF]*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]/u.test(value) || /^[\t\r\n]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function exportTasks(rows) {
  return ["Task,Volunteer,Status", ...rows.map(({ values }) => headers.map((key) => csvField(values[key] ?? "")).join(","))].join("\r\n") + "\r\n";
}
