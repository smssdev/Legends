import http from "node:http";
import {answer} from "./lib/assistant.mjs";

const JSON_TYPE = {"content-type": "application/json"};

// POST /ask with {"question": "..."}: the customer gets the text and the
// outcome, nothing else.
http.createServer(async (req, res) => {
  if (req.method !== "POST" || req.url !== "/ask") {
    res.writeHead(404).end();
    return;
  }
  let body = "";
  for await (const chunk of req) body += chunk;
  const question = JSON.parse(body || "{}").question;
  if (typeof question !== "string" || !question.trim() || question.length > 500) {
    res.writeHead(400, JSON_TYPE).end(JSON.stringify({error: "question"}));
    return;
  }
  const {status, text} = await answer(question);
  res.writeHead(200, JSON_TYPE).end(JSON.stringify({status, text}));
}).listen(4242, "127.0.0.1");
