import { useState } from "react";
import { Building2, ChevronLeft, ChevronRight, Mail, Phone, Users } from "lucide-react";
import Navigation from "../../components/Navigation";
import Footer from "../../components/Footer";
import { trpc } from "../../lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";

const PAGE_SIZE = 20;

const STATUS_STYLES: Record<string, string> = {
  new: "bg-blue-500/15 text-blue-400",
  contacted: "bg-yellow-500/15 text-yellow-400",
  onboarded: "bg-green-500/15 text-green-400",
  declined: "bg-red-500/15 text-red-400",
};

const EVENT_TYPE_LABELS: Record<string, string> = {
  nightlife: "Nightlife",
  concerts: "Concerts",
  family: "Family",
  corporate: "Corporate",
  sports: "Sports",
  cultural: "Cultural",
  other: "Other",
};

export default function AdminOrganizerEnquiries() {
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [page, setPage] = useState(0);

  if (!isAuthenticated || user?.role !== "admin") {
    navigate("/");
    return null;
  }

  const { data, isLoading, refetch } = trpc.organizers.getEnquiries.useQuery({
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  });

  const updateStatus = trpc.organizers.updateStatus.useMutation({
    onSuccess: () => refetch(),
  });

  const enquiries = data?.enquiries ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="pt-24 pb-16 px-4">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-white mb-1">Organizer Enquiries</h1>
            <p className="text-white/50 text-sm">
              {total} total enquiry{total !== 1 ? "ies" : "y"}
            </p>
          </div>

          {/* Table */}
          <div className="rounded-2xl border border-white/10 bg-white/3 overflow-hidden">
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : enquiries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-white/40">
                <Users className="w-10 h-10 mb-3 opacity-40" />
                <p className="text-sm">No organizer enquiries yet.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-white/5">
                        {["Name", "Email", "Phone", "Company", "Event Type", "Attendees", "Message", "Status", "Date"].map((h) => (
                          <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {enquiries.map((enq) => (
                        <tr key={enq.id} className="border-b border-white/5 hover:bg-white/2 transition-colors">
                          <td className="px-5 py-3 text-white font-semibold text-sm whitespace-nowrap">{enq.name}</td>
                          <td className="px-5 py-3 text-sm">
                            <a href={`mailto:${enq.email}`} className="flex items-center gap-1.5 text-primary hover:underline">
                              <Mail className="w-3.5 h-3.5 shrink-0" />
                              {enq.email}
                            </a>
                          </td>
                          <td className="px-5 py-3 text-white/60 text-sm whitespace-nowrap">
                            {enq.phone ? (
                              <a href={`tel:${enq.phone}`} className="flex items-center gap-1.5 hover:text-white transition-colors">
                                <Phone className="w-3.5 h-3.5 shrink-0 text-white/30" />
                                {enq.phone}
                              </a>
                            ) : <span className="text-white/25">—</span>}
                          </td>
                          <td className="px-5 py-3 text-white/60 text-sm">
                            {enq.company ? (
                              <span className="flex items-center gap-1.5">
                                <Building2 className="w-3.5 h-3.5 shrink-0 text-white/30" />
                                {enq.company}
                              </span>
                            ) : <span className="text-white/25">—</span>}
                          </td>
                          <td className="px-5 py-3">
                            <span className="text-xs font-semibold px-2 py-1 rounded-full bg-primary/10 text-primary whitespace-nowrap">
                              {EVENT_TYPE_LABELS[enq.eventType] ?? enq.eventType}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-white/60 text-sm whitespace-nowrap">
                            {enq.expectedAttendees ?? <span className="text-white/25">—</span>}
                          </td>
                          <td className="px-5 py-3 text-white/50 text-sm max-w-xs">
                            {enq.message ? (
                              <span className="truncate block max-w-[200px]">{enq.message}</span>
                            ) : <span className="text-white/25">—</span>}
                          </td>
                          <td className="px-5 py-3">
                            <select
                              value={enq.status}
                              onChange={(e) => updateStatus.mutate({ id: enq.id, status: e.target.value as any })}
                              className={`text-xs font-semibold px-2 py-1 rounded-full border-0 cursor-pointer outline-none ${STATUS_STYLES[enq.status] ?? "bg-white/10 text-white/60"}`}
                            >
                              <option value="new">New</option>
                              <option value="contacted">Contacted</option>
                              <option value="onboarded">Onboarded</option>
                              <option value="declined">Declined</option>
                            </select>
                          </td>
                          <td className="px-5 py-3 text-white/40 text-sm whitespace-nowrap">
                            {new Date(enq.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {totalPages > 1 && (
                  <div className="flex items-center justify-between px-5 py-4 border-t border-white/5">
                    <p className="text-white/40 text-sm">
                      Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPage((p) => Math.max(0, p - 1))}
                        disabled={page === 0}
                        className="p-1.5 rounded-lg border border-white/10 text-white/50 hover:text-white hover:border-white/25 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-white/50 text-sm px-2">{page + 1} / {totalPages}</span>
                      <button
                        onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                        disabled={page >= totalPages - 1}
                        className="p-1.5 rounded-lg border border-white/10 text-white/50 hover:text-white hover:border-white/25 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
