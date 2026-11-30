import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Bell, BellRing, Send, Users, Info, Tag, Clock, AlertTriangle, CheckCircle2, Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";

const IN_APP_TYPES = [
  { value: "promotion", label: "Promo / Announcement", icon: Tag, color: "text-amber-400" },
  { value: "info", label: "General Info", icon: Info, color: "text-sky-400" },
  { value: "success", label: "Good News", icon: CheckCircle2, color: "text-green-400" },
  { value: "warning", label: "Warning", icon: AlertTriangle, color: "text-amber-400" },
  { value: "urgent", label: "Urgent", icon: AlertTriangle, color: "text-red-400" },
] as const;

const PUSH_AUDIENCES = [
  { value: "all", label: "All push subscribers" },
  { value: "ticket_holders", label: "Ticket holders only" },
] as const;

export default function AdminBroadcast() {
  const { user } = useAuth();
  const [, navigate] = useLocation();

  if (user?.role !== "admin") {
    navigate("/");
    return null;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="container max-w-3xl py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Link href="/admin" className="p-2 rounded-lg text-white/40 hover:text-white hover:bg-white/5 transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-primary" />
              Broadcast Notifications
            </h1>
            <p className="text-sm text-white/40 mt-0.5">Send in-app and push notifications to your users</p>
          </div>
        </div>

        {/* In-App Broadcast */}
        <InAppBroadcastCard />

        {/* Push Broadcast */}
        <PushBroadcastCard />
      </div>
    </div>
  );
}

