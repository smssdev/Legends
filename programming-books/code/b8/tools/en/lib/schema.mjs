// The answer must match this schema.
export const ORDER = {
  type: "object",
  properties: {
    customer: {type: "string"},
    pickup: {type: "string", description: "24-hour time, HH:MM"},
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: {type: "string"},
          qty: {type: "integer"},
          milk: {type: ["string", "null"]},
        },
        required: ["name", "qty", "milk"],
        additionalProperties: false,
      },
    },
  },
  required: ["customer", "pickup", "items"],
  additionalProperties: false,
};
