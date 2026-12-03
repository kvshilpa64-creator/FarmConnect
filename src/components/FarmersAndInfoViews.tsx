import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Send,
  Sprout,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { FarmerDirectoryItem } from '../types/index.ts';

export const FarmersDirectoryView: React.FC = () => {
  const { setSelectedFarmerFilter, setActiveView, openAuth } = useApp();
  const [farmers, setFarmers] = useState<FarmerDirectoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch('/api/farmers');
        if (!res.ok) throw new Error('Failed to load farmers directory.');
        const data = await res.json();
        if (active) setFarmers(data.farmers || []);
      } catch (err: unknown) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load farmers.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 pb-16 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B6B3A]">
            Karnataka Grower Network
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#132217]">Partner Farmers</h1>
          <p className="mt-1 text-sm text-[#526356]">
            Meet the farmers harvesting fresh vegetables directly for your kitchen.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openAuth('register_farmer')}
          className="cursor-pointer rounded-lg bg-[#1B6B3A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
        >
          Join as a Farmer
        </button>
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl border border-[#E2E8E1] bg-white" />
          ))}
        </div>
      ) : farmers.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#E2E8E1] bg-white p-10 text-center text-sm text-[#526356]">
          No registered farmers found yet.
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          {farmers.map((f) => (
            <article
              key={f.userId}
              className="flex flex-col justify-between rounded-xl border border-[#E2E8E1] bg-white p-6"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-[#132217]">{f.fullName}</h2>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#526356]">
                      <MapPin className="h-3.5 w-3.5" />
                      {f.village}, {f.district} · {f.farmLocation}
                    </p>
                  </div>
                  {f.verified && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6B3A] shrink-0">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verified Farm
                    </span>
                  )}
                </div>

                {f.bio && (
                  <p className="mt-3 text-sm leading-relaxed text-[#526356]">{f.bio}</p>
                )}

                <p className="mt-4 text-xs text-[#526356]">
                  <span className="font-mono-num font-semibold text-[#132217]">
                    {f.activeProductCount}
                  </span>{' '}
                  active listings
                  {f.featuredCrops.length > 0 ? ` · ${f.featuredCrops.join(', ')}` : ''}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#EFF3EE] pt-4">
                <span className="font-mono-num text-xs text-[#526356]">
                  +91 {f.mobileNumber}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFarmerFilter(f.userId);
                    setActiveView('marketplace');
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-[#1B6B3A] hover:underline"
                >
                  <span>Browse Farm Produce</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export const AboutUsView: React.FC = () => {
  const { setActiveView, openAuth } = useApp();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 pb-16 sm:px-6 space-y-10">
      <section className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-[#E2E8E1] bg-white p-7 sm:p-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B6B3A]">
            About RaithaConnect
          </p>
          <h1 className="mt-2 text-3xl font-semibold leading-tight text-[#132217] sm:text-4xl">
            Rebuilding the bridge between Karnataka&apos;s fields and urban kitchens.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#526356]">
            In traditional vegetable supply chains, produce changes hands across four or five
            commission agents before reaching a family kitchen. Farmers receive a fraction of the
            retail price while consumers buy day-old vegetables.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[#526356]">
            RaithaConnect empowers farmers in Kolar, Mandya, Belagavi, Hassan, and neighboring
            districts to publish morning harvests directly, retain full control of per-kg pricing,
            and fulfill orders straight to consumers.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setActiveView('marketplace')}
              className="cursor-pointer rounded-lg bg-[#1B6B3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
            >
              Explore Marketplace
            </button>
            <button
              type="button"
              onClick={() => setActiveView('farmers')}
              className="cursor-pointer rounded-lg border border-[#D4DFD2] bg-[#FAFBF9] px-5 py-2.5 text-sm font-semibold text-[#132217] hover:bg-[#EFF4EE]"
            >
              Meet Our Farmers
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:col-span-6">
          <img
            src="/src/assets/images/farm_story_harvest_1796305697995.jpg"
            alt="Karnataka farmers packing harvest"
            referrerPolicy="no-referrer"
            className="aspect-[4/5] w-full rounded-xl object-cover"
          />
          <img
            src="/src/assets/images/fresh_fruits_basket_1796305696623.jpg"
            alt="Fresh fruits and harvest crate"
            referrerPolicy="no-referrer"
            className="aspect-[4/5] w-full rounded-xl object-cover"
          />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="rounded-xl border border-[#E2E8E1] bg-white p-6">
          <Sprout className="h-5 w-5 text-[#1B6B3A]" />
          <h2 className="mt-3 text-lg font-semibold text-[#132217]">Fair Farm-Gate Pricing</h2>
          <p className="mt-1.5 text-sm text-[#526356]">
            Benchmark comparisons show growers and buyers how direct farm prices compare with local
            mandi modal rates.
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8E1] bg-white p-6">
          <Users className="h-5 w-5 text-[#1B6B3A]" />
          <h2 className="mt-3 text-lg font-semibold text-[#132217]">Verified Local Network</h2>
          <p className="mt-1.5 text-sm text-[#526356]">
            Every grower lists village, farm location, harvest date, and real-time available stock.
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8E1] bg-white p-6">
          <CheckCircle2 className="h-5 w-5 text-[#1B6B3A]" />
          <h2 className="mt-3 text-lg font-semibold text-[#132217]">Join Our Mission</h2>
          <p className="mt-1.5 text-sm text-[#526356]">
            Whether you grow crops or cook daily meals, create an account to trade directly.
          </p>
          <button
            type="button"
            onClick={() => openAuth('register_farmer')}
            className="mt-3 cursor-pointer text-xs font-semibold text-[#1B6B3A] hover:underline"
          >
            Join as a Farmer &rarr;
          </button>
        </div>
      </section>
    </div>
  );
};

export const ContactUsView: React.FC = () => {
  const { user, notify } = useApp();
  const [name, setName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.mobileNumber || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      notify('Please complete all required fields.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not send message.');
      }
      setSubmitted(true);
      setSubject('');
      setMessage('');
      notify('Inquiry sent to RaithaConnect support.', 'success');
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Failed to send message.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 pb-16 sm:px-6">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1B6B3A]">
          Support &amp; Partnerships
        </p>
        <h1 className="mt-1 text-3xl font-semibold text-[#132217]">Contact RaithaConnect</h1>
        <p className="mt-1 text-sm text-[#526356]">
          Questions about farm onboarding, bulk vegetable orders, or delivery zones? Send us a message.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
        <div className="space-y-4 md:col-span-5">
          <div className="rounded-xl border border-[#E2E8E1] bg-white p-5">
            <h2 className="text-base font-semibold text-[#132217]">Grower &amp; Buyer Helpdesk</h2>
            <div className="mt-4 space-y-3 text-sm text-[#526356]">
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1B6B3A]" />
                <span>Krishi Bhavan Hub, Indiranagar Stage 2, Bengaluru, Karnataka 560038</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#1B6B3A]" />
                <span className="font-mono-num">+91 80 4123 7890</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#1B6B3A]" />
                <span>support@raithaconnect.in</span>
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8E1] bg-[#F6F9F5] p-5 text-xs leading-relaxed text-[#526356]">
            <p className="font-semibold text-[#132217]">Support Hours</p>
            <p className="mt-1">Monday – Saturday · 6:00 AM to 8:00 PM IST</p>
            <p className="mt-1">Sunday Harvest Dispatch · 6:00 AM to 2:00 PM IST</p>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8E1] bg-white p-6 md:col-span-7">
          {submitted ? (
            <div className="py-8 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#1B6B3A]" />
              <h2 className="mt-3 text-xl font-semibold text-[#132217]">
                Thank you for reaching out
              </h2>
              <p className="mt-1 text-sm text-[#526356]">
                Your inquiry has been saved for our team. We will respond within one business day.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-5 cursor-pointer rounded-lg border border-[#D4DFD2] px-4 py-2 text-sm font-semibold text-[#132217] hover:bg-[#FAFBF9]"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-[#526356]">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#526356]">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-[#526356]">Phone Number (optional)</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#526356]">Subject *</label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Farm onboarding, order query, feedback"
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-[#526356]">Message *</label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help?"
                  className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#1B6B3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span>{submitting ? 'Sending...' : 'Send Message'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
