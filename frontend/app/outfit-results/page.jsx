'use client';

import { Heart, Shirt, Trash2, UploadCloud } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import { AppShell } from '@/components/AppShell';
import { LoadingStrip } from '@/components/LoadingStrip';
import { api, consumeLooksToast, getLatestOutfits, removeLatestOutfit } from '@/lib/api';

export default function OutfitResultsPage() {
  const router = useRouter();
  const [outfits, setOutfits] = useState([]);
  const [selectedOutfit, setSelectedOutfit] = useState(null);
  const [tryOnImage, setTryOnImage] = useState('');
  const [loading, setLoading] = useState(true);
  const [tryingOn, setTryingOn] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    const nextToast = consumeLooksToast();

    if (nextToast) {
      setToast(nextToast);
    }

    const latest = getLatestOutfits();
    setOutfits(latest);
    setSelectedOutfit(latest[0] || null);

    api
      .outfitHistory()
      .then((payload) => {
        if (payload.outfits.length > 0) {
          setOutfits(payload.outfits);
          setSelectedOutfit(payload.outfits[0]);
        }
      })
      .catch((caughtError) => setError(caughtError.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!toast) {
      return undefined;
    }

    const timer = window.setTimeout(() => setToast(''), 2500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const selectedDescription = useMemo(() => selectedOutfit?.description || '', [selectedOutfit]);

  const favorite = async (outfit) => {
    const nextOutfit = { ...outfit, isFavorite: !outfit.isFavorite };
    setOutfits((current) => current.map((item) => (item._id === nextOutfit._id ? nextOutfit : item)));
    setSelectedOutfit(nextOutfit);
  };

  const tryOn = async (event) => {
    const file = event.target.files?.[0];

    if (!file || !selectedDescription) {
      return;
    }

    setTryingOn(true);
    setError('');

    try {
      const payload = await api.tryOn({ file, outfitDescription: selectedDescription });
      setTryOnImage(payload.imageUrl);
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setTryingOn(false);
      event.target.value = '';
    }
  };

  const deleteOutfit = async (outfit) => {
    if (!window.confirm('Delete this look from your saved results?')) {
      return;
    }

    setDeletingId(outfit._id);
    setError('');

    try {
      await api.deleteOutfit(outfit._id);

      setOutfits((current) => {
        const next = current.filter((item) => item._id !== outfit._id);
        setSelectedOutfit((selected) => (selected?._id === outfit._id ? next[0] || null : selected));
        return next;
      });

      removeLatestOutfit(outfit._id);

      if (selectedOutfit?._id === outfit._id) {
        setTryOnImage('');
      }
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setDeletingId('');
    }
  };

  return (
    <AppShell>
      <section className="space-y-8">
        <div>
          <p className="atelier-label">Curated selection</p>
          <h1 className="display-font mt-2 max-w-xs text-4xl leading-tight text-paper">Your looks.</h1>
        </div>

        {loading ? <LoadingStrip label="Styling your outfit..." /> : null}
        {toast ? <p className="rounded-[8px] border border-acid/30 bg-acid/10 px-4 py-3 text-sm font-semibold text-acid">{toast}</p> : null}
        {error ? <p className="rounded-[8px] border border-signal/30 bg-signal/10 px-4 py-3 text-sm font-semibold text-signal">{error}</p> : null}

        <div className="grid gap-7 lg:grid-cols-[1fr_21rem]">
          <div className="grid gap-7 md:grid-cols-2">
            {outfits.map((outfit, index) => (
              <article
                key={outfit._id}
                onClick={() => router.push(`/final-look/${outfit._id || outfit.id}`)}
                className={`atelier-glass cursor-pointer overflow-hidden rounded-[8px] transition ${
                  selectedOutfit?._id === outfit._id ? 'ring-1 ring-acid/40' : ''
                }`}
              >
                <div className="relative h-72 bg-black/35">
                  {outfit.imageUrl ? (
                    <img src={outfit.imageUrl} alt="Generated outfit" className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full place-items-center text-mist">
                      <Shirt size={54} strokeWidth={1.2} />
                    </div>
                  )}
                  <span className="absolute left-4 top-4 rounded-[8px] bg-white/[0.12] px-3 py-2 text-[0.68rem] font-semibold text-paper backdrop-blur">
                    {outfit.personaTag || 'Mayank Approved'}
                  </span>
                </div>
                <div className="space-y-4 p-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="atelier-label">Look {String(index + 1).padStart(2, '0')}</p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          favorite(outfit);
                        }}
                        className="grid h-10 w-10 place-items-center rounded-[8px] border border-white/10 text-mist transition hover:text-paper"
                        aria-label="Favorite outfit"
                      >
                        <Heart size={18} fill={outfit.isFavorite ? '#e3a59d' : 'none'} strokeWidth={1.4} />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === outfit._id}
                        onClick={(event) => {
                          event.stopPropagation();
                          deleteOutfit(outfit);
                        }}
                        className="grid h-10 w-10 place-items-center rounded-[8px] border border-white/10 text-mist transition hover:text-paper disabled:opacity-60"
                        aria-label={deletingId === outfit._id ? 'Deleting look' : 'Delete look'}
                      >
                        <Trash2 size={18} strokeWidth={1.4} />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm leading-6 text-mist">{outfit.description}</p>
                </div>
              </article>
            ))}
          </div>

          <aside className="atelier-glass h-fit rounded-[8px] p-5">
            <p className="atelier-label">Virtual fitting</p>
            <h2 className="display-font mt-2 text-3xl text-paper">Try-on.</h2>
            <p className="mt-3 text-sm leading-6 text-mist">Upload your photo for the selected look.</p>
            <label className="mt-5 flex min-h-12 cursor-pointer items-center justify-center gap-3 rounded-[8px] border border-white/[0.15] bg-white/[0.08] px-4 py-3 text-sm font-semibold text-paper transition hover:bg-white/[0.12]">
              <UploadCloud size={18} strokeWidth={1.5} />
              Upload photo
              <input type="file" accept="image/*" onChange={tryOn} className="hidden" />
            </label>
            {tryingOn ? (
              <div className="mt-4">
                <LoadingStrip label="Styling your try-on..." />
              </div>
            ) : null}
            {tryOnImage ? <img src={tryOnImage} alt="Virtual try-on" className="mt-5 w-full rounded-[8px] object-cover" /> : null}
          </aside>
        </div>

        {!loading && outfits.length === 0 ? (
          <div className="atelier-glass rounded-[8px] p-7">
            <h2 className="display-font text-3xl text-paper">No looks yet.</h2>
            <p className="mt-3 text-sm leading-6 text-mist">Generate the first look from the stylist.</p>
          </div>
        ) : null}
      </section>
    </AppShell>
  );
}
