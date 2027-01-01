from typing import Annotated

from pydantic import Field

from .models import Model

# Title | concept | example | exercise | scenario | correct | distractor
ROWS = """Money basics|Income brings money in. An expense pays for something you use.|A tailor in Gazipur earns from stitching and pays for thread.|List what came in and went out yesterday.|Which is the tailor’s income?|Stitching payment|Thread purchase
টাকার প্রাথমিক ধারণা|আয় হলো পাওয়া টাকা। কোনো কিছু কিনলে খরচ হয়।|গাজীপুরের এক দর্জি সেলাই করে আয় করেন, সুতা কেনেন।|গতকালের আয় ও খরচ লিখুন।|দর্জির আয় কোনটি?|সেলাইয়ের মজুরি|সুতা কেনা
Household budgeting|Reserve food, housing and care before optional spending.|A family in Khulna plans rice and rent before a festival trip.|Put your essential bills in date order.|Rent is due before payday. What belongs in the plan first?|Rent|A day trip
পরিবারের বাজেট|অন্য খরচের আগে খাবার, বাসা ও চিকিৎসার টাকা রাখুন।|খুলনার এক পরিবার বেড়ানোর আগে চাল ও ভাড়ার হিসাব করে।|তারিখ অনুযায়ী জরুরি বিল সাজান।|বেতনের আগে ভাড়া বাকি। আগে কী রাখবেন?|ভাড়া|বেড়ানোর খরচ
Daily Khata|A dated record helps you see where cash went.|A Dhaka commuter records bus fares and snacks each evening.|Check one day of entries against cash and receipts.|You forgot the exact fare. What can you do?|Check the ticket or mark it unknown|Write zero
দৈনিক হিসাবের খাতা|তারিখ দিয়ে লিখলে কোথায় টাকা গেল বোঝা যায়।|ঢাকায় একজন যাত্রী প্রতি রাতে বাসভাড়া ও নাশতার খরচ লেখেন।|এক দিনের টাকা ও রসিদ মিলিয়ে দেখুন।|ভাড়া মনে নেই। কী করবেন?|টিকিট দেখব বা অজানা রাখব|শূন্য লিখব
Saving with irregular income|Use a quiet week to test a plan. Keep room to adjust savings.|A rickshaw driver earns less on rainy days in Sylhet.|Compare a busy week with a slow one.|How could rain change your plan?|Review essentials before saving|Assume normal earnings
অনিয়মিত আয়ে সঞ্চয়|কম আয়ের সপ্তাহেও পরিকল্পনা চলে কি না দেখুন। সঞ্চয় বদলাতে পারেন।|সিলেটে বৃষ্টির দিনে এক রিকশাচালকের আয় কমে।|ভালো ও খারাপ সপ্তাহের তুলনা করুন।|বৃষ্টির দিনে কী করবেন?|সঞ্চয়ের আগে প্রয়োজন দেখব|স্বাভাবিক আয় ধরে নেব
Emergency savings|Emergency money needs to be available when something unexpected happens.|A family in Rangpur needs same-day transport to a clinic.|Identify money you can access today without borrowing.|Which can help with an urgent fare?|Accessible savings|Next season’s harvest
জরুরি তহবিল|হঠাৎ প্রয়োজন হলে জরুরি টাকা যেন পাওয়া যায়।|রংপুরের এক পরিবারকে আজই ক্লিনিকে যেতে হবে।|ঋণ ছাড়া আজই কত পাবেন দেখুন।|জরুরি ভাড়ায় কোনটি কাজে আসবে?|হাতে পাওয়া সঞ্চয়|আগামী মৌসুমের ফসল
Understanding loans|Compare cash received with all payments and separate fees. Count each fee once.|A Rajshahi grower receives less than the signed amount after deductions.|Mark deducted and separately paid fees on your agreement.|Which figure shows usable funds?|Amount received|Total repayment
ঋণ বুঝি|পাওয়া টাকা, মোট কিস্তি ও আলাদা ফি মিলিয়ে দেখুন। একই ফি একবার গুনুন।|রাজশাহীর এক চাষি ফি কাটার পর কম টাকা পান।|চুক্তিতে কাটা ও আলাদা ফি চিহ্নিত করুন।|কোন টাকা ব্যবহার করা যায়?|হাতে পাওয়া টাকা|মোট পরিশোধ
Interest and service charges|Interest is a borrowing cost. A service charge may be a fee or a financing cost. Check its basis.|A flat calculation uses the original principal. A reducing calculation uses the principal still owed.|Ask for the rate period, calculation basis and written schedule.|Which basis changes as principal falls?|Reducing balance|Flat rate
সুদ ও সার্ভিস চার্জ|সুদ ঋণের খরচ। সার্ভিস চার্জ ফি বা ঋণের খরচ হতে পারে। হিসাবের নিয়ম দেখুন।|ফ্ল্যাট পদ্ধতিতে মূল ঋণ, ক্রমহ্রাসে বাকি আসলের ওপর হিসাব হয়।|হারের মেয়াদ, পদ্ধতি ও লিখিত সূচি চান।|আসল কমলে কোন পদ্ধতির ভিত্তি বদলায়?|ক্রমহ্রাস|ফ্ল্যাট
Responsible borrowing|Check each due date against cash after essential costs.|A shopkeeper owes an installment before customers pay.|Draw a calendar with payment and income dates.|Which can reveal a timing gap?|Daily cash calendar|Yearly sales alone
দায়িত্বশীল ঋণ|কিস্তির তারিখে জরুরি খরচের পর কত থাকে দেখুন।|দোকানির বাকি আদায়ের আগেই কিস্তি পড়েছে।|ক্যালেন্ডারে আয় ও কিস্তির দিন লিখুন।|সময়ের ঘাটতি কীসে বোঝা যায়?|দৈনিক টাকার হিসাব|শুধু বার্ষিক বিক্রি
Microfinance in practice|Microfinance includes credit, savings, insurance and payments for people underserved by formal banks. Microcredit is only its loan part. Match products to goals: savings for emergencies and education, insurance for covered risks, payments for transfers, and credit for a productive need when repayment fits.|A farmer earns after harvest. Savings can cover household costs; a carefully sized seasonal loan may buy inputs. Before borrowing, add all installments and fees, ask the total repayment and verify the provider. Never borrow just to repay another loan.|As a peer mentor, ask permission and listen first. Keep notes anonymous, never handle another person's money or ask for a PIN or OTP, and refer complex cases. Which option can help an emergency without adding a repayment?|A family needs money ready for an unexpected clinic trip. What fits best?|Accessible microsavings|A new loan to repay an old one
মাইক্রোফাইন্যান্সের ব্যবহার|মাইক্রোফাইন্যান্সে ঋণ, সঞ্চয়, বীমা ও টাকা পাঠানোর সেবা থাকে। মাইক্রোক্রেডিট হলো এর ঋণ অংশ। লক্ষ্য অনুযায়ী সেবা বাছুন: জরুরি খরচ ও শিক্ষার জন্য সঞ্চয়, বীমায় আচ্ছাদিত ঝুঁকির জন্য বীমা, নিরাপদ লেনদেনের জন্য পেমেন্ট এবং সামর্থ্য অনুযায়ী উৎপাদনশীল কাজে ঋণ।|একজন কৃষকের আয় ফসল কাটার পর আসে। সঞ্চয় দিয়ে সংসারের খরচ চলে; পরিমিত মৌসুমি ঋণে কৃষি উপকরণ কেনা যেতে পারে। ঋণের আগে সব কিস্তি ও ফি যোগ করুন, মোট পরিশোধ জেনে নিন এবং সেবাদাতার অনুমোদন যাচাই করুন। পুরোনো ঋণ শোধে নতুন ঋণ নেবেন না।|মেন্টর হিসেবে আগে অনুমতি নিয়ে শুনুন। পরিচয় গোপন রেখে নোট করুন; কারও টাকা ধরবেন না, PIN বা OTP চাইবেন না, জটিল বিষয়ে উপযুক্ত সহায়তায় পাঠান। জরুরি চিকিৎসার খরচ মেটাতে কোনটি সাহায্য করে এবং নতুন কিস্তি তৈরি করে না?|হঠাৎ চিকিৎসার যাতায়াত খরচের জন্য একটি পরিবারের সহজে পাওয়া টাকা দরকার। কোনটি ভালো?|হাতে রাখা সঞ্চয়|পুরোনো ঋণ শোধে নতুন ঋণ
Mobile money|Check the recipient, amount and fee before confirming a transfer.|A worker in Dhaka checks the number when sending money home.|Practice finding the recipient field on a blank form.|A digit looks wrong. What comes first?|Stop and verify|Send anyway
মোবাইল আর্থিক সেবা|টাকা পাঠানোর আগে প্রাপক, পরিমাণ ও ফি দেখুন।|ঢাকায় একজন কর্মী বাড়িতে টাকা পাঠানোর আগে নম্বর মিলিয়ে নেন।|ফাঁকা ফর্মে প্রাপকের ঘর খুঁজুন।|একটি অঙ্ক ভুল মনে হচ্ছে। কী করবেন?|থেমে যাচাই করব|পাঠিয়ে দেব
Spotting scams|Keep secret codes private. Verify unexpected calls independently.|A caller claims a prize and asks for a verification code.|Find the official support channel in your provider’s app.|A caller asks for your PIN. What is safer?|Hang up and verify independently|Read the code aloud
প্রতারণা চিনুন|গোপন কোড কাউকে বলবেন না। অচেনা ফোন নিজে যাচাই করুন।|পুরস্কারের কথা বলে ফোনে কোড চাইছে।|সেবাদাতার অ্যাপে সহায়তার ঠিকানা দেখুন।|কেউ পিন চাইলে কী করবেন?|ফোন রেখে নিজে যাচাই করব|কোড বলে দেব
Setting goals|Divide the amount still needed across planned saving dates.|A parent in Barishal sets a target for school books.|Try a later date and compare the contribution.|The plan would use grocery money. What can change?|Target or date|Skip food
আর্থিক লক্ষ্য|বাকি টাকা সঞ্চয়ের দিনগুলোয় ভাগ করুন।|বরিশালে এক অভিভাবক বই কেনার লক্ষ্য রাখেন।|তারিখ পিছিয়ে কত লাগে দেখুন।|বাজারের টাকায় টান পড়ছে। কী বদলাবেন?|লক্ষ্য বা তারিখ|খাবার বাদ দেব
Small business cash flow|Sales and money collected can differ. Separate shop cash and household cash.|A tea stall pays for milk today and collects credit sales on Friday.|Record a credit sale and its collection date separately.|Which can pay for milk today?|Cash on hand|Uncollected sales
ছোট ব্যবসার নগদ প্রবাহ|বিক্রি আর আদায় আলাদা। দোকান ও ঘরের টাকা আলাদা রাখুন।|চায়ের দোকানে দুধের দাম আজ দিতে হয়, বাকি আদায় শুক্রবার।|বাকি বিক্রি ও আদায়ের তারিখ আলাদা লিখুন।|আজ দুধ কিনবেন কী দিয়ে?|হাতের টাকা|বাকি বিক্রি
Family planning|Plan for less frequent costs as well as daily bills.|A family in Cumilla expects school fees after Eid.|Mark the next large expense on a shared calendar.|Which cost is easy to miss in a daily budget?|Annual school fees|Daily bus fare
পারিবারিক আর্থিক পরিকল্পনা|রোজের খরচের সঙ্গে মাঝে মাঝে আসা খরচ রাখুন।|কুমিল্লার এক পরিবার ঈদের পর স্কুলের ফি দেবে।|পরের বড় খরচ ক্যালেন্ডারে লিখুন।|দৈনিক বাজেটে কোনটি বাদ পড়তে পারে?|বার্ষিক স্কুল ফি|রোজের বাসভাড়া
Consumer rights and safety|Keep agreements and receipts. Use verified complaint channels to question an unfamiliar charge.|A saver in Chattogram spots an unexpected deduction.|Write down the date and amount. Keep secret codes out of complaints.|What helps explain a disputed charge?|A receipt and statement|A public post with account details
গ্রাহক অধিকার ও নিরাপত্তা|চুক্তি ও রসিদ রাখুন। অচেনা চার্জ নিয়ে যাচাই করা মাধ্যমে অভিযোগ করুন।|চট্টগ্রামে একজন সঞ্চয়কারী অচেনা খরচ দেখলেন।|তারিখ ও পরিমাণ লিখুন। গোপন কোড দেবেন না।|অচেনা চার্জ যাচাইয়ে কী লাগে?|রসিদ ও হিসাবের বিবরণ|প্রকাশ্যে হিসাবের তথ্য""".splitlines()

