import { z } from "zod";
export const amount = z.string().regex(/^\d{1,12}(\.\d{1,2})?$/);
export const entry = z.object({
  id: z.string().min(1),
  kind: z.enum([
    "income",
    "expense",
    "saving",
    "withdrawal",
    "borrowing",
    "repayment",
    "transfer",
  ]),
  amount: amount.refine((n) => Number(n) > 0),
  date: z.iso.date(),
  category: z.string().trim().min(1).max(100),
  essential: z.boolean(),
  note: z.string().max(100).nullable(),
  loan: z.string().nullable(),
  goal: z.string().nullable(),
  principal: amount.nullable(),
  series: z.string().nullable().optional(),
  repeat: z.string().nullable(),
});
export type Entry = z.infer<typeof entry>;
export type Row = Record<string, string>;
export type FinancialRatio = {
  numerator: string | null;
  denominator: string | null;
  value: string | null;
};
export type Profile = {
  consent: boolean;
  complete: boolean;
  ai: boolean;
  share: boolean;
  lang: string;
  occupation: string | null;
  frequency: string | null;
  goal: string | null;
  knowledge: string;
  answers: Record<string, { status: string; value: string | null }>;
};
export type Household = {
  entries: Entry[];
  loans: Row[];
  goals: Row[];
  profile: Profile;
  progress: Record<number, number>;
  retry: number[];
};
export type Library = {
  courses: { en: string[]; bn: string[]; source: number; approved: boolean }[];
  ai: boolean;
  personal: boolean;
  sources: boolean[];
};
export type Data = {
  revision: number;
  today: string;
  demo: boolean;
  ai: boolean;
  admin: boolean;
  state: Household;
  library: Library;
  sources: string[][];
  reasons: Record<string, string>;
  report: {
    start: string;
    end: string;
    current: Row;
    month: Row;
    metrics: Row;
    ratios: Record<
      "debt" | "current" | "liquidity" | "debtPayments" | "savings",
      FinancialRatio
    >;
    changes: Row;
    categories: Row[];
    chart: Row[];
    dues: Row[];
    reminders: Row[];
    issues: string[];
    projection: Row[];
    goals: Record<string, Row>;
    schedules: Record<string, Row & { dues: Row[] }>;
  };
};
export const english = (s: string) =>
  s.replace(/[০-৯]/g, (c) => String(c.charCodeAt(0) - 2534)).replace(/,/g, "");
export const kinds = [
  "expense",
  "income",
  "saving",
  "withdrawal",
  "repayment",
  "borrowing",
  "transfer",
];
export const words: Row = {
  income: "আয়",
  expense: "খরচ",
  saving: "সঞ্চয়",
  withdrawal: "সঞ্চয় উত্তোলন",
  repayment: "কিস্তি",
  borrowing: "ঋণ গ্রহণ",
  transfer: "স্থানান্তর",
  daily: "দৈনিক",
  weekly: "সাপ্তাহিক",
  monthly: "মাসিক",
  yearly: "বার্ষিক",
  fortnightly: "পাক্ষিক",
  seasonal: "মৌসুমি",
  irregular: "অনিয়মিত",
  confirmed: "নিশ্চিত",
  estimated: "আনুমানিক",
  unknown: "অজানা",
  declined: "বলতে চাই না",
  flat: "ফ্ল্যাট",
  reducing: "ক্রমহ্রাস",
  "Food & groceries": "খাবার ও বাজার",
  Housing: "বাসা",
  Transport: "যাতায়াত",
  Education: "শিক্ষা",
  Health: "স্বাস্থ্য",
  Other: "অন্যান্য",
  Business: "ব্যবসা",
  Income: "আয়",
  Savings: "সঞ্চয়",
  "Shop sales": "দোকানের বিক্রি",
  "Fresh vegetables": "তাজা সবজি",
  "Grocery shopping": "বাজার",
  "Emergency fund": "জরুরি তহবিল",
  "New smartphone": "নতুন ফোন",
  "Business loan": "ব্যবসার ঋণ",
  Salary: "বেতন",
  Utilities: "ইউটিলিটি",
  Shopkeeper: "দোকানি",
};
export const blank = (today: string): Entry => ({
  id: crypto.randomUUID(),
  kind: "expense",
  amount: "",
  date: today,
  category: "",
  note: null,
  essential: false,
  repeat: null,
  loan: null,
  goal: null,
  principal: null,
});
export const day = (v: string) => new Date(v + "T12:00:00Z");
export function speak(text: string, bn: boolean) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = bn ? "bn-BD" : "en-US";
  speechSynthesis.speak(u);
}
export function csv(rows: Entry[]) {
  const safe = (v: unknown) =>
    '"' +
    String(v ?? "")
      .replace(/^[\s]*[=+@-]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  const cols = [
    "date",
    "kind",
    "category",
    "note",
    "amount",
    "essential",
    "loan",
    "goal",
    "repeat",
    "principal",
  ] as const;
  return (
    "\ufeff" +
    [
      cols.join(","),
      ...rows.map((e) => cols.map((k) => safe(e[k])).join(",")),
    ].join("\r\n")
  );
}
export function download(name: string, body: string) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(
    new Blob([body], { type: "text/plain;charset=utf-8" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
