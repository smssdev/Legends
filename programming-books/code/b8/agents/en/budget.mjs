import {printTrace, runAgent} from "./lib/agent.mjs";

console.log(await runAgent("Review every item and explain each quantity in detail.", {maxTokens: 300, trace: printTrace}));
