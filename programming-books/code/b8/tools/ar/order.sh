$ node order.mjs
  get_price({"item":"latte"}) → {"item":"latte","price":45}
  get_price({"item":"croissant"}) → {"item":"croissant","price":30}
  order_total({"lines":[{"price":45,"qty":2},{"price":30,"qty":1}],"vat_rate":0.14}) → {"subtotal":120,"vat":16.8,"total":136.8}
لاتيهان وكرواسون بـ 120.00 جنيهاً قبل الضريبة؛ ومع ضريبة 14%، بـ 136.80 جنيهاً.
