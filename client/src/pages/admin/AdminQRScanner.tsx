import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import {
  CheckCircle2, XCircle, AlertCircle, Camera, CameraOff,
  Loader2, Search, ChevronLeft, Users, ScanLine, RefreshCw,
  Wifi, WifiOff, Clock, Ticket, User
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────
type ScanStatus = "idle" | "scanning" | "success" | "already_checked_in" | "not_found" | "error";

interface ScanRecord {
  id: string;
  qrCode: string;
  status: ScanStatus;
  attendeeName?: string | null;
  tierName?: string;
  eventTitle?: string;
  orderReference?: string;
  timestamp: Date;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function vibrate(pattern: number | number[]) {
  if (typeof navigator !== "undefined" && navigator.vibrate) {
    navigator.vibrate(pattern);
  }
}

function playBeep(type: "success" | "error" | "warning") {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = type === "success" ? 880 : type === "warning" ? 660 : 220;
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.3);
  } catch {
    // Audio not available — silent fallback
  }
}

// ─── Result Overlay ───────────────────────────────────────────────────────────
function ScanResultOverlay({
  status,
  record,
  onDismiss,
}: {
  status: ScanStatus;
  record?: ScanRecord;
  onDismiss: () => void;
}) {
  useEffect(() => {
    if (status === "idle" || status === "scanning") return;
    const t = setTimeout(onDismiss, 3500);
    return () => clearTimeout(t);
  }, [status, onDismiss]);

  if (status === "idle" || status === "scanning") return null;

  const config = {
    success: {
      bg: "bg-emerald-500/95",
      icon: <CheckCircle2 className="w-16 h-16 text-white" />,
      title: "✓ Checked In",
      subtitle: "Welcome!",
    },
    already_checked_in: {
      bg: "bg-amber-500/95",
      icon: <AlertCircle className="w-16 h-16 text-white" />,
      title: "Already Checked In",
      subtitle: "This ticket was already scanned",
    },
    not_found: {
      bg: "bg-red-600/95",
      icon: <XCircle className="w-16 h-16 text-white" />,
      title: "Ticket Not Found",
      subtitle: "QR code not recognised",
    },
    error: {
      bg: "bg-red-600/95",
      icon: <XCircle className="w-16 h-16 text-white" />,
      title: "Scan Error",
      subtitle: "Please try again",
    },
  }[status] ?? {
    bg: "bg-gray-800/95",
    icon: <AlertCircle className="w-16 h-16 text-white" />,
    title: "Unknown",
    subtitle: "",
  };

  return (
    <div
      className={`absolute inset-0 z-30 flex flex-col items-center justify-center rounded-xl ${config.bg} transition-all duration-300`}
      onClick={onDismiss}
    >
      <div className="flex flex-col items-center gap-4 p-8 text-center">
        {config.icon}
        <div>
          <p className="text-2xl font-bold text-white">{config.title}</p>
          {record?.attendeeName && (
            <p className="text-xl text-white/90 mt-1 font-semibold">{record.attendeeName}</p>
          )}
          {record?.tierName && (
            <p className="text-base text-white/75 mt-1">{record.tierName}</p>
          )}
          {record?.eventTitle && (
            <p className="text-sm text-white/60 mt-1">{record.eventTitle}</p>
          )}
          {!record?.attendeeName && (
            <p className="text-base text-white/75 mt-1">{config.subtitle}</p>
          )}
        </div>
        <p className="text-xs text-white/50 mt-2">Tap to dismiss</p>
      </div>
    </div>
  );
}

