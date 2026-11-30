// Tools: a name, a description Claude reads, and a schema for the input.
export const TOOLS = [
  {
    name: "get_price",
    description: "Price of one menu item in EGP. Use the exact menu name.",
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
    description: "Total of an order: lines of price and quantity, plus VAT.",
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

// The program runs the tools. Prices and arithmetic come from code, never
// from the model.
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
