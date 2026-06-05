import { redirect } from "next/navigation";
import { OWNER_USERNAME } from "@/lib/constants";

export default function Home() {
  redirect(`/${OWNER_USERNAME}`);
}
