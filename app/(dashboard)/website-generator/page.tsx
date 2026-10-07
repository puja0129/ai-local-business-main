import type { Metadata } from "next";
import { WebsiteGeneratorClient } from "./website-generator-client";

export const metadata: Metadata = { title: "Website Generator" };

export default function WebsiteGeneratorPage() {
  return <WebsiteGeneratorClient />;
}
