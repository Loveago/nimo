import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal/legal-page-shell";
import { getSiteContactInfo } from "@/lib/site-contact";
import {
  FileText,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Radio,
  Server,
  CreditCard,
  Ban,
  Scale,
  Users,
  Store,
  Clock,
  Layers,
  Phone,
  Mail,
  MessageSquare,
} from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms of Service — NimohDollar",
  description:
    "Simple terms for buying and selling mobile data, using online shops, and paying with MoMo on NimohDollar.",
};

export default async function TermsOfServicePage() {
  const contact = await getSiteContactInfo();

  return (
    <LegalPageShell
      currentSlug="terms"
      title="Terms of Service"
      badge="Terms"
      lastUpdated="Last Updated: 1st October, 2026"
      description="These terms explain how NimohDollar works and what you agree to when you use our site, shops, or API in Ghana."
      supportEmail={contact.email}
      supportPhone={contact.phone}
      whatsappDigits={contact.whatsappDigits}
    >
      <div className="space-y-10 text-[#5A6270] dark:text-[#98A2B3]">
        {/* Preamble / Introduction */}
        <section className="space-y-3">
          <p className="text-base leading-relaxed">
            Welcome to <strong className="text-[#14181F] dark:text-[#F4F6F8]">NimohDollar</strong> (&quot;we,&quot; &quot;us,&quot; or &quot;our&quot;). These Terms explain how you can use our website, data plans, APIs, and online shops.
          </p>
          <div className="rounded-2xl border border-[#0B6E4F]/20 bg-[#0B6E4F]/5 p-4 text-sm leading-relaxed dark:border-[#10B981]/20 dark:bg-[#10B981]/10">
            <span className="font-semibold text-[#0B6E4F] dark:text-[#10B981]">Agreement:</span> By opening an account, buying data, or using NimohDollar, you agree to these Terms under the laws of Ghana. If you do not agree, please do not use NimohDollar.
          </div>
        </section>

        {/* Section 1 */}
        <section id="services" className="space-y-4 border-t border-[#E6E1D8] pt-8 dark:border-[#2A3441]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] border border-[#0B6E4F]/20 dark:border-[#10B981]/20">
              <Radio className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
              1. What NimohDollar Does
            </h2>
          </div>
          <p className="text-sm sm:text-base leading-relaxed pl-12">
            NimohDollar lets you buy and send mobile data bundles in Ghana for <strong className="text-[#14181F] dark:text-[#F4F6F8]">MTN Ghana</strong>, <strong className="text-[#14181F] dark:text-[#F4F6F8]">Telecel Ghana</strong>, and <strong className="text-[#14181F] dark:text-[#F4F6F8]">AT (AirtelTigo)</strong>. We work as an independent data seller and platform.
          </p>
        </section>

        {/* Section 2 */}
        <section id="accounts" className="space-y-4 border-t border-[#E6E1D8] pt-8 dark:border-[#2A3441]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] border border-[#0B6E4F]/20 dark:border-[#10B981]/20">
              <Users className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
              2. Accounts &amp; Levels
            </h2>
          </div>
          <div className="pl-12 space-y-4 text-sm sm:text-base leading-relaxed">
            <div className="rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-4 dark:border-[#2A3441] dark:bg-[#1D2530] space-y-1.5">
              <h3 className="font-bold text-[#14181F] dark:text-[#F4F6F8] flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
                Standard Accounts
              </h3>
              <p className="text-[#5A6270] dark:text-[#98A2B3] text-sm">
                Every new user starts with a Standard Account to buy data for themselves or friends.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-4 dark:border-[#2A3441] dark:bg-[#1D2530] space-y-1.5">
              <h3 className="font-bold text-[#14181F] dark:text-[#F4F6F8] flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
                Seller Upgrades
              </h3>
              <p className="text-[#5A6270] dark:text-[#98A2B3] text-sm">
                You can request an upgrade to become an Agent or Reseller. Upgrades unlock lower bulk prices, shop tools, and extra features.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-4 dark:border-[#2A3441] dark:bg-[#1D2530] space-y-1.5">
              <h3 className="font-bold text-[#14181F] dark:text-[#F4F6F8] flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
                Keeping Your Account Safe
              </h3>
              <p className="text-[#5A6270] dark:text-[#98A2B3] text-sm">
                Keep your password private. You are responsible for all orders and actions made on your account.
              </p>
            </div>
          </div>
        </section>

        {/* SMS & Verification Alerts */}
        <section id="sms-alerts" className="space-y-4 border-t border-[#E6E1D8] pt-8 dark:border-[#2A3441]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] border border-[#0B6E4F]/20 dark:border-[#10B981]/20">
              <MessageSquare className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
              SMS &amp; Verification Alerts
            </h2>
          </div>
          <div className="pl-12 space-y-3 text-sm sm:text-base leading-relaxed">
            <p>
              When you sign up, log in, or reset your password, NimohDollar may send a one-time SMS code to your phone number to keep your account safe.
            </p>
            <p>
              By giving your phone number, you agree to receive these security and order alert SMS messages. Standard network rates may apply, and you can contact support if you need help.
            </p>
          </div>
        </section>

        {/* Section 3 */}
        <section id="storefronts" className="space-y-4 border-t border-[#E6E1D8] pt-8 dark:border-[#2A3441]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] border border-[#0B6E4F]/20 dark:border-[#10B981]/20">
              <Store className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
              3. Online Shops
            </h2>
          </div>
          <div className="pl-12 space-y-3 text-sm sm:text-base leading-relaxed">
            <p>
              Agents and resellers can open their own online shop on NimohDollar to sell data bundles to their customers.
            </p>
            <ul className="list-disc pl-5 space-y-2 text-[#5A6270] dark:text-[#98A2B3]">
              <li>
                <strong className="text-[#14181F] dark:text-[#F4F6F8]">Your Shop:</strong> Shop owners set their own selling prices and handle first-line support for their buyers.
              </li>
              <li>
                <strong className="text-[#14181F] dark:text-[#F4F6F8]">Honest Branding:</strong> Shop owners must not pretend to be MTN, Telecel, AT, or the owners of NimohDollar.
              </li>
            </ul>
          </div>
        </section>

        {/* Section 4 */}
        <section id="verification" className="space-y-4 border-t border-[#E6E1D8] pt-8 dark:border-[#2A3441]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#D97706] dark:bg-[#F59E0B]/15 dark:text-[#F59E0B] border border-[#D97706]/20">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
              4. Checking Phone Numbers
            </h2>
          </div>
          <div className="pl-12 space-y-4 text-sm sm:text-base leading-relaxed">
            <div className="rounded-2xl border border-[#D97706]/30 bg-[#FEF3C7]/60 p-4 dark:border-[#F59E0B]/20 dark:bg-[#F59E0B]/10 space-y-2">
              <h3 className="font-bold text-[#92400E] dark:text-[#F59E0B]">
                Number Check
              </h3>
              <p className="text-sm text-[#14181F] dark:text-[#F4F6F8]">
                Data can only be sent to valid phone numbers that pass NimohDollar&apos;s number check.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-[#14181F] dark:text-[#F4F6F8]">
                Wrong or Invalid Numbers
              </h3>
              <p className="text-[#5A6270] dark:text-[#98A2B3] text-sm">
                If you enter an invalid or unverified number, NimohDollar blocks the order before payment is taken.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-[#14181F] dark:text-[#F4F6F8]">
                Double-Check Before Paying
              </h3>
              <p className="text-[#5A6270] dark:text-[#98A2B3] text-sm">
                Please make sure you pick the right network for the phone number. Once data is sent to a valid number, it cannot be reversed.
              </p>
            </div>
          </div>
        </section>

        {/* Section 5 */}
        <section id="payments" className="space-y-4 border-t border-[#E6E1D8] pt-8 dark:border-[#2A3441]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] border border-[#0B6E4F]/20 dark:border-[#10B981]/20">
              <CreditCard className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
              5. Payments &amp; Prices
            </h2>
          </div>
          <div className="pl-12 space-y-3 text-sm sm:text-base leading-relaxed">
            <p>
              All payments on NimohDollar are in Ghana Cedis (GHS) and handled safely through <strong className="text-[#14181F] dark:text-[#F4F6F8]">Paystack</strong>.
            </p>
            <ul className="list-disc pl-5 space-y-2 text-[#5A6270] dark:text-[#98A2B3]">
              <li>
                <strong className="text-[#14181F] dark:text-[#F4F6F8]">Safe Payments:</strong> We never store your card numbers or Mobile Money PINs.
              </li>
              <li>
                <strong className="text-[#14181F] dark:text-[#F4F6F8]">Price Updates:</strong> Data prices may change from time to time based on mobile network rates.
              </li>
            </ul>
          </div>
        </section>

        {/* Section 6 */}
        <section id="delivery" className="space-y-4 border-t border-[#E6E1D8] pt-8 dark:border-[#2A3441]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] border border-[#0B6E4F]/20 dark:border-[#10B981]/20">
              <Clock className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
              6. Delivery Speed &amp; Network Delays
            </h2>
          </div>
          <div className="pl-12 space-y-4 text-sm sm:text-base leading-relaxed">
            <p>
              <strong className="text-[#14181F] dark:text-[#F4F6F8]">Fast Delivery:</strong> Most data orders arrive within a few minutes.
            </p>
            <p>
              <strong className="text-[#14181F] dark:text-[#F4F6F8]">Network Outages:</strong> Delivery depends on MTN, Telecel, and AT networks. NimohDollar is not responsible for delays caused by mobile network downtime.
            </p>
            <div className="rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-4 dark:border-[#2A3441] dark:bg-[#1D2530]">
              <p className="font-semibold text-[#14181F] dark:text-[#F4F6F8] text-sm">
                Report delays within 24 hours:
              </p>
              <p className="mt-1 text-[#5A6270] dark:text-[#98A2B3] text-sm">
                If you paid for data and it has not arrived, please message support within 24 hours so we can check with the network and fix it.
              </p>
            </div>
          </div>
        </section>

        {/* Section 7 */}
        <section id="prohibited" className="space-y-4 border-t border-[#E6E1D8] pt-8 dark:border-[#2A3441]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
              <Ban className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
              7. What Is Not Allowed
            </h2>
          </div>
          <div className="pl-12 space-y-3 text-sm sm:text-base leading-relaxed">
            <p>You must not use NimohDollar for:</p>
            <ul className="list-disc pl-5 space-y-2 text-[#5A6270] dark:text-[#98A2B3]">
              <li>Fraud, scams, or any illegal activity.</li>
              <li>Scraping the site or using unauthorized bots.</li>
              <li>Sharing fake shop links or misleading buyers.</li>
            </ul>
          </div>
        </section>

        {/* Section 8 */}
        <section id="liability" className="space-y-4 border-t border-[#E6E1D8] pt-8 dark:border-[#2A3441]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] border border-[#0B6E4F]/20 dark:border-[#10B981]/20">
              <Scale className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
              8. Responsibility &amp; Law
            </h2>
          </div>
          <div className="pl-12 space-y-3 text-sm sm:text-base leading-relaxed">
            <p>
              As far as Ghanaian law allows, NimohDollar is not responsible for indirect losses caused by mobile network delays or outages.
            </p>
            <p className="font-semibold text-[#14181F] dark:text-[#F4F6F8]">
              These Terms follow the laws of the Republic of Ghana.
            </p>
          </div>
        </section>

        {/* Section 9 */}
        <section id="contact" className="space-y-4 border-t border-[#E6E1D8] pt-8 dark:border-[#2A3441]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] border border-[#0B6E4F]/20 dark:border-[#10B981]/20">
              <Phone className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
              9. Contact Support
            </h2>
          </div>
          <div className="pl-12 space-y-4 text-sm sm:text-base leading-relaxed">
            <p>
              Have a question about these Terms or an order? Reach out to us:
            </p>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-4 dark:border-[#2A3441] dark:bg-[#1D2530] space-y-1">
                <span className="text-xs font-semibold text-[#5A6270] dark:text-[#98A2B3]">Email</span>
                <p className="font-bold text-[#14181F] dark:text-[#F4F6F8] text-sm break-all">
                  <a href={`mailto:${contact.email}`} className="hover:text-[#0B6E4F] dark:hover:text-[#10B981]">
                    {contact.email}
                  </a>
                </p>
              </div>

              <div className="rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-4 dark:border-[#2A3441] dark:bg-[#1D2530] space-y-1">
                <span className="text-xs font-semibold text-[#5A6270] dark:text-[#98A2B3]">Phone / WhatsApp</span>
                <p className="font-bold text-[#14181F] dark:text-[#F4F6F8] text-sm">
                  {contact.phone ? (
                    <a
                      href={contact.whatsappDigits ? `https://wa.me/${contact.whatsappDigits}` : `tel:${contact.phone}`}
                      target={contact.whatsappDigits ? "_blank" : undefined}
                      rel={contact.whatsappDigits ? "noopener noreferrer" : undefined}
                      className="hover:text-[#0B6E4F] dark:hover:text-[#10B981]"
                    >
                      {contact.phone}
                    </a>
                  ) : (
                    <span>Available in Support Chat</span>
                  )}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-4 dark:border-[#2A3441] dark:bg-[#1D2530] space-y-1">
                <span className="text-xs font-semibold text-[#5A6270] dark:text-[#98A2B3]">Hours</span>
                <p className="font-bold text-[#14181F] dark:text-[#F4F6F8] text-xs sm:text-sm">
                  5:00 AM – 11:59 PM GMT
                </p>
                <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">Monday – Sunday</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </LegalPageShell>
  );
}
