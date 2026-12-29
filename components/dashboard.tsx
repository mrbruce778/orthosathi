import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  PiggyBank,
  ArrowRight,
  ChevronRight,
  ShoppingBasket,
  Store,
  Bus,
  HeartPulse,
  GraduationCap,
  House,
  Lightbulb,
  ShieldCheck,
  Smartphone,
  Target,
  Search,
  Download,
  Printer,
  ChevronDown,
  Landmark,
  ArrowLeftRight,
  Coins,
  TrendingUp,
} from "lucide-react";
import { useApp, Panel, Empty, Options } from "./context";
import { FinancialRatios } from "./financial-ratios";
import { Button } from "./ui/button";
import { type Entry, type Row, kinds, csv, download } from "@/lib/data";
const colors = [
  "#0bae81",
  "#5389ed",
  "#ffb241",
  "#9a76ed",
  "#f57980",
  "#83b9bd",
];
const orange = "#ff8055";
function LinkTo({ page }: { page: number }) {
  const { t, go } = useApp();
  return (
    <button className="link" onClick={() => go(page)}>
      {t("View all", "সব দেখুন")}
      <ArrowRight size={15} />
    </button>
  );
}
function Metrics() {
  const { t, r, money, num, period, go, low } = useApp();
  return (
    <div className="metrics">
      {["balance", "income", "expense", "savings"].map((k, i) => {
        const Icon = [Wallet, ArrowDownLeft, ArrowUpRight, PiggyBank][i],
          c = ["white", "#06ad7b", "#f46955", "#8261e8"][i],
          value = r.current[k],
          diff = r.changes[k];
        const path = r.chart
          .filter((row) => row[k] != null)
          .map((row) => Number(row[k]))
          .filter(Number.isFinite);
        const max = Math.max(...path),
          min = Math.min(...path);
        const points = path.map((v, j) => [
          (j * 96) / (path.length - 1),
          30 - (26 * (v - min)) / (max - min || 1),
        ]);
        return (
          <button
            className={"metric m" + i}
            key={k}
            onClick={() => go([3, 2, 2, 5][i])}
          >
            <div className="metric-name">
              <span>
                <Icon size={20} strokeWidth={2.1} />
              </span>
              {
                [
                  t("Available balance", "ব্যবহারযোগ্য টাকা"),
                  t("Total income", "মোট আয়"),
                  t("Total expenses", "মোট খরচ"),
                  t("Total savings", "মোট সঞ্চয়"),
                ][i]
              }
            </div>
            <strong className={value == null ? "unknown" : ""}>
              {money(value)}
            </strong>
            <div className="change">
              {diff != null ? (
                <>
                  <b
                    className={
                      Number(diff) * (i === 2 ? -1 : 1) < 0 ? "bad" : ""
                    }
                  >
                    {+diff < 0 ? (
                      <ArrowDownLeft size={13} />
                    ) : (
                      <ArrowUpRight size={13} />
                    )}
                    {num(Math.abs(+diff).toFixed(1))}%
                  </b>
                  {
                    [
                      t("vs yesterday", "গতকালের তুলনায়"),
                      t("vs last week", "গত সপ্তাহ থেকে"),
                      t("vs last month", "গত মাস থেকে"),
                      t("vs last year", "গত বছর থেকে"),
                    ][["daily", "weekly", "monthly", "yearly"].indexOf(period)]
                  }
                </>
              ) : (
                t("Recorded figures", "খাতার হিসাব")
              )}
            </div>
            {i > 0 && !low && points.length > 1 && (
              <svg className="spark" viewBox="0 0 98 36" aria-hidden>
                <defs>
                  <linearGradient id={k + "mini"} x2="0" y2="1">
                    <stop stopColor={c} stopOpacity=".23" />
                    <stop offset="1" stopColor={c} stopOpacity=".01" />
                  </linearGradient>
                </defs>
                <path
                  d={"M" + points.join(" L") + " V36 H0 Z"}
                  fill={"url(#" + k + "mini)"}
                />
                <polyline
                  points={points.join(" ")}
                  fill="none"
                  stroke={c}
                  strokeLinejoin="round"
                  strokeWidth="2.3"
                />
              </svg>
            )}
          </button>
        );
      })}
    </div>
  );
}
export function Trend() {
  const { r, t, date, word, num, money, period, low } = useApp();
  const [type, set] = useState("both");
  const choices: Row = {
    both: t("Income vs expenses", "আয় ও খরচ"),
    savings: t("Savings trend", "সঞ্চয়ের ধারা"),
    repayment: t("Repayments", "পরিশোধ"),
    flow: t("Cash flow", "নগদ প্রবাহ"),
    projection: t("Projected balance", "সম্ভাব্য টাকা"),
  };
  const keys =
    type === "both"
      ? ["income", "expense"]
      : [type === "projection" ? "balance" : type];
  const rows = (type === "projection" ? r.projection : r.chart).map((row) =>
    Object.assign(
      {
        label: date(
          row.date,
          type === "projection" || period === "yearly"
            ? { month: "short" }
            : period === "weekly"
              ? { weekday: "short" }
              : { day: "numeric", month: "short" },
        ),
        until: row.until,
        from: row.date,
      },
      Object.fromEntries(
        keys.map((k) => [k, row[k] == null ? null : Number(row[k])]),
      ),
    ),
  );
  const labels = keys.map((k) =>
    k === "expense"
      ? t("Expenses", "খরচ")
      : type === "both"
        ? word(k)
        : choices[type],
  );
  return (
    <Panel
      className="trend"
      title={t("Cash flow", "নগদ প্রবাহ")}
      action={
        <div className="relative">
          <select
            aria-label="Chart"
            className="compact"
            value={type}
            onChange={(e) => set(e.target.value)}
          >
            {Object.entries(choices).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            className="absolute top-2.5 right-2.5 pointer-events-none"
          />
        </div>
      }
    >
      <div className="legend">
        {keys.map((k, i) => (
          <span key={k}>
            <i style={{ background: i ? orange : colors[0] }} />
            {labels[i]}
          </span>
        ))}
      </div>
      {type === "projection" && (
        <p className="text-xs">
          {t(
            "Scenario only. No new income, full monthly essentials, commitments and unpaid installments reserved.",
            "অনুমান। নতুন আয় নেই, প্রতি মাসের জরুরি খরচ, দায় ও বকেয়া কিস্তি বাদ।",
          )}
        </p>
      )}
      {!rows.length ||
      !rows.some((x) =>
        keys.some((k) => (x as Record<string, unknown>)[k] != null),
      ) ? (
        <Empty />
      ) : low ? (
        <div className="scroll">
          {rows.map((x) => (
            <p key={x.label}>
              {x.label} ·{" "}
              {keys
                .map((k) => money((x as Record<string, unknown>)[k]))
                .join(" / ")}
            </p>
          ))}
        </div>
      ) : (
        <div className="plot">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart
              data={rows}
              margin={{ top: 12, right: 16, left: 0, bottom: 0 }}
            >
              <defs>
                {[colors[0], orange].map((c, i) => (
                  <linearGradient key={c} id={"a" + i} x2="0" y2="1">
                    <stop stopColor={c} stopOpacity={i ? 0.19 : 0.24} />
                    <stop offset="1" stopColor={c} stopOpacity=".015" />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid
                vertical={false}
                stroke="#e6eaee"
                strokeDasharray="4 4"
              />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                dy={9}
                tick={{ fill: "#758094", fontSize: 11 }}
                interval="preserveStartEnd"
                minTickGap={8}
              />
              <YAxis
                tickCount={5}
                width={45}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#758094", fontSize: 11 }}
                tickFormatter={(v) =>
                  "৳" + num(Math.abs(v) >= 1000 ? v / 1000 + "k" : v)
                }
              />
              <Tooltip
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <div className="tip">
                      <b>
                        {payload[0].payload.label}
                        {payload[0].payload.until && period === "monthly"
                          ? " – " +
                            date(payload[0].payload.until, {
                              day: "numeric",
                              month: "short",
                            })
                          : ""}
                      </b>
                      {payload.map((x) => (
                        <p key={x.name}>
                          {x.name} · {money(x.value)}
                        </p>
                      ))}
                    </div>
                  ) : null
                }
              />
              {keys.map((k, i) => (
                <Area
                  key={k}
                  name={labels[i]}
                  dataKey={k}
                  stroke={i ? orange : colors[0]}
                  strokeWidth={2.8}
                  type="monotone"
                  fill={"url(#a" + i + ")"}
                  strokeDasharray={type === "projection" ? "5 5" : undefined}
                  isAnimationActive={false}
                  dot={rows.length === 1 ? { r: 4 } : false}
                  activeDot={{ r: 5, strokeWidth: 2 }}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  );
}
function Breakdown() {
  const { t, r, num, money, word, low, go } = useApp();
  const [selected, select] = useState(-1);
  const rows = r.categories.map((row) => ({
      ...row,
      value: +row.value,
      name: row.name,
      percent: row.percent,
    })),
    item = rows[selected];
  return (
    <Panel
      className="breakdown"
      title={t("Expense breakdown", "খরচের বিভাগ")}
      action={
        <button
          className="icon"
          aria-label={t("Details", "বিস্তারিত")}
          onClick={() => go(2)}
        >
          <ArrowUpRight size={19} />
        </button>
      }
    >
      {!rows.length ? (
        <Empty />
      ) : (
        <div className="donut-flex">
          {!low && (
            <div className="donut" onMouseLeave={() => select(-1)}>
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <PieChart>
                  <Pie
                    data={rows}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    innerRadius="72%"
                    outerRadius="100%"
                    startAngle={90}
                    endAngle={-270}
                    paddingAngle={rows.length > 1 ? 2 : 0}
                    cornerRadius={3}
                    stroke="none"
                    isAnimationActive={false}
                    onMouseEnter={(_, i) => select(i)}
                    onClick={(_, i) => select(i)}
                  >
                    {rows.map((x, i) => (
                      <Cell
                        fill={colors[i % 6]}
                        key={i}
                        opacity={item && i !== selected ? 0.55 : 1}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div>
                <p>{item ? word(item.name) : t("Total spent", "মোট ব্যয়")}</p>
                <strong>{money(item ? item.value : r.current.expense)}</strong>
              </div>
            </div>
          )}
          <div className="catlist">
            {rows.map((x, i) => (
              <button
                key={i}
                onClick={() => select(i === selected ? -1 : i)}
                onMouseEnter={() => select(i)}
                onMouseLeave={() => select(-1)}
              >
                <i style={{ background: colors[i % 6] }} />
                <span>{word(x.name)}</span>
                <b>
                  {item && i === selected
                    ? money(x.value)
                    : num(Number(x.percent)) + "%"}
                </b>
              </button>
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}
export function inRange(entries: Entry[], r: ReturnType<typeof useApp>["r"]) {
  return entries
    .filter((x) => x.date >= r.start && x.date <= r.end)
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date));
}
export function History({
  recent = false,
  only = false,
}: {
  recent?: boolean;
  only?: boolean;
}) {
  const { s, r, t, date, money, word, add, d, page } = useApp();
  const [search, set] = useState(""),
    [type, filter] = useState(""),
    [all, setAll] = useState(false);
  const rows = (
    all
      ? [...s.entries].reverse().sort((a, b) => b.date.localeCompare(a.date))
      : inRange(s.entries, r)
  ).filter(
    (e) =>
      (!only || ["income", "expense"].includes(e.kind)) &&
      (!type || e.kind === type) &&
      [word(e.note || ""), word(e.category), word(e.kind), e.amount, e.date]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <Panel
      className="history"
      title={
        recent
          ? t("Recent transactions", "সাম্প্রতিক লেনদেন")
          : t("Transaction history", "লেনদেনের তালিকা")
      }
      action={
        recent ? (
          <LinkTo page={1} />
        ) : (
          <button
            className="link"
            onClick={() => download("khata.csv", csv(rows))}
          >
            <Download size={16} />
            CSV
          </button>
        )
      }
    >
      {!recent && (
        <div className="filters">
          <div className="relative">
            <Search size={17} />
            <input
              placeholder={t("Search transactions", "লেনদেন খুঁজুন")}
              value={search}
              onChange={(e) => set(e.target.value)}
            />
          </div>
          <select
            aria-label="Type"
            value={type}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">{t("All types", "সব ধরন")}</option>
            <Options values={only ? ["income", "expense"] : kinds} />
          </select>
          {page === 1 && (
            <label className="check">
              <input
                type="checkbox"
                checked={all}
                onChange={(e) => setAll(e.target.checked)}
              />
              {t("All dates", "সব তারিখ")}
            </label>
          )}
        </div>
      )}
      {!rows.length ? (
        <Empty />
      ) : (
        rows.slice(0, recent ? 5 : undefined).map((e) => {
          const positive = ["income", "borrowing", "withdrawal"].includes(
            e.kind,
          );
          const Icon =
            (
              {
                "Food & groceries": ShoppingBasket,
                Housing: House,
                Transport: Bus,
                Health: HeartPulse,
                Education: GraduationCap,
                Business: Store,
              } as Record<string, typeof House>
            )[e.category] ||
            (
              {
                saving: PiggyBank,
                repayment: Landmark,
                income: Coins,
              } as Record<string, typeof House>
            )[e.kind] ||
            ArrowLeftRight;
          return (
            <button key={e.id} className="transaction" onClick={() => add(e)}>
              <span
                className={
                  "tile " +
                  (positive
                    ? "green"
                    : e.kind === "saving"
                      ? "purple"
                      : e.category === "Food & groceries"
                        ? "gold"
                        : "blue")
                }
              >
                <Icon size={19} />
              </span>
              <span className="grow text-left">
                <b>{word(e.note || e.category)}</b>
                <small>
                  {word(e.note ? e.category : e.kind)}
                  {e.repeat ? " · " + word(e.repeat) : ""}
                </small>
              </span>
              <span className="when">
                {e.date === d.today
                  ? t("Today", "আজ")
                  : date(e.date, { month: "short", day: "numeric" })}
              </span>
              <b className={"amount " + (positive ? "text-emerald-700" : "")}>
                {positive ? "+" : e.kind === "transfer" ? "" : "−"}
                {money(e.amount)}
              </b>
              <ChevronRight size={15} className="text-slate-400" />
            </button>
          );
        })
      )}
    </Panel>
  );
}
export function GoalsList() {
  const { s, r, edit, money, num, word } = useApp();
  return s.goals.length ? (
    <>
      {s.goals.slice(0, 3).map((g, i) => {
        const x = r.goals[g.id],
          Icon = [ShieldCheck, GraduationCap, Smartphone][i];
        return (
          <button
            key={g.id}
            className="goalrow"
            onClick={() => edit("goal", g)}
          >
            <span className={["tile green", "tile blue", "tile purple"][i]}>
              <Icon size={20} />
            </span>
            <div className="grow">
              <div className="flex justify-between gap-1">
                <b>{word(g.name)}</b>
                <b>{num(Math.round(+x.percent))}%</b>
              </div>
              <div className="track">
                <div
                  style={{
                    width: Math.min(100, Math.max(0, +x.percent)) + "%",
                    background: colors[[0, 1, 3][i]],
                  }}
                />
              </div>
              <small>
                {money(x.saved)} / {money(g.target)}
              </small>
            </div>
          </button>
        );
      })}
    </>
  ) : (
    <Empty />
  );
}
export function Dashboard() {
  const { t, s, r, go, money, num, date } = useApp();
  return (
    <div className="stack dash">
      {(!s.profile.complete || !!r.issues.length) && (
        <button className="notice text-left" onClick={() => go(10)}>
          {t(
            "Partial or inconsistent records. Review your profile before relying on totals.",
            "অসম্পূর্ণ বা অসঙ্গত তথ্য। হিসাব ব্যবহারের আগে প্রোফাইল দেখুন।",
          )}
        </button>
      )}
      <Metrics />
      <div className="split">
        <Trend />
        <Breakdown />
      </div>
      <div className="split">
        <History recent />
        <Panel
          title={t("Savings goals", "সঞ্চয়ের লক্ষ্য")}
          action={<LinkTo page={5} />}
        >
          <GoalsList />
        </Panel>
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        <Panel
          title={t("Next installment", "পরবর্তী কিস্তি")}
          action={<LinkTo page={4} />}
        >
          {r.dues[0] ? (
            <b>
              {money(r.dues[0].amount)} · {date(r.dues[0].date)}
            </b>
          ) : (
            <Empty />
          )}
          <p>
            {t("Outstanding principal", "বাকি আসল")} · {money(r.metrics.debt)}
          </p>
        </Panel>
        <Panel title={t("This month", "এই মাস")} action={<LinkTo page={3} />}>
          <p>
            {t("Net flow", "নিট প্রবাহ")} · {money(r.metrics.flow)}
          </p>
          {["essentialCover", "coverage"].map((k, i) => (
            <p key={k}>
              {i ? t("Emergency", "জরুরি") : t("Essentials", "প্রয়োজনীয়")} ·{" "}
              {r.metrics[k] != null
                ? num(r.metrics[k]) + t(" months", " মাস")
                : money(null)}
            </p>
          ))}
        </Panel>
        <Panel
          title={t("Learning progress", "শেখার অগ্রগতি")}
          action={<LinkTo page={6} />}
        >
          <b>
            {num(Object.values(s.progress).filter((x) => x === 3).length)} /{" "}
            {num(15)} {t("courses complete", "কোর্স শেষ")}
          </b>
          <p>
            {t("Explore your recommended lessons.", "প্রস্তাবিত পাঠগুলো দেখুন।")}
          </p>
        </Panel>
      </div>
      <Observation />
    </div>
  );
}
function Observation() {
  const { r, t, money, go } = useApp(),
    f = r.metrics.flow;
  return (
    <button
      className="notice text-left flex items-center gap-3"
      onClick={() => go(3)}
    >
      <Lightbulb size={20} />
      {f == null
        ? money(null)
        : +f < 0
          ? t(
              "This month’s outflows exceed income. Review upcoming bills.",
              "এই মাসে আয়ের চেয়ে ব্যয় বেশি। আসন্ন বিল দেখুন।",
            )
          : t(
              "This month’s income less spending, savings and repayments",
              "এই মাসে খরচ, সঞ্চয় ও কিস্তির পর আয়",
            ) +
            " · " +
            money(f)}
      <ChevronRight className="ml-auto" size={18} />
    </button>
  );
}
export function Reports() {
  const { r, t, page, s, periodLabel } = useApp();
  return (
    <div className="stack">
      <div className="flex justify-between items-center">
        <h2>{periodLabel}</h2>
        <Button variant="outline" onClick={() => print()}>
          <Printer size={17} />
          {t("Print / PDF", "প্রিন্ট / পিডিএফ")}
        </Button>
      </div>
      <Metrics />
      <div className="split">
        <Trend />
        <Breakdown />
      </div>
      <History only={page === 2} />
    </div>
  );
}
export function Condition() {
  const { r, s, t, money, num } = useApp();
  const definitions = [
    [
      "flow",
      t("Net cash flow", "নিট নগদ প্রবাহ"),
      t(
        "Income less expenses, repayments and net savings transfers. Borrowing is separate.",
        "আয় থেকে ব্যয়, কিস্তি ও নিট সঞ্চয় বাদ। নতুন ঋণ আলাদা।",
      ),
    ],
    [
      "essentialRatio",
      t("Essential expense ratio", "জরুরি খরচের হার"),
      t(
        "Recorded essential expenses divided by income.",
        "নথিভুক্ত জরুরি ব্যয় ভাগ আয়।",
      ),
      "%",
    ],
    [
      "essentialCover",
      t("Essential coverage", "জরুরি ব্যয়ের সামর্থ্য"),
      t(
        "Cash divided by average monthly essentials.",
        "হাতের টাকা ভাগ মাসিক গড় প্রয়োজনীয় ব্যয়।",
      ),
      t(" months", " মাস"),
    ],
    [
      "coverage",
      t("Emergency coverage", "জরুরি তহবিলের সামর্থ্য"),
      t(
        "Accessible reserves divided by average monthly essentials.",
        "সহজলভ্য সঞ্চয় ভাগ মাসিক গড় প্রয়োজনীয় ব্যয়।",
      ),
      t(" months", " মাস"),
    ],
    [
      "disposable",
      t("Disposable balance", "অবশিষ্ট আয়"),
      t(
        "Income less monthly essentials, scheduled payments and other commitments.",
        "আয় থেকে মাসিক জরুরি খরচ, কিস্তি ও অন্যান্য দায় বাদ।",
      ),
    ],
    [
      "consistency",
      t("Savings consistency", "সঞ্চয়ের নিয়মিততা"),
      t(
        "How often you saved more than you withdrew over the last two to six recorded months. 50% means half the months.",
        "আগের দুই থেকে ছয় মাসে কতবার সঞ্চয় থেকে তোলার চেয়ে বেশি জমিয়েছেন। ৫০% মানে অর্ধেক মাসে।",
      ),
      "%",
    ],
    [
      "stability",
      t("Income variability", "আয়ের ওঠানামা"),
      t(
        "How much income varied over the last two to six recorded months. A lower percentage means steadier income.",
        "আগের দুই থেকে ছয় মাসে আয় কতটা ওঠানামা করেছে। হার কম হলে আয় বেশি স্থির ছিল।",
      ),
      "%",
    ],
  ];
  return (
    <div className="stack">
      <FinancialRatios />
      <h2 className="mt-3">
        {t("Cash flow and savings habits", "নগদ প্রবাহ ও সঞ্চয়ের অভ্যাস")}
      </h2>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {definitions.map(([key, label, def, unit]) => (
          <Panel title={label} key={key}>
            <strong className="text-emerald-700 text-xl">
              {r.metrics[key] != null && unit
                ? num(r.metrics[key]) + unit
                : money(r.metrics[key])}
            </strong>
            <p className="mt-2">{def}</p>
          </Panel>
        ))}
      </div>
      <Panel
        title={t("Knowledge assessment", "জ্ঞান যাচাই")}
        action={<LinkTo page={6} />}
      >
        <p>
          {s.profile.knowledge === "unsure"
            ? t("Not assessed", "যাচাই করা হয়নি")
            : s.profile.knowledge === "correct"
              ? t("Safety question passed", "নিরাপত্তা প্রশ্ন সঠিক")
              : t("Review the safety lesson", "নিরাপত্তার পাঠ দেখুন")}
        </p>
      </Panel>
    </div>
  );
}
