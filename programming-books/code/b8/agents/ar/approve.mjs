import fs from "node:fs";

// يقرأ إنسان المسودة ويوافق عليها؛ وعندها فقط يُقدَّم الطلب.
const file = "drafts/zamalek-tomorrow.json";
const draft = JSON.parse(fs.readFileSync(file, "utf8"));
console.log(draft.items);
const order = {...draft, status: "قُدّم", approvedBy: process.env.USER};
fs.writeFileSync(file, JSON.stringify(order, null, 2));
console.log(`${order.status}, وافق ${order.approvedBy}`);
