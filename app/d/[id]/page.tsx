import { Suspense } from "react";
import DuelClient from "./DuelClient";

async function Inner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DuelClient id={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="muted" style={{ padding: 20 }}>Loading…</p>}>
      <Inner params={params} />
    </Suspense>
  );
}
