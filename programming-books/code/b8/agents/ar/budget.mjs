import {printTrace, runAgent} from "./lib/agent.mjs";

console.log(await runAgent("راجع كل صنف واشرح كل كمية بالتفصيل.", {maxTokens: 300, trace: printTrace}));
