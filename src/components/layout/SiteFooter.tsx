import { AppLink } from "@/components/common/AppLink";
import { BrandLogo } from "@/components/common/BrandLogo";
import { siteConfig } from "@/lib/site-config";
import { publicMenu } from "@/lib/site-data";

const links = [
  ...publicMenu.map(({ href, title }) => ({ href, label: title })),
  { href: "/host", label: "Host a competition" },
  { href: "/about", label: "About" },
  { href: "/faqs", label: "FAQs" },
  { href: "/contact", label: "Contact" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
];

/** Names only for now. Turn them into links once the account addresses are known. */
const socialAccounts = ["X", "Facebook", "Instagram"];

export function SiteFooter() {
  return (
    <footer className="bg-navy pb-[calc(4.5rem+env(safe-area-inset-bottom))] text-navy-foreground lg:pb-0">
      <div className="container-page py-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex rounded-xl bg-card px-3 py-2">
              <BrandLogo className="h-8 w-auto" />
            </span>
            <p className="mt-3 text-sm text-navy-muted">{siteConfig.tagline}</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 text-sm text-navy-muted">
            {links.map((link) => (
              <AppLink key={link.href} href={link.href} className="inline-flex min-h-11 items-center hover:text-navy-foreground">
                {link.label}
              </AppLink>
            ))}
          </nav>
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-5 text-sm text-navy-muted">
          {socialAccounts.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
        <p className="mt-6 border-t border-navy-foreground/10 pt-4 text-sm text-navy-muted">
          © {siteConfig.legalName}. Photos from{" "}
          <a href="https://www.freepik.com" className="underline" rel="noreferrer">
            Freepik
          </a>
          , illustrations by{" "}
          <a href="https://storyset.com/" className="underline" rel="noreferrer">
            Storyset
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
