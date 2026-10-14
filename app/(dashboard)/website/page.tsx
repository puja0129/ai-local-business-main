import type { Metadata } from "next";
import { WebsiteGeneratorClient } from "../website-generator/website-generator-client";

export const metadata: Metadata = {
  title: "Local Website",
  description: "Generate and manage high-converting local business website with SEO meta tags.",
};

export default function WebsitePage() {
  return <WebsiteGeneratorClient />;
}
