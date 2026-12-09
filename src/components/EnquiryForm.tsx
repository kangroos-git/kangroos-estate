'use client';

import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, Send, PhoneCall } from 'lucide-react';
import { browserRepo } from '@/lib/db/browser-repo';

interface EnquiryFormProps {
  defaultSubject?: string;
  projectId?: string;
  mode?: 'enquiry' | 'callback';
}

export function EnquiryForm({
  defaultSubject = 'General enquiry',
  projectId,
  mode = 'enquiry',
}: EnquiryFormProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState(defaultSubject);
  const [preferredTime, setPreferredTime] = useState('Morning (10:00 AM – 1:00 PM)');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string; ref?: string } | null>(
    null
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setResult(null);

    try {
      const current = await browserRepo.getCurrentUser();
      const res =
        mode === 'callback'
          ? await browserRepo.createCallback({
              customer_id: current?.id || null,
              project_id: projectId,
              name,
              phone,
              preferred_time: preferredTime,
              notes: message,
            })
          : await browserRepo.createEnquiry({
              customer_id: current?.id || null,
              project_id: projectId,
              name,
              phone,
              email,
              subject,
              intent: subject,
              message,
            });

      setResult({
        ok: true,
        text:
          mode === 'callback'
            ? 'Callback request logged. Our Kharagpur team will reach out shortly.'
            : 'Thank you. Your enquiry has been received by Kangroos Estate.',
        ref: res.reference_code,
      });
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setResult({
        ok: false,
        text: err instanceof Error ? err.message : 'Submission failed.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {result && (
        <div
          className={`border p-3.5 text-xs ${
            result.ok
              ? 'border-zinc-950 bg-zinc-50 text-zinc-950'
              : 'border-red-700 bg-red-50 text-red-900'
          }`}
        >
          <div className="flex items-start gap-2">
            {result.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-700" />
            )}
            <div>
              <p className="font-medium">{result.text}</p>
              {result.ref && (
                <p className="mt-1 font-mono text-[11px] font-bold">Reference: {result.ref}</p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            Your Name *
          </label>
          <input
            required
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="mt-1.5 w-full border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            Mobile Number *
          </label>
          <input
            required
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile number"
            className="mt-1.5 w-full border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
          />
        </div>
      </div>

      {mode === 'enquiry' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Enquiry Subject
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1.5 w-full border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
            >
              <option>General enquiry</option>
              <option>Book a Site Visit</option>
              <option>Plots Buying &amp; Selling</option>
              <option>House Construction</option>
              <option>MKDA Documentation &amp; Conversion</option>
              <option>Underground Drainage &amp; Electric Lines</option>
              <option>Elevations, Estimates &amp; Design</option>
            </select>
          </div>
        </div>
      ) : (
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            Preferred Callback Time
          </label>
          <select
            value={preferredTime}
            onChange={(e) => setPreferredTime(e.target.value)}
            className="mt-1.5 w-full border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
          >
            <option>Morning (10:00 AM – 1:00 PM)</option>
            <option>Afternoon (2:00 PM – 5:00 PM)</option>
            <option>Evening (5:00 PM – 7:30 PM)</option>
            <option>Immediate Callback</option>
          </select>
        </div>
      )}

      <div>
        <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
          {mode === 'callback' ? 'Topic / Plot Reference (Optional)' : 'Message'}
        </label>
        <textarea
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={
            mode === 'callback'
              ? 'e.g. Interested in Block A or corner plots near the 30-ft road'
              : 'Share your plot requirement, preferred visit date, or construction questions...'
          }
          className="mt-1.5 w-full border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full sm:w-auto items-center justify-center gap-2 bg-zinc-950 px-6 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-zinc-800 disabled:bg-zinc-400 transition-colors"
      >
        {mode === 'callback' ? <PhoneCall className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" />}
        {submitting
          ? 'Submitting...'
          : mode === 'callback'
          ? 'Schedule Callback'
          : 'Start a Conversation'}
      </button>
    </form>
  );
}
