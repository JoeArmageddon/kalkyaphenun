'use client';

import { motion } from 'framer-motion';
import { Check, Shirt, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { AppShell } from '@/components/AppShell';
import { LoadingStrip } from '@/components/LoadingStrip';
import { VoiceButton } from '@/components/VoiceButton';
import { api, queueLooksToast, saveLatestOutfits } from '@/lib/api';

const inferTimeOfDay = (input) => {
  const normalized = input.toLowerCase();

  if (/(brunch|morning|sunrise|breakfast)/.test(normalized)) {
    return 'Morning';
  }

  if (/(afternoon|lunch|daytime|day out)/.test(normalized)) {
    return 'Afternoon';
  }

  if (/(evening|sunset|dinner|date night|party|reception)/.test(normalized)) {
    return 'Evening';
  }

  if (/(night|club|late|after dark)/.test(normalized)) {
    return 'Night';
  }

  return 'Evening';
};

const inferStyle = (input) => {
  const normalized = input.toLowerCase();

  if (/(flashy|bold|statement|party|dressy|sharp|wedding|luxury)/.test(normalized)) {
    return 'flashy';
  }

  if (/(comfy|comfortable|casual|relaxed|easy|college|gym|laid back)/.test(normalized)) {
    return 'comfy';
  }

  return 'clean';
};

const inferSeason = (input) => {
  const normalized = input.toLowerCase();

  if (/(summer|hot|humid)/.test(normalized)) {
    return 'summer';
  }

  if (/(winter|cold|chilly)/.test(normalized)) {
    return 'winter';
  }

  if (/(monsoon|rain|rainy)/.test(normalized)) {
    return 'monsoon';
  }

  if (/(spring)/.test(normalized)) {
    return 'spring';
  }

  if (/(autumn|fall)/.test(normalized)) {
    return 'autumn';
  }

  return undefined;
};

export default function HomePage() {
  const router = useRouter();
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [generatedOutfits, setGeneratedOutfits] = useState([]);
  const [showSelectionModal, setShowSelectionModal] = useState(false);
  const [savingOutfitId, setSavingOutfitId] = useState('');
  const [error, setError] = useState('');

  const generate = async (rawInput) => {
    const prompt = rawInput.trim();

    if (!prompt) {
      setError('Describe your outfit before generating.');
      return;
    }

    setError('');
    setIsLoading(true);
    setVoiceStatus('');
    setGeneratedOutfits([]);
    setShowSelectionModal(false);

    try {
      const response = await api.generateOutfit({
        occasion: prompt,
        timeOfDay: inferTimeOfDay(prompt),
        style: inferStyle(prompt),
        season: inferSeason(prompt)
      });
      setGeneratedOutfits(response.outfits || []);
      setShowSelectionModal(true);
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectOutfit = async (outfit) => {
    const outfitId = outfit._id || outfit.id;

    if (!outfitId || savingOutfitId) {
      return;
    }

    setSavingOutfitId(outfitId);
    setError('');

    try {
      const payload = await api.saveOutfit(outfit);
      saveLatestOutfits([payload.outfit]);
      queueLooksToast('Added to your looks');
      setShowSelectionModal(false);
      setGeneratedOutfits([]);
      router.push('/outfit-results');
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setSavingOutfitId('');
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    await generate(inputText);
  };

  return (
    <AppShell>
      <section className="flex min-h-[calc(100dvh-10rem)] items-center justify-center py-8">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-2xl">
          <form
            onSubmit={submit}
            className="atelier-glass-strong relative overflow-hidden rounded-[28px] px-6 py-10 shadow-[0_28px_120px_rgba(0,0,0,0.48)] sm:px-10 sm:py-12"
          >
            <div className="pointer-events-none absolute inset-x-[14%] top-0 h-32 rounded-full bg-[radial-gradient(circle,rgba(201,215,192,0.2),transparent_72%)] blur-3xl" />
            <div className="pointer-events-none absolute bottom-[-5rem] right-[-2rem] h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(215,200,221,0.16),transparent_68%)] blur-3xl" />

            <div className="relative z-10 flex flex-col items-center text-center">
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                <p className="atelier-label">Voice-first stylist</p>
                <h1 className="display-font max-w-[10ch] text-5xl leading-[0.94] text-paper sm:text-6xl">
                  Tell it. Type it. Wear it.
                </h1>
                <p className="mx-auto max-w-md text-sm leading-6 text-mist">
                  Speak first for the fastest flow, or type your vibe when you want more control.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.08 }}
                className="mt-10 flex flex-col items-center"
              >
                <VoiceButton
                  variant="hero"
                  showStatus={false}
                  disabled={isLoading}
                  onListeningChange={setIsListening}
                  onStatusChange={setVoiceStatus}
                  onError={(message) => {
                    setError(message || "Couldn't hear that, try again.");
                  }}
                  onText={async (text) => {
                    setInputText(text);
                    await generate(text);
                  }}
                />
                <p className="mt-5 min-h-6 text-sm font-semibold text-mist" aria-live="polite">
                  {isListening ? 'Listening...' : voiceStatus || 'Tap the mic to speak your outfit request.'}
                </p>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }} className="mt-8 w-full">
                <label className="sr-only" htmlFor="outfit-input">
                  Describe your outfit
                </label>
                <input
                  id="outfit-input"
                  value={inputText}
                  onChange={(event) => {
                    setInputText(event.target.value);
                    setError('');
                  }}
                  disabled={isLoading}
                  placeholder="Describe your outfit... (e.g. date night, college casual)"
                  className="w-full rounded-[20px] border border-white/12 bg-white/[0.06] px-5 py-4 text-center text-base text-paper outline-none transition placeholder:text-mist/45 focus:border-white/30 focus:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-60"
                />
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-5 w-full">
                <button
                  type="submit"
                  disabled={isLoading || !inputText.trim()}
                  className="group flex min-h-14 w-full items-center justify-center rounded-[20px] border border-white/[0.14] bg-white/[0.1] px-5 py-4 text-xs font-bold uppercase tracking-[0.18em] text-paper transition hover:bg-white/[0.14] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Generate Outfit
                </button>
              </motion.div>

              <div className="mt-5 w-full">
                {isLoading ? <LoadingStrip label="Styling your outfit..." /> : null}
                {error ? <p className="mt-3 rounded-[16px] border border-[rgba(227,165,157,0.28)] bg-[rgba(227,165,157,0.12)] px-4 py-3 text-sm font-semibold text-[#f0c0b9]">{error}</p> : null}
              </div>

              <p className="mt-5 text-xs uppercase tracking-[0.16em] text-mist/70">
                Voice is primary. Text is always editable as backup.
              </p>
            </div>
          </form>
        </motion.div>
      </section>

      {showSelectionModal ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 px-4 py-4 backdrop-blur-sm sm:items-center sm:py-6">
          <div className="atelier-glass-strong my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="atelier-label">Choose one look</p>
                <h2 className="display-font mt-2 text-4xl leading-none text-paper">Save your pick.</h2>
                <p className="mt-3 max-w-xl text-sm leading-6 text-mist">Your generated outfits are ready. Select one look to save it to your Looks tab.</p>
              </div>
              <button
                type="button"
                disabled={Boolean(savingOutfitId)}
                onClick={() => setShowSelectionModal(false)}
                className="grid h-11 w-11 place-items-center rounded-[16px] border border-white/10 text-mist transition hover:text-paper disabled:opacity-50"
                aria-label="Close outfit selection"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            <div className="mt-6 overflow-y-auto pr-1">
              {generatedOutfits.length === 0 ? (
                <div className="rounded-[20px] border border-white/10 bg-white/[0.04] px-5 py-6 text-sm text-mist">
                  No outfit previews were returned. Close this modal and generate again.
                </div>
              ) : null}

              <div className="grid gap-5 md:grid-cols-3">
                {generatedOutfits.map((outfit, index) => {
                const outfitId = outfit._id || outfit.id;
                const isSaving = savingOutfitId === outfitId;

                return (
                  <button
                    key={outfitId}
                    type="button"
                    disabled={Boolean(savingOutfitId)}
                    onClick={() => handleSelectOutfit(outfit)}
                    className="atelier-glass overflow-hidden rounded-[24px] border border-white/10 text-left transition hover:border-white/30 disabled:opacity-60"
                  >
                    <div className="relative h-72 bg-black/35">
                      {outfit.imageUrl ? (
                        <img src={outfit.imageUrl} alt={`Generated outfit option ${index + 1}`} className="h-full w-full object-cover" />
                      ) : (
                        <div className="grid h-full place-items-center text-mist">
                          <Shirt size={54} strokeWidth={1.2} />
                        </div>
                      )}
                      <span className="absolute left-4 top-4 rounded-[8px] bg-white/[0.12] px-3 py-2 text-[0.68rem] font-semibold text-paper backdrop-blur">
                        Look {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-black/50 px-3 py-2 text-xs font-semibold text-paper backdrop-blur">
                        <Check size={14} strokeWidth={1.6} />
                        {isSaving ? 'Saving...' : 'Select this look'}
                      </span>
                    </div>
                    <div className="space-y-3 p-5">
                      <p className="atelier-label">{outfit.personaTag || 'Generated option'}</p>
                      <p className="text-sm leading-6 text-mist">{outfit.description}</p>
                    </div>
                  </button>
                );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
