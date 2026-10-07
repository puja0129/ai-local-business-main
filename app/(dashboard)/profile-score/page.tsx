import type { Metadata } from "next";
import { ProfileScoreClient } from "./profile-score-client";

export const metadata: Metadata = { title: "Profile Score" };

export default function ProfileScorePage() {
  return <ProfileScoreClient />;
}
