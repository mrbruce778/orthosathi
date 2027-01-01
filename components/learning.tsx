import { useState, useEffect } from "react";
import {
  BookOpen,
  ShieldCheck,
  Sprout,
  GraduationCap,
  Coins,
  Wallet,
  Landmark,
  Smartphone,
  Target,
  Scale,
  ShoppingBag,
  HeartPulse,
  CalendarDays,
  House,
  Store,
  Volume2,
  Send,
  Trash2,
  Award,
  Sparkles,
} from "lucide-react";
import { Panel, Modal, useApp } from "./context";
import { Button } from "./ui/button";
import { Voice } from "./forms";
import { type Row, type Library, speak } from "@/lib/data";

function Source({ id }: { id: number }) {
  const { d } = useApp(),
    source = d.sources[d.library.courses[id].source];
  return (
    <a className="link" target="_blank" rel="noreferrer" href={source[1]}>
      {source[0]} ↗
    </a>
  );
}
type Reply = {
  mode: string;
  lang: string;
  status: string;
  topic?: number;
  facts: Row;
  message?: string;
  reason?: string;
  source?: string;
};
function Answer({ answer: a }: { answer: Reply }) {
  const { t, word, money, date, go, api, notify } = useApp();
  const issue: Row = {
    privacy: t(
      "Please remove personal details and secret codes before asking.",
      "প্রশ্ন থেকে ব্যক্তিগত তথ্য ও গোপন কোড মুছে দিন।",
    ),
    configuration: t(
      "Gemini could not access the configured key or model. Check the server settings.",
      "Gemini কী বা মডেল ব্যবহার করা যায়নি। সার্ভারের সেটিংস দেখুন।",
    ),
    limit: t(
      "Gemini’s request limit was reached. Try again later.",
      "Gemini ব্যবহারের সীমা শেষ হয়েছে। পরে আবার চেষ্টা করুন।",
    ),
    validation: t(
      "I couldn’t verify the reply, so I’ve withheld it. Try asking in a different way.",
      "উত্তরটি যাচাই করতে পারিনি, তাই দেখাচ্ছি না। অন্যভাবে জিজ্ঞাসা করতে পারেন।",
    ),
    demo: t(
      "Free-form chat needs a Gemini key. You can still explore the lessons in Learning Center.",
      "নিজের প্রশ্নের উত্তর পেতে Gemini কী লাগবে। শিক্ষাকেন্দ্রের পাঠগুলো দেখতে পারেন।",
    ),
    source: t(
      "There is no approved source available for this lesson.",
      "এই পাঠের অনুমোদিত উৎস নেই।",
    ),
  };
  const message =
    a.message ||
    issue[a.reason ?? ""] ||
    t(
      "Sathi couldn’t reach Gemini. Please try again.",
      "Gemini-এর সঙ্গে যোগাযোগ করা যায়নি। আবার চেষ্টা করুন।",
    );
  const labels: Row = {
    balance: t("Available balance", "হাতে থাকা টাকা"),
    savings: t("Total savings", "মোট সঞ্চয়"),
    debt: t("Outstanding principal", "বাকি আসল"),
    emergency: t("Emergency savings", "জরুরি সঞ্চয়"),
    income: t("Income", "আয়"),
    expense: t("Expenses", "খরচ"),
    flow: t("Net flow", "নিট প্রবাহ"),
    due: t("Payment due", "কিস্তি"),
    date: t("Due date", "তারিখ"),
    after: t("Hypothetical balance", "অনুমিত নগদ"),
    category: t("Largest category", "সর্বোচ্চ বিভাগ"),
    largest: t("Category total", "বিভাগের মোট"),
    disposable: t("Monthly residual", "মাসের অবশিষ্ট"),
  };
  const status: Row = {
    SUPPORTED: t("Verified observation", "যাচাই করা পর্যবেক্ষণ"),
    NEEDS_MORE_INFORMATION: t("Insufficient information", "যথেষ্ট তথ্য নেই"),
    PROFESSIONAL_HELP_RECOMMENDED: t(
      "Professional support",
      "বিশেষজ্ঞের সহায়তা",
    ),
    EDUCATION_ONLY: t("Education only", "শুধু শিক্ষা"),
    UNABLE_TO_ADVISE: t("Unable to advise", "পরামর্শ দেওয়া যাচ্ছে না"),
  };
  return (
    <div className="notice stack">
      <small>
        {status[a.status]} ·{" "}
        {a.mode === "Gemini"
          ? "Gemini"
          : a.mode === "demo"
            ? t("Demo", "ডেমো")
            : a.mode === "local"
              ? t("Local check", "স্থানীয় যাচাই")
              : t("No verified response", "যাচাই করা উত্তর নেই")}
      </small>
      <p
        lang={a.lang === "bn" ? "bn" : a.lang === "banglish" ? "bn-Latn" : "en"}
        className="whitespace-pre-line text-[16px] leading-relaxed"
      >
        {message}
      </p>
      {Object.keys(a.facts).length > 0 && (
        <div>
          {Object.entries(a.facts).map(([k, v]) => (
            <p key={k}>
              {labels[k]} ·{" "}
              {k === "date" ? date(v) : k === "category" ? word(v) : money(v)}
            </p>
          ))}
          {"after" in a.facts && (
            <small>
              {t(
                "Assumes no new income, reserving essential and committed costs each month plus unpaid installments.",
                "নতুন আয় নেই ধরে প্রতি মাসের জরুরি খরচ, দায় ও বকেয়া কিস্তি বাদ।",
              )}
            </small>
          )}
        </div>
      )}
      {a.topic != null && a.mode === "Gemini" && <Source id={a.topic} />}
      <div className="actions flex-wrap">
        {a.source === "https://ird.gov.bd/pages/notices" && (
          <a className="link" href={a.source} target="_blank" rel="noreferrer">
            {t(
              "Official notices · Internal Resources Division",
              "সরকারি প্রজ্ঞাপন · অভ্যন্তরীণ সম্পদ বিভাগ",
            )}{" "}
            ↗
          </a>
        )}
        {["permission", "schedule", "records"].includes(a.reason ?? "") && (
          <button
            className="link"
            onClick={() => go(a.reason === "schedule" ? 4 : 10)}
          >
            {t("Review details", "তথ্য দেখুন")}
          </button>
        )}
        {"speechSynthesis" in window && (
          <button
            aria-label="Listen"
            onClick={() => speak(message, a.lang === "bn")}
          >
            <Volume2 size={18} />
          </button>
        )}
        {["helpful", "unclear", "report"].map((kind, i) => (
          <button
            key={kind}
            className="text-xs"
            onClick={() =>
              api("event", { kind, topic: a.topic ?? -1 })
                .then(() => notify(t("Feedback recorded", "মতামত রাখা হয়েছে")))
                .catch(() => notify(t("Try again", "আবার চেষ্টা করুন")))
            }
          >
            {
              [
                t("Helpful", "উপকারী"),
                t("Unclear", "অস্পষ্ট"),
                t("Report", "রিপোর্ট"),
              ][i]
            }
          </button>
        ))}
      </div>
    </div>
  );
}
export function Assistant() {
  const { t, bn, s, d, go, api, notify } = useApp();
  const [text, set] = useState(""),
    [history, chat] = useState<{ q: string; a: Reply }[]>([]),
    [busy, wait] = useState(false),
    [hide, toggle] = useState(false);
  const enabled = s.profile.ai && d.library.ai;
  const questions = [
    t("Why are my expenses high?", "আমার খরচ বেশি কেন?"),
    t("How much can I save weekly?", "সপ্তাহে কত জমাব?"),
    t("My next installment?", "পরের কিস্তি কত?"),
    t("Interest vs service charge", "সুদ আর সার্ভিস চার্জ"),
    t("My financial condition", "আমার আর্থিক অবস্থা"),
  ];
  async function ask(q: string, demoLesson?: number) {
    if (!q.trim() || busy) return;
    wait(true);
    try {
      const a = await api<Reply>("ask", {
        text: q,
        lesson: d.ai ? undefined : demoLesson,
        lang: bn ? "bn" : "en",
        history: history
          .filter((turn) => turn.a.mode === "Gemini")
          .slice(0, 2)
          .reverse()
          .map((turn) => turn.q),
      });
      if (a.reason === "privacy") {
        notify(
          t(
            "Please remove personal details and secret codes.",
            "ব্যক্তিগত তথ্য ও গোপন কোড মুছে দিন।",
          ),
        );
        return;
      }
      chat((h) => [{ q, a }, ...h]);
      set("");
      toggle(false);
    } catch {
      notify(
        t(
          "Sathi is unavailable. Visit Learning Center.",
          "সাথী অনুপলব্ধ। শিক্ষাকেন্দ্র দেখুন।",
        ),
      );
    } finally {
      wait(false);
    }
  }
  return (
    <Panel
      title={t("Sathi", "সাথী")}
      action={
        <span className="badge">
          {!enabled
            ? t("AI off", "এআই বন্ধ")
            : d.ai
              ? t("Gemini key configured", "Gemini কী সেট করা আছে")
              : t("Demo mode", "ডেমো মোড")}
        </span>
      }
    >
      <div className="stack">
        <div className="flex items-center gap-4">
          <img width="80" src="/sathi.svg" alt="" />
          <p>
            {enabled
              ? t(
                  "Ask in Bangla, English or Banglish. Gemini receives your redacted question and up to two previous questions. Leave out names and private details.",
                  "বাংলা, ইংরেজি বা বাংলিশে প্রশ্ন করুন। সংবেদনশীল তথ্য আড়াল করে বর্তমান প্রশ্ন ও আগের সর্বোচ্চ দুটি প্রশ্ন Gemini-তে পাঠানো হয়। নাম বা ব্যক্তিগত তথ্য দেবেন না।",
                )
              : t("Sathi is disabled.", "সাথী বন্ধ।")}
          </p>
        </div>
        {(!s.profile.share || !enabled) && (
          <button className="link" onClick={() => go(10)}>
            {t("Manage AI permissions", "এআই অনুমতি দেখুন")}
          </button>
        )}
        {enabled && (
          <>
            <div className="actions flex-wrap">
              {questions.map((q, i) => (
                <Button
                  size="sm"
                  variant="outline"
                  key={q}
                  disabled={busy}
                  onClick={() => ask(q, [2, 11, 7, 6, 1][i])}
                >
                  {q}
                </Button>
              ))}
            </div>
            <form
              className="actions"
              onSubmit={(e) => {
                e.preventDefault();
                ask(text);
              }}
            >
              <input
                aria-label={t("Message for Sathi", "সাথীর জন্য প্রশ্ন")}
                value={text}
                maxLength={600}
                onChange={(e) => set(e.target.value)}
                placeholder={t("Ask Sathi…", "সাথীকে জিজ্ঞাসা করুন…")}
              />
              <Voice onText={set} />
              <Button size="icon" disabled={busy || !text} aria-label="Send">
                <Send size={18} />
              </Button>
            </form>
          </>
        )}
        {busy && (
          <p role="status">
            {t(
              "Preparing and checking your answer…",
              "উত্তর তৈরি ও যাচাই করছি…",
            )}
          </p>
        )}
        {!!history.length && (
          <div className="actions">
            <button className="link" onClick={() => toggle(!hide)}>
              {hide
                ? t("Show history", "কথা দেখুন")
                : t("Hide history", "কথা লুকান")}
            </button>
            <button className="link" onClick={() => chat([])}>
              <Trash2 size={15} />
              {t("Clear session", "কথা মুছুন")}
            </button>
          </div>
        )}
        {!hide &&
          enabled &&
          history.map(({ q, a }, i) => (
            <div key={i}>
              <h3 className="mb-2">{q}</h3>
              <Answer answer={a} />
            </div>
          ))}
      </div>
    </Panel>
  );
}
function Explain({ id, outcome }: { id: number; outcome?: string }) {
  const { api, t, s, d, bn, notify } = useApp(),
    [a, set] = useState<Reply>();
  if (!s.profile.ai || !d.library.ai) return null;
  return a ? (
    <Answer answer={a} />
  ) : (
    <button
      className="link"
      onClick={() =>
        api<Reply>("ask", {
          text: "lesson",
          lesson: id,
          lang: bn ? "bn" : "en",
          outcome,
        })
          .then(set)
          .catch(() => notify(t("Try again", "আবার চেষ্টা করুন")))
      }
    >
      <Sparkles size={15} />
      {t("Explain with Sathi", "সাথীর ব্যাখ্যা")}
    </button>
  );
}
export function Learn() {
  const { d, s, t, bn, num, save, api, notify, busy } = useApp(),
    lang = bn ? "bn" : "en";
  const [id, set] = useState<number>(),
    [stage, next] = useState(0),
    [attempt, answer] = useState<number>(),
    [cert, award] = useState(false);
  const icons = [
    Coins,
    House,
    BookOpen,
    Sprout,
    HeartPulse,
    Landmark,
    Scale,
    CalendarDays,
    Wallet,
    Smartphone,
    ShieldCheck,
    Target,
    Store,
    ShoppingBag,
    GraduationCap,
  ];
  const reasons: Row = {
    quiz: t("Review a quiz answer", "কুইজ আবার দেখুন"),
    frequency: t("Your income pattern", "আপনার আয়ের ধরন"),
    records: t("Build a recording habit", "নিয়মিত লিখুন"),
    goal: t("For your goals", "আপনার লক্ষ্য"),
    schedule: t("Your loan calendar", "ঋণের তারিখ"),
    timing: t("Explore payment timing", "কিস্তির সময় দেখুন"),
    flow: t("Explore your cash flow", "নগদ প্রবাহ দেখুন"),
  };
  const courses = d.library.courses;
  const progress = async (i: number, n: number, wrong = false) =>
    save({
      progress: { ...s.progress, [i]: Math.max(n, s.progress[i] || 0) },
      retry: wrong
        ? [...new Set([...s.retry, i])]
        : n === 3
          ? s.retry.filter((j) => j !== i)
          : s.retry,
    });
  if (id != null) {
    const c = courses[id][lang],
      Icon = icons[id],
      passed = s.progress[id] === 3;
    const pick = async (index: number) => {
      answer(index);
      await progress(id, index === 5 ? 3 : 2, index !== 5);
      api("event", { kind: index === 5 ? "pass" : "retry", topic: id }).catch(
        () => {},
      );
    };
    return (
      <div className="stack">
        <button
          className="link"
          onClick={() => {
            set(undefined);
            award(false);
          }}
        >
          ← {t("All courses", "সব কোর্স")}
        </button>
        {cert && passed ? (
          <div className="panel certificate">
            <Award size={70} />
            <h1>{t("Certificate of completion", "সমাপ্তির সনদ")}</h1>
            <p>অর্থসাথী · OrthoSathi</p>
            <h2>{c[0]}</h2>
            <p>
              {t(
                "Lessons and scenario assessment completed",
                "পাঠ ও পরিস্থিতি যাচাই শেষ",
              )}
            </p>
            <Button onClick={() => print()}>
              {t("Print certificate", "সনদ প্রিন্ট")}
            </Button>
          </div>
        ) : (
          <Panel title={c[0]} action={<Icon className="text-emerald-600" />}>
            <div className="stack">
              <div className="track">
                <div
                  style={{ width: ((s.progress[id] || 0) * 100) / 3 + "%" }}
                />
              </div>
              {stage < 2 ? (
                <>
                  <div className="lesson">
                    <Icon size={64} />
                    <h2>{c[stage + 1]}</h2>
                  </div>
                  {stage === 1 && (
                    <div className="notice">
                      {t("Try this", "চেষ্টা করুন")} · {c[3]}
                    </div>
                  )}
                  <div className="actions">
                    {"speechSynthesis" in window && (
                      <button
                        aria-label="Listen"
                        onClick={() => speak(c[stage + 1], bn)}
                      >
                        <Volume2 size={18} />
                      </button>
                    )}
                    <Source id={id} />
                    {id === 8 && (
                      <a
                        className="link"
                        href="/learning/CST333_Week07.pptx"
                        download
                      >
                        {t("Download the full Week 7 slides", "সম্পূর্ণ Week 7 স্লাইড ডাউনলোড করুন")}
                      </a>
                    )}
                  </div>
                  <Explain id={id} />
                  <Button
                    disabled={busy}
                    onClick={async () => {
                      if (await progress(id, stage + 1)) next(stage + 1);
                    }}
                  >
                    {stage === 0
                      ? t("See an example", "উদাহরণ দেখুন")
                      : t("Take the quiz", "কুইজ দিন")}
                  </Button>
                </>
              ) : (
                <>
                  <h2>{c[4]}</h2>
                  {(id % 2 ? [6, 5] : [5, 6]).map((j) => (
                    <Button
                      key={j}
                      variant="outline"
                      disabled={busy}
                      onClick={() => pick(j)}
                    >
                      {c[j]}
                    </Button>
                  ))}
                  {attempt && (
                    <p role="status">
                      {attempt === 5
                        ? t("Correct! Course complete.", "সঠিক! কোর্স শেষ।")
                        : t(
                            "Review the lesson and try again.",
                            "পাঠ দেখে আবার চেষ্টা করুন।",
                          )}
                    </p>
                  )}
                  <button
                    className="link"
                    onClick={() => {
                      next(0);
                      answer(undefined);
                    }}
                  >
                    {t("Review lesson", "পাঠ আবার দেখুন")}
                  </button>
                </>
              )}
              {passed && (
                <Button variant="outline" onClick={() => award(true)}>
                  <Award size={17} />
                  {t("View certificate", "সনদ দেখুন")}
                </Button>
              )}
            </div>
          </Panel>
        )}
      </div>
    );
  }
  return (
    <div className="stack">
      <h2>
        {t("Your learning path", "আপনার শিক্ষার পথ")} ·{" "}
        {num(Object.values(s.progress).filter((v) => v === 3).length)}/{num(15)}
      </h2>
      <div className="course-grid">
        {courses
          .map((c, i) => i)
          .filter(
            (i) => courses[i].approved && d.library.sources[courses[i].source],
          )
          .sort((a, b) => Number(!!d.reasons[b]) - Number(!!d.reasons[a]))
          .map((i) => {
            const c = courses[i][lang],
              Icon = icons[i],
              n = s.progress[i] || 0;
            return (
              <button
                className="panel stack text-left"
                key={i}
                onClick={() => {
                  set(i);
                  next(n === 3 ? 0 : n);
                  answer(undefined);
                }}
              >
                <span className="tile green">
                  <Icon size={22} />
                </span>
                <h2>{c[0]}</h2>
                <small>
                  {reasons[d.reasons[i]] || t("Core course", "মূল পাঠ")} ·{" "}
                  {t("3 min", "৩ মিনিট")}
                </small>
                <p>{c[3]}</p>
                <div className="track mt-auto">
                  <div style={{ width: (n * 100) / 3 + "%" }} />
                </div>
                <b>
                  {n === 3
                    ? t("Completed · certificate", "সম্পূর্ণ · সনদ")
                    : num(n) + "/" + num(3)}
                </b>
              </button>
            );
          })}
      </div>
    </div>
  );
}

