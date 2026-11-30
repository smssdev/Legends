import {ask} from "./lib/loop.mjs";

const log = (call, output) => {
  console.log(`  ${call.name}(${JSON.stringify(call.input)}) → ${JSON.stringify(output)}`);
};
console.log(await ask("كم يكلّف لاتيهان وكرواسون، مع الضريبة؟", {log}));
