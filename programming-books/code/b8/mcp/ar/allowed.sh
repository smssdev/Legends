$ claude -p "كم سعر اللاتيه؟" --model claude-opus-5-5 --no-session-persistence --mcp-config .mcp.json --allowedTools mcp__cafe__get_price --output-format stream-json --verbose | node watch.mjs
  says   سأفحص قائمة أسعار المقهى.
  calls  mcp__cafe__get_price {"item":"latte"}
  gets   {"item":"latte","price":45}
  says   سعر اللاتيه 45 جنيهاً.
  الأدوار: 2، رُفض: 0، التكلفة: $0.0653، success
