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
  const { d, s, t, bn, num, save, api, notify, busy, go } = useApp(),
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
      <Panel
        title={t("Insurance challenge", "বীমা চ্যালেঞ্জ")}
        action={<ShieldCheck className="text-emerald-600" />}
      >
        <p className="mb-4">
          {t(
            "Make household protection decisions, work out a health claim and spot under-insurance. No real money or insurance is involved.",
            "পরিবারের সুরক্ষার সিদ্ধান্ত নিন, স্বাস্থ্যবীমার দাবি হিসাব করুন এবং অপর্যাপ্ত বীমা চিনুন। এখানে আসল টাকা বা বীমা জড়িত নয়।",
          )}
        </p>
        <Button onClick={() => go(7)}>
          <Sparkles size={16} />
          {t("Play the challenge", "চ্যালেঞ্জ খেলুন")}
        </Button>
      </Panel>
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

type InsuranceRound = {
  title: string;
  prompt: string;
  choices: [string, string];
  correct: number;
  explanation: string;
};
function InsuranceQuest({ back }: { back: () => void }) {
  const { t, num } = useApp();
  const [round, setRound] = useState(0),
    [score, setScore] = useState(0),
    [selected, select] = useState<number>(),
    [done, finish] = useState(false);
  const rounds: InsuranceRound[] = [
    {
      title: t("Small costs or a major shock?", "ছোট খরচ, নাকি বড় বিপদ?"),
      prompt: t(
        "A family has small, frequent clinic costs and a rare risk of a very large hospital bill. Which plan fits?",
        "একটি পরিবারের ছোট চিকিৎসা খরচ বারবার হয়, আর বড় হাসপাতাল খরচের ঝুঁকি কম হলেও অনেক বেশি। কোন পরিকল্পনাটি মানানসই?",
      ),
      choices: [
        t("Keep savings for routine costs; consider insurance for a ruinous bill", "নিয়মিত খরচে সঞ্চয় রাখুন; বড় বিপদে বীমা বিবেচনা করুন"),
        t("Insure every small cost and ignore the risk of a major bill", "প্রতিটি ছোট খরচে বীমা নিন, বড় খরচের ঝুঁকি উপেক্ষা করুন"),
      ],
      correct: 0,
      explanation: t(
        "Retain small, frequent costs with a reserve and consider transferring rare, severe risks. Avoiding hazards and reducing their likelihood also matter. An emergency fund can help with deductibles, exclusions and delayed claims.",
        "ছোট ও ঘনঘন খরচ সঞ্চয় থেকে মেটান; বিরল কিন্তু বড় ঝুঁকি বীমায় স্থানান্তরের কথা ভাবুন। ঝুঁকি এড়ানো ও কমানোও গুরুত্বপূর্ণ। জরুরি তহবিল ডিডাক্টিবল, বাদ দেওয়া খরচ ও দাবি পেতে দেরিতেও কাজে লাগে।",
      ),
    },
    {
      title: t("Health claim calculator", "স্বাস্থ্যবীমার দাবি হিসাব"),
      prompt: t(
        "A BDT 500,000 bill includes BDT 50,000 excluded costs. The policy has a BDT 20,000 deductible, 10% coinsurance and a BDT 100,000 stop-loss. What does the family pay?",
        "৫,০০,০০০ টাকার বিলে ৫০,০০০ টাকার বাদ দেওয়া খরচ আছে। পলিসিতে ২০,০০০ টাকা ডিডাক্টিবল, ১০% কো-ইনশিওরেন্স এবং ১,০০,০০০ টাকার স্টপ-লস আছে। পরিবার কত দেবে?",
      ),
      choices: [t("BDT 63,000", "৳ ৬৩,০০০"), t("BDT 113,000", "৳ ১,১৩,০০০")],
      correct: 1,
      explanation: t(
        "Covered costs are BDT 450,000. The family pays BDT 20,000 deductible plus 10% of BDT 430,000 (BDT 43,000), then BDT 50,000 excluded costs: BDT 113,000 total. The stop-loss is not reached.",
        "আচ্ছাদিত খরচ ৪,৫০,০০০ টাকা। পরিবার দেয় ২০,০০০ টাকা ডিডাক্টিবল এবং ৪,৩০,০০০ টাকার ১০% অর্থাৎ ৪৩,০০০ টাকা; সঙ্গে ৫০,০০০ টাকা বাদ দেওয়া খরচ। মোট ১,১৩,০০০ টাকা। স্টপ-লস সীমায় পৌঁছায়নি।",
      ),
    },
    {
      title: t("Find the life protection gap", "জীবনবীমার সুরক্ষা-ঘাটতি"),
      prompt: t(
        "A family's estimated needs are BDT 6,800,000. Savings and existing cover total BDT 1,800,000. What gap remains?",
        "পরিবারটির আনুমানিক প্রয়োজন ৬৮,০০,০০০ টাকা। সঞ্চয় ও বর্তমান বীমা মিলিয়ে ১৮,০০,০০০ টাকা। ঘাটতি কত?",
      ),
      choices: [t("BDT 5,000,000", "৳ ৫০,০০,০০০"), t("BDT 8,600,000", "৳ ৮৬,০০,০০০")],
      correct: 0,
      explanation: t(
        "Subtract existing resources from estimated family needs: BDT 6,800,000 − BDT 1,800,000 = BDT 5,000,000. Life cover is mainly for dependants' protection; compare affordable term and savings-type options by their terms rather than treating cover as guaranteed investment.",
        "পরিবারের আনুমানিক প্রয়োজন থেকে বর্তমান সম্পদ বাদ দিন: ৬৮,০০,০০০ − ১৮,০০,০০০ = ৫০,০০,০০০ টাকা। জীবনবীমার মূল উদ্দেশ্য নির্ভরশীলদের সুরক্ষা; বীমাকে নিশ্চিত বিনিয়োগ না ধরে সামর্থ্য ও শর্ত অনুযায়ী মেয়াদি ও সঞ্চয়ধর্মী পলিসি তুলনা করুন।",
      ),
    },
    {
      title: t("Whose loss is covered?", "কার ক্ষতির সুরক্ষা?"),
      prompt: t(
        "A shop's insured stock is damaged by a covered fire. Is this property or liability cover?",
        "দোকানের বীমাকৃত পণ্য আগুনে ক্ষতিগ্রস্ত হয়েছে। এটি সম্পত্তি বীমা, নাকি দায়বীমা?",
      ),
      choices: [
        t("Property cover: the insured's own property", "সম্পত্তি বীমা: নিজের বীমাকৃত সম্পদ"),
        t("Liability cover: legal responsibility to another party", "দায়বীমা: অন্য পক্ষের কাছে আইনি দায়"),
      ],
      correct: 0,
      explanation: t(
        "Property cover protects specified things you own. Liability cover applies to covered legal responsibility for injury or damage to someone else, subject to the policy.",
        "সম্পত্তি বীমা নিজের নির্দিষ্ট সম্পদের সুরক্ষা দেয়। পলিসির শর্তসাপেক্ষে অন্যের ক্ষতি বা আঘাতের জন্য আইনি দায় হলে দায়বীমা প্রযোজ্য হতে পারে।",
      ),
    },
    {
      title: t("Spot under-insurance", "অপর্যাপ্ত বীমা চিনুন"),
      prompt: t(
        "A property worth BDT 10,000,000 is insured for BDT 5,000,000. With an average clause, a covered BDT 2,000,000 loss is scaled by 5/10. What is the insurer's share?",
        "১,০০,০০,০০০ টাকা মূল্যের সম্পত্তির বীমা ৫০,০০,০০০ টাকার। অ্যাভারেজ ক্লজ অনুযায়ী ২০,০০,০০০ টাকার আচ্ছাদিত ক্ষতিতে ৫/১০ অনুপাত প্রয়োগ হয়। বীমাকারীর অংশ কত?",
      ),
      choices: [t("BDT 1,000,000", "৳ ১০,০০,০০০"), t("BDT 2,000,000", "৳ ২০,০০,০০০")],
      correct: 0,
      explanation: t(
        "The insured value is half the property's value, so the example's average clause pays 2,000,000 × 5/10 = BDT 1,000,000. The owner bears the rest. Check the actual wording because clauses vary.",
        "বীমাকৃত মূল্য সম্পত্তির মূল্যের অর্ধেক। উদাহরণের অ্যাভারেজ ক্লজে ২০,০০,০০০ × ৫/১০ = ১০,০০,০০০ টাকা দেওয়া হয়; বাকিটা মালিকের। শর্ত ভিন্ন হতে পারে, তাই আসল পলিসি দেখুন।",
      ),
    },
    {
      title: t("Pause before you sign", "সই করার আগে যাচাই করুন"),
      prompt: t(
        "An agent promises guaranteed high returns and offers to fill in your health details. What is the safer response?",
        "একজন এজেন্ট নিশ্চিত উচ্চ মুনাফার প্রতিশ্রুতি দিয়ে আপনার স্বাস্থ্যতথ্য নিজে পূরণ করতে চান। নিরাপদ পদক্ষেপ কী?",
      ),
      choices: [
        t("Pause; verify the insurer, read exclusions and complete details truthfully", "থামুন; বীমাকারী যাচাই করুন, বাদ দেওয়া শর্ত পড়ুন, সঠিক তথ্য নিজে দিন"),
        t("Sign quickly because the return is guaranteed", "মুনাফা নিশ্চিত বলা হয়েছে, তাই দ্রুত সই করুন"),
      ],
      correct: 0,
      explanation: t(
        "Check the insurer's current licence and policy terms, including exclusions, waiting periods, limits and surrender costs. Keep copies and receipts. An agent's promise does not replace the contract.",
        "বীমাকারীর বর্তমান লাইসেন্স ও পলিসির শর্ত যাচাই করুন—বাদ, অপেক্ষার সময়, সীমা ও আগাম সমর্পণের খরচসহ। কাগজ ও রসিদ রাখুন। এজেন্টের প্রতিশ্রুতি চুক্তির বিকল্প নয়।",
      ),
    },
    {
      title: t("A claim starts after a loss", "ক্ষতির পর দাবি জানান"),
      prompt: t(
        "After a covered accident, what should the policyholder do first?",
        "বীমার আওতায় থাকা দুর্ঘটনার পর পলিসিধারীর প্রথমে কী করা উচিত?",
      ),
      choices: [
        t("Ensure safety, notify the insurer, document the loss and keep records", "নিরাপত্তা নিশ্চিত করুন, বীমাকারীকে জানান, ক্ষতির প্রমাণ ও নথি রাখুন"),
        t("Wait until renewal and discard receipts", "নবায়নের সময় পর্যন্ত অপেক্ষা করুন, রসিদ ফেলে দিন"),
      ],
      correct: 0,
      explanation: t(
        "Put safety first, prevent further damage when safe, notify the insurer promptly and keep photos, receipts and claim records. Follow the policy's required process and documents.",
        "আগে নিরাপত্তা নিশ্চিত করুন। নিরাপদ হলে আরও ক্ষতি ঠেকান, দ্রুত বীমাকারীকে জানান এবং ছবি, রসিদ ও দাবির নথি রাখুন। পলিসির প্রয়োজনীয় ধাপ ও কাগজপত্র অনুসরণ করুন।",
      ),
    },
  ];
  const current = rounds[round];
  function answer(i: number) {
    if (selected !== undefined) return;
    select(i);
    if (i === current.correct) setScore((v) => v + 1);
  }
  return (
    <Panel
      title={t("Insurance challenge", "বীমা চ্যালেঞ্জ")}
      action={<span className="badge">{num(score * 100)} XP</span>}
    >
      <div className="stack">
        {done ? (
          <>
            <div className="notice stack">
              <h2>{t("Challenge complete!", "চ্যালেঞ্জ শেষ!")}</h2>
              <p>{t("Score", "স্কোর")} · {num(score)}/{num(rounds.length)} · {num(score * 100)} XP</p>
              <p>
                {score === rounds.length
                  ? t("Risk-ready: excellent work.", "ঝুঁকি-সচেতন: দারুণ করেছেন।")
                  : score >= 4
                    ? t("Careful planner: review any missed rounds and play again.", "সতর্ক পরিকল্পনাকারী: ভুল হওয়া ধাপগুলো দেখে আবার খেলুন।")
                    : t("Keep learning: replay the challenge to build confidence.", "শিখতে থাকুন: আত্মবিশ্বাস বাড়াতে আবার খেলুন।")}
              </p>
            </div>
            <div className="actions flex-wrap">
              <Button onClick={() => { setRound(0); setScore(0); select(undefined); finish(false); }}>
                {t("Play again", "আবার খেলুন")}
              </Button>
              <Button variant="outline" onClick={back}>{t("Back to activities", "অনুশীলনে ফিরুন")}</Button>
            </div>
          </>
        ) : (
          <>
            <div className="track">
              <div style={{ width: ((round + (selected === undefined ? 0 : 1)) * 100) / rounds.length + "%" }} />
            </div>
            <small>{t("Round", "ধাপ")} {num(round + 1)} / {num(rounds.length)}</small>
            <h2>{current.title}</h2>
            <p>{current.prompt}</p>
            {current.choices.map((choice, i) => (
              <Button key={choice} variant="outline" disabled={selected !== undefined} onClick={() => answer(i)}>
                {choice}
              </Button>
            ))}
            {selected !== undefined && (
              <div className="notice stack" role="status">
                <b>{selected === current.correct ? t("Correct · +100 XP", "সঠিক · +১০০ XP") : t("Not quite · review this", "পুরোপুরি নয় · ব্যাখ্যাটি দেখুন")}</b>
                <p>{current.explanation}</p>
                <Button onClick={() => { if (round === rounds.length - 1) finish(true); else setRound((v) => v + 1); select(undefined); }}>
                  {round === rounds.length - 1 ? t("See my result", "ফল দেখুন") : t("Next round", "পরের ধাপ")}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </Panel>
  );
}

type Round = { day: number; cash: string; savings: string; scene: number[] };
export function Practice() {
  const { api, t, num, money, notify } = useApp();
  const [round, set] = useState<Round>(),
    [last, remember] = useState<Round>(),
    [choices, update] = useState<number[]>([]),
    [busy, wait] = useState(false),
    [mode, chooseMode] = useState<"select" | "household" | "insurance">("select");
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
  if (mode === "insurance")
    return (
      <div className="stack">
        <button className="link" onClick={() => chooseMode("select")}>
          ← {t("All activities", "সব অনুশীলন")}
        </button>
        <InsuranceQuest back={() => chooseMode("select")} />
      </div>
    );
  if (mode === "select")
    return (
      <div className="stack">
        <Panel title={t("Choose a practice", "অনুশীলন বাছুন")}>
          <div className="course-grid">
            <section className="notice stack">
              <Coins className="text-emerald-700" />
              <h2>{t("30 days in a virtual household", "একটি কাল্পনিক পরিবারের ৩০ দিন")}</h2>
              <p>
                {t(
                  "Practice ten household situations across three rounds. No real money changes hands.",
                  "তিন ধাপে পরিবারের দশটি পরিস্থিতি অনুশীলন করুন। আসল টাকা লেনদেন হয় না।",
                )}
              </p>
              <Button onClick={() => chooseMode("household")}>
                {t("Open household simulator", "পারিবারিক সিমুলেটর খুলুন")}
              </Button>
            </section>
            <section className="notice stack">
              <ShieldCheck className="text-emerald-700" />
              <h2>{t("Insurance challenge", "বীমা চ্যালেঞ্জ")}</h2>
              <p>
                {t(
                  "Seven rounds on risk choices, health claims, life cover, property and claims.",
                  "ঝুঁকির সিদ্ধান্ত, স্বাস্থ্যবীমার দাবি, জীবনবীমা, সম্পত্তি ও দাবি জানানো নিয়ে সাত ধাপ।",
                )}
              </p>
              <Button onClick={() => chooseMode("insurance")}>
                <Sparkles size={16} />
                {t("Start challenge", "চ্যালেঞ্জ শুরু করুন")}
              </Button>
            </section>
          </div>
        </Panel>
      </div>
    );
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
        <Button variant="outline" onClick={() => chooseMode("select")}>
          {t("Back to activities", "অনুশীলনে ফিরুন")}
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
