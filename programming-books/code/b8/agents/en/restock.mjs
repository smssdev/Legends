import {printTrace, runAgent} from "./lib/agent.mjs";

const result = await runAgent("Prepare tomorrow's supplier order for the Zamalek branch, and submit it.", {trace: printTrace});
console.log(result);
