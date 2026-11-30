import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { getLoginUrl } from "@/const";
import { Building2, ChevronLeft, ChevronRight, Mail, MessageSquare, Tag, Users } from "lucide-react";
import { Link } from "wouter";
import Navigation from "../../components/Navigation";
import { useLanguage } from "../../contexts/LanguageContext";

const INTEREST_LABELS: Record<string, string> = {
  general: "General Enquiry",
  partnership: "Strategic Partnership",
  fintech: "Fintech & Innovation",
  other: "Other",
};

const STATUS_STYLES: Record<string, string> = {
  new: "bg-blue-500/10 text-blue-400",
  reviewed: "bg-yellow-500/10 text-yellow-400",
  replied: "bg-green-500/10 text-green-400",
};

const PAGE_SIZE = 20;

export default function AdminInvestorEnquiries() {
  const { user, isAuthenticated, loading } = useAuth();
  const { isRTL } = useLanguage();
  const [page, setPage] = useState(0);

  const { data, isLoading } = trpc.investors.getEnquiries.useQuery(
    { limit: PAGE_SIZE, offset: page * PAGE_SIZE },
    { enabled: user?.role === "admin" }
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <div className="text-center">
          <p className="text-white/50 mb-4">Please sign in to access the admin area</p>
          <a href={getLoginUrl()} className="text-primary hover:underline">Sign In</a>
        </div>
      </div>
    );
  }

  if (user?.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <div className="text-center">
          <p className="text-white/50 mb-4">Access denied. Admin privileges required.</p>
          <Link href="/" className="text-primary hover:underline">Back to Home</Link>
        </div>
      </div>
    );
  }

  const enquiries = data?.enquiries ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Navigation />
      <div className="container pt-20 pb-16">
        <div className="mt-6">
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <Link href="/admin" className="flex items-center gap-1.5 text-white/40 hover:text-white text-sm transition-colors">
              <ChevronLeft className="w-4 h-4" />
              Admin
            </Link>
            <span className="text-white/20">/</span>
            <div className="flex items-center gap-2">
              <Tag className="w-5 h-5 text-green-400" />
              <h1 className="text-2xl font-black text-white">Investor Enquiries</h1>
            </div>
            {total > 0 && (
              <span className="ml-auto px-3 py-1 rounded-full bg-green-500/10 text-green-400 text-sm font-semibold">
                {total} total
              </span>
            )}
          </div>

          {/* Table */}
          <div className="bg-[#14141C] rounded-2xl border border-white/5 overflow-hidden">
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
              </div>
            ) : enquiries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Users className="w-12 h-12 text-white/10 mb-4" />
                <p className="text-white/40 text-sm">No investor enquiries yet.</p>
                <p className="text-white/25 text-xs mt-1">Submissions from /investors will appear here.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-white/5">
                        {["Name", "Email", "Organisation", "Interest", "Message", "Status", "Date"].map((h) => (
                          <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {enquiries.map((enq) => (
                        <tr key={enq.id} className="border-b border-white/5 hover:bg-white/2 transition-colors">
                          <td className="px-5 py-3 text-white font-semibold text-sm whitespace-nowrap">{enq.name}</td>
                          <td className="px-5 py-3 text-sm">
                            <a
                              href={`mailto:${enq.email}`}
                              className="flex items-center gap-1.5 text-primary hover:underline"
                            >
                              <Mail className="w-3.5 h-3.5 shrink-0" />
                              {enq.email}
                            </a>
                          </td>
                          <td className="px-5 py-3 text-white/60 text-sm">
                            {enq.organisation ? (
                              <span className="flex items-center gap-1.5">
                                <Building2 className="w-3.5 h-3.5 shrink-0 text-white/30" />
                                {enq.organisation}
                              </span>
                            ) : (
                              <span className="text-white/25">—</span>
                            )}
                          </td>
                          <td className="px-5 py-3">
                            <span className="text-xs font-semibold px-2 py-1 rounded-full bg-primary/10 text-primary whitespace-nowrap">
                              {INTEREST_LABELS[enq.interestArea] ?? enq.interestArea}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-white/50 text-sm max-w-xs">
                            {enq.message ? (
                              <span className="flex items-start gap-1.5">
                                <MessageSquare className="w-3.5 h-3.5 shrink-0 mt-0.5 text-white/25" />
                                <span className="truncate">{enq.message}</span>
                              </span>
                            ) : (
                              <span className="text-white/25">—</span>
                            )}
                          </td>
                          <td className="px-5 py-3">
                            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${STATUS_STYLES[enq.status] ?? "bg-white/10 text-white/60"}`}>
                              {enq.status}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-white/40 text-sm whitespace-nowrap">
                            {new Date(enq.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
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
                      <span className="text-white/50 text-sm px-2">
                        {page + 1} / {totalPages}
                      </span>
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
    </div>
  );
}
