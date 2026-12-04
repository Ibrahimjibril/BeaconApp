import BottomNav from "@/components/BottomNav";
export default function Page() {
  return (
    <div className="shell"><main className="wrap section">
      <h2>Explore</h2>
      <div className="empty"><div className="ico">🔎</div><p className="muted">Public predictions will appear here.</p></div>
    </main><BottomNav active="Explore" /></div>
  );
}
