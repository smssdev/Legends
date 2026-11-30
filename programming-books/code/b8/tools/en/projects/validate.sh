$ node validate.mjs
valid  {"lines":[{"price":45,"qty":2}],"vat_rate":0.14}
invalid  {"lines":[{"price":"45","qty":2}],"vat_rate":0.14}
    input.lines[0].price: expected number, got string
invalid  {"lines":[{"price":45,"qty":2.5}]}
    input.vat_rate: missing
    input.lines[0].qty: expected integer, got number
