import { ExternalLink, Github, HeartHandshake, Star } from "lucide-react";
import { Panel, useApp } from "./context";
import { Button } from "./ui/button";

const repository = "https://github.com/mrbruce778/orthosathi";

export function Developer() {
  const { t } = useApp();
  return (
    <div className="stack">
      <Panel
        title={t("Developer & open source", "ডেভেলপার ও ওপেন সোর্স")}
        action={<Github className="text-emerald-700" />}
      >
        <div className="stack">
          <span className="badge">{t("Public GitHub project", "সবার জন্য উন্মুক্ত GitHub প্রকল্প")}</span>
          <p>
            {t(
              "OrthoSathi is an open-source project for personal finance and learning. Its source code is public on GitHub.",
              "অর্থসাথী ব্যক্তিগত অর্থব্যবস্থা ও শেখার একটি ওপেন-সোর্স প্রকল্প। এর সোর্স কোড GitHub-এ সবার জন্য উন্মুক্ত।",
            )}
          </p>
          <p>
            {t(
              "Feel free to explore the code, contribute improvements, report issues or suggest ideas. If the project is useful to you, consider giving it a star.",
              "কোড দেখুন, উন্নতিতে অবদান রাখুন, সমস্যা জানান বা নতুন ধারণা দিন। প্রকল্পটি কাজে লাগলে GitHub-এ একটি স্টার দিতে পারেন।",
            )}
          </p>
          <div className="actions flex-wrap">
            <Button asChild>
              <a href={repository} target="_blank" rel="noreferrer">
                <Github size={18} />
                {t("View the GitHub repository", "GitHub রিপোজিটরি দেখুন")}
                <ExternalLink size={15} />
              </a>
            </Button>
            <Button variant="outline" asChild>
              <a href={`${repository}/issues`} target="_blank" rel="noreferrer">
                <HeartHandshake size={17} />
                {t("Contribute or suggest an issue", "অবদান রাখুন বা সমস্যা জানান")}
                <ExternalLink size={15} />
              </a>
            </Button>
            <a className="link" href={repository} target="_blank" rel="noreferrer">
              <Star size={16} />
              {t("Give OrthoSathi a star", "অর্থসাথীকে একটি স্টার দিন")}
              <ExternalLink size={14} />
            </a>
          </div>
        </div>
      </Panel>
    </div>
  );
}
