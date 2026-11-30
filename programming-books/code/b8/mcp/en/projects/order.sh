$ claude -p "Order two lattes for Mona, for pickup at 17:00." --model claude-opus-5-5 --no-session-persistence --mcp-config .mcp.json --allowedTools mcp__cafe__get_price --output-format stream-json --verbose | node watch.mjs
  says   Placing the order.
  calls  mcp__cafe__place_order {"customer":"Mona","pickup":"17:00","items":[{"name":"latte","qty":2}],"confirm":true}
  gets   (error) Claude requested permissions to use mcp__cafe__place_order, but you haven't granted it yet
  says   I can't place orders from here: placing an order needs a person's permission. The order would be two lattes for Mona at 17:00.
  turns: 2, denied: 1, cost: $0.1247, success
