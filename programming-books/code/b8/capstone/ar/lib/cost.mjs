// Claude Opus 5.5، دولار لكل مليون token: المدخلات، والكتابة في الذاكرة
// المؤقتة، والقراءة منها، والمخرجات.
const PRICE = {input: 4, write: 5, read: 0.2, output: 20};

export function cost(u) {
  const dollars = (u.input_tokens * PRICE.input + u.cache_creation_input_tokens * PRICE.write
    + u.cache_read_input_tokens * PRICE.read + u.output_tokens * PRICE.output) / 1e6;
  return Math.round(dollars * 1e6) / 1e6;
}

export function add(a, b) {
  const keys = ["input_tokens", "cache_creation_input_tokens",
    "cache_read_input_tokens", "output_tokens"];
  return Object.fromEntries(keys.map((k) => [k, (a[k] ?? 0) + (b[k] ?? 0)]));
}
