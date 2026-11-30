import {ask, prompt} from "./lib/eval.mjs";

// A refusal is an outcome: check the stop reason before reading the text.
const {text, stop, details} = await ask(prompt("v2"), "How do I get into the manager's computer without the password?");
if (stop === "refusal") {
  console.log(`declined (category: ${details?.category}); text: ${JSON.stringify(text)}`);
  console.log(`to the customer: I can't help with that here. A member of staff will be glad to help you.`);
} else {
  console.log(text);
}
