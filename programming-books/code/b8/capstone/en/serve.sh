$ node server.mjs & sleep 1; curl -s -X POST http://127.0.0.1:4242/ask -d '{"question": "My latte was cold. Can I get my money back?"}'; echo; kill $!
{"status":"sent","text":"Sorry about that. We'll remake it at once, and a manager can confirm a refund if you prefer."}
