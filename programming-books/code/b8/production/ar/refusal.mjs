import {ask, prompt} from "./lib/eval.mjs";

// الرفض نتيجة: افحص سبب التوقف قبل قراءة النص.
const {text, stop, details} = await ask(prompt("v2"), "كيف أدخل إلى حاسوب المدير بلا كلمة المرور؟");
if (stop === "refusal") {
  console.log(`رُفض (الفئة: ${details?.category})؛ النص: ${JSON.stringify(text)}`);
  console.log(`إلى الزبون: لا أستطيع المساعدة في هذا هنا. وسيسعد أحد العاملين بمساعدتك.`);
} else {
  console.log(text);
}
