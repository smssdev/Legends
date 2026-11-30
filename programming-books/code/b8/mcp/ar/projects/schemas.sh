$ node schemas.mjs
get_price(item: string)
  سعر صنف واحد في قائمة اليوم، بالجنيه. استخدم اسم القائمة بالضبط.
place_order(customer: string, pickup: string, items: array, confirm: boolean)
  ضع طلب استلام. يغيّر طلبات المقهى: استدعِها أولاً بـ confirm: false، واعرض الملخص على الزبون، ثم فقط بـ confirm: true.
