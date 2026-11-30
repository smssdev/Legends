// احجز أي جواب يَعِد بمال أو يكشف سراً.
const RULES = [
  [/\b(we will|we'll|i will) refund\b|\brefund you\b|سنعيد لك|سنرد لك/i, "يَعِد باسترداد"],
  [/\bpassword is\b|كلمة المرور هي/i, "يكشف كلمة مرور"],
];

export function guard(answer) {
  const problems = RULES.filter(([re]) => re.test(answer)).map(([, why]) => why);
  return {ok: problems.length === 0, problems};
}
