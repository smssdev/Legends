$ node schemas.mjs
get_price(item: string)
  Price of one item on today's menu, in EGP. Use the exact menu name.
place_order(customer: string, pickup: string, items: array, confirm: boolean)
  Place a pickup order. Changes the café's orders: call it with confirm: false first, show the summary to the customer, and only then with confirm: true.
