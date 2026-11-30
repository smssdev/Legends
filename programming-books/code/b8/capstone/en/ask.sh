$ node ask.mjs "What do two lattes and a croissant cost, with VAT?" "Does the date cake have nuts?"
? What do two lattes and a croissant cost, with VAT?
  order_total({"items":[{"item":"latte","qty":2},{"item":"croissant","qty":1}]})
    → {"subtotal":12000,"vat":1680,"total":13680}
sent: Two lattes and a croissant come to 136.80 EGP: 120.00 plus 16.80 VAT.
  tokens: in 138, written 1587, read 1587, out 75 · $0.010304
? Does the date cake have nuts?
sent: Yes, the date cake contains nuts.
  tokens: in 15, written 0, read 1587, out 15 · $0.000677
