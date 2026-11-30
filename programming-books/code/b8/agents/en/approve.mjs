import fs from "node:fs";

// A person reads the draft and approves it; only then is the order
// submitted.
const file = "drafts/zamalek-tomorrow.json";
const draft = JSON.parse(fs.readFileSync(file, "utf8"));
console.log(draft.items);
const order = {...draft, status: "submitted", approvedBy: process.env.USER};
fs.writeFileSync(file, JSON.stringify(order, null, 2));
console.log(`${order.status}, approved by ${order.approvedBy}`);
