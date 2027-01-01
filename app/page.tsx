"use client";
import React, { useEffect, useState, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  LayoutDashboard,
  BookOpen,
  ArrowRightLeft,
  HeartPulse,
  Landmark,
  Target,
  GraduationCap,
  Gamepad2,
  Sparkles,
  ChartNoAxesCombined,
  Settings,
  PanelLeft,
  Globe2,
  ChevronDown,
  Eye,
  EyeOff,
  Bell,
  Plus,
  CalendarDays,
  ArrowRight,
  Menu,
  ShieldCheck,
  LoaderCircle,
  House,
  BookOpenText,
  Github,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppContext, Modal, type Api } from "@/components/context";
import {
  type Data,
  type Entry,
  type Household,
  type Row,
  day,
  words,
  blank,
  entry,
} from "@/lib/data";
import { enqueue, flush, clearDevice } from "@/lib/offline";
import { Dashboard, History, Reports, Condition } from "@/components/dashboard";
import {
  EntryDialog,
  ProfileDialog,
  SettingsPage,
  PeriodDialog,
  Alerts,
} from "@/components/forms";
import { Plans, PlanDialog, Compare } from "@/components/plans";
import { Learn, Assistant, Practice, Admin } from "@/components/learning";
import { Developer } from "@/components/developer";

const supa = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_KEY!,
    )
  : null;
const icons = [
  LayoutDashboard,
  BookOpen,
  ArrowRightLeft,
  HeartPulse,
  Landmark,
  Target,
  GraduationCap,
  Gamepad2,
  Sparkles,
  ChartNoAxesCombined,
  Settings,
  ShieldCheck,
  Github,
];
const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Dhaka" }).format(
    new Date(),
  );
