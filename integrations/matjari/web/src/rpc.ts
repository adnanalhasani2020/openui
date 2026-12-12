export async function rpc<T>(path: string, params: object = {}): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", method: "call", id: 1, params }),
  });
  if (!response.ok || !response.headers.get("content-type")?.includes("json")) {
    throw new Error("تعذر الاتصال بأودو. تحقق من الاتصال وجلسة الدخول.");
  }
  const body = await response.json();
  if (body.error || !("result" in body)) {
    throw new Error(body.error?.data?.message || "تعذر إتمام الطلب في أودو.");
  }
  return body.result;
}
