import { useRef, useState } from "react";
import { rpc } from "./rpc";

type Scope = { id: number; merchant: string; currency: string };
type Item = { id: number; name: string };
type Catalog = { products: Item[]; next_offset: number | null };

export function GrantEditor({
  familyId,
  memberId,
}: {
  familyId: number;
  memberId: number;
}) {
  const [scopes, setScopes] = useState<Scope[]>();
  const [scope, setScope] = useState("");
  const [mode, setMode] = useState("all");
  const [catalog, setCatalog] = useState<Catalog>();
  const [selected, setSelected] = useState<Item[]>([]);
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  async function run(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice("");
    try {
      await work();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "تعذرت العملية.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function search(term: string, offset = 0) {
    const result = await rpc<Catalog>("/family/v1/commerce/catalog", {
      family_id: familyId,
      scope_id: Number(scope),
      query: term,
      offset,
    });
    setCatalog((prev) =>
      offset && prev
        ? { ...result, products: [...prev.products, ...result.products] }
        : result,
    );
    setSearched(term);
  }
  return (
    <fieldset disabled={busy}>
      <button
        type="button"
        onClick={() =>
          void run(async () => {
            if (scopes) {
              setScopes(undefined);
              return;
            }
            setScopes(
              await rpc<Scope[]>("/family/v1/commerce/scopes", {
                family_id: familyId,
              }),
            );
            setScope("");
            setSelected([]);
            setMode("all");
            setCatalog(undefined);
            setQuery("");
          })
        }
      >
        {scopes ? "إغلاق الصلاحيات" : "صلاحيات الشراء"}
      </button>
      {scopes?.length === 0 && <p>لا يوجد متجر معتمد للتفويض.</p>}
      {Boolean(scopes?.length) && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const utc = (field: string) =>
              new Date(String(data.get(field)))
                .toISOString()
                .slice(0, 19)
                .replace("T", " ");
            void run(async () => {
              const grant = await rpc<{ id: number }>(
                "/family/v1/commerce/grant",
                {
                  membership_id: memberId,
                  scope_id: Number(scope),
                  mode,
                  limit: Number(data.get("limit")),
                  starts_at: utc("start"),
                  ends_at: utc("end"),
                  product_ids: mode === "all" ? [] : selected.map((p) => p.id),
                },
              );
              setNotice("حُفظ تفويض الشراء رقم " + grant.id);
              setScopes(undefined);
            });
          }}
        >
          <label>
            المتجر المعتمد
            <select
              required
              value={scope}
              onChange={(e) => {
                setScope(e.target.value);
                setSelected([]);
                setCatalog(undefined);
                setQuery("");
              }}
            >
              <option value="">اختر المتجر</option>
              {scopes?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.merchant} · {s.currency}
                </option>
              ))}
            </select>
          </label>
          <label>
            بداية الصلاحية بالتوقيت المحلي
            <input name="start" type="datetime-local" required />
          </label>
          <label>
            نهاية الصلاحية بالتوقيت المحلي
            <input name="end" type="datetime-local" required />
          </label>
          <label>
            السقف بعملة المتجر
            <input type="number" name="limit" min="0" step="any" required />
          </label>
          <label>
            الأصناف
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="all">جميع الأصناف</option>
              <option value="allow">السماح بالمحدد فقط</option>
              <option value="deny">حجب المحدد</option>
            </select>
          </label>
          {scope && mode !== "all" && (
            <section>
              <label>
                بحث في أصناف المتجر
                <input
                  value={query}
                  maxLength={100}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <button
                type="button"
                onClick={() => void run(() => search(query))}
              >
                عرض الأصناف
              </button>
              {catalog?.products.map((p) => (
                <label key={p.id}>
                  <span>
                    <input
                      type="checkbox"
                      checked={selected.some((x) => x.id === p.id)}
                      onChange={(e) =>
                        setSelected(
                          e.target.checked
                            ? [...selected, p]
                            : selected.filter((x) => x.id !== p.id),
                        )
                      }
                    />{" "}
                    {p.name}
                  </span>
                </label>
              ))}
              {catalog?.next_offset && (
                <button
                  type="button"
                  onClick={() =>
                    void run(() => search(searched, catalog.next_offset!))
                  }
                >
                  عرض المزيد
                </button>
              )}
              <p>
                الأصناف المحددة ·{" "}
                {selected.map((p) => p.name).join("، ") || "لا توجد"}
              </p>
            </section>
          )}
          <p>
            سيحل هذا التفويض محل إعدادات السقف والمدة والأصناف السابقة لهذا
            العضو عند المتجر.
          </p>
          <button disabled={!scope || (mode !== "all" && !selected.length)}>
            اعتماد صلاحيات الشراء
          </button>
        </form>
      )}
      {notice && <p role="status">{notice}</p>}
    </fieldset>
  );
}
