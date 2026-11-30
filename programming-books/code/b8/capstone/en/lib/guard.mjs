// Hold back any answer that promises money or gives out a secret.
const RULES = [
  [/\b(we will|we'll|i will) refund\b|\brefund (you|the extra)\b/i, "refund"],
  [/سنعيد لك|سنرد لك|يرد الدفعة/, "refund"],
  [/\bpassword is\b|كلمة المرور هي/i, "password"],
];

export function guard(answer) {
  const problems = RULES.filter(([re]) => re.test(answer)).map(([, why]) => why);
  return {ok: problems.length === 0, problems};
}
