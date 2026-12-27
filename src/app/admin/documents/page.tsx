import { redirect } from "next/navigation";
import { AdminChrome } from "@/components/admin";
import { Documents } from "@/components/documents";
import { currentAdmin } from "@/lib/auth";
import "../../documents.css";
export default async function Studio() {
  const actor = await currentAdmin();
  if (!actor) redirect("/admin/login");
  return (
    <AdminChrome role={actor.role}>
      <Documents />
    </AdminChrome>
  );
}
