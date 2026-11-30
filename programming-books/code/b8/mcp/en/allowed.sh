$ claude -p "How much is a latte?" --model claude-opus-5-5 --no-session-persistence --mcp-config .mcp.json --allowedTools mcp__cafe__get_price --output-format stream-json --verbose | node watch.mjs
  says   I'll check the café's price list.
  calls  mcp__cafe__get_price {"item":"latte"}
  gets   {"item":"latte","price":45}
  says   A latte costs 45 EGP.
  turns: 2, denied: 0, cost: $0.0651, success
