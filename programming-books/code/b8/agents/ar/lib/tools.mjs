import fs from "node:fs";

const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const object = (properties) => ({type: "object", properties, required: Object.keys(properties)});
const branch = {branch: {type: "string"}};

// أدوات الوكيل: القراءة حرة، والمسودة تكتب ملفاً، والتقديم يحتاج إنساناً.
export const TOOLS = [
  {name: "read_stock", description: "مخزون فرع واحد الحالي.", input_schema: object(branch)},
  {name: "read_forecast", description: "توقعات الغد لفرع واحد.", input_schema: object(branch)},
  {name: "suggest_order", description: "الكميات المطلوبة لفرع واحد، محسوبة بقاعدة المقهى.", input_schema: object(branch)},
  {name: "draft_order", description: "احفظ مسودة طلب لفرع. لا تطلب شيئاً.",
    input_schema: object({...branch, items: {type: "object"}})},
  {name: "submit_order", description: "أرسل مسودة محفوظة إلى المورّد. تحتاج موافقة إنسان.", input_schema: object({draft: {type: "string"}})},
];

// قاعدة المقهى: توقعات الغد زائد 10%، ناقص المخزون، ولا أقل من صفر أبداً.
export function suggest(stock, forecast, safety = 0.1) {
  return Object.fromEntries(Object.keys(stock).map((k) =>
    [k, Math.max(0, Math.ceil(forecast[k] * (1 + safety)) - stock[k])]));
}

export const RUN = {
  read_stock: () => read("data/stock.json"),
  read_forecast: () => read("data/forecast.json"),
  suggest_order: () => suggest(read("data/stock.json"), read("data/forecast.json")),
  draft_order: ({branch, items}) => {
    fs.mkdirSync("drafts", {recursive: true});
    const file = `drafts/${branch}-tomorrow.json`;
    fs.writeFileSync(file, JSON.stringify({branch, items, status: "draft"}, null, 2));
    return {saved: file};
  },
  submit_order: () => ({status: "ينتظر الموافقة"}),
};

export const NEEDS_APPROVAL = new Set(["submit_order"]);
