$ node confirm.mjs
confirm: false, pickup: 17:00
  {"status":"needs confirmation","summary":{"customer":"Mona","pickup":"17:00","items":[{"name":"latte","qty":2}],"total":90}}
confirm: true, pickup: 17:00
  {"status":"placed","order":1001,"customer":"Mona","pickup":"17:00","items":[{"name":"latte","qty":2}],"total":90}
confirm: true, pickup: 5pm
  (error) MCP error -32602: Input validation error: Invalid arguments for tool place_order: Invalid string: must match pattern /^([01]\d|2[0-3]):[0-5]\d$/ at pick
