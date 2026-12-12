import { useState } from "react";
import { createRoot } from "react-dom/client";
import { createLibrary, defineComponent, Renderer, useIsStreaming } from "@openuidev/react-lang";
import { z } from "zod/v4";
import "./style.css";

const ProductForm = defineComponent({
  name: "ProductForm",
  description: "Interactive product creation training form; never persists data.",
  props: z.object({ title: z.string(), instructions: z.string() }),
  component: ({ props }) => {
    const streaming = useIsStreaming();
    const [name, setName] = useState("");
    const [price, setPrice] = useState("");
    const [result, setResult] = useState<string | null>(null);
    return <form onSubmit={e => {
      e.preventDefault();
      if (streaming || !name.trim() || name.trim().length > 128 || !/^[0-9]{1,9}(?:\.[0-9]{1,6})?$/.test(price) ||
          !Number.isFinite(Number(price)) || Number(price) < 0 || Number(price) > 999999999) return;
      setResult("تمت محاكاة إضافة الصنف: " + name.trim() + " — السعر: " + price);
    }}>
      <small>وضع التدريب — لا يتم حفظ بيانات حقيقية</small>
      <h2>{props.title}</h2><p>{props.instructions}</p>
      <fieldset disabled={streaming}>
        <label>اسم الصنف<input required maxLength={128} value={name} onChange={e => {setName(e.target.value); setResult(null);}} /></label>
        <label>سعر البيع<input type="number" required min="0" max="999999999" step="any" value={price} onChange={e => {setPrice(e.target.value); setResult(null);}} /></label>
        <button type="submit">محاكاة الحفظ</button>
      </fieldset>
      {result && <p role="status">{result}</p>}
    </form>;
  },
});
const library = createLibrary({components: [ProductForm], root: "ProductForm"});
const response = 'root = ProductForm("إضافة صنف", "أدخل بيانات الصنف ثم جرّب الحفظ")';
function App() {
  return <main><header>متجري · المساعد الذكي</header><p className="user">كيف أضيف صنفًا؟</p><Renderer library={library} response={response} isStreaming={false} /></main>;
}
createRoot(document.getElementById("root")!).render(<App />);
