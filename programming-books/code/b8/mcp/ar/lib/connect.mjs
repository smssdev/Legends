import {Client} from "@modelcontextprotocol/sdk/client/index.js";
import {StdioClientTransport} from "@modelcontextprotocol/sdk/client/stdio.js";

export async function connect() {
  const client = new Client({name: "book-client", version: "1.0.0"});
  await client.connect(new StdioClientTransport({command: "node", args: ["mcp/cafe.mjs"]}));
  return client;
}

export const show = (result) => `${result.isError ? "(error) " : ""}${result.content[0].text}`;
