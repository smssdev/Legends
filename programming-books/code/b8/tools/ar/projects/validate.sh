$ node validate.mjs
صالح  {"lines":[{"price":45,"qty":2}],"vat_rate":0.14}
غير صالح  {"lines":[{"price":"45","qty":2}],"vat_rate":0.14}
    input.lines[0].price: expected number, got string
غير صالح  {"lines":[{"price":45,"qty":2.5}]}
    input.vat_rate: missing
    input.lines[0].qty: expected integer, got number
