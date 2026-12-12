import { GrantEditor } from "./GrantEditor";
import { rpc } from "./rpc";
import { useEffect, useRef, useState } from "react";

type Feature = "product" | "family" | "merchant" | "voucher" | "identity";
type Flags = Record<Feature, boolean> & { commerce: boolean };
const labels: Record<Feature, string> = {
  product: "إضافة صنف",
  merchant: "فتح حساب عند تاجر",
  family: "إدارة أسرتي",
  voucher: "السندات",
  identity: "حساب الجوال",
};
const terms: Record<Feature, RegExp> = {
  product: /صنف|منتج/,
  merchant: /تاجر|متجر|بقال/,
  family: /أسر|اسر|عائل/,
  voucher: /سند|قبض|صرف/,
  identity: /جوال|تسجيل/,
};

type FamilyList = {
  owned: {
    id: number;
    name: string;
    archived: boolean;
    members: { id: number; name: string; state: string }[];
  }[];
  memberships: { id: number; family: string; state: string }[];
};
type VoucherPage = {
  rows: {
    id: number;
    merchant: string;
    kind: string;
    currency: string;
    amount: number;
    state: string;
  }[];
  next_before_id: number | null;
};
type Shop = { id: number; name: string; city: string | null };
type Directory = { rows: Shop[]; next_after_id: number | null };
const message = (e: unknown) =>
  e instanceof Error ? e.message : "تعذر إتمام الطلب.";

