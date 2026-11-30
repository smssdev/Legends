import {connect} from "./lib/connect.mjs";

// ما يراه العميل من كل أداة: وصفها ومخطط مدخلاتها.
const client = await connect();
for (const tool of (await client.listTools()).tools) {
  const {properties, required} = tool.inputSchema;
  const fields = Object.entries(properties).map(([k, v]) => `${k}${required?.includes(k) ? "" : "?"}: ${v.type}`);
  console.log(`${tool.name}(${fields.join(", ")})\n  ${tool.description}`);
}
await client.close();
