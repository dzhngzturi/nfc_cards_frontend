import { Fragment, type ReactNode } from "react";
import { supportedSections, type PublicSiteSection } from "../features/publicSite/sections";
import PublicSiteStatus from "./PublicSiteStatus";

export default function PublicSiteSections({ sections, renderers }: {
  sections: readonly PublicSiteSection[];
  renderers: Readonly<Record<string, () => ReactNode>>;
}) {
  const visible = supportedSections(sections, renderers);
  if (!visible.length) return <PublicSiteStatus />;
  return visible.map(section => (
    <Fragment key={section.key}>{renderers[section.key]()}</Fragment>
  ));
}