export function LiveAssistant({ onProduct }: { onProduct?: () => void }) {
  const [flags, setFlags] = useState<Flags>();
  const [current, setCurrent] = useState<Feature>();
  const [text, setText] = useState("");
  const [question, setQuestion] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [families, setFamilies] = useState<FamilyList>();
  const [directory, setDirectory] = useState<Directory>();
  const [vouchers, setVouchers] = useState<VoucherPage>();
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState("");
  const [accountStates, setAccountStates] = useState<Record<number, string>>(
    {},
  );
  async function run(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice("");
    try {
      await work();
    } catch (e) {
      setNotice(message(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const connect = () =>
    run(async () => setFlags(await rpc<Flags>("/matjari/assistant/features")));
  useEffect(() => {
    void connect();
  }, []);
  const enabled = (Object.keys(labels) as Feature[]).filter((k) => flags?.[k]);
  async function refreshFamilies() {
    setFamilies(await rpc<FamilyList>("/family/v1/list"));
  }
  async function search(value: string, cursor = 0) {
    const result = await rpc<Directory>("/merchant/v1/directory", {
      query: value,
      after_id: cursor,
    });
    setDirectory((prev) =>
      cursor && prev
        ? { ...result, rows: [...prev.rows, ...result.rows] }
        : result,
    );
    setSearched(value);
  }
  async function loadVouchers(before?: number) {
    const result = await rpc<VoucherPage>(
      "/vouchers/v1/list",
      before ? { before_id: before } : {},
    );
    setVouchers((prev) =>
      before && prev
        ? { ...result, rows: [...prev.rows, ...result.rows] }
        : result,
    );
  }
  function select(key: Feature, prompt: string) {
    void run(async () => {
      setCurrent(key);
      setQuestion(prompt);
      setText("");
      setDirectory(undefined);
      setFamilies(undefined);
      if (key === "product" && onProduct) onProduct();
      if (key === "voucher") {
        setVouchers(undefined);
        await loadVouchers();
      }
      if (key === "family") await refreshFamilies();
      if (key === "merchant") {
        setQuery("");
        await search("");
      }
    });
  }
  return (
    <main dir="rtl">
      <header>مساعد متجري</header>
      <fieldset disabled={busy}>
        <nav>
          {enabled.map((k) => (
            <button key={k} onClick={() => select(k, labels[k])}>
              {labels[k]}
            </button>
          ))}
        </nav>
        {flags && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const matches = enabled.filter((k) => terms[k].test(text));
              if (matches.length === 1) select(matches[0], text);
              else
                setNotice("اختر العملية المطلوبة من الأزرار المتاحة لحسابك.");
            }}
          >
            <label>
              كيف أساعدك؟
              <input
                value={text}
                maxLength={200}
                required
                onChange={(e) => setText(e.target.value)}
              />
            </label>
            <button>إرسال</button>
          </form>
        )}
        {question && <p className="user">{question}</p>}
        {current === "product" && !onProduct && (
          <a href="/odoo/matjari-chat">فتح نموذج الصنف والحفظ في أودو</a>
        )}
        {current === "voucher" && (
          <section>
            <h2>سنداتي</h2>
            <nav>
              <a href="/vouchers/new">إنشاء سند</a>
              <a href="/vouchers">فتح سجل السندات</a>
            </nav>
            {vouchers?.rows.map((v) => (
              <article key={v.id}>
                <a href={`/vouchers/view/${v.id}`}>
                  {v.kind === "receipt" ? "قبض" : "صرف"} · {v.merchant} ·{" "}
                  {v.amount} {v.currency}
                </a>
                <p>{v.state}</p>
              </article>
            ))}
            {vouchers?.rows.length === 0 && <p>سجل السندات فارغ.</p>}
            {vouchers?.next_before_id && (
              <button
                onClick={() =>
                  void run(() => loadVouchers(vouchers.next_before_id!))
                }
              >
                عرض المزيد
              </button>
            )}
          </section>
        )}
        {current === "identity" && <a href="/platform">فتح صفحة حساب الجوال</a>}
        {current === "family" && families && (
          <section>
            <h2>أسرتي</h2>
            {families.owned.map((f) => (
              <article key={f.id}>
                <h3>{f.name}</h3>
                <ul>
                  {f.members.map((m) => (
                    <li key={m.id}>
                      {m.name} · {m.state}
                      {flags?.commerce &&
                        !f.archived &&
                        m.state === "active" && (
                          <GrantEditor familyId={f.id} memberId={m.id} />
                        )}
                    </li>
                  ))}
                </ul>
                {!f.archived && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const phone = new FormData(form).get("phone");
                      void run(async () => {
                        await rpc("/family/v1/invite", {
                          family_id: f.id,
                          phone,
                        });
                        form.reset();
                        await refreshFamilies();
                        setNotice("أُرسلت الدعوة.");
                      });
                    }}
                  >
                    <label>
                      رقم جوال العضو
                      <input name="phone" type="tel" required />
                    </label>
                    <button>إرسال دعوة</button>
                  </form>
                )}
              </article>
            ))}
            {families.memberships.map((m) => (
              <article key={m.id}>
                {m.family} · {m.state}
                {m.state === "pending" &&
                  [true, false].map((accept) => (
                    <button
                      key={String(accept)}
                      onClick={() =>
                        void run(async () => {
                          await rpc("/family/v1/respond", {
                            membership_id: m.id,
                            accept,
                          });
                          await refreshFamilies();
                        })
                      }
                    >
                      {accept ? "قبول الدعوة" : "رفض الدعوة"}
                    </button>
                  ))}
              </article>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const name = new FormData(form).get("name");
                void run(async () => {
                  await rpc("/family/v1/create", { name });
                  form.reset();
                  await refreshFamilies();
                  setNotice("أُنشئت الأسرة.");
                });
              }}
            >
              <label>
                اسم الأسرة الجديدة
                <input name="name" required />
              </label>
              <button>إنشاء الأسرة</button>
            </form>
          </section>
        )}
        {current === "merchant" && (
          <section>
            <h2>دليل التجار</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void run(() => search(query));
              }}
            >
              <label>
                اسم المتجر
                <input
                  maxLength={100}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <button>بحث</button>
            </form>
            {directory?.rows.map((shop) => (
              <article key={shop.id}>
                <strong>{shop.name}</strong> {shop.city}
                {accountStates[shop.id] ? (
                  <p>حالة الحساب في أودو · {accountStates[shop.id]}</p>
                ) : (
                  <button
                    onClick={() =>
                      void run(async () => {
                        const account = await rpc<{ state: string }>(
                          "/merchant/v1/accounts/request",
                          { company_id: shop.id },
                        );
                        setAccountStates((prev) => ({
                          ...prev,
                          [shop.id]: account.state,
                        }));
                      })
                    }
                  >
                    طلب فتح حساب
                  </button>
                )}
              </article>
            ))}
            {directory?.rows.length === 0 && <p>لم يظهر متجر مطابق.</p>}
            {directory?.next_after_id && (
              <button
                onClick={() =>
                  void run(() => search(searched, directory.next_after_id!))
                }
              >
                عرض المزيد
              </button>
            )}
          </section>
        )}
        {!flags && !busy && <button onClick={connect}>إعادة الاتصال</button>}
      </fieldset>
      <p role="status" aria-live="polite">
        {busy ? "جارٍ الاتصال بأودو…" : notice}
      </p>
    </main>
  );
}
