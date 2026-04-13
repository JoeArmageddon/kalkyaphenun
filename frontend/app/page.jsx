'use client';

import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { AppShell } from '@/components/AppShell';
import { LoadingStrip } from '@/components/LoadingStrip';
import { VoiceButton } from '@/components/VoiceButton';
import { api, saveLatestOutfits } from '@/lib/api';

const occasions = ['College', 'Date', 'Office', 'Wedding Haldi', 'Wedding Mehendi', 'Wedding Reception', 'Gym'];
const times = ['Morning', 'Afternoon', 'Evening', 'Night'];
const styles = ['clean', 'flashy', 'comfy'];
const mannequinImage =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAeneHnuKLA-Mzcc94ty8Y3-91H6YwDaAZ_KyaZULcHBoh0HnEg12_8qxnEXXgN3BmEIfCkAzxj8KR3cYXJ32wDqD5ZEpaGX32LFJfSqT3BWiXEjIXHeto1EUFnwbnKB-pmq9YVn_zl2Iij0Anidq692v4o5aBedPNRKkwdmbMdkD3CYz_BtGis1aDGCU0eJmmSHr8kwXKxgpqHAbZOI2lcb4s8lQPYRAMtj36j2Fzk5QmkAeSimAyMH_V8E3b9zBx12lCrVLRNusvZ';

export default function HomePage() {
  const router = useRouter();
  const [form, setForm] = useState({
    note: '',
    occasion: 'College',
    timeOfDay: 'Morning',
    style: 'clean'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const generate = async (payload) => {
    setError('');
    setLoading(true);

    try {
      const response = await api.generateOutfit(payload);
      saveLatestOutfits(response.outfits);
      router.push('/outfit-results');
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setLoading(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    await generate(form);
  };

  return (
    <AppShell>
      <section className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="space-y-7">
          <div className="space-y-4">
            <p className="atelier-label">AI stylist</p>
            <h1 className="display-font max-w-[11ch] text-5xl leading-[0.98] text-paper sm:text-6xl">
              Define your silhouette.
            </h1>
            <p className="max-w-sm text-sm leading-6 text-mist">
              Closet-only looks for the day ahead. Clean, athletic, minimal, and Mayank Approved.
            </p>
          </div>

          <form onSubmit={submit} className="atelier-glass-strong grid gap-7 rounded-[8px] p-5 shadow-[0_22px_90px_rgba(0,0,0,0.46)] sm:p-7">
            <div className="grid grid-cols-2 gap-2">
              {occasions.map((occasion) => (
                <button
                  key={occasion}
                  type="button"
                  onClick={() => setForm({ ...form, occasion })}
                  className={`min-h-11 rounded-[8px] px-3 py-2 text-xs font-semibold transition ${
                    form.occasion === occasion ? 'atelier-chip-active' : 'atelier-chip'
                  }`}
                >
                  {occasion}
                </button>
              ))}
            </div>

            <div className="relative">
              <label className="atelier-label" htmlFor="stylist-note">
                Mood
              </label>
              <div className="mt-2 flex items-center gap-3">
                <input
                  id="stylist-note"
                  value={form.note}
                  onChange={(event) => setForm({ ...form, note: event.target.value })}
                  placeholder="Describe the plan..."
                  className="atelier-input py-4 pr-2 text-lg font-light placeholder:text-mist/45"
                />
                <VoiceButton
                  compact
                  disabled={loading}
                  onText={(text) => {
                    const nextForm = { ...form, note: text || form.note };
                    setForm(nextForm);

                    if (text) {
                      generate(nextForm);
                    }
                  }}
                />
              </div>
            </div>

            <div className="grid gap-4">
              <fieldset>
                <legend className="atelier-label">Time</legend>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {times.map((time) => (
                    <button
                      key={time}
                      type="button"
                      onClick={() => setForm({ ...form, timeOfDay: time })}
                      className={`min-h-10 rounded-[8px] px-2 text-[0.7rem] transition ${
                        form.timeOfDay === time ? 'atelier-chip-active' : 'atelier-chip'
                      }`}
                    >
                      {time}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="atelier-label">Style</legend>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {styles.map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setForm({ ...form, style })}
                      className={`min-h-10 rounded-[8px] px-3 text-xs capitalize transition ${
                        form.style === style ? 'atelier-chip-active' : 'atelier-chip'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>

            {loading ? <LoadingStrip label="Styling your outfit..." /> : null}
            {error ? <p className="rounded-[8px] border border-signal/30 bg-signal/10 px-4 py-3 text-sm font-semibold text-signal">{error}</p> : null}

            <button
              type="submit"
              disabled={loading}
              className="group flex min-h-14 items-center justify-center gap-3 rounded-[8px] border border-white/[0.15] bg-white/10 px-5 py-4 text-xs font-bold uppercase text-paper transition hover:bg-white/[0.15] active:scale-[0.99] disabled:opacity-60"
            >
              Generate outfit
              <ArrowRight size={17} strokeWidth={1.6} className="transition group-hover:translate-x-1" />
            </button>
          </form>
        </motion.div>

        <motion.aside
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="space-y-5"
        >
          <div className="atelier-glass overflow-hidden rounded-[8px]">
            <img src={mannequinImage} alt="Sculptural mannequin wearing a structured blazer" className="h-[26rem] w-full object-cover grayscale sm:h-[34rem]" />
            <div className="p-5">
              <p className="atelier-label">Curated void</p>
              <p className="mt-3 text-sm leading-6 text-mist">
                Every garment stays in focus. The silhouette does the talking.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-[auto_1fr] gap-4 rounded-[8px] border border-white/10 bg-white/[0.04] p-4">
            <div className="grid h-11 w-11 place-items-center rounded-[8px] bg-acid/[0.15] text-acid">
              <Sparkles size={18} strokeWidth={1.5} />
            </div>
            <p className="text-sm leading-6 text-mist">
              Add clothes in Wardrobe, then ask for a look by occasion, time, and mood.
            </p>
          </div>
        </motion.aside>
      </section>
    </AppShell>
  );
}