SOURCES = [
    (
        "CFPB · Your Money, Your Goals",
        "https://www.consumerfinance.gov/consumer-tools/educator-tools/your-money-your-goals/toolkit/",
    ),
    ("bKash · Safety", "https://www.bkash.com/en/page/security-tips"),
    (
        "IFEC · Flat interest",
        "https://www.ifec.org.hk/web/en/moneyessentials/debts-and-borrowing/take-new-loan/Monthly-flat-rate.page",
    ),
]
Line = Annotated[str, Field(min_length=1, max_length=500)]


class Course(Model):
    en: list[Line] = Field(min_length=7, max_length=7)
    bn: list[Line] = Field(min_length=7, max_length=7)
    source: int = Field(ge=0, le=2)
    approved: bool = True


class Library(Model):
    courses: list[Course] = Field(min_length=15, max_length=15)
    sources: list[bool] = Field(min_length=3, max_length=3)
    ai: bool = True
    personal: bool = True


def defaults():
    return Library(
        courses=[
            Course(
                en=ROWS[i * 2].split("|"),
                bn=ROWS[i * 2 + 1].split("|"),
                source=1 if i in (9, 10) else 2 if i == 6 else 0,
            )
            for i in range(15)
        ],
        sources=[True] * 3,
    )


def recommend(s, r):
    result = {i: "quiz" for i in s.retry}
    if s.profile.knowledge == "incorrect":
        result[10] = "quiz"
    if s.profile.frequency in ("irregular", "seasonal", "daily"):
        result[3] = "frequency"
    if not s.profile.complete or not s.entries:
        result[2] = "records"
    if s.goals or s.profile.goal:
        result[11] = "goal"
    if s.loans:
        result[8] = "schedule"
    if any(d["after"] is not None and d["after"] < 0 for d in r["dues"][:3]):
        result[7] = "timing"
    if r["metrics"]["flow"] is not None and r["metrics"]["flow"] < 0:
        result[1] = "flow"
    return result
