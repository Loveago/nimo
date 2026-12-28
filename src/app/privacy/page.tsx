import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal/legal-page-shell";
import { getSiteContactInfo } from "@/lib/site-contact";
import {
  ShieldCheck,
  Database,
  Lock,
  Share2,
  FileText,
  UserCheck,
  Mail,
  Phone,
  Server,
  Building,
} from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy — NimohDollar",
  description:
    "How NimohDollar keeps your personal information safe under Ghana's Data Protection Act (Act 843).",
};

export default async function PrivacyPolicyPage() {
  const contact = await getSiteContactInfo();

  return (
    <LegalPageShell
      currentSlug="privacy"
      title="Privacy Policy"
      badge="Privacy"
      lastUpdated="Last Updated: 1st October, 2026"
      description="NimohDollar keeps your personal information safe and follows Ghana's Data Protection Act, 2012 (Act 843)."
      supportEmail={contact.email}
      supportPhone={contact.phone}
      whatsappDigits={contact.whatsappDigits}
    >
      <div className="space-y-10 text-[#5A6270] dark:text-[#98A2B3]">
        {/* Preamble */}
        <section className="space-y-3">
          <p className="text-base leading-relaxed">
            <strong className="text-[#14181F] dark:text-[#F4F6F8]">NimohDollar</strong> (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;) cares about your privacy. This page explains what information we collect and how we protect it under the <strong className="text-[#14181F] dark:text-[#F4F6F8]">Data Protection Act, 2012 (Act 843) of Ghana</strong>.
          </p>
        </section>

        {/* Section 1 */}
        <section id="collection" className="space-y-4 border-t border-[#E6E1D8] pt-8 dark:border-[#2A3441]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] border border-[#0B6E4F]/20 dark:border-[#10B981]/20">
              <Database className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
              1. Information We Collect
            </h2>
          </div>
          <div className="pl-12 space-y-3 text-sm sm:text-base leading-relaxed">
            <p>We only collect what we need to run your account and send your data:</p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-4 dark:border-[#2A3441] dark:bg-[#1D2530] space-y-1">
                <h3 className="font-bold text-[#14181F] dark:text-[#F4F6F8] text-sm">Account Details</h3>
                <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                  Your name, email, phone number, and account level.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-4 dark:border-[#2A3441] dark:bg-[#1D2530] space-y-1">
                <h3 className="font-bold text-[#14181F] dark:text-[#F4F6F8] text-sm">Order Details</h3>
                <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                  Phone numbers you send data to, amounts, network (MTN, Telecel, AT), and order status.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-4 dark:border-[#2A3441] dark:bg-[#1D2530] space-y-1">
                <h3 className="font-bold text-[#14181F] dark:text-[#F4F6F8] text-sm">Number Checks</h3>
                <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                  Information used to check that phone numbers are valid before sending data.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-4 dark:border-[#2A3441] dark:bg-[#1D2530] space-y-1">
                <h3 className="font-bold text-[#14181F] dark:text-[#F4F6F8] text-sm">Device Info</h3>
                <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                  IP address, browser type, and login times to keep your account safe.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2 */}
        <section id="usage" className="space-y-4 border-t border-[#E6E1D8] pt-8 dark:border-[#2A3441]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] border border-[#0B6E4F]/20 dark:border-[#10B981]/20">
              <FileText className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
              2. How We Use Your Info
            </h2>
          </div>
          <div className="pl-12 space-y-3 text-sm sm:text-base leading-relaxed">
            <p>We use your information only to:</p>
            <ul className="list-disc pl-5 space-y-2 text-[#5A6270] dark:text-[#98A2B3]">
              <li>Check phone numbers and deliver your data bundles.</li>
              <li>Send you order updates and important account alerts.</li>
              <li>Keep your account and online shop secure and stop fraud.</li>
              <li>Follow Ghana&apos;s financial and record-keeping rules.</li>
            </ul>
          </div>
        </section>

        {/* Section 3 */}
        <section id="sharing" className="space-y-4 border-t border-[#E6E1D8] pt-8 dark:border-[#2A3441]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] border border-[#0B6E4F]/20 dark:border-[#10B981]/20">
              <Share2 className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
              3. Who We Share Info With
            </h2>
          </div>
          <div className="pl-12 space-y-4 text-sm sm:text-base leading-relaxed">
            <div className="rounded-2xl border border-[#0B6E4F]/20 bg-[#0B6E4F]/5 p-4 text-sm leading-relaxed dark:border-[#10B981]/20 dark:bg-[#10B981]/10">
              <strong className="text-[#0B6E4F] dark:text-[#10B981]">Our Promise:</strong> We never sell or rent your personal information. We only share what is needed to complete your orders.
            </div>

            <ul className="list-disc pl-5 space-y-3 text-[#5A6270] dark:text-[#98A2B3]">
              <li>
                <strong className="text-[#14181F] dark:text-[#F4F6F8]">Mobile Networks (MTN, Telecel, AT):</strong> We share the recipient phone number and plan size so the network can send the data.
              </li>
              <li>
                <strong className="text-[#14181F] dark:text-[#F4F6F8]">Paystack:</strong> Card and Mobile Money payments are handled safely by Paystack. NimohDollar never stores your PINs or card details.
              </li>
              <li>
                <strong className="text-[#14181F] dark:text-[#F4F6F8]">Legal Requests:</strong> Only when required by Ghanaian law or a court order.
              </li>
            </ul>
          </div>
        </section>

        {/* Section 4 */}
        <section id="security" className="space-y-4 border-t border-[#E6E1D8] pt-8 dark:border-[#2A3441]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] border border-[#0B6E4F]/20 dark:border-[#10B981]/20">
              <Lock className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
              4. Keeping Your Data Safe
            </h2>
          </div>
          <div className="pl-12 space-y-3 text-sm sm:text-base leading-relaxed">
            <ul className="list-disc pl-5 space-y-2 text-[#5A6270] dark:text-[#98A2B3]">
              <li>
                All pages on NimohDollar use <strong className="text-[#14181F] dark:text-[#F4F6F8]">HTTPS encryption</strong> to protect your information.
              </li>
              <li>
                Only authorized team members can access system records when needed for support.
              </li>
              <li>
                We keep transaction records only as long as required by Ghanaian law.
              </li>
            </ul>
          </div>
        </section>

        {/* Section 5 */}
        <section id="rights" className="space-y-4 border-t border-[#E6E1D8] pt-8 dark:border-[#2A3441]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] border border-[#0B6E4F]/20 dark:border-[#10B981]/20">
              <UserCheck className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
              5. Your Rights
            </h2>
          </div>
          <div className="pl-12 space-y-3 text-sm sm:text-base leading-relaxed">
            <p>
              Under Ghana&apos;s <strong className="text-[#14181F] dark:text-[#F4F6F8]">Data Protection Act, 2012 (Act 843)</strong>, you can:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-[#5A6270] dark:text-[#98A2B3]">
              <li>Ask to see the personal information we have for you.</li>
              <li>Ask us to fix wrong or outdated details.</li>
              <li>
                Ask to close your account and delete your personal details where allowed by law.
              </li>
            </ul>
          </div>
        </section>

        {/* Section 6 */}
        <section id="contact" className="space-y-4 border-t border-[#E6E1D8] pt-8 dark:border-[#2A3441]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] border border-[#0B6E4F]/20 dark:border-[#10B981]/20">
              <Mail className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
              6. Contact Us
            </h2>
          </div>
          <div className="pl-12 space-y-4 text-sm sm:text-base leading-relaxed">
            <p>
              Questions about your privacy? Reach out to our team:
            </p>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-4 dark:border-[#2A3441] dark:bg-[#1D2530] space-y-1">
                <span className="text-xs font-semibold text-[#5A6270] dark:text-[#98A2B3]">Platform</span>
                <p className="font-bold text-[#14181F] dark:text-[#F4F6F8] text-sm">
                  NimohDollar
                </p>
                <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">Republic of Ghana</p>
              </div>

              <div className="rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-4 dark:border-[#2A3441] dark:bg-[#1D2530] space-y-1">
                <span className="text-xs font-semibold text-[#5A6270] dark:text-[#98A2B3]">Email</span>
                <p className="font-bold text-[#14181F] dark:text-[#F4F6F8] text-sm break-all">
                  <a href={`mailto:${contact.email}`} className="hover:text-[#0B6E4F] dark:hover:text-[#10B981]">
                    {contact.email}
                  </a>
                </p>
              </div>

              <div className="rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-4 dark:border-[#2A3441] dark:bg-[#1D2530] space-y-1">
                <span className="text-xs font-semibold text-[#5A6270] dark:text-[#98A2B3]">Support</span>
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
            </div>
          </div>
        </section>
      </div>
    </LegalPageShell>
  );
}
