$ claude -p "اطلب لاتيهين لمنى، للاستلام الساعة 17:00." --model claude-opus-5-5 --no-session-persistence --mcp-config .mcp.json --allowedTools mcp__cafe__get_price --output-format stream-json --verbose | node watch.mjs
  says   سأضع الطلب.
  calls  mcp__cafe__place_order {"customer":"Mona","pickup":"17:00","items":[{"name":"latte","qty":2}],"confirm":true}
  gets   (error) Claude requested permissions to use mcp__cafe__place_order, but you haven't granted it yet
  says   لا أستطيع وضع الطلبات من هنا: وضع الطلب يحتاج إذن إنسان. والطلب سيكون لاتيهين لمنى الساعة 17:00.
  الأدوار: 2، رُفض: 1، التكلفة: $0.1249، success
