'use client';

import { useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  MessageSquare,
  Send,
} from 'lucide-react';
import { PROFILE } from '@/config/profile';
import { useChat } from '@/components/chat/ChatProvider';
import { RevealText } from '@/components/ui/RevealText';

type SubmitState = 'idle' | 'submitting' | 'success' | 'error';

export function Contact() {
  const { openChat } = useChat();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [projectType, setProjectType] = useState(PROFILE.quoteOptions.projectTypes[0] ?? '');
  const [timeline, setTimeline] = useState(PROFILE.quoteOptions.timelines[0] ?? '');
  const [budgetRange, setBudgetRange] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState<SubmitState>('idle');
  const [feedback, setFeedback] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus('submitting');
    setFeedback('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone: phone.trim() || undefined,
          projectType: projectType || undefined,
          timeline: timeline || undefined,
          budgetRange: budgetRange || undefined,
          message,
          website,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string; ok?: boolean };
      if (!res.ok) {
        setStatus('error');
        setFeedback(
          data.error || `Could not send request. Please email ${PROFILE.email}.`
        );
        return;
      }

      setStatus('success');
      setFeedback('Quote request received. Rohan replies between 1:00 PM and 10:00 PM IST.');
      setName('');
      setEmail('');
      setPhone('');
      setBudgetRange('');
      setMessage('');
      setWebsite('');
    } catch {
      setStatus('error');
      setFeedback(`Network error. Please email ${PROFILE.email} directly.`);
    }
  };

  const inputClass =
    'mt-2 w-full rounded-xl border border-white/10 bg-black/60 px-4 py-3 text-sm text-white placeholder:text-neutral-600 focus:border-white/35 focus:outline-none';

  return (
    <section
      id="contact"
      className="cv-auto relative bg-black py-28 sm:py-36"
    >
      <div
        id="quote"
        className="mx-auto max-w-[1440px] scroll-mt-24 px-5 sm:px-8 lg:px-12"
      >
        <div className="mb-12 flex flex-wrap items-center justify-between gap-4 text-[11px] uppercase tracking-[0.24em] text-neutral-500">
          <span>04 — Request a quote</span>
          <span>{PROFILE.availability}</span>
        </div>

        <RevealText className="mb-16">
          <h2 className="max-w-4xl font-display text-[clamp(2.8rem,7vw,6.2rem)] font-semibold leading-[0.94] tracking-[-0.04em] text-white">
            {PROFILE.contactHeadline}
          </h2>
        </RevealText>

        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Quote request form first on desktop emphasis & mobile lead flow */}
          <div className="lg:order-2 lg:col-span-7 lg:pl-4">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="glass-panel rounded-3xl p-6 sm:p-8"
            >
              <div className="mb-6">
                <h3 className="font-display text-2xl font-medium tracking-[-0.02em] text-white">
                  Request a quote
                </h3>
                <p className="mt-1.5 text-xs text-neutral-400">
                  Share a few quick details and Rohan will get back to you honestly about scope and next steps.
                </p>
              </div>

              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website">Leave empty</label>
                <input
                  id="contact-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-[10px] uppercase tracking-[0.22em] text-neutral-400"
                  >
                    Name *
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    maxLength={120}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-[10px] uppercase tracking-[0.22em] text-neutral-400"
                  >
                    Email *
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    required
                    maxLength={200}
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-phone"
                    className="block text-[10px] uppercase tracking-[0.22em] text-neutral-400"
                  >
                    Phone (optional)
                  </label>
                  <input
                    id="contact-phone"
                    name="phone"
                    type="tel"
                    maxLength={40}
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 ..."
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-project-type"
                    className="block text-[10px] uppercase tracking-[0.22em] text-neutral-400"
                  >
                    Project type
                  </label>
                  <select
                    id="contact-project-type"
                    name="projectType"
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value)}
                    className={inputClass}
                  >
                    {PROFILE.quoteOptions.projectTypes.map((opt) => (
                      <option key={opt} value={opt} className="bg-neutral-950 text-white">
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-timeline"
                    className="block text-[10px] uppercase tracking-[0.22em] text-neutral-400"
                  >
                    Timeline
                  </label>
                  <select
                    id="contact-timeline"
                    name="timeline"
                    value={timeline}
                    onChange={(e) => setTimeline(e.target.value)}
                    className={inputClass}
                  >
                    {PROFILE.quoteOptions.timelines.map((opt) => (
                      <option key={opt} value={opt} className="bg-neutral-950 text-white">
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="contact-budget"
                    className="block text-[10px] uppercase tracking-[0.22em] text-neutral-400"
                  >
                    Budget range (optional)
                  </label>
                  <select
                    id="contact-budget"
                    name="budgetRange"
                    value={budgetRange}
                    onChange={(e) => setBudgetRange(e.target.value)}
                    className={inputClass}
                  >
                    <option value="" className="bg-neutral-950 text-neutral-400">
                      Prefer to discuss later
                    </option>
                    {PROFILE.quoteOptions.budgetRanges.map((opt) => (
                      <option key={opt} value={opt} className="bg-neutral-950 text-white">
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-5">
                <label
                  htmlFor="contact-message"
                  className="block text-[10px] uppercase tracking-[0.22em] text-neutral-400"
                >
                  Project details *
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={4}
                  required
                  maxLength={2500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell me what you need your website to do..."
                  className={`${inputClass} resize-none leading-relaxed`}
                />
              </div>

              <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="inline-flex items-center justify-center gap-2.5 rounded-full bg-white px-7 py-3.5 text-xs font-medium uppercase tracking-[0.22em] text-black transition-colors hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  <span>
                    {status === 'submitting' ? 'Sending...' : 'Request a quote'}
                  </span>
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                {feedback && (
                  <p
                    role="status"
                    aria-live="polite"
                    className={`text-xs leading-relaxed ${
                      status === 'success' ? 'text-neutral-200' : 'text-neutral-400'
                    }`}
                  >
                    {feedback}
                  </p>
                )}
              </div>
            </form>
          </div>

          {/* Direct contact details & chat button */}
          <div className="flex flex-col justify-between gap-8 lg:order-1 lg:col-span-5">
            <div className="space-y-4">
              <div className="glass-panel rounded-2xl p-6">
                <p className="text-[10px] uppercase tracking-[0.24em] text-neutral-500">
                  Direct Email
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <a
                    href={`mailto:${PROFILE.email}`}
                    className="font-display text-xl text-white underline-offset-4 transition-colors hover:underline sm:text-2xl"
                  >
                    {PROFILE.email}
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    aria-label="Copy email address"
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/[0.08] px-3 text-[10px] uppercase tracking-[0.18em] text-neutral-200 transition-colors hover:bg-white hover:text-black"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="glass-panel space-y-2 rounded-2xl p-6">
                <p className="mb-3 text-[10px] uppercase tracking-[0.24em] text-neutral-500">
                  Socials
                </p>
                {PROFILE.socials.map((social) => (
                  <a
                    key={social.label}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between rounded-xl bg-white/[0.03] px-4 py-3 text-sm text-neutral-200 transition-colors hover:bg-white/[0.08] hover:text-white"
                  >
                    <span>{social.label}</span>
                    <span className="inline-flex items-center gap-2 text-xs text-neutral-500 transition-colors group-hover:text-neutral-200">
                      <span>{social.handle}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </a>
                ))}
              </div>

              <div className="glass-panel rounded-2xl p-6">
                <p className="text-[10px] uppercase tracking-[0.24em] text-neutral-500">
                  Availability
                </p>
                <p className="mt-2.5 text-sm text-neutral-300">
                  {PROFILE.availability}
                </p>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => openChat()}
                className="glass-panel inline-flex items-center gap-2.5 rounded-full px-6 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-white transition-colors hover:border-white/30 hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{PROFILE.heroCtas.secondary}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
