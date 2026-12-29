import { createContext, useContext } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { Data, Entry, Household, Row } from "@/lib/data";
export type Translate = (en: string, bn: string) => string;
export type Api = <T = unknown>(
  path: string,
  body?: unknown,
  method?: string,
) => Promise<T>;
export interface Context {
  d: Data;
  s: Household;
  r: Data["report"];
  bn: boolean;
  t: Translate;
  word: (v: string) => string;
  num: (v: unknown) => string;
  money: (v: unknown) => string;
  date: (v: string, opts?: Intl.DateTimeFormatOptions) => string;
  page: number;
  go: (p: number) => void;
  modal: string;
  open: (m: string) => void;
  add: (row?: Partial<Entry>) => void;
  edit: (k: string, row: Row) => void;
  period: string;
  range: (p: string, a?: string) => void;
  anchor: string;
  periodLabel: string;
  save: (data: Partial<Household>) => Promise<boolean>;
  api: Api;
  notify: (msg: string) => void;
  busy: boolean;
  privacy: boolean;
  low: boolean;
  setLow: (v: boolean) => void;
  lang: () => void;
  offline: boolean;
  owner: string;
  signout: (remove?: boolean) => Promise<void>;
}
export const AppContext = createContext<Context>(null!);
export const useApp = () => useContext(AppContext);
export function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: React.ReactNode;
  close: () => void;
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-[2px]" />
        <Dialog.Content aria-describedby={undefined} className="dialog">
          <div className="flex justify-between items-center mb-5">
            <Dialog.Title className="text-xl font-bold">{title}</Dialog.Title>
            <Dialog.Close aria-label="Close" className="icon">
              <X size={20} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function Options({ values }: { values: string[] }) {
  const { word } = useApp();
  return values.map((v) => (
    <option key={v} value={v}>
      {word(v)}
    </option>
  ));
}
export function Panel({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={"panel " + className}>
      <div className="section-head">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
export function Empty() {
  const { t } = useApp();
  return (
    <p className="py-8 text-center">
      {t("No records for this view", "এই সময়ের কোনো তথ্য নেই")}
    </p>
  );
}
