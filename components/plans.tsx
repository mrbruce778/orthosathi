import { useState } from "react";
import { Plus, Pencil, Scale } from "lucide-react";
import { Panel, Modal, useApp, Options, Empty } from "./context";
import { Button } from "./ui/button";
import { english, type Row } from "@/lib/data";
function useFields() {
  const { t } = useApp();
  const labels: Row = {
    original: t("Original amount", "মূল ঋণ"),
    received: t("Cash received", "হাতে পাওয়া"),
    principal: t("Opening principal owed", "শুরুর বাকি আসল"),
    charges: t("Interest or service charges", "সুদ বা চার্জ"),
    fees: t("Processing fee", "প্রক্রিয়া ফি"),
    basis: t("Interest method", "সুদের পদ্ধতি"),
    first: t("First due date", "প্রথম কিস্তির দিন"),
    count: t("Number of installments", "কিস্তির সংখ্যা"),
    installment: t("Each installment", "প্রতি কিস্তি"),
    paid: t("Paid before ledger", "খাতার আগের পরিশোধ"),
    frequency: t("Frequency", "সময়সূচি"),
    name: t("Name", "নাম"),
    target: t("Target amount", "লক্ষ্য পরিমাণ"),
    date: t("Target date", "লক্ষ্যের তারিখ"),
    saved: t("Already saved before ledger", "খাতার আগের সঞ্চয়"),
    plan: t("Planned contribution", "পরিকল্পিত জমা"),
    amount: t("Hypothetical principal", "কাল্পনিক আসল"),
    budget: t(
      "Available per period after essentials",
      "জরুরি ব্যয়ের পর প্রতি মেয়াদে থাকে",
    ),
    rate: t("Rate per installment period (%)", "প্রতি কিস্তির হার (%)"),
    payment: t("Installment", "কিস্তি"),
    total: t("Total scheduled", "মোট কিস্তি"),
    after: t("Remaining cash per period", "প্রতি মেয়াদে অবশিষ্ট টাকা"),
    left: t("Remaining", "অবশিষ্ট"),
    required: t("Required per period", "প্রতি মেয়াদে প্রয়োজন"),
    gap: t("Shortfall at planned pace", "পরিকল্পনা অনুযায়ী ঘাটতি"),
  };
  return labels;
}
export function PlanDialog({ initial }: { initial?: Row }) {
  const { s, t, open, save, busy, modal, d } = useApp(),
    loan = modal === "loan",
    group = loan ? "loans" : "goals",
    labels = useFields();
  const keys = loan
    ? [
        "name",
        "frequency",
        "first",
        "count",
        "installment",
        "paid",
        "original",
        "received",
        "principal",
        "charges",
        "fees",
        "basis",
      ]
    : ["name", "target", "date", "saved", "frequency", "plan"];
  const [form, set] = useState<Row>(
    initial?.id
      ? initial
      : ({
          id: crypto.randomUUID(),
          frequency: "monthly",
          ...(loan ? { basis: "unknown" } : {}),
        } as Row),
  );
  return (
    <Modal
      title={
        loan
          ? t("Loan schedule", "ঋণের সময়সূচি")
          : t("Savings goal", "সঞ্চয়ের লক্ষ্য")
      }
      close={() => open("")}
    >
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const x = Object.fromEntries(
            Object.entries(form).filter(([, v]) => v !== "" && v != null),
          );
          if (
            await save({
              [group]: s[group].some((y) => y.id === x.id)
                ? s[group].map((y) => (y.id === x.id ? x : y))
                : [...s[group], x],
            })
          )
            open("");
        }}
      >
        <p>
          {loan
            ? t(
                "Copy the agreed equal installments. Opening amounts exclude Khata entries. Leave unknown optional terms blank.",
                "চুক্তির সমান কিস্তি দিন। খাতার লেনদেন বাদ দিয়ে শুরুর পরিমাণ লিখুন। অজানা ঐচ্ছিক তথ্য খালি রাখুন।",
              )
            : t(
                "Try a different date or target anytime. Only set aside money after essential needs.",
                "তারিখ বা লক্ষ্য বদলে দেখুন। জরুরি প্রয়োজনের পর সঞ্চয় করুন।",
              )}
        </p>
        <div className="fields">
          {keys.map((k) => {
            const optional = [
                "plan",
                "original",
                "received",
                "charges",
                "fees",
                "principal",
              ].includes(k),
              isDate = ["first", "date"].includes(k);
            return (
              <label key={k}>
                {labels[k]}
                {!optional && " *"}
                {["frequency", "basis"].includes(k) ? (
                  <select
                    value={form[k]}
                    onChange={(e) => set({ ...form, [k]: e.target.value })}
                  >
                    <Options
                      values={
                        k === "basis"
                          ? ["unknown", "flat", "reducing"]
                          : [
                              ...(loan ? [] : ["daily"]),
                              "weekly",
                              "fortnightly",
                              "monthly",
                            ]
                      }
                    />
                  </select>
                ) : (
                  <input
                    type={isDate ? "date" : "text"}
                    inputMode={isDate || k === "name" ? "text" : "decimal"}
                    required={!optional}
                    maxLength={100}
                    value={form[k] || ""}
                    onChange={(e) =>
                      set({
                        ...form,
                        [k]:
                          k === "name"
                            ? e.target.value
                            : english(e.target.value),
                      })
                    }
                  />
                )}
              </label>
            );
          })}
        </div>
        {loan && (
          <label className="check">
            <input
              type="checkbox"
              checked={form.category === "mortgage"}
              onChange={(e) =>
                set({
                  ...form,
                  category: e.target.checked ? "mortgage" : "other",
                })
              }
            />
            {t(
              "Home mortgage (excluded from the debt-payments ratio)",
              "গৃহঋণ (ঋণ পরিশোধের অনুপাত থেকে বাদ যাবে)",
            )}
          </label>
        )}
        <Button disabled={busy}>{t("Save", "সংরক্ষণ")}</Button>
      </form>
    </Modal>
  );
}
export function Plans() {
  const { page, t, s, r, edit, word, money, num, open, add, date } = useApp(),
    loan = page === 4,
    labels = useFields(),
    rows = loan ? s.loans : s.goals;
  return (
    <div className="stack">
      <div className="actions">
        {loan && (
          <Button variant="outline" onClick={() => open("compare")}>
            <Scale size={17} />
            {t("Compare costs", "খরচ তুলনা")}
          </Button>
        )}
        <Button onClick={() => edit(loan ? "loan" : "goal", {})}>
          <Plus size={17} />
          {loan ? t("Add loan", "ঋণ যোগ") : t("New goal", "নতুন লক্ষ্য")}
        </Button>
      </div>
      {loan && (
        <p>
          {t(
            "Cash after payment is a stress scenario. It reserves all unpaid amounts through that date and a full budget for each month, with no new earnings.",
            "কিস্তির পরের টাকা একটি অনুমান। নতুন আয় ছাড়া ওই দিন পর্যন্ত সব বকেয়া ও প্রতি মাসের পুরো বাজেট বাদ দেওয়া হয়েছে।",
          )}
        </p>
      )}
      {!rows.length && <Empty />}
      {rows.map((x) => {
        const a = loan ? r.schedules[x.id] : r.goals[x.id];
        return (
          <Panel
            key={x.id}
            title={word(x.name)}
            action={
              <button
                className="link"
                onClick={() => edit(loan ? "loan" : "goal", x)}
              >
                <Pencil size={15} />
                {loan
                  ? t("Edit terms", "শর্ত বদলান")
                  : t("Adjust target", "লক্ষ্য বদলান")}
              </button>
            }
          >
            <p>
              {word(x.frequency)} · {loan ? word(x.basis) : date(x.date)} ·{" "}
              {num(a.percent)}%
            </p>
            <div className="track my-3">
              <div
                style={{ width: Math.max(0, Math.min(100, +a.percent)) + "%" }}
              />
            </div>
            <div className="details">
              {(loan
                ? [
                    "original",
                    "received",
                    "principal",
                    "fees",
                    "charges",
                    "installment",
                    "total",
                    "paid",
                    "left",
                  ]
                : ["target", "saved", "left", "plan", "required", "gap"]
              ).map((k) => (
                <div key={k}>
                  <p>
                    {!loan && k === "saved"
                      ? t("Current savings", "বর্তমান সঞ্চয়")
                      : loan && k === "paid"
                        ? t("Paid to date", "মোট পরিশোধ")
                        : loan && k === "principal"
                          ? t("Outstanding principal", "বাকি আসল")
                          : labels[k]}
                  </p>
                  <b>
                    {money(
                      !loan && k === "left"
                        ? a.remaining
                        : k in a
                          ? a[k]
                          : x[k],
                    )}
                  </b>
                </div>
              ))}
            </div>
            {!loan && (
              <>
                <p className="my-4">
                  {num(a.periods)}{" "}
                  {t(
                    "saving dates including today. A shortfall means the planned deposits fall below your target. Try a later date or smaller target.",
                    "টি জমার দিন আজসহ। ঘাটতি থাকলে পরিকল্পিত জমা লক্ষ্যের কম। তারিখ পিছিয়ে বা লক্ষ্য কমিয়ে দেখুন।",
                  )}
                </p>
                <Button
                  size="sm"
                  onClick={() =>
                    add({ kind: "saving", goal: x.id, category: x.name })
                  }
                >
                  {t("Add savings", "সঞ্চয় যোগ")}
                </Button>
              </>
            )}
            {loan && (
              <details className="mt-5">
                <summary>{t("Repayment calendar", "কিস্তির ক্যালেন্ডার")}</summary>
                {r.schedules[x.id].dues.map((y) => {
                  const due = r.dues.find(
                    (z) => z.id === x.id && z.date === y.date,
                  );
                  return (
                    <div className="line" key={y.date}>
                      <div>
                        {date(y.date)} ·{" "}
                        {due ? money(y.amount) : t("Paid", "পরিশোধিত")}{" "}
                        {y.missed && t("Overdue", "বকেয়া")}
                        {due && (
                          <p>
                            {t("Cash after payment", "কিস্তির পর নগদ")} ·{" "}
                            {money(due.after)}
                          </p>
                        )}
                      </div>
                      {due && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            add({
                              kind: "repayment",
                              category: x.name,
                              loan: x.id,
                              amount: y.amount,
                            })
                          }
                        >
                          {t("Record", "লিখুন")}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </details>
            )}
          </Panel>
        );
      })}
    </div>
  );
}
export function Compare() {
  const { api, t, money, word, notify, open } = useApp(),
    labels = useFields();
  const [result, set] = useState<Record<string, Row>>();
  return (
    <Modal
      title={t("Compare two methods", "দুই পদ্ধতির তুলনা")}
      close={() => open("")}
    >
      <form
        className="stack"
        onChange={() => set(undefined)}
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            set(
              await api<Record<string, Row>>(
                "compare",
                Object.fromEntries(
                  [...new FormData(e.currentTarget)].map(([k, v]) => [
                    k,
                    english(String(v)),
                  ]),
                ),
              ),
            );
          } catch {
            notify(t("Check your inputs", "তথ্য যাচাই করুন"));
          }
        }}
      >
        <p>
          {t(
            "Hypothetical equal payments, end of each period, excluding fees. Flat uses original principal. Reducing uses unpaid principal.",
            "মেয়াদ শেষে সমান কিস্তি, ফি ছাড়া। ফ্ল্যাট মূল আসলে, ক্রমহ্রাস বাকি আসলে।",
          )}
        </p>
        <div className="fields">
          {["amount", "count", "rate", "budget"].map((k) => (
            <label key={k}>
              {labels[k]}
              <input required inputMode="decimal" name={k} />
            </label>
          ))}
        </div>
        <Button>{t("Calculate", "হিসাব করুন")}</Button>
        {result && (
          <div className="grid grid-cols-2 gap-3">
            {Object.entries(result).map(([k, v]) => (
              <div className="notice" key={k}>
                <b>{word(k)}</b>
                {Object.entries(v).map(([key, x]) => (
                  <p key={key}>
                    {labels[key]} · {money(x)}
                  </p>
                ))}
              </div>
            ))}
          </div>
        )}
      </form>
    </Modal>
  );
}
