import type { Metadata } from "next";
import { MediaClient } from "./media-client";

export const metadata: Metadata = { title: "Media" };

export default function MediaPage() {
  return <MediaClient />;
}
