import {
  CalendarClock,
  ChevronDown,
  Coins,
  Landmark,
  Pencil,
  PiggyBank,
  Scale,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { FinancialRatio } from "@/lib/data";
import { Panel, useApp } from "./context";

function RatioCard({
  title,
  icon: Icon,
  color,
  ratio,
  unit,
  meaning,
  formula,
  note,
  example,
  unavailable,
}: {
  title: string;
  icon: LucideIcon;
  color: string;
  ratio: FinancialRatio;
  unit: string;
  meaning: string;
  formula: string;
  note: string;
  example: string;
  unavailable: string;
}) {
  const { t, num, money } = useApp();
  const { numerator, denominator, value } = ratio;
  const result = value == null ? null : num(value) + unit;
  return (
    <Panel
      title={title}
      className="flex flex-col"
      action={
        <span className={`rounded-xl p-2 ${color}`}>
          <Icon size={20} />
        </span>
      }
    >
      <strong
        className={
          result
            ? "text-3xl tracking-tight tabular-nums"
            : "text-lg text-slate-600"
        }
      >
        {result ?? t("Unavailable", "হিসাব করা যায়নি")}
      </strong>
      <p className="mt-2 mb-4">{result ? meaning : unavailable}</p>
      <details className="group mt-auto border-t border-slate-100">
        <summary className="link pt-3 list-none">
          {t("How it works", "হিসাবটি বুঝুন")}
          <ChevronDown size={16} className="group-open:rotate-180" />
        </summary>
        <div className="mt-3 space-y-2 text-sm">
          <div className="rounded-lg bg-slate-50 p-3">
            <b>{formula}</b>
            {result && (
              <div className="mt-1 tabular-nums">
                {money(numerator)} ÷ {money(denominator)}
                {unit === "%" && num(" × 100")} ≈ {result}
              </div>
            )}
          </div>
          <p>{note}</p>
          <p>
            <b>{t("Example", "উদাহরণ")} · </b>
            {example}
          </p>
        </div>
      </details>
    </Panel>
  );
}

export function FinancialRatios() {
  const { r, d, t, money, num, open, date } = useApp();
  const { debt, current, liquidity, debtPayments, savings } = r.ratios;
  const missing = t(
    "Check your profile, loan schedules and Khata. Only confirmed amounts and a complete ledger count.",
    "প্রোফাইল, ঋণের সূচি ও খাতা দেখুন। হিসাবের জন্য নিশ্চিত তথ্য ও সম্পূর্ণ খাতা দরকার।",
  );
  const worth = r.metrics.netWorth;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>
          {t("Your financial ratios", "আপনার আর্থিক অনুপাত")} · {date(d.today)}
        </h2>
        <button className="link" onClick={() => open("profile")}>
          <Pencil size={15} /> {t("Edit profile", "প্রোফাইল সম্পাদনা")}
        </button>
      </div>
      <p>
        {t(
          "Monthly figures use your Khata through today and the full month’s scheduled payments. Results can change as you record more income and spending.",
          "মাসিক হিসাবে আজ পর্যন্ত খাতার তথ্য ও পুরো মাসের নির্ধারিত কিস্তি ধরা হয়েছে। নতুন আয় ও ব্যয় লিখলে ফল বদলাতে পারে।",
        )}
      </p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <RatioCard
          title={t("Debt ratio", "ঋণ ও নিট সম্পদের অনুপাত")}
          icon={Scale}
          color="bg-violet-50 text-violet-700"
          ratio={debt}
          unit="×"
          meaning={t(
            `You owe about ${money(debt.value)} for every ৳1 of net worth. A lower ratio means less debt for the same net worth.`,
            `প্রতি ১ টাকা নিট সম্পদের বিপরীতে আপনার দায় প্রায় ${money(debt.value)}। অনুপাত কম হলে নিট সম্পদের তুলনায় দায় কম।`,
          )}
          formula={t("Total liabilities ÷ Net worth", "মোট দায় ÷ নিট সম্পদ")}
          note={t(
            "Liabilities include remaining loan principal and other debts. Net worth is what you own minus what you owe.",
            "বাকি ঋণের আসল ও অন্যান্য দেনা মিলে মোট দায়। সব সম্পদ থেকে এই দায় বাদ দিলে থাকে নিট সম্পদ।",
          )}
          example={t(
            "If you owe ৳50,000 and your net worth is ৳1,00,000, the ratio is 0.5×.",
            "দেনা ৫০,০০০ টাকা ও নিট সম্পদ ১,০০,০০০ টাকা হলে অনুপাত ০.৫ গুণ।",
          )}
          unavailable={
            worth != null && Number(worth) <= 0
              ? t(
                  "You owe at least as much as you own. This comparison needs positive net worth.",
                  "আপনার দায় সম্পদের সমান বা বেশি। এই তুলনার জন্য নিট সম্পদ শূন্যের বেশি হতে হবে।",
                )
              : missing
          }
        />
        <RatioCard
          title={t("Current ratio", "চলতি অনুপাত")}
          icon={Wallet}
          color="bg-sky-50 text-sky-700"
          ratio={current}
          unit="×"
          meaning={t(
            `You have about ${money(current.value)} in cash and savings for every ৳1 due within a year. Below 1× means a shortfall.`,
            `এক বছরের মধ্যে প্রতি ১ টাকা দেনা মেটাতে নগদ ও সঞ্চয় মিলিয়ে আছে প্রায় ${money(current.value)}। ১ গুণের কম হলে ঘাটতি আছে।`,
          )}
          formula={t(
            "Liquid assets ÷ Current liabilities",
            "সহজে ব্যবহারযোগ্য সম্পদ ÷ চলতি দায়",
          )}
          note={t(
            "We count cash and savings as available now. Bills include overdue installments, unpaid installments due in the next year and other short-term debts.",
            "নগদ ও সঞ্চয় এখনই ব্যবহার করা যায় ধরে নেওয়া হয়েছে। চলতি দায়ে আছে বকেয়া কিস্তি, আগামী এক বছরের অপরিশোধিত কিস্তি ও অন্যান্য স্বল্পমেয়াদি দেনা।",
          )}
          example={t(
            "With ৳60,000 available and only ৳14,000 due, you could cover the bill 4.29 times.",
            "হাতে ৬০,০০০ টাকা থাকলে ১৪,০০০ টাকার একমাত্র দেনা ৪.২৯ বার মেটানো যায়।",
          )}
          unavailable={
            current.denominator != null && Number(current.denominator) === 0
              ? t(
                  "No short-term payments are due, so there is nothing to divide by.",
                  "স্বল্পমেয়াদি কোনো দেনা নেই, তাই এই অনুপাত প্রযোজ্য নয়।",
                )
              : missing
          }
        />
        <RatioCard
          title={t("Liquidity ratio", "তারল্য অনুপাত")}
          icon={CalendarClock}
          color="bg-teal-50 text-teal-700"
          ratio={liquidity}
          unit={t(" months", " মাস")}
          meaning={t(
            "This is how long your cash and savings could last if your income stopped and your spending stayed the same.",
            "নতুন আয় না এলে এই হারে খরচ করে কত মাস নগদ ও সঞ্চয় দিয়ে চলতে পারবেন। যত বেশি মাস, তত বেশি সময় হাতে থাকবে।",
          )}
          formula={t(
            "Liquid assets ÷ Monthly expenses",
            "সহজে ব্যবহারযোগ্য সম্পদ ÷ মাসিক ব্যয়",
          )}
          note={t(
            "We divide cash plus savings by spending so far, scheduled installments and net deposits into savings. Early in the month, missing expenses can make this look too high.",
            "নগদ ও সঞ্চয়ের যোগফলকে এ পর্যন্ত খরচ, মাসের কিস্তি ও সঞ্চয়ে নিট জমার যোগফল দিয়ে ভাগ করা হয়। মাসের শুরুতে সব খরচ না হওয়ায় ফল বেশি দেখাতে পারে।",
          )}
          example={t(
            "With ৳60,000 available and monthly outflows of ৳23,000, you have about 2.61 months of cover.",
            "হাতে ৬০,০০০ টাকা আর মাসে ২৩,০০০ টাকা খরচ হলে প্রায় ২.৬১ মাস চলবে।",
          )}
          unavailable={
            liquidity.denominator != null && Number(liquidity.denominator) === 0
              ? t(
                  "There are no monthly outflows to compare yet.",
                  "তুলনা করার মতো মাসিক ব্যয় এখনো নেই।",
                )
              : missing
          }
        />
        <RatioCard
          title={t("Debt-payments ratio", "ঋণ পরিশোধের অনুপাত")}
          icon={Landmark}
          color="bg-orange-50 text-orange-700"
          ratio={debtPayments}
          unit="%"
          meaning={t(
            `For every ৳100 you’ve taken home this month, about ${money(debtPayments.value)} is due for debt payments. A larger share leaves less for other needs.`,
            `এ মাসে হাতে পাওয়া প্রতি ১০০ টাকার প্রায় ${money(debtPayments.value)} কিস্তির জন্য দরকার। এই ভাগ বাড়লে অন্য প্রয়োজনে কম টাকা থাকে।`,
          )}
          formula={t(
            "Monthly debt payments ÷ Take-home pay × 100",
            "মাসিক ঋণের কিস্তি ÷ হাতে পাওয়া আয় × ১০০",
          )}
          note={t(
            "Record income after deductions in your Khata. We use this month’s scheduled installments, excluding loans marked as home mortgages.",
            "খাতায় কাটাকাটির পর হাতে পাওয়া আয় লিখুন। গৃহঋণ হিসেবে চিহ্নিত ঋণ বাদ দিয়ে এ মাসের নির্ধারিত কিস্তি ধরা হয়।",
          )}
          example={t(
            "If you take home ৳60,000 and owe ৳8,000 this month, 13.33% goes to installments.",
            "হাতে ৬০,০০০ টাকা পেলে আর কিস্তি ৮,০০০ টাকা হলে আয়ের ১৩.৩৩% কিস্তিতে যায়।",
          )}
          unavailable={
            debtPayments.denominator != null &&
            Number(debtPayments.denominator) === 0
              ? t(
                  "No take-home income has been recorded this month.",
                  "এ মাসে হাতে পাওয়া কোনো আয় খাতায় নেই।",
                )
              : missing
          }
        />
        <RatioCard
          title={t("Savings ratio", "সঞ্চয়ের অনুপাত")}
          icon={PiggyBank}
          color="bg-emerald-50 text-emerald-700"
          ratio={savings}
          unit="%"
          meaning={
            Number(savings.numerator) < 0
              ? t(
                  "You withdrew more than you saved this month. The negative percentage shows the difference as a share of gross income.",
                  "এ মাসে সঞ্চয়ে জমার চেয়ে বেশি তুলেছেন। ঋণাত্মক হারটি মোট আয়ের তুলনায় সেই পার্থক্য দেখায়।",
                )
              : t(
                  `You’ve saved about ${money(savings.value)} for every ৳100 of monthly income before deductions.`,
                  `কাটাকাটির আগে মাসিক আয়ের প্রতি ১০০ টাকা থেকে এ পর্যন্ত প্রায় ${money(savings.value)} সঞ্চয় করেছেন।`,
                )
          }
          formula={t(
            "Monthly savings ÷ Gross income × 100",
            "মাসিক সঞ্চয় ÷ মোট আয় × ১০০",
          )}
          note={t(
            "We subtract withdrawals from this month’s savings deposits. Gross income is your full monthly income before tax and other deductions, entered in your profile.",
            "এ মাসের সঞ্চয় থেকে তোলা টাকা বাদ দেওয়া হয়। মোট আয় হলো প্রোফাইলে দেওয়া কর ও অন্যান্য কাটাকাটির আগের পুরো মাসের আয়।",
          )}
          example={t(
            "Saving ৳12,000 from ৳75,000 before deductions gives a savings ratio of 16%.",
            "কাটাকাটির আগে ৭৫,০০০ টাকা আয় থেকে ১২,০০০ টাকা জমালে সঞ্চয়ের অনুপাত ১৬%।",
          )}
          unavailable={
            Number(savings.denominator) > 0
              ? missing
              : t(
                  "Confirm your gross monthly income in Edit profile, step 3. It must be above zero to calculate this percentage.",
                  "প্রোফাইল সম্পাদনার ৩য় ধাপে কাটাকাটির আগের মাসিক মোট আয় নিশ্চিত করুন। এই হিসাবের জন্য আয় শূন্যের বেশি হতে হবে।",
                )
          }
        />
        <Panel
          title={t("Net worth", "নিট সম্পদ")}
          action={
            <span className="rounded-xl bg-slate-100 p-2 text-slate-600">
              <Coins size={20} />
            </span>
          }
        >
          <strong className="text-2xl tracking-tight">{money(worth)}</strong>
          <p className="mt-2">
            {t(
              "What you would have left after paying off all debts. Add your cash, savings and other assets, then subtract unpaid principal and other liabilities.",
              "সব দেনা মেটানোর পর যা থাকবে। নগদ, সঞ্চয় ও অন্যান্য সম্পদ যোগ করে বাকি ঋণের আসল ও অন্যান্য দায় বাদ দিন।",
            )}
          </p>
        </Panel>
      </div>
    </>
  );
}
