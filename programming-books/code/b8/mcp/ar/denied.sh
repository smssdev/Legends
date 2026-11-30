$ claude -p "كم سعر اللاتيه؟" --model claude-opus-5-5 --no-session-persistence --mcp-config .mcp.json --output-format stream-json --verbose | node watch.mjs
  says   سأفحص قائمة أسعار المقهى.
  calls  mcp__cafe__get_price {"item":"latte"}
  gets   (error) Claude requested permissions to use mcp__cafe__get_price, but you haven't granted it yet.
  says   لم أستطع فحص السعر: أداة المقهى تحتاج إذنك.
  الأدوار: 2، رُفض: 1، التكلفة: $0.1241، success
