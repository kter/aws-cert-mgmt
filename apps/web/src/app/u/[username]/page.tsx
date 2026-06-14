import { Dashboard } from "@/components/Dashboard";

// Arbitrary usernames can't be enumerated at build time. We generate one
// placeholder page (the fixture profile); every other `/u/<username>` is served
// the SPA shell via the CloudFront 404 -> /index.html fallback. The Dashboard
// reads the real username from window.location at runtime regardless.
export function generateStaticParams() {
  return [{ username: "tomohiko-takahashi" }];
}

export const dynamicParams = false;

export default function UserPage() {
  return <Dashboard />;
}
