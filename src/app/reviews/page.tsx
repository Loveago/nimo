import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal/legal-page-shell";
import { getSiteContactInfo } from "@/lib/site-contact";
import { Star, ShieldCheck, MessageSquare, Mail, Phone } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Customer Reviews — NimohDollar",
  description:
    "Read what customers and shop owners across Ghana say about buying and selling data on NimohDollar.",
};

const REVIEWS = [
  {
    name: "Kwame O.",
    location: "Accra",
    role: "Shop Owner",
    rating: 5,
    date: "Dec 2026",
    comment:
      "Fast delivery and my customers love paying with MoMo through Paystack. Setting up my shop took only a few minutes.",
  },
  {
    name: "Abena M.",
    location: "Kumasi",
    role: "Bulk Buyer",
    rating: 5,
    date: "Nov 2026",
    comment:
      "Send to Many saves me hours every week. I paste my list, see the exact total from my wallet, and track every order live.",
  },
  {
    name: "Yaw B.",
    location: "Takoradi",
    role: "Invite Partner",
    rating: 5,
    date: "Nov 2026",
    comment:
      "Clear pricing and a separate invite wallet. My earnings show up right away and support replies fast on WhatsApp.",
  },
  {
    name: "Efua K.",
    location: "Cape Coast",
    role: "Customer",
    rating: 4,
    date: "Oct 2026",
    comment:
      "Easy to use on my phone. The wrong-network warning even saved me from sending a Telecel bundle to the wrong line.",
  },
  {
    name: "Samuel D.",
    location: "Tamale",
    role: "Developer",
    rating: 5,
    date: "Oct 2026",
    comment:
      "Connecting the API was simple and webhooks keep our app updated automatically. Very reliable for daily orders.",
  },
  {
    name: "Akosua T.",
    location: "Tema",
    role: "Customer",
    rating: 5,
    date: "Sep 2026",
    comment:
      "Reliable MTN and Telecel bundles with clear receipts after every payment. One of the easiest data sites I have used.",
  },
];

export default async function ReviewsPage() {
  const contact = await getSiteContactInfo();
  const avg = (REVIEWS.reduce((s, r) => s + r.rating, 0) / REVIEWS.length).toFixed(1);

  return (
    <LegalPageShell
      currentSlug="reviews"
      title="Customer Reviews"
      badge="Real Feedback"
      lastUpdated="Updated: December 2026"
      description="See what customers, shop owners, and developers across Ghana say about using NimohDollar."
      supportEmail={contact.email}
      supportPhone={contact.phone}
      whatsappDigits={contact.whatsappDigits}
    >
      {/* Rating Summary */}
      <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#1D2530] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="text-4xl font-extrabold font-mono text-[#14181F] dark:text-[#F4F6F8]">
            {avg}
          </div>
          <div>
            <div className="flex items-center gap-0.5 text-[#D97706]">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star key={i} className="h-4 w-4 fill-[#D97706] text-[#D97706]" />
              ))}
            </div>
            <p className="mt-1 text-xs text-[#5A6270] dark:text-[#98A2B3]">
              From {REVIEWS.length} featured reviews
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 border border-[#0B6E4F]/25 dark:border-[#10B981]/30 px-3 py-1.5 text-xs font-semibold text-[#0B6E4F] dark:text-[#10B981]">
          <ShieldCheck className="h-4 w-4" />
          <span>Trusted across Ghana</span>
        </div>
      </div>

      {/* Reviews Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {REVIEWS.map((r) => (
          <article
            key={r.name + r.date}
            className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">{r.name}</h3>
                <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
                  {r.role} · {r.location}
                </p>
              </div>
              <span className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-mono">
                {r.date}
              </span>
            </div>
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star
                  key={i}
                  className={`h-3.5 w-3.5 ${
                    i <= r.rating
                      ? "fill-[#D97706] text-[#D97706]"
                      : "text-[#E6E1D8] dark:text-[#2A3441]"
                  }`}
                />
              ))}
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-[#5A6270] dark:text-[#98A2B3]">
              &ldquo;{r.comment}&rdquo;
            </p>
          </article>
        ))}
      </div>

      {/* Submit Feedback Callout */}
      <section className="rounded-2xl border border-[#0B6E4F]/20 dark:border-[#10B981]/30 bg-[#0B6E4F]/5 dark:bg-[#10B981]/10 p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
          <MessageSquare className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
          <span>Share Your Feedback</span>
        </div>
        <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] leading-relaxed">
          Bought data or used a NimohDollar shop? Send us your feedback—we read every
          message to keep making NimohDollar better.
        </p>
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#14181F] dark:text-[#F4F6F8]">
          <a
            href={`mailto:${contact.email}?subject=NimohDollar%20Customer%20Review`}
            className="inline-flex items-center gap-1.5 text-[#0B6E4F] dark:text-[#10B981] hover:underline"
          >
            <Mail className="h-3.5 w-3.5" /> {contact.email}
          </a>
          {contact.phone ? (
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" /> {contact.phone}
            </span>
          ) : null}
          <Link
            href="/store"
            className="inline-flex items-center gap-1.5 text-[#0B6E4F] dark:text-[#10B981] hover:underline"
          >
            Browse Shops →
          </Link>
        </div>
      </section>
    </LegalPageShell>
  );
}
