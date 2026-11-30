import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Calendar, ChevronRight, Loader2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Link } from "wouter";

export default function AdminDateShift() {
  const [days, setDays] = useState(30);
  const [statusFilter, setStatusFilter] = useState<"all" | "upcoming" | "past">("all");
  const [confirmed, setConfirmed] = useState(false);
  const [executing, setExecuting] = useState(false);

  const { data: preview, isLoading: previewLoading } = trpc.admin.previewBulkShift.useQuery(
    { days, statusFilter },
    { enabled: days >= 1 }
  );

  const utils = trpc.useUtils();
  const executeMutation = trpc.admin.executeBulkShift.useMutation({
    onSuccess: (result) => {
      toast.success(`✅ Shifted ${result.updated} event${result.updated !== 1 ? "s" : ""} forward by ${days} day${days !== 1 ? "s" : ""}.`);
      utils.admin.previewBulkShift.invalidate();
      utils.events.upcoming.invalidate();
      utils.events.tonight.invalidate();
      utils.events.weekend.invalidate();
      setConfirmed(false);
      setExecuting(false);
    },
    onError: (err) => {
      toast.error(`Failed: ${err.message}`);
      setExecuting(false);
    },
  });

  const handleExecute = () => {
    if (!confirmed) return;
    setExecuting(true);
    executeMutation.mutate({ days, statusFilter, confirm: true });
  };

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-white">
      {/* Header */}
      <div className="border-b border-white/10 px-6 py-4 flex items-center gap-3">
        <Link href="/admin" className="text-white/50 hover:text-white transition-colors text-sm">Admin</Link>
        <ChevronRight className="w-4 h-4 text-white/30" />
        <span className="text-sm font-medium">Bulk Date Shift</span>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-10 space-y-8">
        <div>
          <h1 className="text-2xl font-black text-white mb-1">Bulk Date Shift</h1>
          <p className="text-white/50 text-sm">
            Advance all event dates forward by a fixed number of days. Useful after demos or staging resets.
          </p>
        </div>

        {/* Controls */}
        <div className="bg-[#14141C] rounded-2xl p-6 border border-white/5 space-y-5">
          <div>
            <label className="block text-xs font-bold text-white/60 uppercase tracking-widest mb-2">
              Days to shift forward
            </label>
            <div className="flex items-center gap-3 flex-wrap">
              <input
                type="number"
                min={1}
                max={365}
                value={days}
                onChange={(e) => { setDays(Math.max(1, Math.min(365, Number(e.target.value)))); setConfirmed(false); }}
                className="w-24 bg-[#0e0e1a] border border-white/10 rounded-lg px-3 py-2 text-white text-center text-lg font-bold focus:outline-none focus:border-primary/50"
              />
              <span className="text-white/40 text-sm">days (1–365)</span>
            </div>
            {/* Quick presets */}
            <div className="flex gap-2 mt-3">
              {[7, 14, 30, 90].map((preset) => (
                <button
                  key={preset}
                  onClick={() => { setDays(preset); setConfirmed(false); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                    days === preset
                      ? "bg-primary/20 text-primary border-primary/40"
                      : "bg-white/5 text-white/40 border-white/10 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  +{preset}d
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-white/60 uppercase tracking-widest mb-2">
              Which events?
            </label>
            <div className="flex gap-2">
              {(["all", "upcoming", "past"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => { setStatusFilter(f); setConfirmed(false); }}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                    statusFilter === f
                      ? "bg-primary/20 text-primary border-primary/40"
                      : "bg-white/5 text-white/50 border-white/10 hover:bg-white/10"
                  }`}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Preview */}
        <div className="bg-[#14141C] rounded-2xl p-6 border border-white/5">
          <h2 className="text-sm font-bold text-white/60 uppercase tracking-widest mb-4">Preview</h2>
          {previewLoading ? (
            <div className="flex items-center gap-2 text-white/40 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              Calculating…
            </div>
          ) : preview ? (
            <>
              <p className="text-white text-sm mb-4">
                <span className="text-primary font-bold text-lg">{preview.count}</span>{" "}
                event{preview.count !== 1 ? "s" : ""} will be shifted forward by{" "}
                <span className="text-primary font-bold">{days}</span> day{days !== 1 ? "s" : ""}.
              </p>
              <div className="space-y-2">
                {preview.preview.map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between text-xs text-white/60 bg-white/5 rounded-lg px-3 py-2">
                    <span className="font-medium text-white/80 truncate max-w-[200px]">{ev.title}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-white/40">{new Date(ev.currentDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                      <ChevronRight className="w-3 h-3 text-white/30" />
                      <span className="text-primary font-semibold">{new Date(ev.newDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                    </div>
                  </div>
                ))}
                {preview.count > 10 && (
                  <p className="text-white/30 text-xs text-center pt-1">…and {preview.count - 10} more</p>
                )}
              </div>
            </>
          ) : null}
        </div>

        {/* Confirm + Execute */}
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <TriangleAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-amber-200/80 text-sm">
              This operation is <strong>irreversible</strong>. All matching event dates and end-dates will be shifted forward. Ticket and order data will not be affected.
            </p>
          </div>
          <label className="flex items-center gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="w-4 h-4 accent-amber-400"
            />
            <span className="text-amber-200/80 text-sm font-medium">
              I understand this will shift {preview?.count ?? "…"} event{(preview?.count ?? 0) !== 1 ? "s" : ""} forward by {days} day{days !== 1 ? "s" : ""}.
            </span>
          </label>
          <button
            onClick={handleExecute}
            disabled={!confirmed || executing || !preview?.count}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 text-black font-bold text-sm hover:bg-amber-400 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {executing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calendar className="w-4 h-4" />}
            {executing ? "Shifting dates…" : `Shift ${preview?.count ?? ""} Events Forward`}
          </button>
        </div>
      </div>
    </div>
  );
}
