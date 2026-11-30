// الأدوات: اسم، ووصف يقرؤه Claude، ومخطط للمدخلات.
export const TOOLS = [
  {
    name: "get_price",
    description: "سعر صنف واحد من القائمة بالجنيه. استخدم اسم القائمة بالضبط.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {item: {type: "string"}},
      required: ["item"],
      additionalProperties: false,
    },
  },
  {
    name: "order_total",
    description: "إجمالي طلب: سطور من السعر والكمية، مع الضريبة.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        lines: {
          type: "array",
          items: {
            type: "object",
            properties: {price: {type: "number"}, qty: {type: "integer"}},
            required: ["price", "qty"],
            additionalProperties: false,
          },
        },
        vat_rate: {type: "number"},
      },
      required: ["lines", "vat_rate"],
      additionalProperties: false,
    },
  },
];

const MENU = {latte: 45, croissant: 30, "mint tea": 30, "date cake": 40};
const round = (x) => Math.round(x * 100) / 100;

// البرنامج يشغّل الأدوات. الأسعار والحساب من الكود، لا من النموذج أبداً.
export const RUN = {
  get_price: ({item}) => {
    if (!(item in MENU)) throw new Error(`${item} is not on the menu`);
    return {item, price: MENU[item]};
  },
  order_total: ({lines, vat_rate}) => {
    const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
    const vat = round(subtotal * vat_rate);
    return {subtotal, vat, total: round(subtotal + vat)};
  },
};
