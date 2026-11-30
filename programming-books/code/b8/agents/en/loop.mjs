import {printTrace, runAgent} from "./lib/agent.mjs";

console.log(await runAgent("Check the stock.", {trace: printTrace}));
