import { Suspense } from "react";
import PoolClient from "./PoolClient";

async function Inner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PoolClient id={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="muted" style={{ padding: 20 }}>Loading…</p>}>
      <Inner params={params} />
    </Suspense>
  );
}
