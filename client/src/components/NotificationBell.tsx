import { useState, useCallback } from "react";
import { Bell, BellRing, Check, CheckCheck, Info, Tag, Clock, AlertTriangle, ExternalLink, X } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { useLanguage } from "../contexts/LanguageContext";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";

type NotifType = "info" | "success" | "warning" | "urgent" | "promotion";

const TYPE_META: Record<NotifType, { icon: React.ElementType; color: string; bg: string }> = {
  info: { icon: Info, color: "text-sky-400", bg: "bg-sky-400/10" },
  success: { icon: Check, color: "text-green-400", bg: "bg-green-400/10" },
  warning: { icon: AlertTriangle, color: "text-amber-400", bg: "bg-amber-400/10" },
  urgent: { icon: AlertTriangle, color: "text-red-400", bg: "bg-red-400/10" },
  promotion: { icon: Tag, color: "text-amber-400", bg: "bg-amber-400/10" },
};

function timeAgo(date: Date | string | number): string {
  const ms = Date.now() - new Date(date).getTime();
  const s = Math.floor(ms / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

export default function NotificationBell() {
  const { isAuthenticated } = useAuth();
  const { isRTL } = useLanguage();
  const [open, setOpen] = useState(false);
  const utils = trpc.useUtils();

  // Poll unread count every 60 s
  const { data: countData } = trpc.notifications.unreadCount.useQuery(undefined, {
    enabled: isAuthenticated,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
  const unread = countData?.count ?? 0;

  const { data: notifData, isLoading } = trpc.notifications.getAll.useQuery(undefined, {
    enabled: isAuthenticated && open,
  });
  const items = notifData?.items ?? [];

  const markRead = trpc.notifications.markRead.useMutation({
    onSuccess: () => {
      utils.notifications.unreadCount.invalidate();
      utils.notifications.getAll.invalidate();
    },
  });

  const markAllRead = trpc.notifications.markAllRead.useMutation({
    onSuccess: () => {
      utils.notifications.unreadCount.invalidate();
      utils.notifications.getAll.invalidate();
    },
  });

  const handleOpen = useCallback((v: boolean) => {
    setOpen(v);
  }, []);

  if (!isAuthenticated) return null;

  return (
    <Popover open={open} onOpenChange={handleOpen}>
      <PopoverTrigger asChild>
        <button
          aria-label={`Notifications${unread > 0 ? ` (${unread} unread)` : ""}`}
          className="relative p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/5 transition-colors"
        >
          <AnimatePresence mode="wait">
            {unread > 0 ? (
              <motion.span
                key="ring"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
              >
                <BellRing className="w-4 h-4 text-primary" />
              </motion.span>
            ) : (
              <motion.span
                key="bell"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
              >
                <Bell className="w-4 h-4" />
              </motion.span>
            )}
          </AnimatePresence>
          {unread > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center leading-none"
            >
              {unread > 99 ? "99+" : unread}
            </motion.span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        align={isRTL ? "start" : "end"}
        sideOffset={8}
        className="w-80 p-0 bg-[#111827] border border-white/10 shadow-2xl rounded-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold text-white">Notifications</span>
            {unread > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-primary/20 text-primary text-[10px] font-bold">
                {unread} new
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {unread > 0 && (
              <button
                onClick={() => markAllRead.mutate()}
                disabled={markAllRead.isPending}
                className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/5 transition-colors"
                title="Mark all as read"
              >
                <CheckCheck className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/5 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Notification list */}
        <ScrollArea className="max-h-[380px]">
          {isLoading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3 animate-pulse">
                  <div className="w-8 h-8 rounded-full bg-white/10 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-white/10 rounded w-3/4" />
                    <div className="h-2.5 bg-white/10 rounded w-full" />
                    <div className="h-2 bg-white/10 rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <Bell className="w-8 h-8 text-white/20 mb-3" />
              <p className="text-sm text-white/40">No notifications yet</p>
              <p className="text-xs text-white/25 mt-1">We'll notify you about events and updates</p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              <AnimatePresence initial={false}>
                {items.map((item) => {
                  const meta = TYPE_META[(item.type as NotifType) ?? "info"] ?? TYPE_META.info;
                  const Icon = meta.icon;
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className={`flex gap-3 px-4 py-3 transition-colors hover:bg-white/5 ${!item.isRead ? "bg-primary/5" : ""}`}
                    >
                      {/* Icon */}
                      <div className={`w-8 h-8 rounded-full ${meta.bg} flex items-center justify-center shrink-0 mt-0.5`}>
                        <Icon className={`w-3.5 h-3.5 ${meta.color}`} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className={`text-sm font-medium leading-snug ${item.isRead ? "text-white/60" : "text-white"}`}>
                            {item.title}
                          </p>
                          {!item.isRead && (
                            <button
                              onClick={() => markRead.mutate({ id: item.id })}
                              className="shrink-0 p-1 rounded text-white/30 hover:text-primary hover:bg-primary/10 transition-colors"
                              title="Mark as read"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        {item.message && (
                          <p className="text-xs text-white/40 mt-0.5 line-clamp-2">{item.message}</p>
                        )}
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className="text-[10px] text-white/25">{timeAgo(item.createdAt)}</span>
                          {item.linkUrl && (
                            <Link
                              href={item.linkUrl}
                              onClick={() => { markRead.mutate({ id: item.id }); setOpen(false); }}
                              className="flex items-center gap-0.5 text-[10px] text-primary hover:underline"
                            >
                              View <ExternalLink className="w-2.5 h-2.5" />
                            </Link>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </ScrollArea>

        {/* Footer */}
        {items.length > 0 && (
          <div className="px-4 py-2.5 border-t border-white/10 flex justify-center">
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-white/40 hover:text-white h-7"
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending || unread === 0}
            >
              <CheckCheck className="w-3 h-3 mr-1" />
              Mark all read
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
