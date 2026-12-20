import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";

async function AdminIndexRedirect() {
  await connection();
  return redirect("/admin/products");
}

export default function AdminIndexPage() {
  return (
    <Suspense
      fallback={<div aria-hidden="true" className="h-24 animate-pulse rounded-2xl bg-ivory-100" />}
    >
      <AdminIndexRedirect />
    </Suspense>
  );
}
