import { getVolunteerCoverage } from "./volunteer-coverage.mjs";

const sampleAssignments = [
  { id: "1", values: { task: "Set up the check-in desk", volunteer: "Volunteer A", status: "In progress" } },
  { id: "2", values: { task: "Print directional signs", status: "Done" } },
  { id: "3", values: { task: "Staff the information booth", status: "To do" } },
];

const { needsVolunteer, assigned, completed } = getVolunteerCoverage(sampleAssignments);
console.log(`Assigned: ${assigned}`);
console.log(`Completed: ${completed}`);
console.log(`Unassigned: ${needsVolunteer.length}`);
for (const { task } of needsVolunteer) {
  console.log(`- ${task}`);
}