type Round = { day: number; cash: string; savings: string; scene: number[] };
export function Practice() {
  const { api, t, num, money, notify } = useApp();
  const [round, set] = useState<Round>(),
    [last, remember] = useState<Round>(),
    [choices, update] = useState<number[]>([]),
    [busy, wait] = useState(false);
  async function run(list: number[]) {
    wait(true);
    try {
      set(await api<Round>("practice", { choices: list }));
      update(list);
    } catch {
      notify(t("Try again", "আবার চেষ্টা করুন"));
    } finally {
      wait(false);
    }
  }
  const cases = [
    [
      t("Daily wages", "দৈনিক মজুরি"),
      t("Bring lunch", "খাবার সঙ্গে নিন"),
      t("Buy lunch", "খাবার কিনুন"),
    ],
    [
      t("Unexpected clinic visit", "হঠাৎ চিকিৎসা"),
      t("Care and bus", "চিকিৎসা ও বাস"),
      t("Care and taxi", "চিকিৎসা ও ট্যাক্সি"),
    ],
    [
      t("Seasonal work stops", "মৌসুমি কাজ বন্ধ"),
      t("Take a day job", "এক দিন কাজ"),
      t("No extra work", "বাড়তি কাজ নেই"),
    ],
    [
      t("School books", "স্কুলের বই"),
      t("Used books", "পুরোনো বই"),
      t("New books", "নতুন বই"),
    ],
    [
      t("Harvest sale", "ফসল বিক্রি"),
      t("Sell all", "সব বিক্রি"),
      t("Keep some grain", "কিছু শস্য রাখুন"),
    ],
    [
      t("Shop supplies", "দোকানের মাল"),
      t("Buy less stock", "কম কিনুন"),
      t("Buy more stock", "বেশি কিনুন"),
    ],
    [
      t("Installment due", "কিস্তির দিন"),
      t("Pay and file receipt", "দিয়ে রসিদ রাখুন"),
      t("Pay without filing", "দিয়ে রসিদ রাখবেন না"),
    ],
    [
      t("Emergency savings", "জরুরি সঞ্চয়"),
      t("Move to savings", "সঞ্চয়ে রাখুন"),
      t("Keep in cash", "নগদ রাখুন"),
    ],
    [
      t("Fake prize call", "ভুয়া পুরস্কারের ফোন"),
      t("Hang up", "ফোন রাখুন"),
      t("Trust the scam", "প্রতারককে বিশ্বাস"),
    ],
    [
      t("Higher food costs", "খাবারের দাম বৃদ্ধি"),
      t("Use a shopping list", "তালিকা করুন"),
      t("Buy extras", "বাড়তি কিনুন"),
    ],
  ];
  if (!round)
    return (
      <Panel
        title={t(
          "30 days in a virtual household",
          "একটি কাল্পনিক পরিবারের ৩০ দিন",
        )}
      >
        <p className="mb-5">
          {t(
            "Start with ৳2,000. Practice ten situations across three rounds. No real money changes hands.",
            "২,০০০ টাকা দিয়ে শুরু। তিনবার দশটি পরিস্থিতিতে অনুশীলন। আসল লেনদেন হবে না।",
          )}
        </p>
        <Button disabled={busy} onClick={() => run([])}>
          {t("Start practice", "শুরু করুন")}
        </Button>
      </Panel>
    );
  const i = round.day % 10,
    scenario = cases[i],
    prev = (i + 9) % 10;
  return (
    <Panel
      title={t("Practice", "অনুশীলন") + " · " + num(round.day) + " / " + num(30)}
    >
      <div className="stack">
        <h2>
          {t("Cash", "নগদ")} {money(round.cash)} · {t("Savings", "সঞ্চয়")}{" "}
          {money(round.savings)}
        </h2>
        {last && (
          <p>
            {t("Previous run", "আগের ফল")} · {money(last.cash)} /{" "}
            {money(last.savings)}
          </p>
        )}
        {round.day > 0 && (
          <div className="notice stack">
            <b>{cases[prev][1 + choices.at(-1)!]}</b>
            <p>{detailed(prev, choices.at(-1)!, t)}</p>
            <Explain
              key={round.day}
              id={[1, 4, 3, 13, 12, 12, 8, 4, 10, 1][prev]}
              outcome={Number(round.cash) < 0 ? "negative" : "positive"}
            />
          </div>
        )}
        {round.day < 30 && (
          <>
            <h2>{scenario[0]}</h2>
            <p>
              {t("Income", "আয়")} {money(round.scene[0])} ·{" "}
              {t("Essentials", "প্রয়োজন")} {money(round.scene[1])}
            </p>
            {[0, 1].map((j) => (
              <Button
                key={j}
                disabled={busy}
                variant="outline"
                onClick={() => run([...choices, j])}
              >
                {scenario[j + 1]} · {money(round.scene[j + 2])}
              </Button>
            ))}
          </>
        )}
        <button
          className="link"
          disabled={busy}
          onClick={() => {
            remember(round);
            run([]);
          }}
        >
          {t("Retry and compare", "আবার চেষ্টা ও তুলনা")}
        </button>
      </div>
    </Panel>
  );
}
function detailed(i: number, c: number, t: (x: string, y: string) => string) {
  if (i === 8)
    return t(
      "Never share secret codes. The scam costs money in this scenario.",
      "গোপন কোড দেবেন না। প্রতারণায় টাকা হারাতে পারেন।",
    );
  if (i === 6)
    return t(
      "Both pay the installment. A receipt helps prove payment.",
      "দুই ক্ষেত্রেই কিস্তি দেওয়া হয়। রসিদ প্রমাণ হিসেবে কাজে লাগে।",
    );
  if (i === 7 && !c)
    return t(
      "Savings increased and spendable cash fell.",
      "সঞ্চয় বেড়েছে, নগদ কমেছে।",
    );
  return t(
    "Cash includes today’s income less basic expenses and the selected option’s impact.",
    "আজকের আয়, জরুরি খরচ ও সিদ্ধান্তের ফল নগদে যোগ হয়েছে।",
  );
}
export function Admin() {
  const { api, t, d, bn, notify } = useApp();
  const [lib, set] = useState<Library>(d.library),
    [id, choose] = useState(0),
    [events, collect] = useState<string[][]>();
  useEffect(() => {
    api<{ events: string[][] }>("admin")
      .then((x) => collect(x.events))
      .catch(() => notify("Unavailable"));
  }, []);
  const lang = bn ? "bn" : "en",
    c = lib.courses[id];
  function update(p: Partial<typeof c>) {
    set({
      ...lib,
      courses: lib.courses.map((v, i) => (i === id ? { ...c, ...p } : v)),
    });
  }
  return (
    <div className="stack">
      <Panel title={t("Knowledge and AI policies", "জ্ঞান ও এআই নীতি")}>
        <div className="stack">
          {(["ai", "personal"] as const).map((k) => (
            <label className="check" key={k}>
              <input
                type="checkbox"
                checked={lib[k]}
                onChange={() => set({ ...lib, [k]: !lib[k] })}
              />
              {k === "ai"
                ? t("Enable AI", "এআই চালু")
                : t("Allow personalization", "ব্যক্তিগতকরণ")}
            </label>
          ))}
          {d.sources.map(([name], i) => (
            <label className="check" key={name}>
              <input
                type="checkbox"
                checked={lib.sources[i]}
                onChange={() =>
                  set({
                    ...lib,
                    sources: lib.sources.map((v, j) => (i === j ? !v : v)),
                  })
                }
              />
              {name}
            </label>
          ))}
          <select value={id} onChange={(e) => choose(+e.target.value)}>
            {lib.courses.map((x, i) => (
              <option key={i} value={i}>
                {x[lang][0]}
              </option>
            ))}
          </select>
          <select
            value={c.source}
            onChange={(e) => update({ source: +e.target.value })}
          >
            {d.sources.map(([x], i) => (
              <option key={i} value={i}>
                {x}
              </option>
            ))}
          </select>
          {c[lang].map((text, i) => (
            <label key={i}>
              {
                (bn
                  ? ["শিরোনাম", "পাঠ", "উদাহরণ", "অনুশীলন", "কুইজ", "সঠিক", "ভুল"]
                  : [
                      "Title",
                      "Lesson",
                      "Example",
                      "Exercise",
                      "Quiz",
                      "Correct",
                      "Distractor",
                    ])[i]
              }
              <textarea
                value={text}
                onChange={(e) =>
                  update({
                    [lang]: c[lang].map((v, j) =>
                      i === j ? e.target.value : v,
                    ),
                  })
                }
              />
            </label>
          ))}
          <label className="check">
            <input
              type="checkbox"
              checked={c.approved}
              onChange={() => update({ approved: !c.approved })}
            />
            {t("Reviewed for publication", "প্রকাশের জন্য যাচাই করা")}
          </label>
          <Button
            onClick={() =>
              api("admin", lib, "PUT")
                .then(() => location.reload())
                .catch(() => notify(t("Save failed", "সংরক্ষণ হয়নি")))
            }
          >
            {t("Publish changes", "প্রকাশ করুন")}
          </Button>
        </div>
      </Panel>
      <Panel title={t("Anonymous activity", "বেনামি ব্যবহার")}>
        <p>
          API / DB · {events ? "Online" : "…"} · Gemini {d.ai ? "On" : "Off"}
        </p>
        {events?.map(([kind, i, n]) => (
          <p key={kind + i}>
            {kind} · {lib.courses[+i]?.[lang][0]} · {n}
          </p>
        ))}
      </Panel>
    </div>
  );
}
