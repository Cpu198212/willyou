import { createFileRoute } from "@tanstack/react-router";
import { Invite } from "@/components/invite";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <Invite />;
}
