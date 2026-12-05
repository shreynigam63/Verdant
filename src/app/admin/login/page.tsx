import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth/admin";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <main className="flex min-h-[100svh] items-center justify-center px-5">
      <LoginForm />
    </main>
  );
}
