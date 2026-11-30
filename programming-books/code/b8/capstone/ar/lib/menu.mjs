// الأسعار بالقروش: أعداد صحيحة، فلا يحمل أي إجمالي ذيلاً عشرياً.
const MENU = {latte: 4500, croissant: 3000, "mint tea": 3000, "date cake": 4000};
const VAT_PERCENT = 14;

export const TOOLS = [{
  name: "order_total",
  description: "Total of an order in piastres, with VAT. Use the exact menu names.",
  strict: true,
  input_schema: {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {item: {type: "string"}, qty: {type: "integer"}},
          required: ["item", "qty"],
          additionalProperties: false,
        },
      },
    },
    required: ["items"],
    additionalProperties: false,
  },
}];

// النموذج يطلب إجمالياً؛ والكود يجد كل سعر ويضيف الضريبة.
export function orderTotal({items}) {
  let subtotal = 0;
  for (const {item, qty} of items) {
    if (!(item in MENU)) throw new Error(`${item} is not on the menu`);
    if (!Number.isInteger(qty) || qty < 1) throw new Error(`bad quantity for ${item}`);
    subtotal += MENU[item] * qty;
  }
  const vat = Math.round((subtotal * VAT_PERCENT) / 100);
  return {subtotal, vat, total: subtotal + vat};
}
