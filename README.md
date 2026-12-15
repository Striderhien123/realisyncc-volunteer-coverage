# RealiSynCC Volunteer Coverage

A volunteer task board for student organizations and small event teams. Assign jobs, see gaps before an event starts, and share a CSV handoff with the next organizer. It uses the coverage rules from the VibeSynCC event workspace in RealiSynCC.

Created and maintained by [Striderhien123](https://github.com/Striderhien123).

## Try the board

1. Install Node.js 22 or newer if needed.
2. In this folder, run `node preview.mjs`.
3. Open `http://127.0.0.1:4175` and select **Add sample tasks**. The five fictional tasks include two unassigned, two assigned, and one completed.
4. Edit an unassigned task and add a volunteer. Filter by **Needs a volunteer** to see the remaining gap.

The preview uses your computer only. It needs no package install, account, database, or API key. To choose another local port, run `node preview.mjs 4176`. A port or browser change starts with a different browser storage location.

## Use it for an event

- Add assignments individually, or import a spreadsheet saved as CSV. Use the three headings `Task`, `Volunteer`, and `Status` in any order. Leave the volunteer blank for an open assignment. Status can be `To do`, `In progress`, or `Done`. A blank value starts as `To do`. See [sample-tasks.csv](sample-tasks.csv).
- Imports add tasks to the current board. Start with an empty board when restoring a complete backup.
- Export the full board for a handoff or backup. A few prefixes used by spreadsheet formulas are escaped with an apostrophe in the exported file. Use volunteer team names or initials if the file will be shared broadly.
- The board saves in the current browser. Export a copy before clearing browser data or moving to another device.

## Use it in your project

```js
import { getVolunteerCoverage } from "./volunteer-coverage.mjs";

const coverage = getVolunteerCoverage([
  {
    id: "stage-setup",
    values: { task: "Set up the stage", volunteer: "", status: "To do" },
  },
]);

console.log(coverage.needsVolunteer);
```

Pass an array of rows with an `id` and a `values` object. The module treats a task marked `Done` as completed. Other tasks are assigned when the volunteer field contains a nonblank name. The result contains `assigned`, `completed`, and a `needsVolunteer` list. The module also exports the field definitions used by the volunteer board.

## Check changes

Run `node --test csv.test.mjs` to check coverage calculations, CSV parsing, input validation, and export. Run `node example.mjs` to try the coverage function from the command line.

When filing an issue, include the browser, what you expected, and the shortest set of steps that reproduces the problem. Use fictional task names and volunteers in issue examples. Before opening a pull request, run the tests and try any affected steps using the sample tasks.

## First pilot

Have another student organization try this at one event. Ask the organizer whether they could import assignments, spot open jobs, and hand the CSV off to another organizer. With their permission, record the date, number of tasks, feedback, and the issue or release that addresses it. That record can show how the tool is used and maintained.

## License

The standalone Volunteer Coverage project is available under the [MIT License](LICENSE).
