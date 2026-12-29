import { siteConfig } from "@/lib/site-config";

export function BrandLogo({ className }: { className?: string }) {
  const { src, width, height } = siteConfig.logo;
  return <img src={src} alt={siteConfig.legalName} width={width} height={height} className={className} />;
}
