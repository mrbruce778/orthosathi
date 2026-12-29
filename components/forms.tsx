import { useState } from "react";
import {
  Mic,
  Plus,
  Pencil,
  ArrowRight,
  Trash2,
  Download,
  CloudUpload,
  Check,
} from "lucide-react";
import { Modal, Options, Panel, Empty, useApp } from "./context";
import { Button } from "./ui/button";
import {
  entry,
  blank,
  kinds,
  english,
  amount,
  words,
  type Entry,
  type Row,
  type Profile,
  download,
} from "@/lib/data";
import { flush } from "@/lib/offline";
export function Voice({ onText }: { onText: (s: string) => void }) {
  const { bn, t, notify } = useApp();
  type Speech = {
    lang: string;
    start: () => void;
    onresult: (e: { results: [[{ transcript: string }]] }) => void;
    onerror: () => void;
  };
  const w = window as Window & {
    SpeechRecognition?: new () => Speech;
    webkitSpeechRecognition?: new () => Speech;
  };
  const SpeechApi = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!SpeechApi) return null;
  return (
    <button
      className="icon"
      type="button"
      title={t(
        "Voice input · your browser may process audio online",
        "কণ্ঠে লিখুন · ব্রাউজার অনলাইনে শব্দ পাঠাতে পারে",
      )}
      onClick={() => {
        const rec = new SpeechApi();
        rec.lang = bn ? "bn-BD" : "en-US";
        rec.onresult = (e) => onText(e.results[0][0].transcript);
        rec.onerror = () =>
          notify(t("Voice input unavailable", "কণ্ঠে লেখা যায়নি"));
        rec.start();
      }}
    >
      <Mic size={18} />
    </button>
  );
}
export function EntryDialog({
  initial,
  write,
}: {
  initial: Entry;
  write: (rows: Entry[], editing: boolean) => void;
}) {
  const { s, t, d, api, word, money, open, busy, notify, offline, date } =
    useApp();
  const editing = s.entries.some((e) => e.id === initial.id);
  const [rows, set] = useState([initial]),
    [review, next] = useState(false),
    [natural, mode] = useState(false),
    [text, type] = useState(""),
    [pending, wait] = useState(false);
  const change = (i: number, patch: Partial<Entry>) =>
    set(rows.map((e, j) => (i === j ? { ...e, ...patch } : e)));
  async function parse() {
    wait(true);
    try {
      const data = await api<{ entries: Partial<Entry>[]; mode: string }>(
        "extract",
        { text },
      );
      if (!data.entries.length)
        return notify(
          t(
            "Unable to verify amounts. Enter manually without private codes.",
            "টাকা যাচাই করা যায়নি। গোপন কোড ছাড়া নিজে লিখুন।",
          ),
        );
      set(data.entries.map((x) => ({ ...blank(d.today), ...x })));
      mode(false);
      notify(
        (data.mode === "Gemini" ? "Gemini" : t("Demo parser", "ডেমো পার্সার")) +
          t(" · Check each entry", " · প্রতিটি তথ্য দেখুন"),
      );
    } catch {
      notify(t("Use manual entry", "নিজে লিখুন"));
    } finally {
      wait(false);
    }
  }
  const duplicate = rows.some((e, i) =>
    [...s.entries, ...rows.slice(0, i)].some(
      (x) =>
        x.id !== e.id &&
        x.date === e.date &&
        x.category === e.category &&
        x.kind === e.kind &&
        +x.amount === +e.amount,
    ),
  );
  return (
    <Modal
      close={() => open("")}
      title={
        review
          ? t("Confirm transactions", "লেনদেন নিশ্চিত করুন")
          : editing
            ? t("Edit transaction", "লেনদেন সম্পাদনা")
            : t("Add transaction", "লেনদেন যোগ করুন")
      }
    >
      {review ? (
        <div className="stack">
          {rows.map((e) => (
            <div className="notice" key={e.id}>
              <b>
                {word(e.kind)} · {money(e.amount)}
              </b>
              <p>
                {word(e.category)} · {date(e.date)} · {word(e.note || "")}{" "}
                {e.repeat && word(e.repeat)}
              </p>
            </div>
          ))}
          {duplicate && (
            <p role="alert">
              {t(
                "Possible duplicate. Confirm only if this is a separate transaction.",
                "একই লেনদেন হতে পারে। আলাদা হলে নিশ্চিত করুন।",
              )}
            </p>
          )}
          <div className="actions">
            <Button variant="outline" onClick={() => next(false)}>
              {t("Back", "ফিরুন")}
            </Button>
            <Button disabled={busy} onClick={() => write(rows, editing)}>
              <Check size={17} />
              {t("Confirm & save", "নিশ্চিত ও সংরক্ষণ")}
            </Button>
          </div>
        </div>
      ) : (
        <>
          {!editing && !offline && (
            <div className="tabs">
              {[
                t("Manual entry", "নিজে লিখুন"),
                t("Describe in words", "কথায় লিখুন"),
              ].map((x, i) => (
                <button
                  key={i}
                  className={Number(natural) === i ? "on" : ""}
                  onClick={() => mode(!!i)}
                >
                  {x}
                </button>
              ))}
            </div>
          )}
          {natural ? (
            <div className="stack">
              <div className="flex justify-between">
                <p>
                  {s.profile.ai && d.ai
                    ? "Gemini"
                    : t("Demo parser", "ডেমো পার্সার")}{" "}
                  ·{" "}
                  {t(
                    "Today’s entries only. Omit private details.",
                    "শুধু আজকের লেনদেন। ব্যক্তিগত তথ্য দেবেন না।",
                  )}
                </p>
                <Voice onText={type} />
              </div>
              <textarea
                value={text}
                maxLength={600}
                onChange={(e) => type(e.target.value)}
                placeholder="আজকে ১২০০ টাকা আয় করেছি, বাজারে ৪০০ টাকা আর যাতায়াতে ১০০ টাকা খরচ করেছি।"
              />
              <Button disabled={pending || !text} onClick={parse}>
                {t("Extract entries", "তালিকা দেখুন")}
              </Button>
            </div>
          ) : (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                if (
                  rows.every(
                    (x) => entry.safeParse(x).success && x.date <= d.today,
                  )
                )
                  next(true);
                else
                  notify(
                    t(
                      "Check the date, category and positive amount.",
                      "তারিখ, বিভাগ ও ধনাত্মক পরিমাণ দেখুন।",
                    ),
                  );
              }}
            >
              {rows.map((e, i) => (
                <div key={e.id} className="fields">
                  <label>
                    {t("Type", "ধরন")}
                    <select
                      value={e.kind}
                      onChange={(v) =>
                        change(i, {
                          kind: v.target.value as Entry["kind"],
                          loan: null,
                          goal: null,
                          principal: null,
                          essential: false,
                          category: "",
                        })
                      }
                    >
                      <Options values={kinds} />
                    </select>
                  </label>
                  <label>
                    {t("Amount (৳)", "পরিমাণ (৳)")}
                    <input
                      inputMode="decimal"
                      placeholder="0.00"
                      value={e.amount}
                      required
                      onChange={(v) =>
                        change(i, { amount: english(v.target.value) })
                      }
                    />
                  </label>
                  <label>
                    {t("Category", "বিভাগ")}
                    <input
                      list={"cats" + i}
                      placeholder={t("Choose or type", "বাছুন বা লিখুন")}
                      required
                      maxLength={100}
                      value={e.category}
                      onChange={(v) => change(i, { category: v.target.value })}
                    />
                    <datalist id={"cats" + i}>
                      {[
                        ...new Set([
                          ...(e.kind === "expense"
                            ? [
                                "Food & groceries",
                                "Housing",
                                "Education",
                                "Transport",
                                "Health",
                                "Utilities",
                                "Other",
                              ]
                            : e.kind === "income"
                              ? ["Salary", "Business", "Other"]
                              : [e.kind]),
                          ...s.entries
                            .filter((x) => x.kind === e.kind)
                            .map((x) => x.category),
                        ]),
                      ].map((x) => (
                        <option key={x} value={word(x)} />
                      ))}
                    </datalist>
                  </label>
                  <label>
                    {t("Date", "তারিখ")}
                    <input
                      type="date"
                      required
                      max={d.today}
                      value={e.date}
                      onChange={(v) => change(i, { date: v.target.value })}
                    />
                  </label>
                  <label>
                    {t("Note (optional)", "নোট (ঐচ্ছিক)")}
                    <input
                      maxLength={100}
                      value={e.note || ""}
                      onChange={(v) =>
                        change(i, { note: v.target.value || null })
                      }
                    />
                  </label>
                  <label>
                    {t("Repeat reminder", "পুনরাবৃত্তি স্মরণিকা")}
                    <select
                      value={e.repeat || ""}
                      onChange={(v) =>
                        change(i, { repeat: v.target.value || null })
                      }
                    >
                      <option value="">{t("Never", "কখনো না")}</option>
                      <Options
                        values={["daily", "weekly", "fortnightly", "monthly"]}
                      />
                    </select>
                  </label>
                  {e.kind === "expense" && (
                    <label className="check wide">
                      <input
                        type="checkbox"
                        checked={e.essential}
                        onChange={(v) =>
                          change(i, { essential: v.target.checked })
                        }
                      />
                      {t("Essential household expense", "প্রয়োজনীয় ব্যয়")}
                    </label>
                  )}
                  {["saving", "withdrawal", "repayment", "borrowing"].includes(
                    e.kind,
                  ) &&
                    (() => {
                      const k = ["saving", "withdrawal"].includes(e.kind)
                        ? "goal"
                        : "loan";
                      return (
                        <label>
                          {k === "loan"
                            ? t("Link loan", "ঋণ বাছুন")
                            : t("Link goal", "লক্ষ্য বাছুন")}
                          <select
                            value={e[k] || ""}
                            onChange={(v) =>
                              change(i, {
                                [k]: v.target.value || null,
                                principal: null,
                              })
                            }
                          >
                            <option value="">
                              {t("Unassigned", "অনির্ধারিত")}
                            </option>
                            {s[k === "loan" ? "loans" : "goals"].map((x) => (
                              <option key={x.id} value={x.id}>
                                {word(x.name)}
                              </option>
                            ))}
                          </select>
                        </label>
                      );
                    })()}
                  {e.kind === "repayment" && e.loan && (
                    <label>
                      {t("Principal portion if known", "জানা থাকলে আসলের অংশ")}
                      <input
                        inputMode="decimal"
                        value={e.principal || ""}
                        onChange={(v) =>
                          change(i, {
                            principal: english(v.target.value) || null,
                          })
                        }
                      />
                    </label>
                  )}
                  {rows.length > 1 && (
                    <button
                      type="button"
                      className="link"
                      onClick={() => set(rows.filter((_, j) => j !== i))}
                    >
                      {t("Remove", "বাদ দিন")}
                    </button>
                  )}
                </div>
              ))}
              {!editing && (
                <button
                  type="button"
                  className="link"
                  onClick={() => set([...rows, blank(d.today)])}
                >
                  <Plus size={16} />
                  {t("Another entry", "আরেকটি লেনদেন")}
                </button>
              )}
              <Button>
                {t("Review transaction", "লেনদেন দেখুন")}
                <ArrowRight size={16} />
              </Button>
            </form>
          )}
        </>
      )}
    </Modal>
  );
}
export function PeriodDialog() {
  const { t, range, open, period, d, anchor } = useApp();
  const [p, set] = useState(period),
    [a, day] = useState(anchor);
  return (
    <Modal title={t("Select period", "সময় বাছুন")} close={() => open("")}>
      <div className="stack">
        <select
          aria-label="Period"
          value={p}
          onChange={(e) => set(e.target.value)}
        >
          <Options values={["daily", "weekly", "monthly", "yearly"]} />
        </select>
        <label>
          {t("Include this date", "এই তারিখসহ")}
          <input
            type="date"
            min="1901-01-01"
            value={a}
            max={d.today}
            onChange={(e) => day(e.target.value)}
          />
        </label>
        <div className="actions">
          <Button variant="outline" onClick={() => range(p, d.today)}>
            {t("Current period", "বর্তমান সময়")}
          </Button>
          <Button disabled={!a || a > d.today} onClick={() => range(p, a)}>
            {t("Apply", "প্রয়োগ")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
export function Alerts() {
  const { r, s, d, t, word, date, money, add, open } = useApp();
  return (
    <Modal
      title={t("Payment reminders", "কিস্তির স্মরণিকা")}
      close={() => open("")}
    >
      <div className="stack">
        {!r.dues.length && !r.reminders.length && <Empty />}
        {r.dues.slice(0, 5).map((x, i) => (
          <button
            key={i}
            className="notice text-left"
            onClick={() =>
              add({
                kind: "repayment",
                category: x.name,
                loan: x.id,
                amount: x.amount,
              })
            }
          >
            {date(x.date)} · {word(x.name)} · {money(x.amount)}{" "}
            {x.missed && t("Overdue", "বকেয়া")}
          </button>
        ))}
        {r.reminders.map((x) => {
          const e = s.entries.find((y) => y.id === x.id)!;
          return (
            <button
              key={x.id}
              disabled={x.date > d.today}
              className="notice"
              onClick={() =>
                add({
                  ...e,
                  id: crypto.randomUUID(),
                  date: x.date,
                  series: e.id,
                  repeat: null,
                })
              }
            >
              {date(x.date)} · {word(e.category)} · {money(e.amount)} ·{" "}
              {x.date > d.today
                ? t("Upcoming", "আসন্ন")
                : t("Record occurrence", "লেনদেন লিখুন")}
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
export function ProfileDialog() {
  const { s, t, open, lang, bn, word, save, notify, busy, go, signout } =
    useApp();
  const [p, set] = useState<Profile>(s.profile),
    [step, stepTo] = useState(0);
  const [loan, setLoan] = useState<Row | null>(null);
  const loanFields: Row = {
    name: t("Loan name", "ঋণের নাম"),
    first: t("First installment date", "প্রথম কিস্তির দিন"),
    installment: t("Installment amount", "কিস্তির পরিমাণ"),
    count: t("Total installments", "মোট কিস্তির সংখ্যা"),
    paid: t("Paid before first Khata entry", "খাতার আগের পরিশোধ"),
    principal: t("Opening principal owed (optional)", "শুরুর বাকি আসল (ঐচ্ছিক)"),
  };
  const fields: Row = {
    size: t("Household size", "পরিবারের সদস্য"),
    dependents: t("Dependents", "নির্ভরশীল সদস্য"),
    regular: t("Regular monthly income", "নিয়মিত মাসিক আয়"),
    irregular: t("Irregular monthly income", "অনিয়মিত মাসিক আয়"),
    gross: t(
      "Gross monthly income before deductions",
      "কাটাকাটির আগে মাসিক মোট আয়",
    ),
    essential: t("Average monthly essentials", "গড় মাসিক জরুরি খরচ"),
    other: t("Optional monthly expenses", "মাসিক ঐচ্ছিক খরচ"),
    opening: t("Cash before first entry", "প্রথম লেনদেনের আগে নগদ"),
    savings: t("Savings before first entry", "শুরুর সঞ্চয়"),
    emergency: t("Accessible emergency savings now", "এখনকার জরুরি সঞ্চয়"),
    assets: t("Other assets now", "অন্যান্য সম্পদ"),
    liabilities: t(
      "Other debts due within a year, excluding listed loans",
      "তালিকাভুক্ত ঋণ ছাড়া এক বছরের মধ্যে পরিশোধযোগ্য অন্য দায়",
    ),
    debt: t("Loan principal outside listed schedules", "সূচির বাইরের বাকি আসল"),
    commitments: t("Other monthly commitments", "অন্যান্য মাসিক দায়"),
  };
  const steps = [
    [],
    ["size", "dependents"],
    ["regular", "irregular", "gross", "essential", "other", "commitments"],
    ["opening", "savings", "emergency", "assets", "liabilities", "debt"],
    [],
  ];
  const titles = [
    t("Let’s set up your Khata", "খাতা তৈরি করি"),
    t("Who shares your household?", "আপনার পরিবারে কারা আছেন?"),
    t("How does money come and go?", "আয় ও খরচ কেমন?"),
    t("What do you have and owe?", "সম্পদ ও দায় কত?"),
    t("What would you like to achieve?", "আপনার লক্ষ্য কী?"),
  ];
  const change = (v: Partial<Profile>) => set({ ...p, ...v });
  const close = () => {
    if (s.profile.consent) open("");
  };
  async function submit() {
    if (
      Object.values(p.answers).some(
        (a) =>
          ["estimated", "confirmed"].includes(a.status) &&
          !amount.safeParse(a.value).success,
      )
    )
      return notify(
        t("Enter an amount or select Unknown.", "পরিমাণ দিন বা অজানা বাছুন।"),
      );
    if (
      step === 3 &&
      loan &&
      (!loan.name?.trim() ||
        !loan.first ||
        !amount.safeParse(loan.paid).success ||
        !amount.safeParse(loan.installment).success ||
        +loan.installment <= 0 ||
        !/^\d+$/.test(loan.count) ||
        +loan.count < 1 ||
        +loan.count > 600)
    )
      return notify(
        t("Complete the schedule or skip it.", "সূচি পূরণ করুন বা বাদ দিন।"),
      );
    if (step < 4) {
      stepTo(step + 1);
      return;
    }
    if (
      await save({
        profile: { ...p, lang: bn ? "bn" : "en" },
        ...(loan
          ? {
              loans: [
                ...s.loans,
                Object.fromEntries(
                  Object.entries(loan).filter(([, v]) => v !== ""),
                ),
              ],
            }
          : {}),
      })
    )
      open("");
  }
  return (
    <Modal title={titles[step]} close={close}>
      <div className="stack">
        <p>
          {step + 1} / 5 ·{" "}
          {t(
            "Skip sensitive fields or mark them unknown.",
            "সংবেদনশীল তথ্য এড়িয়ে যান বা অজানা রাখুন।",
          )}
        </p>
        {step === 0 && (
          <>
            <Button variant="outline" onClick={lang}>
              English / বাংলা
            </Button>
            <label className="check">
              <input
                type="checkbox"
                checked={p.consent}
                onChange={(e) => change({ consent: e.target.checked })}
              />
              {t(
                "I agree to store my responses and records for personal tracking. I can export and delete them in Settings.",
                "আমার ব্যক্তিগত হিসাবের জন্য তথ্য সংরক্ষণে সম্মত। সেটিংস থেকে কপি বা মুছতে পারি।",
              )}
            </label>
          </>
        )}
        {step === 1 && (
          <label>
            {t("Occupation", "পেশা")}
            <input
              maxLength={100}
              value={p.occupation || ""}
              onChange={(e) => change({ occupation: e.target.value || null })}
            />
          </label>
        )}
        {step === 2 && (
          <label>
            {t("Income frequency", "আয়ের সময়")}
            <select
              value={p.frequency || ""}
              onChange={(e) => change({ frequency: e.target.value || null })}
            >
              <option value="">—</option>
              <Options
                values={["daily", "weekly", "monthly", "seasonal", "irregular"]}
              />
            </select>
          </label>
        )}
        {step === 3 && (
          <p>
            {t(
              "Add full schedules in Loans & Repayments after setup. Enter zero for unlisted loans only if all are accounted for.",
              "শেষে ঋণ ও কিস্তি বিভাগে সূচি দিন। সব ঋণ তালিকায় থাকলেই বাইরের ঋণে শূন্য দিন।",
            )}
          </p>
        )}
        {steps[step].map((k) => {
          const a = p.answers[k] || { status: "unknown", value: null };
          return (
            <label key={k}>
              {fields[k]}
              <div className="flex gap-2">
                <select
                  value={a.status}
                  onChange={(e) =>
                    change({
                      answers: {
                        ...p.answers,
                        [k]: {
                          status: e.target.value,
                          value: ["unknown", "declined"].includes(
                            e.target.value,
                          )
                            ? null
                            : a.value,
                        },
                      },
                    })
                  }
                >
                  <Options
                    values={["unknown", "estimated", "confirmed", "declined"]}
                  />
                </select>
                {["estimated", "confirmed"].includes(a.status) && (
                  <input
                    inputMode="decimal"
                    value={a.value ?? ""}
                    onChange={(e) =>
                      change({
                        answers: {
                          ...p.answers,
                          [k]: { ...a, value: english(e.target.value) },
                        },
                      })
                    }
                  />
                )}
              </div>
            </label>
          );
        })}
        {step === 3 && (
          <>
            <label className="check">
              <input
                type="checkbox"
                checked={!!loan}
                onChange={(e) =>
                  setLoan(
                    e.target.checked
                      ? { id: crypto.randomUUID(), frequency: "weekly" }
                      : null,
                  )
                }
              />
              {t(
                "Include a new equal-installment schedule now",
                "এখনই একটি সমান কিস্তির নতুন সূচি যোগ করুন",
              )}
            </label>
            {loan && (
              <div className="fields">
                {Object.entries(loanFields).map(([k, v]) => (
                  <label key={k}>
                    {v}
                    <input
                      type={k === "first" ? "date" : "text"}
                      value={loan[k] || ""}
                      onChange={(e) =>
                        setLoan({
                          ...loan,
                          [k]:
                            k === "name"
                              ? e.target.value
                              : english(e.target.value),
                        })
                      }
                    />
                  </label>
                ))}
                <label>
                  {t("Frequency", "সময়সূচি")}
                  <select
                    value={loan.frequency}
                    onChange={(e) =>
                      setLoan({ ...loan, frequency: e.target.value })
                    }
                  >
                    <Options values={["weekly", "fortnightly", "monthly"]} />
                  </select>
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={loan.category === "mortgage"}
                    onChange={(e) =>
                      setLoan({
                        ...loan,
                        category: e.target.checked ? "mortgage" : "other",
                      })
                    }
                  />
                  {t("Home mortgage", "গৃহঋণ")}
                </label>
              </div>
            )}
          </>
        )}
        {step === 4 && (
          <>
            <label>
              {t("Goal", "লক্ষ্য")}
              <input
                value={p.goal || ""}
                maxLength={100}
                onChange={(e) => change({ goal: e.target.value || null })}
              />
            </label>
            <label>
              {t(
                "A caller offers a prize and wants a secret code. What would you do?",
                "পুরস্কারের জন্য ফোনে গোপন কোড চাইলে কী করবেন?",
              )}
              <select
                value={p.knowledge}
                onChange={(e) => change({ knowledge: e.target.value })}
              >
                <option value="unsure">{t("Skip", "এড়িয়ে যান")}</option>
                <option value="incorrect">
                  {t("Share the code", "কোড দেব")}
                </option>
                <option value="correct">
                  {t("Hang up and verify independently", "ফোন রেখে যাচাই করব")}
                </option>
              </select>
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={p.complete}
                onChange={(e) => change({ complete: e.target.checked })}
              />
              {t(
                "My ledger is complete from the first entry through today. Missing categories during that time mean zero.",
                "প্রথম লেনদেন থেকে আজ পর্যন্ত খাতা সম্পূর্ণ। এ সময় বাদ থাকা বিভাগে পরিমাণ শূন্য।",
              )}
            </label>
          </>
        )}
        <div className="actions">
          {!s.profile.consent && step === 0 && (
            <Button variant="outline" onClick={() => signout()}>
              {t("Sign out", "প্রস্থান")}
            </Button>
          )}
          {step > 0 && (
            <Button variant="outline" onClick={() => stepTo(step - 1)}>
              {t("Back", "ফিরুন")}
            </Button>
          )}
          <Button disabled={!p.consent || busy} onClick={submit}>
            {step === 4 ? t("Save profile", "সংরক্ষণ") : t("Continue", "পরবর্তী")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
export function SettingsPage() {
  const {
    s,
    t,
    d,
    save,
    open,
    low,
    setLow,
    lang,
    owner,
    api,
    notify,
    signout,
  } = useApp();
  const [confirm, set] = useState(false);
  return (
    <div className="stack">
      <Panel
        title={t("My household", "আমার পরিবার")}
        action={
          <Button variant="outline" onClick={() => open("profile")}>
            <Pencil size={16} />
            {t("Edit profile", "প্রোফাইল বদলান")}
          </Button>
        }
      >
        <div className="stack">
          <p>
            {d.demo
              ? t(
                  "Demo account with synthetic data. Do not enter real personal details.",
                  "নমুনা তথ্যের ডেমো। আসল ব্যক্তিগত তথ্য দেবেন না।",
                )
              : t(
                  "Your responses are stored with your consent.",
                  "আপনার সম্মতিতে তথ্য রাখা হয়েছে।",
                )}
          </p>
          <button className="link" onClick={lang}>
            বাংলা / English
          </button>
          <label className="check">
            <input
              type="checkbox"
              checked={low}
              onChange={() => setLow(!low)}
            />
            {t(
              "Low bandwidth · use tables instead of charts",
              "কম ডেটা · তালিকা ব্যবহার",
            )}
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={s.profile.ai}
              onChange={() =>
                save({
                  profile: { ...s.profile, ai: !s.profile.ai, share: false },
                })
              }
            />
            {t("Enable Sathi and AI extraction", "সাথী ও এআই ব্যবহার")}
          </label>
          <label className="check">
            <input
              type="checkbox"
              disabled={!s.profile.ai || !d.library.personal}
              checked={s.profile.share}
              onChange={() =>
                save({ profile: { ...s.profile, share: !s.profile.share } })
              }
            />
            {t(
              "Allow Sathi to use verified records. Gemini receives summary observations without amounts, names or transaction notes.",
              "যাচাই করা হিসাব ব্যবহারের অনুমতি দিন। Gemini-তে পরিমাণ, নাম বা লেনদেনের নোট ছাড়া শুধু পর্যবেক্ষণ পাঠানো হয়।",
            )}
          </label>
        </div>
      </Panel>
      <Panel title={t("Data controls", "তথ্যের নিয়ন্ত্রণ")}>
        <div className="actions flex-wrap">
          <Button
            variant="outline"
            onClick={() =>
              download("orthosathi.json", JSON.stringify(s, null, 2))
            }
          >
            <Download size={16} />
            {t("Export my data", "তথ্য ডাউনলোড")}
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              flush(owner, (entries) => api("sync", { entries }))
                .then(() => location.reload())
                .catch(() => notify(t("Sync failed", "সিঙ্ক হয়নি")))
            }
          >
            <CloudUpload size={16} />
            {t("Retry sync", "সিঙ্ক করুন")}
          </Button>
          {!d.demo && (
            <Button onClick={() => signout()}>{t("Sign out", "প্রস্থান")}</Button>
          )}
          <Button variant="destructive" onClick={() => set(true)}>
            <Trash2 size={15} />
            {d.demo
              ? t("Reset demo", "ডেমো রিসেট")
              : t("Delete account", "হিসাব মুছুন")}
          </Button>
        </div>
      </Panel>
      {confirm && (
        <Modal
          title={t(
            "Delete all your data permanently?",
            "সব তথ্য স্থায়ীভাবে মুছবেন?",
          )}
          close={() => set(false)}
        >
          <Button variant="destructive" onClick={() => signout(true)}>
            {t("Confirm deletion", "মুছে দিন")}
          </Button>
        </Modal>
      )}
    </div>
  );
}
