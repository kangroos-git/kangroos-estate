import { Phone, Mail, MapPin, MessageCircle, ArrowUpRight } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FloatingQuickContact } from '@/components/FloatingQuickContact';
import { EnquiryForm } from '@/components/EnquiryForm';
import { buildWhatsAppUrl } from '@/lib/utils';

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-zinc-950">
      <Navbar />

      <section className="border-b border-zinc-200 bg-zinc-50 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
            Contact &amp; Site Visits // Kharagpur
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-zinc-950">
            Connect With Kangroos Estate
          </h1>
          <p className="max-w-2xl text-sm text-zinc-600">
            Book an escorted site visit at Changuail, Digra, request a phone callback, or send a
            detailed property enquiry.
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8 space-y-12">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-6">
            <div className="border border-zinc-950 bg-zinc-950 p-4 sm:p-6 text-white space-y-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                Direct Channels
              </p>
              <h2 className="font-serif text-3xl">Kharagpur Site &amp; Advisory Desk</h2>
              <div className="space-y-3 text-sm text-zinc-300 font-mono">
                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 shrink-0 mt-1 text-white" />
                  <span>Near Changuail, Digra, Kharagpur, West Bengal 721301, India</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 shrink-0 text-white" />
                  <a href="tel:+918670290777" className="hover:text-white">
                    +91 86702 90777
                  </a>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 shrink-0 text-white" />
                  <a href="mailto:enquiry@kangroosestate.com" className="hover:text-white break-all">
                    enquiry@kangroosestate.com
                  </a>
                </div>
              </div>

              <div className="pt-3 flex flex-wrap gap-3">
                <a
                  href={buildWhatsAppUrl({ projectName: 'Kangroos Estate Flagship' })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-white px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-zinc-950 hover:bg-zinc-200"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp Chat
                </a>
                <a
                  href="https://maps.google.com/maps?q=22.3203091%2C87.369895&z=17&hl=en"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-zinc-600 px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-white hover:border-white"
                >
                  Google Maps
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <div className="border border-zinc-950 bg-white overflow-hidden h-64">
              <iframe
                title="Kangroos Estate Site Location"
                src="https://maps.google.com/maps?q=22.3203091,87.369895&z=15&output=embed"
                className="h-full w-full grayscale contrast-125"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            <div id="callback" className="border border-zinc-950 bg-zinc-50 p-4 sm:p-6 space-y-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
                Quick Callback
              </p>
              <h3 className="font-serif text-2xl text-zinc-950">Request a Phone Callback</h3>
              <EnquiryForm mode="callback" />
            </div>
          </div>

          <div className="lg:col-span-7 border border-zinc-950 bg-white p-4 sm:p-8 space-y-5">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
                General &amp; Site Visit Form
              </p>
              <h2 className="mt-1 font-serif text-3xl text-zinc-950">
                Send a Detailed Enquiry
              </h2>
            </div>
            <EnquiryForm defaultSubject="Book a Site Visit" />
          </div>
        </div>
      </main>

      <Footer />
      <FloatingQuickContact />
    </div>
  );
}
