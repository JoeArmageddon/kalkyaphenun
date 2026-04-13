'use client';

import { ArrowLeft, Shirt, Sparkles, UploadCloud } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import { AppShell } from '@/components/AppShell';
import { LoadingStrip } from '@/components/LoadingStrip';
import { api, getLatestOutfits } from '@/lib/api';

export default function FinalLookPage() {
  const params = useParams();
  const [outfit, setOutfit] = useState(null);
  const [tryOnImage, setTryOnImage] = useState('');
  const [loading, setLoading] = useState(true);
  const [tryingOn, setTryingOn] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const cached = getLatestOutfits().find((item) => item._id === params.id || item.id === params.id);

    if (cached) {
      setOutfit(cached);
    }

    api
      .getOutfit(params.id)
      .then((payload) => setOutfit(payload.outfit))
      .catch((caughtError) => {
        if (!cached) {
          setError(caughtError.message);
        }
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  const description = outfit?.description || '';
  const items = useMemo(() => outfit?.items || [], [outfit]);

  const tryOn = async (event) => {
    const file = event.target.files?.[0];

    if (!file || !description) {
      return;
    }

    setTryingOn(true);
    setError('');

    try {
      const payload = await api.tryOn({ file, outfitDescription: description });
      setTryOnImage(payload.imageUrl);
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setTryingOn(false);
      event.target.value = '';
    }
  };

  return (
    <AppShell>
      <section className="space-y-7">
        <Link href="/outfit-results" className="inline-flex items-center gap-2 text-xs font-bold uppercase text-mist transition hover:text-paper">
          <ArrowLeft size={16} strokeWidth={1.5} />
          Looks
        </Link>

        {loading ? <LoadingStrip label="Opening final look..." /> : null}
        {error ? <p className="rounded-[8px] border border-signal/30 bg-signal/10 px-4 py-3 text-sm font-semibold text-signal">{error}</p> : null}

        {outfit ? (
          <div className="grid gap-7 lg:grid-cols-[1.08fr_0.92fr] lg:items-start">
            <div className="space-y-5">
              <div className="atelier-glass overflow-hidden rounded-[8px]">
                <div className="relative min-h-[31rem] bg-black/30">
                  {outfit.imageUrl ? (
                    <img src={outfit.imageUrl} alt="Final outfit mannequin" className="h-full min-h-[31rem] w-full object-cover grayscale" />
                  ) : (
                    <div className="grid min-h-[31rem] place-items-center text-mist">
                      <Shirt size={60} strokeWidth={1.1} />
                    </div>
                  )}
                  <span className="absolute left-4 top-4 rounded-[8px] border border-white/10 bg-black/25 px-3 py-2 text-[0.68rem] font-semibold uppercase text-paper backdrop-blur">
                    {outfit.personaTag || 'Mayank Approved'}
                  </span>
                </div>
              </div>

              {tryOnImage ? (
                <div className="atelier-glass overflow-hidden rounded-[8px]">
                  <img src={tryOnImage} alt="Virtual try-on result" className="w-full object-cover grayscale" />
                </div>
              ) : null}
            </div>

            <aside className="atelier-glass-strong rounded-[8px] p-5 sm:p-7">
              <p className="atelier-label">Final look</p>
              <h1 className="display-font mt-2 text-5xl leading-none text-paper">Ready.</h1>
              <p className="mt-5 text-sm leading-6 text-mist">{description}</p>

              <div className="mt-7 space-y-3">
                <p className="atelier-label">Pieces</p>
                <div className="grid gap-3">
                  {items.map((item) => (
                    <div key={item.id || item._id || `${item.category}-${item.color}`} className="flex items-center gap-3 rounded-[8px] border border-white/10 bg-white/[0.04] p-3">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.subcategory || item.category} className="h-14 w-14 rounded-[8px] object-cover grayscale" loading="lazy" />
                      ) : (
                        <div className="grid h-14 w-14 place-items-center rounded-[8px] bg-white/[0.05] text-mist">
                          <Shirt size={20} strokeWidth={1.2} />
                        </div>
                      )}
                      <div>
                        <p className="text-sm capitalize text-paper">{item.subcategory || item.category}</p>
                        <p className="mt-1 text-xs capitalize text-mist">
                          {item.color} / {item.fit}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <label className="mt-7 flex min-h-12 cursor-pointer items-center justify-center gap-3 rounded-[8px] border border-white/[0.15] bg-white/[0.08] px-4 py-3 text-sm font-semibold text-paper transition hover:bg-white/[0.12]">
                <UploadCloud size={18} strokeWidth={1.5} />
                Try it on
                <input type="file" accept="image/*" onChange={tryOn} className="hidden" />
              </label>

              {tryingOn ? (
                <div className="mt-4">
                  <LoadingStrip label="Styling your try-on..." />
                </div>
              ) : null}

              <div className="mt-7 flex items-start gap-3 rounded-[8px] border border-acid/20 bg-acid/[0.08] p-4 text-sm leading-6 text-mist">
                <Sparkles size={18} strokeWidth={1.5} className="mt-1 shrink-0 text-acid" />
                White mannequin previews stay human-free. Try-on only uses the photo you upload.
              </div>
            </aside>
          </div>
        ) : null}
      </section>
    </AppShell>
  );
}
