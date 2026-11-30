import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { trpc } from "@/lib/trpc";
import { CheckCircle, Send } from "lucide-react";
import Navigation from "../components/Navigation";
import Footer from "../components/Footer";

export default function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const submitMutation = trpc.contact.submit.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      setName("");
      setEmail("");
      setMessage("");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMutation.mutate({
      name: name.trim(),
      email: email.trim(),
      message: message.trim(),
    });
  };

  return (
    <div className="min-h-screen bg-[#f9fafb]">
      <Helmet>
        <title>Contact — OmanEvents</title>
        <meta name="description" content="Get in touch with the OmanEvents team." />
      </Helmet>

      <Navigation />

      <main>
        {/* Hero */}
        <section className="hero-gradient">
          <div className="max-w-[1200px] mx-auto px-5 py-20 text-center">
            <h1 className="text-4xl sm:text-[2.5rem] font-bold text-white mb-4">
              Contact Us
            </h1>
            <p className="text-lg text-white/90">
              We'd love to hear from you
            </p>
          </div>
        </section>

        {/* Contact Form */}
        <section className="max-w-[600px] mx-auto px-5 py-15">
          {submitted ? (
            <div className="text-center py-10">
              <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-5">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-[#111827] mb-3">Message Sent!</h3>
              <p className="text-[#6b7280] leading-relaxed max-w-sm mx-auto">
                Thank you for reaching out. We'll get back to you as soon as possible.
              </p>
              <button
                onClick={() => setSubmitted(false)}
                className="mt-6 text-sm text-[#dc2626] hover:text-[#b91c1c] underline underline-offset-2 transition-colors"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#374151] mb-1.5">Name *</label>
                <input
                  type="text"
                  required
                  maxLength={255}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full px-3 py-3 border border-[#d1d5db] rounded-md text-base bg-white text-[#1f2937] outline-none focus:border-[#dc2626] focus:ring-1 focus:ring-[#dc2626]/30 transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#374151] mb-1.5">Email *</label>
                <input
                  type="email"
                  required
                  maxLength={255}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="w-full px-3 py-3 border border-[#d1d5db] rounded-md text-base bg-white text-[#1f2937] outline-none focus:border-[#dc2626] focus:ring-1 focus:ring-[#dc2626]/30 transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#374151] mb-1.5">Message *</label>
                <textarea
                  required
                  rows={5}
                  maxLength={2000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help you?"
                  className="w-full px-3 py-3 border border-[#d1d5db] rounded-md text-base bg-white text-[#1f2937] outline-none focus:border-[#dc2626] focus:ring-1 focus:ring-[#dc2626]/30 transition-all resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitMutation.isPending}
                className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-[#dc2626] text-white border-none rounded-md text-base font-semibold cursor-pointer hover:bg-[#b91c1c] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitMutation.isPending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Send Message
                  </>
                )}
              </button>
            </form>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
