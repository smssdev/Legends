import {ask} from "./lib/loop.mjs";

const log = (call, output) => {
  console.log(`  ${call.name}(${JSON.stringify(call.input)}) → ${JSON.stringify(output)}`);
};
console.log(await ask("What do two lattes and a croissant cost, with VAT?", {log}));