export default function App() {
  const [d, setD] = useState<Data>(),
    [owner, setOwner] = useState(""),
    [ready, setReady] = useState(false),
    [bn, setBn] = useState(false),
    [privacy, setPrivacy] = useState(false),
    [low, setLow] = useState(false),
    [page, setPage] = useState(0),
    [modal, open] = useState(""),
    [drawer, setDrawer] = useState(false),
    [collapsed, collapse] = useState(false),
    [period, setPeriod] = useState("monthly"),
    [anchor, setAnchor] = useState(""),
    [message, notify] = useState(""),
    [busy, setBusy] = useState(false),
    [draft, setDraft] = useState<Entry>(),
    [plan, setPlan] = useState<Row>(),
    [offline, setOffline] = useState(false),
    [error, setError] = useState(false),
    [login, setLogin] = useState("");
  const t = (en: string, b: string) => (bn ? b : en);
  const labels = bn
    ? [
        "সারসংক্ষেপ",
        "আমার খাতা",
        "আয় ও ব্যয়",
        "আর্থিক অবস্থা",
        "ঋণ ও কিস্তি",
        "সঞ্চয়ের লক্ষ্য",
        "শিক্ষাকেন্দ্র",
        "আর্থিক অনুশীলন",
        "এআই সহকারী",
        "রিপোর্ট",
        "সেটিংস",
        "প্রশাসন",
        "ডেভেলপার ও ওপেন সোর্স",
      ]
    : [
        "Overview",
        "My Khata",
        "Income & Expenses",
        "Financial Condition",
        "Loans & Repayments",
        "Savings Goals",
        "Learning Center",
        "Financial Simulator",
        "AI Assistant",
        "Reports",
        "Settings",
        "Administration",
        "Developer & open source",
      ];
  const word = (v: string) =>
    bn ? words[v] || v : v?.charAt(0).toUpperCase() + v?.slice(1);
  const num = (v: unknown) =>
    bn ? String(v).replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯"[+c]) : String(v);
  const money = (v: unknown) =>
    v == null
      ? t("Insufficient information", "যথেষ্ট তথ্য নেই")
      : privacy
        ? "৳ ••••"
        : (Number(v) < 0 ? "−" : "") +
          "৳" +
          num(
            Math.abs(Number(v)).toLocaleString("en-IN", {
              maximumFractionDigits: 2,
            }),
          );
  const date = (
    v: string,
    opts: Intl.DateTimeFormatOptions = {
      day: "numeric",
      month: "short",
      year: "numeric",
    },
  ) =>
    day(v).toLocaleDateString(bn ? "bn-BD" : "en-GB", {
      ...opts,
      timeZone: "UTC",
    });
  const api: Api = async <T,>(
    path: string,
    body?: unknown,
    method?: string,
  ) => {
    const session = supa ? (await supa.auth.getSession()).data.session : null;
    if (supa && (!session || session.user.id !== owner)) throw Error("401");
    const token = session?.access_token || owner;
    const response = await fetch("/api/" + path, {
      method: method || (body ? "POST" : "GET"),
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    if (!response.ok) throw Error(String(response.status));
    return (await response.json()) as T;
  };
  const seq = useRef(0),
    activeUser = useRef("");
  const refresh = async (p = period, a = anchor || today()) => {
    const id = ++seq.current;
    const data = await api<Data>("state?period=" + p + "&anchor=" + a);
    if (id !== seq.current) return;
    setD(data);
    setAnchor(a);
    setPeriod(p);
    setError(false);
    setOffline(false);
    if (!data.state.profile.consent) open("profile");
    if (!localStorage.lang) setBn(data.state.profile.lang === "bn");
  };
  const fail = (e: unknown) => {
    const msg = (e as Error).message;
    notify(
      msg === "409"
        ? t("Records changed. Reload before editing.", "তথ্য বদলেছে। আবার খুলুন।")
        : msg === "422"
          ? t(
              "Check amounts, dates and linked records.",
              "পরিমাণ, তারিখ ও সংযোগ যাচাই করুন।",
            )
          : t(
              "Could not connect. Please retry.",
              "সংযোগ হয়নি। আবার চেষ্টা করুন।",
            ),
    );
  };
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then((r) => r.active?.postMessage("cache"))
        .catch(() => {});
    setPrivacy(localStorage.privacy === "true");
    setLow(localStorage.low === "true");
    setBn(localStorage.lang === "bn");
    if (supa) {
      const { data } = supa.auth.onAuthStateChange((event, session) => {
        setReady(true);
        const id = session?.user.id || "";
        if (activeUser.current !== id) {
          ++seq.current;
          setD(undefined);
          setDraft(undefined);
          setPlan(undefined);
          setPage(0);
          open("");
          activeUser.current = id;
          setOwner(id);
        }
      });
      return () => data.subscription.unsubscribe();
    }
    localStorage.demoId ||= crypto.randomUUID();
    setOwner(localStorage.demoId);
    setReady(true);
  }, []);
  useEffect(() => {
    document.documentElement.lang = bn ? "bn" : "en";
  }, [bn]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => notify(""), 4200);
    return () => clearTimeout(timer);
  }, [message]);
  useEffect(() => {
    if (!owner) return;
    const sync = async () => {
      if (!navigator.onLine) {
        setOffline(true);
        return;
      }
      try {
        await flush(owner, (entries) => api("sync", { entries }));
      } catch {
        notify(
          t(
            "Pending entries could not sync. Retry from Settings.",
            "অপেক্ষমাণ তথ্য পাঠানো যায়নি। সেটিংস থেকে চেষ্টা করুন।",
          ),
        );
      }
      try {
        await refresh();
      } catch {
        setError(true);
      }
    };
    const lost = () => setOffline(true);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", lost);
    return () => {
      ++seq.current;
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", lost);
    };
  }, [owner]);
  async function save(data: Partial<Household>) {
    if (!d || busy || offline) {
      if (offline)
        notify(t("Changes need a connection.", "পরিবর্তনের জন্য সংযোগ প্রয়োজন।"));
      return false;
    }
    setBusy(true);
    try {
      await api(
        "state",
        { revision: d.revision, state: { ...d.state, ...data } },
        "PUT",
      );
      await refresh();
      return true;
    } catch (e) {
      fail(e);
      return false;
    } finally {
      setBusy(false);
    }
  }
  function go(i: number) {
    setPage(i);
    open("");
    setDrawer(false);
    window.scrollTo(0, 0);
  }
  function add(e?: Partial<Entry>) {
    setDraft({ ...blank(d?.today || today()), ...e });
    open("entry");
  }
  function edit(k: string, v: Row) {
    setPlan(v);
    open(k);
  }
  const lang = () => {
    localStorage.lang = bn ? "en" : "bn";
    setBn(!bn);
  };
  const signout = async (remove = false) => {
    try {
      if (remove) {
        await api("account", undefined, "DELETE");
        await clearDevice(owner);
        localStorage.removeItem("demoId");
      }
      if (supa) {
        const { error } = await supa.auth.signOut({ scope: "local" });
        if (error) throw error;
      }
      location.reload();
    } catch (e) {
      fail(e);
    }
  };
  const toast = message && (
    <div role="status" className="toast">
      {message}
    </div>
  );
  if (ready && !owner && supa)
    return (
      <main className="center">
        <form
          className="panel stack max-w-sm"
          onSubmit={async (e) => {
            e.preventDefault();
            const { error } = await supa.auth.signInWithOtp({
              email: String(new FormData(e.currentTarget).get("email")),
            });
            setLogin(
              error
                ? t("Try again", "আবার চেষ্টা করুন")
                : t(
                    "Check your email for your sign-in link.",
                    "ইমেইলে প্রবেশের লিংক দেখুন।",
                  ),
            );
          }}
        >
          <img src="/icon.svg" width="52" alt="" />
          <h1>অর্থসাথী</h1>
          <label>
            {t("Email", "ইমেইল")}
            <input name="email" type="email" required />
          </label>
          <Button>{t("Send sign-in link", "লিংক পাঠান")}</Button>
          <p>{login}</p>
          <button type="button" onClick={lang}>
            বাংলা / English
          </button>
        </form>
      </main>
    );
  const write = async (rows: Entry[], editing: boolean) => {
    if (busy) return;
    if (offline || !navigator.onLine) {
      if (editing)
        return notify(t("Editing needs a connection", "সম্পাদনায় সংযোগ দরকার"));
      try {
        await enqueue(owner, rows);
        open("");
        notify(
          t(
            "Saved offline. Syncs when online.",
            "অফলাইনে রাখা হয়েছে। সংযোগ হলে পাঠানো হবে।",
          ),
        );
      } catch {
        notify(t("Device storage unavailable", "সংরক্ষণ করা যায়নি"));
      }
      return;
    }
    if (!d) return;
    if (editing) {
      if (
        await save({
          entries: d.state.entries.map((x) =>
            x.id === rows[0].id ? rows[0] : x,
          ),
        })
      )
        open("");
      return;
    }
    setBusy(true);
    try {
      await api("sync", { entries: rows });
      await refresh();
      open("");
      notify(t("Added to My Khata", "খাতায় যোগ হয়েছে"));
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };
  if (!d && !offline)
    return (
      <main className="center">
        <img width="54" src="/icon.svg" alt="অর্থসাথী" />
        {error ? (
          <>
            <p>{t("Unable to load your Khata.", "খাতা খোলা যায়নি।")}</p>
            <Button onClick={() => location.reload()}>
              {t("Retry", "আবার চেষ্টা")}
            </Button>
          </>
        ) : (
          <LoaderCircle className="animate-spin text-emerald-600" />
        )}
      </main>
    );
  const data =
    d ||
    ({
      today: today(),
      state: { entries: [], loans: [], goals: [], profile: {} },
      report: {},
    } as unknown as Data);
  const { state: s, report: r } = data;
  const periodLabel = anchor
    ? period === "monthly"
      ? date(anchor, { month: "long", year: "numeric" })
      : period === "yearly"
        ? anchor.slice(0, 4)
        : period === "weekly"
          ? date(r.start, { day: "numeric", month: "short" }) +
            " – " +
            date(r.end)
          : date(anchor)
    : "";
  const ctx = {
    d: data,
    s,
    r,
    bn,
    t,
    num,
    money,
    word,
    date,
    page,
    go,
    open,
    modal,
    add,
    edit,
    period,
    range: (p: string, a?: string) => {
      refresh(p, a)
        .then(() => open(""))
        .catch(fail);
    },
    anchor,
    periodLabel,
    save,
    api,
    notify,
    busy,
    privacy,
    low,
    setLow: (v: boolean) => {
      localStorage.low = v;
      setLow(v);
    },
    lang,
    offline,
    owner,
    signout,
  };
  const dialogs = (
    <>
      {toast}
      {modal === "entry" && draft && (
        <EntryDialog initial={draft} write={write} />
      )}
    </>
  );
  if (!d)
    return (
      <AppContext.Provider value={ctx}>
        <main className="center">
          <h1>অর্থসাথী</h1>
          <p>
            {t(
              "Offline · entries will sync after reconnection",
              "অফলাইন · সংযোগ হলে তথ্য পাঠানো হবে",
            )}
          </p>
          <Button onClick={() => add()}>
            + {t("Add transaction", "লেনদেন যোগ করুন")}
          </Button>
        </main>
        {dialogs}
      </AppContext.Provider>
    );
  const name = data.demo
    ? t("Rahim Ahmed", "রহিম আহমেদ")
    : t("My account", "আমার হিসাব");
  const nav = (i: number) => {
    const Icon = icons[i];
    return (
      <button
        key={i}
        onClick={() => go(i)}
        aria-current={page === i ? "page" : undefined}
        className={page === i ? "selected" : ""}
      >
        <Icon size={19} />
        {labels[i]}
        {i === 8 && <span className="ai-tag">AI</span>}
      </button>
    );
  };
  return (
    <AppContext.Provider value={ctx}>
      <div
        className={
          "shell " +
          (collapsed ? "collapsed " : "") +
          (drawer ? "drawer " : "") +
          (low ? "low " : "") +
          (privacy ? "private" : "")
        }
      >
        {drawer && (
          <button
            aria-label="Close"
            className="fixed inset-0 z-20 bg-black/30 lg:hidden"
            onClick={() => setDrawer(false)}
          />
        )}
        <aside>
          <button className="brand" onClick={() => go(0)}>
            <img width="40" src="/icon.svg" alt="" />
            অর্থসাথী
          </button>
          <nav>
            <small>{t("Main menu", "মূল মেনু")}</small>
            {[0, 1, 2, 3, 4, 5].map(nav)}
            <small>{t("Learn & tools", "শিক্ষা ও সরঞ্জাম")}</small>
            {[6, 7, 8, 9].map(nav)}
            <hr />
            {nav(10)}
            {data.admin && nav(11)}
            {nav(12)}
          </nav>
          <button className="askcard" onClick={() => go(8)}>
            <span className="font-bold flex gap-1.5 items-center">
              <Sparkles size={16} />
              {t("Ask Sathi", "সাথীকে জিজ্ঞাসা")}
            </span>
            <p>{t("Your personal AI finance guide", "আপনার আর্থিক সহকারী")}</p>
            <span className="chatlink">
              {t("Chat now", "কথা বলুন")} <ArrowRight size={14} />
            </span>
            <img src="/sathi.svg" alt="" />
          </button>
        </aside>
        <div className="main">
          <header>
            <div className="flex items-center gap-4">
              <button
                className="icon"
                aria-label={t("Menu", "মেনু")}
                onClick={() =>
                  innerWidth <= 1023 ? setDrawer(!drawer) : collapse(!collapsed)
                }
              >
                <PanelLeft className="hidden lg:block" size={20} />
                <Menu className="lg:hidden" size={21} />
              </button>
              <span className="header-label">{labels[page]}</span>
              <span className="mobile-logo">
                অর্থসাথী
                {data.demo && (
                  <small className="badge">{t("Demo", "ডেমো")}</small>
                )}
              </span>
            </div>
            <div className="toptools">
              <button
                className="language"
                onClick={lang}
                title="English / বাংলা"
              >
                <Globe2 size={18} />
                {t("English", "বাংলা")}
                <ChevronDown size={14} />
              </button>
              <button
                className="icon"
                title={t("Privacy mode", "গোপনীয়তা")}
                aria-pressed={privacy}
                onClick={() => {
                  localStorage.privacy = !privacy;
                  setPrivacy(!privacy);
                }}
              >
                {privacy ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
              <button
                disabled={privacy}
                className="icon relative"
                title={t("Reminders", "স্মরণিকা")}
                onClick={() => open("alerts")}
              >
                <Bell size={20} />
                {!!(r.dues.length + r.reminders.length) && <i />}
              </button>
              <button className="user" onClick={() => go(10)}>
                <img
                  src={data.demo ? "/avatar.svg" : "/icon.svg"}
                  width="38"
                  alt=""
                />
                <span>
                  {name}
                  <small>
                    {data.demo
                      ? t("Demo account", "ডেমো হিসাব")
                      : t("Personal", "ব্যক্তিগত")}
                  </small>
                </span>
                <ChevronDown size={15} />
              </button>
            </div>
          </header>
          <main>
            {offline && (
              <p className="notice">
                {t(
                  "Offline · new entries will sync when connected",
                  "অফলাইন · সংযোগ হলে নতুন তথ্য পাঠানো হবে",
                )}
              </p>
            )}
            <div className="intro">
              <div>
                <h1>
                  {page === 0 ? (
                    <>
                      {t("Welcome back", "স্বাগতম")}
                      {data.demo ? t(", Rahim!", ", রহিম!") : "!"}
                      <span className="wave">👋</span>
                    </>
                  ) : (
                    labels[page]
                  )}
                </h1>
                {page === 0 && (
                  <p>
                    {t(
                      "Here’s your financial overview for ",
                      "আপনার আর্থিক সারসংক্ষেপ · ",
                    )}
                    {periodLabel}.
                  </p>
                )}
              </div>
              <div className="actions">
                {[0, 1, 2, 9].includes(page) && (
                  <Button variant="outline" onClick={() => open("period")}>
                    <CalendarDays size={17} />
                    {anchor === data.today
                      ? t(
                          "This " +
                            {
                              daily: "day",
                              weekly: "week",
                              monthly: "month",
                              yearly: "year",
                            }[period],
                          word(period),
                        )
                      : periodLabel}
                    <ChevronDown size={15} />
                  </Button>
                )}
                {!privacy && [0, 1, 2, 3, 9].includes(page) && (
                  <Button onClick={() => add()}>
                    <Plus size={19} />
                    {t("Add transaction", "লেনদেন যোগ")}
                  </Button>
                )}
              </div>
            </div>
            {privacy ? (
              <div className="panel stack items-center">
                <EyeOff />
                <h2>{t("Privacy mode is on", "গোপনীয়তা চালু")}</h2>
                <Button
                  onClick={() => {
                    localStorage.privacy = false;
                    setPrivacy(false);
                  }}
                >
                  {t("Show my finances", "হিসাব দেখুন")}
                </Button>
              </div>
            ) : (
              <>
                {page === 0 ? (
                  <Dashboard />
                ) : page === 1 ? (
                  <History />
                ) : page === 2 ? (
                  <Reports />
                ) : page === 3 ? (
                  <Condition />
                ) : page === 4 || page === 5 ? (
                  <Plans key={page} />
                ) : page === 6 ? (
                  <Learn />
                ) : page === 7 ? (
                  <Practice />
                ) : page === 9 ? (
                  <Reports />
                ) : page === 10 ? (
                  <SettingsPage />
                ) : page === 11 && data.admin ? (
                  <Admin />
                ) : page === 12 ? (
                  <Developer />
                ) : null}
                <div hidden={page !== 8}>
                  <Assistant
                    key={String(s.profile.ai) + String(s.profile.share)}
                  />
                </div>
              </>
            )}
          </main>
        </div>
        <div className="bottom">
          {[0, 1, -1, 6, 8].map((i) => {
            const Icon = i === -1 ? Plus : i === 0 ? House : icons[i];
            return (
              <button
                key={i}
                disabled={i === -1 && privacy}
                onClick={() => (i === -1 ? add() : go(i))}
                className={i === -1 ? "big" : page === i ? "active" : ""}
              >
                <Icon size={22} />
                {i === -1
                  ? t("Add", "যোগ")
                  : i === 0
                    ? t("Home", "হোম")
                    : i === 1
                      ? t("Khata", "খাতা")
                      : i === 6
                        ? t("Learn", "শিক্ষা")
                        : t("Sathi", "সাথী")}
              </button>
            );
          })}
        </div>
        {dialogs}
        {modal === "profile" && <ProfileDialog />}
        {modal === "period" && <PeriodDialog />}
        {modal === "alerts" && <Alerts />}
        {["loan", "goal"].includes(modal) && (
          <PlanDialog key={modal} initial={plan} />
        )}{" "}
        {modal === "compare" && <Compare />}
      </div>
    </AppContext.Provider>
  );
}
