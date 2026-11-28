import Link from "next/link";
import { Info } from "lucide-react";

export default function PageHero({ title, description, section = "Law At Ease", showDisclaimer = true }: {
  title: string;
  description: string;
  section?: string;
  showDisclaimer?: boolean;
}) {
  return <section className="subhero"><div className="subhero-inner">
    <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>{section}</span></div>
    <h1>{title}</h1><p>{description}</p>
    {showDisclaimer && <div className="legal-info"><Info size={15} /> General information only. Consult a qualified professional about your specific situation.</div>}
  </div></section>;
}
