export const volunteerBoardFields = [
  { key: "task", type: "text" },
  { key: "volunteer", type: "text" },
  { key: "status", type: "status", options: ["To do", "In progress", "Done"] },
];

export function getVolunteerCoverage(rows) {
  const needsVolunteer = [];
  let assigned = 0;
  let completed = 0;

  for (const { id, values } of rows) {
    if (values.status === "Done") {
      completed += 1;
    } else if (typeof values.volunteer === "string" && values.volunteer.trim()) {
      assigned += 1;
    } else {
      const task = typeof values.task === "string" ? values.task.trim() : "";
      needsVolunteer.push({ id, task: task || "Untitled assignment" });
    }
  }

  return { needsVolunteer, assigned, completed };
}
