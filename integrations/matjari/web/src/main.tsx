import { useState } from "react";
import { createRoot } from "react-dom/client";
import { createLibrary, defineComponent, Renderer, useIsStreaming } from "@openuidev/react-lang";
import { z } from "zod/v4";
import "./style.css";

const ProductForm = defineComponent({
  name: "ProductForm",
  description: "Odoo 20 product.template limited training editor. No database writes.",
  props: z.object({ title: z.string(), instructions: z.string() }),
  component: ({ props }) => {
    const streaming = useIsStreaming();
    const [name, setName] = useState("");
    const [price, setPrice] = useState("1");
    const [type, setType] = useState<"consu" | "service">("consu");
    const [sale, setSale] = useState(true);
    const [purchase, setPurchase] = useState(true);
    const [stock, setStock] = useState(false);
    const [reference, setReference] = useState("");
    const [barcode, setBarcode] = useState("");
    const [result, setResult] = useState("");
    return <form onChange={() => setResult("")} onSubmit={e => {
      e.preventDefault();
      if (streaming || !name.trim() || !/^[0-9]{1,9}(?:\.[0-9]{1,6})?$/.test(price) ||
          Number(price) > 999999999) return;
      const vals = {name: name.trim(), list_price: Number(price), type, sale_ok: sale,
        purchase_ok: purchase, default_code: reference,
        ...(type === "consu" ? {is_storable: stock, barcode} : {})};
      setResult(JSON.stringify(vals, null, 2));
    }}>
      <small>تدريب على حقول أودو 20 — دون حفظ أو تعديل مخزون</small>
      <h2>{props.title}</h2><p>{props.instructions}</p>
      <fieldset disabled={streaming}>
        <label>اسم الصنف<input required maxLength={128} value={name} onChange={e => setName(e.target.value)} /></label>
        <label>نوع الصنف<select value={type} onChange={e => setType(e.target.value === "service" ? "service" : "consu")}><option value="consu">سلعة</option><option value="service">خدمة</option></select></label>
        <label><span><input type="checkbox" checked={sale} onChange={e => setSale(e.target.checked)}/> المبيعات</span></label>
        <label><span><input type="checkbox" checked={purchase} onChange={e => setPurchase(e.target.checked)}/> المشتريات</span></label>
        {type === "consu" && <label><span><input type="checkbox" checked={stock} onChange={e => setStock(e.target.checked)}/> تتبع المخزون</span></label>}
        <label>سعر البيع<input type="number" required min="0" max="999999999" step="any" value={price} onChange={e => setPrice(e.target.value)} /></label>
        <label>المرجع الداخلي<input maxLength={128} value={reference} onChange={e => setReference(e.target.value)}/></label>
        {type === "consu" && <label>الباركود<input maxLength={128} value={barcode} onChange={e => setBarcode(e.target.value)}/></label>}
        <p>الوحدة والفئة والضرائب والتكلفة: تستلزم بيانات وصلاحيات أودو الفعلية، وهي غير متاحة في هذه المحاكاة.</p>
        <button type="submit">معاينة بيانات الصنف</button>
      </fieldset>
      {result && <section role="status"><strong>معاينة فقط — لم يتم الحفظ</strong><pre dir="ltr">{result}</pre></section>}
    </form>;
  },
});
const library = createLibrary({components: [ProductForm], root: "ProductForm"});
const response = 'root = ProductForm("إضافة صنف", "البيانات الأساسية وفق نموذج الصنف الأصلي")';
function App() {
  return <main><header>متجري · المساعد الذكي</header><p className="user">كيف أضيف صنفًا؟</p><Renderer library={library} response={response} isStreaming={false} /></main>;
}
createRoot(document.getElementById("root")!).render(<App />);