// ─── Scan History Row ─────────────────────────────────────────────────────────
function ScanHistoryRow({ record }: { record: ScanRecord }) {
  const statusConfig = {
    success: { color: "text-emerald-400", bg: "bg-emerald-500/10", label: "Checked In" },
    already_checked_in: { color: "text-amber-400", bg: "bg-amber-500/10", label: "Duplicate" },
    not_found: { color: "text-red-400", bg: "bg-red-500/10", label: "Not Found" },
    error: { color: "text-red-400", bg: "bg-red-500/10", label: "Error" },
    idle: { color: "text-gray-400", bg: "bg-gray-500/10", label: "—" },
    scanning: { color: "text-blue-400", bg: "bg-blue-500/10", label: "Scanning" },
  }[record.status] ?? { color: "text-gray-400", bg: "bg-gray-500/10", label: "—" };

  return (
    <div className={`flex items-center gap-3 p-3 rounded-lg ${statusConfig.bg} border border-white/5`}>
      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
        record.status === "success" ? "bg-emerald-400" :
        record.status === "already_checked_in" ? "bg-amber-400" : "bg-red-400"
      }`} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white truncate">
          {record.attendeeName ?? record.qrCode.slice(0, 20) + "…"}
        </p>
        <p className="text-xs text-[#A0A0AD] truncate">
          {record.tierName ?? "—"} · {record.timestamp.toLocaleTimeString()}
        </p>
      </div>
      <span className={`text-xs font-semibold ${statusConfig.color} flex-shrink-0`}>
        {statusConfig.label}
      </span>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function AdminQRScanner() {
  const { user, loading: authLoading } = useAuth();

  // State
  const [selectedEventId, setSelectedEventId] = useState<number | undefined>();
  const [scanStatus, setScanStatus] = useState<ScanStatus>("idle");
  const [currentRecord, setCurrentRecord] = useState<ScanRecord | undefined>();
  const [history, setHistory] = useState<ScanRecord[]>([]);
  const [manualInput, setManualInput] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(false);

  // Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const readerRef = useRef<any>(null);
  const processingRef = useRef(false);

  // tRPC
  const checkInMutation = trpc.admin.checkIn.useMutation();
  const { data: events } = trpc.admin.getEventsForScanner.useQuery();
  const { data: stats, refetch: refetchStats } = trpc.admin.getCheckInStats.useQuery(
    { eventId: selectedEventId },
    { refetchInterval: 10000 }
  );

  // Auth guard
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#00E5FF]" />
      </div>
    );
  }
  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center text-white">
        <div className="text-center">
          <p className="text-lg mb-4">Admin access required</p>
          <a href={getLoginUrl()} className="text-[#00E5FF] underline">Sign in</a>
        </div>
      </div>
    );
  }

  // ─── Process QR Code ────────────────────────────────────────────────────────
  const processQrCode = useCallback(async (qrCode: string) => {
    if (processingRef.current || cooldown) return;
    if (qrCode === lastScanned) return; // debounce same code
    processingRef.current = true;
    setIsProcessing(true);
    setScanStatus("scanning");
    setLastScanned(qrCode);

    try {
      const result = await checkInMutation.mutateAsync({ qrCode, eventId: selectedEventId });
      const record: ScanRecord = {
        id: `${Date.now()}`,
        qrCode,
        status: result.status as ScanStatus,
        attendeeName: result.attendee?.name,
        tierName: result.attendee?.tierName,
        eventTitle: result.attendee?.eventTitle,
        orderReference: result.attendee?.orderReference,
        timestamp: new Date(),
      };

      setScanStatus(result.status as ScanStatus);
      setCurrentRecord(record);
      setHistory(prev => [record, ...prev].slice(0, 20));
      refetchStats();

      if (result.status === "success") {
        playBeep("success");
        vibrate([100, 50, 100]);
      } else if (result.status === "already_checked_in") {
        playBeep("warning");
        vibrate([300]);
      } else {
        playBeep("error");
        vibrate([500]);
      }

      // Cooldown to prevent rapid re-scans
      setCooldown(true);
      setTimeout(() => {
        setCooldown(false);
        setLastScanned(null);
      }, 2000);
    } catch (err: any) {
      const record: ScanRecord = {
        id: `${Date.now()}`,
        qrCode,
        status: "error",
        timestamp: new Date(),
      };
      setScanStatus("error");
      setCurrentRecord(record);
      setHistory(prev => [record, ...prev].slice(0, 20));
      playBeep("error");
      vibrate([500]);
    } finally {
      setIsProcessing(false);
      processingRef.current = false;
    }
  }, [checkInMutation, cooldown, lastScanned, refetchStats]);

  // ─── Camera Management ──────────────────────────────────────────────────────
  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);

      // Dynamically import ZXing to avoid SSR issues
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      const reader = new BrowserQRCodeReader();
      readerRef.current = reader;

      // Continuous scanning loop
      const scan = async () => {
        if (!videoRef.current || !streamRef.current) return;
        try {
          const result = await reader.decodeOnceFromVideoElement(videoRef.current);
          if (result?.getText()) {
            await processQrCode(result.getText());
          }
        } catch {
          // No QR found in this frame — continue
        }
        // Schedule next scan
        if (streamRef.current) {
          setTimeout(scan, 500);
        }
      };
      scan();
    } catch (err: any) {
      if (err.name === "NotAllowedError") {
        setCameraError("Camera permission denied. Please allow camera access in your browser settings.");
      } else if (err.name === "NotFoundError") {
        setCameraError("No camera found on this device.");
      } else {
        setCameraError(`Camera error: ${err.message}`);
      }
      setCameraActive(false);
    }
  }, [processQrCode]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    readerRef.current = null;
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => { stopCamera(); };
  }, [stopCamera]);

  // ─── Manual Check-In ────────────────────────────────────────────────────────
  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = manualInput.trim();
    if (!code) return;
    setManualInput("");
    await processQrCode(code);
  };

  const dismissOverlay = useCallback(() => {
    setScanStatus("idle");
    setCurrentRecord(undefined);
  }, []);

  // ─── Stats ──────────────────────────────────────────────────────────────────
  const checkedIn = stats?.checkedIn ?? 0;
  const total = stats?.total ?? 0;
  const pct = total > 0 ? Math.round((checkedIn / total) * 100) : 0;

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#0B0B0F] text-white">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-[#0B0B0F]/95 backdrop-blur border-b border-white/10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <Link href="/admin">
            <Button variant="ghost" size="icon" className="text-[#A0A0AD] hover:text-white">
              <ChevronLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-lg font-bold">QR Check-In Scanner</h1>
            <p className="text-xs text-[#A0A0AD]">Scan attendee tickets at the door</p>
          </div>
          <div className="flex items-center gap-1.5">
            {cameraActive ? (
              <span className="flex items-center gap-1 text-xs text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                LIVE
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs text-[#A0A0AD]">
                <CameraOff className="w-3 h-3" />
                OFF
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-4 space-y-4">

        {/* Event Selector */}
        <div className="bg-[#14141C] rounded-xl p-4 border border-white/10">
          <label className="text-xs text-[#A0A0AD] uppercase tracking-wider mb-2 block">
            Scanning for Event
          </label>
          <Select
            value={selectedEventId?.toString() ?? "all"}
            onValueChange={v => setSelectedEventId(v === "all" ? undefined : Number(v))}
          >
            <SelectTrigger className="bg-[#0B0B0F] border-white/10 text-white">
              <SelectValue placeholder="All events" />
            </SelectTrigger>
            <SelectContent className="bg-[#14141C] border-white/10">
              <SelectItem value="all" className="text-white">All Events</SelectItem>
              {events?.map(e => (
                <SelectItem key={e.id} value={e.id.toString()} className="text-white">
                  {e.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-[#14141C] rounded-xl p-3 border border-white/10 text-center">
            <p className="text-2xl font-bold text-[#00E5FF]">{checkedIn}</p>
            <p className="text-xs text-[#A0A0AD] mt-0.5">Checked In</p>
          </div>
          <div className="bg-[#14141C] rounded-xl p-3 border border-white/10 text-center">
            <p className="text-2xl font-bold text-white">{total}</p>
            <p className="text-xs text-[#A0A0AD] mt-0.5">Total Tickets</p>
          </div>
          <div className="bg-[#14141C] rounded-xl p-3 border border-white/10 text-center">
            <p className="text-2xl font-bold text-[#F5C542]">{pct}%</p>
            <p className="text-xs text-[#A0A0AD] mt-0.5">Attendance</p>
          </div>
        </div>

        {/* Attendance Progress Bar */}
        {total > 0 && (
          <div className="bg-[#14141C] rounded-xl p-4 border border-white/10">
            <div className="flex justify-between text-xs text-[#A0A0AD] mb-2">
              <span>Attendance Progress</span>
              <span>{checkedIn} / {total}</span>
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#00E5FF] to-[#F5C542] rounded-full transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}

        {/* Camera Viewfinder */}
        <div className="bg-[#14141C] rounded-xl border border-white/10 overflow-hidden">
          <div className="relative aspect-square bg-black">
            {/* Video element */}
            <video
              ref={videoRef}
              className="absolute inset-0 w-full h-full object-cover"
              playsInline
              muted
            />

            {/* Scan frame overlay */}
            {cameraActive && !isProcessing && scanStatus === "idle" && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="relative w-56 h-56">
                  {/* Corner brackets */}
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-[#00E5FF] rounded-tl-lg" />
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-[#00E5FF] rounded-tr-lg" />
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-[#00E5FF] rounded-bl-lg" />
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-[#00E5FF] rounded-br-lg" />
                  {/* Scan line animation */}
                  <div className="absolute left-2 right-2 h-0.5 bg-[#00E5FF]/70 animate-bounce" style={{ top: "50%" }} />
                </div>
              </div>
            )}

            {/* Processing spinner */}
            {isProcessing && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-20">
                <Loader2 className="w-12 h-12 animate-spin text-[#00E5FF]" />
              </div>
            )}

            {/* Result overlay */}
            <ScanResultOverlay
              status={scanStatus}
              record={currentRecord}
              onDismiss={dismissOverlay}
            />

            {/* Camera off state */}
            {!cameraActive && !cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#0B0B0F]">
                <div className="w-20 h-20 rounded-full bg-[#14141C] border border-white/10 flex items-center justify-center">
                  <Camera className="w-10 h-10 text-[#A0A0AD]" />
                </div>
                <p className="text-[#A0A0AD] text-sm">Camera is off</p>
                <Button
                  onClick={startCamera}
                  className="bg-[#00E5FF] text-black hover:bg-[#00E5FF]/90 font-semibold"
                >
                  <Camera className="w-4 h-4 mr-2" />
                  Start Camera
                </Button>
              </div>
            )}

            {/* Camera error state */}
            {cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#0B0B0F] p-6">
                <CameraOff className="w-12 h-12 text-red-400" />
                <p className="text-red-400 text-sm text-center">{cameraError}</p>
                <Button
                  onClick={startCamera}
                  variant="outline"
                  className="border-white/20 text-white"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Retry
                </Button>
              </div>
            )}
          </div>

          {/* Camera controls */}
          <div className="p-3 flex gap-2">
            {cameraActive ? (
              <Button
                onClick={stopCamera}
                variant="outline"
                className="flex-1 border-white/20 text-white hover:bg-white/5"
              >
                <CameraOff className="w-4 h-4 mr-2" />
                Stop Camera
              </Button>
            ) : (
              <Button
                onClick={startCamera}
                className="flex-1 bg-[#00E5FF] text-black hover:bg-[#00E5FF]/90 font-semibold"
              >
                <Camera className="w-4 h-4 mr-2" />
                Start Camera
              </Button>
            )}
            <Button
              onClick={() => { setScanStatus("idle"); setCurrentRecord(undefined); }}
              variant="outline"
              size="icon"
              className="border-white/20 text-white hover:bg-white/5"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Manual Input */}
        <div className="bg-[#14141C] rounded-xl p-4 border border-white/10">
          <p className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <Search className="w-4 h-4 text-[#A0A0AD]" />
            Manual Check-In
          </p>
          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <Input
              value={manualInput}
              onChange={e => setManualInput(e.target.value)}
              placeholder="Enter QR code or order reference…"
              className="flex-1 bg-[#0B0B0F] border-white/10 text-white placeholder:text-[#A0A0AD]"
            />
            <Button
              type="submit"
              disabled={!manualInput.trim() || isProcessing}
              className="bg-[#00E5FF] text-black hover:bg-[#00E5FF]/90 font-semibold"
            >
              {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : "Check In"}
            </Button>
          </form>
          <p className="text-xs text-[#A0A0AD] mt-2">
            Accepts QR codes (e.g. <code className="text-[#00E5FF]">QR-XXXXXXXXXXXXXXXX</code>) or order references (e.g. <code className="text-[#00E5FF]">OE-XXXXXXXX</code>)
          </p>
        </div>

        {/* Recent Scans */}
        {history.length > 0 && (
          <div className="bg-[#14141C] rounded-xl p-4 border border-white/10">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#A0A0AD]" />
                Recent Scans
              </p>
              <Badge variant="outline" className="border-white/20 text-[#A0A0AD] text-xs">
                {history.length}
              </Badge>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {history.map(record => (
                <ScanHistoryRow key={record.id} record={record} />
              ))}
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="bg-[#14141C]/50 rounded-xl p-4 border border-white/5">
          <p className="text-xs font-semibold text-[#A0A0AD] uppercase tracking-wider mb-3">How to use</p>
          <div className="space-y-2 text-xs text-[#A0A0AD]">
            <p className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-[#00E5FF]/20 text-[#00E5FF] flex items-center justify-center flex-shrink-0 font-bold">1</span>
              Select the event you are scanning for from the dropdown above.
            </p>
            <p className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-[#00E5FF]/20 text-[#00E5FF] flex items-center justify-center flex-shrink-0 font-bold">2</span>
              Tap <strong className="text-white">Start Camera</strong> and point it at the attendee's QR code ticket.
            </p>
            <p className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-[#00E5FF]/20 text-[#00E5FF] flex items-center justify-center flex-shrink-0 font-bold">3</span>
              <strong className="text-emerald-400">Green</strong> = valid check-in · <strong className="text-amber-400">Yellow</strong> = already scanned · <strong className="text-red-400">Red</strong> = invalid.
            </p>
            <p className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-[#00E5FF]/20 text-[#00E5FF] flex items-center justify-center flex-shrink-0 font-bold">4</span>
              Use the manual input below if the camera cannot read the QR code.
            </p>
          </div>
        </div>

        {/* Admin nav links */}
        <div className="flex gap-2 pb-4">
          <Link href="/admin" className="flex-1">
            <Button variant="outline" className="w-full border-white/20 text-white hover:bg-white/5 text-sm">
              ← Admin Dashboard
            </Button>
          </Link>
          <Link href="/admin/attendees" className="flex-1">
            <Button variant="outline" className="w-full border-white/20 text-white hover:bg-white/5 text-sm">
              <Users className="w-4 h-4 mr-1" />
              Attendees List
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
