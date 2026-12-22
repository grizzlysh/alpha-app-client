import type { JSX } from "react";
import { Link } from "react-router-dom";
import { FileQuestion, PowerOff, ShieldOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useLanguage } from "@/hooks/useLanguage";
import { useLandingPath } from "@/configs/navigation";

interface StatusPageProps {
  /** service-off: the page belongs to a patient service this pharmacy doesn't offer (PATIENT_CARE_MODE). */
  kind: "forbidden" | "not-found" | "service-off";
}

/** In-layout page for routes the user can't open (no permission) or that don't exist. */
export default function StatusPage({ kind }: StatusPageProps): JSX.Element {
  const { t } = useLanguage();
  const home = useLandingPath();
  const { Icon, title, desc } = {
    forbidden: { Icon: ShieldOff, title: t.forbiddenTitle, desc: t.forbiddenDesc },
    "not-found": { Icon: FileQuestion, title: t.notFoundTitle, desc: t.notFoundDesc },
    "service-off": { Icon: PowerOff, title: t.patientCareOffTitle, desc: t.patientCareOffDesc },
  }[kind];

  return (
    <div className="flex h-full min-h-[50vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
        <Icon className="h-7 w-7 text-muted-foreground" aria-hidden />
      </div>
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <p className="max-w-sm text-sm text-muted-foreground">{desc}</p>
      <Button asChild variant="outline" className="mt-2 rounded-xl">
        <Link to={home}>{t.backToHome}</Link>
      </Button>
    </div>
  );
}
