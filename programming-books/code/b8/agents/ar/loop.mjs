import {printTrace, runAgent} from "./lib/agent.mjs";

console.log(await runAgent("افحص المخزون.", {trace: printTrace}));
