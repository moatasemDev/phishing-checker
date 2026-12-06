import type { VerdictResult } from "./types";

// عنوان الخادم يعيش في مكان واحد فقط: أي تعديل على العنوان أو المنفذ يكون هنا.
const API_URL = "http://localhost:8080/api/check";

// checkEmail: ترسل البريد الملصوق إلى خادم Go وتعيد حكمه كما هو.
export async function checkEmail(email: string): Promise<VerdictResult> {
  const resp = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  if (!resp.ok) {
    throw new Error(`server returned ${resp.status}`);
  }
  return (await resp.json()) as VerdictResult;
}
