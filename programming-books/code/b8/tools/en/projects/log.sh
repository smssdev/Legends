$ node log.mjs
{"tool":"get_price","input":{"item":"latte"},"output":{"item":"latte","price":45}}
{"tool":"get_price","input":{"item":"croissant"},"output":{"item":"croissant","price":30}}
{"tool":"order_total","input":{"lines":[{"price":45,"qty":2},{"price":30,"qty":1}],"vat_rate":0.14},"output":{"subtotal":120,"vat":16.8,"total":136.8}}
{"tool":"get_price","input":{"item":"cappuccino"},"output":"cappuccino is not on the menu"}
