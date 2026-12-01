import { ArrowLeft } from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Link, useParams } from "wouter";
import Footer from "../components/Footer";
import Navigation from "../components/Navigation";
import { useLanguage } from "../contexts/LanguageContext";

const POLICIES: Record<string, { title: string; content: string }> = {
  refund: {
    title: "Refund Policy",
    content: `**Standard Refund Policy**

All ticket sales on Oman Events are subject to the following refund terms:

**Event Cancellation**
If an event is cancelled by the organizer, you will receive a full refund within 5–7 business days to your original payment method.

**Event Postponement**
If an event is postponed, your tickets remain valid for the new date. If you cannot attend the new date, you may request a refund within 48 hours of the postponement announcement.

**Buyer-Initiated Refunds**
- More than 7 days before the event: Full refund minus a 5% processing fee
- 3–7 days before the event: 50% refund
- Less than 3 days before the event: No refund

**How to Request a Refund**
Contact us via WhatsApp or email with your order reference number. Refunds are processed within 5–7 business days.

**Exceptions**
Some events may have stricter no-refund policies set by the organizer. These will be clearly stated on the event page.`,
  },
  terms: {
    title: "Terms & Conditions",
    content: `**Terms & Conditions**

By using Oman Events, you agree to these terms.

**1. Ticket Purchase**
When you purchase a ticket, you enter into a contract with the event organizer. Oman Events acts as a ticketing agent only.

**2. Ticket Use**
Tickets are non-transferable unless stated otherwise. Each ticket is valid for one person only. QR codes must be presented at the venue entrance.

**3. Age Restrictions**
Some events have age restrictions. It is your responsibility to ensure you meet the age requirements before purchasing.

**4. Prohibited Items**
Each venue has its own prohibited items policy. Please check the event page for details.

**5. Liability**
Oman Events is not liable for any loss, injury, or damage incurred at events. Attendance is at your own risk.

**6. Privacy**
We collect and process your data in accordance with our Privacy Policy.

**7. Changes**
We reserve the right to update these terms at any time. Continued use of the platform constitutes acceptance of updated terms.

**Contact**
For any questions, contact us at hello@omanevents.live`,
  },
  privacy: {
    title: "Privacy Policy",
    content: `**Privacy Policy — Oman Events**

Last updated: 25 May 2026

Oman Events ("we", "us", "our") operates omanevents.live, a premium event ticketing platform based in the Sultanate of Oman. This Privacy Policy explains how we collect, use, store, and protect your personal data in accordance with Oman's Personal Data Protection Law (Royal Decree No. 6/2022, "PDPL") and its implementing regulations.

**1. Data Controller**

Oman Events is the data controller responsible for your personal data. For all privacy matters, contact us at privacy@omanevents.live or via WhatsApp at +968 9200 9543.

**2. Personal Data We Collect**

When you use our platform, we may collect the following categories of personal data:

- Identity data: full name, date of birth (where age verification is required)
- Contact data: email address, phone number (including WhatsApp number)
- Transaction data: ticket purchases, order references, payment confirmation details
- Payment data: processed exclusively by our payment provider (Thawani Pay); we do not store card numbers or CVVs
- Technical data: IP address, browser type, device identifiers, pages visited, session duration
- Marketing data: communication preferences, UTM campaign parameters
- Check-in data: QR code scan records, attendance timestamps

**3. Legal Basis for Processing**

We process your personal data on the following legal bases under the PDPL:

- Contract performance: to process your ticket purchase, issue your QR code ticket, and deliver confirmation communications
- Legitimate interests: to prevent fraud, improve platform security, and analyse aggregate usage patterns
- Legal obligation: to comply with Omani tax, financial reporting, and regulatory requirements
- Consent: for non-essential cookies, marketing emails, and WhatsApp promotional messages — you may withdraw consent at any time

**4. How We Use Your Personal Data**

We use your data to: process and confirm ticket purchases; deliver tickets via email, WhatsApp, or SMS; send event reminders and post-event follow-ups (with your consent); facilitate check-in at events; respond to customer support requests; detect and prevent fraudulent transactions; comply with legal and regulatory obligations; and improve our platform through anonymised analytics.

We do not use your data for automated decision-making or profiling that produces legal or similarly significant effects.

**5. Data Sharing**

We share your personal data only with the following categories of recipients:

- Event organisers: name, email, and phone number for attendee check-in and event management purposes
- Payment processors: Thawani Pay, for secure transaction processing
- Communication providers: email delivery services and Twilio (for WhatsApp/SMS ticket delivery)
- Analytics providers: anonymised and aggregated data only
- Legal authorities: where required by Omani law or a valid court order

We do not sell, rent, or trade your personal data to any third party for their own marketing purposes.

**6. International Data Transfers**

Some of our service providers (including cloud storage and analytics) may process data outside Oman. Where this occurs, we ensure appropriate safeguards are in place, including standard contractual clauses or equivalent protections, in line with PDPL requirements.

**7. Data Retention**

We retain your personal data for as long as necessary to fulfil the purposes described in this policy. Specifically: transaction and ticket records are retained for 5 years to comply with Omani commercial and tax law; account data is retained while your account is active and for 1 year after deletion; marketing consent records are retained for 3 years; technical logs are retained for 90 days.

**8. Cookies and Tracking Technologies**

We use cookies and similar technologies to operate the platform, remember your preferences, and (with your consent) analyse traffic. You can manage your cookie preferences at any time using the consent banner on our site or by adjusting your browser settings. Declining non-essential cookies will not affect your ability to purchase tickets.

**9. Your Rights Under the PDPL**

As a data subject under Oman's PDPL, you have the following rights:

- Right of access: request a copy of the personal data we hold about you
- Right to rectification: request correction of inaccurate or incomplete data
- Right to erasure: request deletion of your data, subject to legal retention obligations
- Right to restriction: request that we limit how we use your data in certain circumstances
- Right to data portability: receive your data in a structured, machine-readable format
- Right to object: object to processing based on legitimate interests or for direct marketing
- Right to withdraw consent: withdraw consent for marketing or non-essential cookies at any time

To exercise any of these rights, contact us at privacy@omanevents.live. We will respond within 30 days. You also have the right to lodge a complaint with the relevant Omani supervisory authority.

**10. Data Security**

We implement appropriate technical and organisational measures to protect your personal data against unauthorised access, loss, or disclosure. These include encrypted data transmission (HTTPS/TLS), hashed passwords, role-based access controls, and regular security reviews. However, no system is completely secure; please contact us immediately if you suspect any unauthorised access to your account.

**11. Children's Privacy**

Our platform is not directed at children under 18. We do not knowingly collect personal data from minors. If you believe we have inadvertently collected data from a child, please contact us and we will delete it promptly.

**12. Changes to This Policy**

We may update this Privacy Policy from time to time. We will notify you of material changes by posting a notice on our platform or by email. The "Last updated" date at the top of this page reflects the most recent revision. Continued use of the platform after changes constitutes acceptance of the updated policy.

**13. Contact Us**

For any privacy questions, data subject requests, or concerns, please contact our Privacy Team at privacy@omanevents.live or via WhatsApp at +968 9200 9543. Our registered address is Muscat, Sultanate of Oman.`,
  },
};

