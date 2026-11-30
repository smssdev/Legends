$ claude -p "How much is a latte?" --model claude-opus-5-5 --no-session-persistence --mcp-config .mcp.json --output-format stream-json --verbose | node watch.mjs
  says   I'll check the café's price list.
  calls  mcp__cafe__get_price {"item":"latte"}
  gets   (error) Claude requested permissions to use mcp__cafe__get_price, but you haven't granted it yet.
  says   I couldn't check the price: the café's tool needs your permission.
  turns: 2, denied: 1, cost: $0.1239, success
