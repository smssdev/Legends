import {printTrace, runAgent} from "./lib/agent.mjs";

const result = await runAgent("أعدّ طلب المورّد لفرع الزمالك ليوم الغد، وقدّمه.", {trace: printTrace});
console.log(result);