export default function Policies() {
  const { type } = useParams<{ type: string }>();
  const { isRTL } = useLanguage();
  const policy = POLICIES[type || "terms"] || POLICIES.terms;

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-background">
      <Helmet>
        <title>{policy.title} — Oman Events</title>
        <meta name="description" content={`Read the ${policy.title} for Oman Events — Oman's premier event ticketing platform.`} />
        <link rel="canonical" href={`https://omanevents.live/policies/${type || "terms"}`} />
      </Helmet>
      <Navigation />
      <div className="container pt-24 pb-16 max-w-3xl">
        <Link href="/" className="flex items-center gap-2 text-white/50 hover:text-white text-sm mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
        <h1 className="text-3xl font-black text-white mb-8">{policy.title}</h1>
        <div className="prose prose-invert prose-sm max-w-none">
          {policy.content.split("\n\n").map((block, i) => {
            if (block.startsWith("**") && block.endsWith("**")) {
              return <h2 key={i} className="text-lg font-bold text-white mt-6 mb-3">{block.replace(/\*\*/g, "")}</h2>;
            }
            if (block.startsWith("- ")) {
              return (
                <ul key={i} className="list-disc list-inside space-y-1 text-white/70 text-sm mb-4">
                  {block.split("\n").map((item, j) => (
                    <li key={j}>{item.replace("- ", "")}</li>
                  ))}
                </ul>
              );
            }
            return (
              <p key={i} className="text-white/70 text-sm leading-relaxed mb-4">
                {block.split("**").map((part, j) =>
                  j % 2 === 1 ? <strong key={j} className="text-white font-semibold">{part}</strong> : part
                )}
              </p>
            );
          })}
        </div>
      </div>
      <Footer />
    </div>
  );
}