function InAppBroadcastCard() {
  const utils = trpc.useUtils();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [type, setType] = useState<"info" | "success" | "warning" | "urgent" | "promotion">("info");
  const [url, setUrl] = useState("");

  const broadcast = trpc.admin.broadcastInApp.useMutation({
    onSuccess: (data) => {
      toast.success(`In-app notification sent to ${data.sentTo} user${data.sentTo !== 1 ? "s" : ""}`);
      setTitle("");
      setBody("");
      setUrl("");
      utils.notifications.unreadCount.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    broadcast.mutate({ title: title.trim(), body: body.trim(), type, url: url.trim() || undefined });
  };

  const selectedType = IN_APP_TYPES.find((t) => t.value === type)!;
  const Icon = selectedType.icon;

  return (
    <Card className="bg-white/5 border-white/10">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Bell className="w-4 h-4 text-primary" />
          In-App Notification
        </CardTitle>
        <CardDescription className="text-white/40">
          Appears in the notification bell for all registered users
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type selector */}
          <div className="space-y-1.5">
            <Label className="text-white/60 text-xs">Notification Type</Label>
            <div className="grid grid-cols-2 gap-2">
              {IN_APP_TYPES.map((t) => {
                const TIcon = t.icon;
                return (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setType(t.value)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-medium transition-all ${
                      type === t.value
                        ? "border-primary/50 bg-primary/10 text-white"
                        : "border-white/10 bg-white/5 text-white/50 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    <TIcon className={`w-3.5 h-3.5 ${t.color}`} />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="inapp-title" className="text-white/60 text-xs">Title *</Label>
            <Input
              id="inapp-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. New event this weekend!"
              maxLength={150}
              className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
              required
            />
            <p className="text-[10px] text-white/25 text-right">{title.length}/150</p>
          </div>

          {/* Body */}
          <div className="space-y-1.5">
            <Label htmlFor="inapp-body" className="text-white/60 text-xs">Message *</Label>
            <Textarea
              id="inapp-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write the notification message..."
              maxLength={500}
              rows={3}
              className="bg-white/5 border-white/10 text-white placeholder:text-white/30 resize-none"
              required
            />
            <p className="text-[10px] text-white/25 text-right">{body.length}/500</p>
          </div>

          {/* URL (optional) */}
          <div className="space-y-1.5">
            <Label htmlFor="inapp-url" className="text-white/60 text-xs">Link URL (optional)</Label>
            <Input
              id="inapp-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="/events/my-event-slug"
              className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
            />
          </div>

          {/* Preview */}
          {(title || body) && (
            <div className="rounded-xl border border-white/10 bg-[#111827] p-3 space-y-1">
              <p className="text-[10px] text-white/30 uppercase tracking-wide mb-2">Preview</p>
              <div className="flex gap-2.5">
                <div className={`w-7 h-7 rounded-full ${
                  type === "promotion" ? "bg-amber-400/10" :
                  type === "success" ? "bg-green-400/10" :
                  type === "warning" || type === "urgent" ? "bg-red-400/10" : "bg-sky-400/10"
                } flex items-center justify-center shrink-0`}>
                  <Icon className={`w-3 h-3 ${selectedType.color}`} />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{title || "Notification title"}</p>
                  <p className="text-xs text-white/40 mt-0.5">{body || "Notification message..."}</p>
                </div>
              </div>
            </div>
          )}

          <Button
            type="submit"
            disabled={broadcast.isPending || !title.trim() || !body.trim()}
            className="w-full bg-primary hover:opacity-90 text-primary-foreground font-semibold"
          >
            {broadcast.isPending ? (
              <span className="flex items-center gap-2"><span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" /> Sending...</span>
            ) : (
              <span className="flex items-center gap-2"><Send className="w-3.5 h-3.5" /> Send to All Users</span>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function PushBroadcastCard() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("");
  const [audience, setAudience] = useState<"all" | "ticket_holders">("all");

  const { data: pushStats } = trpc.admin.getPushStats.useQuery({});
  const subCount = pushStats?.subscriberCount;

  const broadcast = trpc.admin.broadcastPush.useMutation({
    onSuccess: (data) => {
      toast.success(`Push sent: ${data.sent} delivered, ${data.failed} failed`);
      setTitle("");
      setBody("");
      setUrl("");
    },
    onError: (err) => toast.error(err.message),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    broadcast.mutate({
      title: title.trim(),
      body: body.trim(),
      url: url.trim() || undefined,
      audience,
    });
  };

  return (
    <Card className="bg-white/5 border-white/10">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <BellRing className="w-4 h-4 text-amber-400" />
          Browser Push Notification
        </CardTitle>
        <CardDescription className="text-white/40 flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5" />
          {subCount !== undefined ? `${subCount} active push subscriber${subCount !== 1 ? "s" : ""}` : "Loading subscriber count..."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Audience */}
          <div className="space-y-1.5">
            <Label className="text-white/60 text-xs">Audience</Label>
            <div className="flex gap-2">
              {PUSH_AUDIENCES.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  onClick={() => setAudience(a.value)}
                  className={`flex-1 px-3 py-2 rounded-xl border text-sm font-medium transition-all ${
                    audience === a.value
                      ? "border-amber-400/50 bg-amber-400/10 text-white"
                      : "border-white/10 bg-white/5 text-white/50 hover:text-white hover:bg-white/10"
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="push-title" className="text-white/60 text-xs">Title *</Label>
            <Input
              id="push-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. 🎵 New event just dropped!"
              maxLength={100}
              className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
              required
            />
          </div>

          {/* Body */}
          <div className="space-y-1.5">
            <Label htmlFor="push-body" className="text-white/60 text-xs">Message *</Label>
            <Textarea
              id="push-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Short message shown in the browser notification..."
              maxLength={300}
              rows={2}
              className="bg-white/5 border-white/10 text-white placeholder:text-white/30 resize-none"
              required
            />
          </div>

          {/* URL */}
          <div className="space-y-1.5">
            <Label htmlFor="push-url" className="text-white/60 text-xs">Click URL (optional)</Label>
            <Input
              id="push-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="/events/my-event-slug"
              className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
            />
          </div>

          <Button
            type="submit"
            disabled={broadcast.isPending || !title.trim() || !body.trim()}
            className="w-full bg-amber-500 hover:opacity-90 text-black font-semibold"
          >
            {broadcast.isPending ? (
              <span className="flex items-center gap-2"><span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" /> Sending...</span>
            ) : (
              <span className="flex items-center gap-2"><BellRing className="w-3.5 h-3.5" /> Send Push Notification</span>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
