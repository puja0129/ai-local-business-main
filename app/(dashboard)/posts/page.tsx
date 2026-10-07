import type { Metadata } from "next";
import { PostsClient } from "./posts-client";

export const metadata: Metadata = { title: "Posts" };

export default function PostsPage() {
  return <PostsClient />;
}
