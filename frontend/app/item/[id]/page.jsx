'use client';

import { Save } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { AppShell } from '@/components/AppShell';
import { LoadingStrip } from '@/components/LoadingStrip';
import { api } from '@/lib/api';

const toList = (value) =>
  value
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

export default function ItemPage() {
  const params = useParams();
  const [item, setItem] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getItem(params.id)
      .then((payload) => {
        setItem(payload.item);
        setForm({
          category: payload.item.category,
          subcategory: payload.item.subcategory || payload.item.category,
          color: payload.item.color,
          fit: payload.item.fit,
          style: payload.item.style,
          occasionTags: (payload.item.occasionTags || []).join(', '),
          season: (payload.item.season || []).join(', ')
        });
      })
      .catch((caughtError) => setError(caughtError.message))
      .finally(() => setLoading(false));
  }, [params.id]);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      const payload = await api.updateItem(params.id, {
        category: form.category,
        subcategory: form.subcategory,
        color: form.color,
        fit: form.fit,
        style: form.style,
        occasionTags: toList(form.occasionTags),
        season: toList(form.season)
      });
      setItem(payload.item);
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <section className="space-y-6">
        {loading ? <LoadingStrip label="Opening item..." /> : null}
        {error ? <p className="rounded-[8px] border border-signal/30 bg-signal/10 px-4 py-3 text-sm font-semibold text-signal">{error}</p> : null}

        {item && form ? (
          <div className="grid gap-7 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
            <div className="space-y-4">
              <div className="atelier-glass overflow-hidden rounded-[8px]">
                <img src={item.mannequinImageUrl || item.imageUrl} alt={item.category} className="h-[29rem] w-full object-cover grayscale sm:h-[38rem]" />
              </div>
              {item.mannequinImageUrl ? (
                <img src={item.imageUrl} alt={`${item.category} upload`} className="h-44 w-full rounded-[8px] object-cover grayscale opacity-80" />
              ) : (
                <div className="atelier-glass rounded-[8px] p-4 text-sm font-semibold text-mist">Generating mannequin...</div>
              )}
            </div>

            <form onSubmit={save} className="atelier-glass rounded-[8px] p-5 sm:p-7">
              <p className="atelier-label">Item details</p>
              <h1 className="display-font mt-2 text-5xl capitalize leading-none text-paper">{item.category}</h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-mist">
                A wardrobe piece tuned for cleaner recommendations.
              </p>

              <div className="mt-7 grid gap-5 sm:grid-cols-2">
                {['category', 'subcategory', 'color', 'fit', 'style'].map((field) => (
                  <label key={field} className="grid gap-2">
                    <span className="atelier-label">{field}</span>
                    <input
                      value={form[field]}
                      onChange={(event) => setForm({ ...form, [field]: event.target.value })}
                      className="atelier-input py-3 text-sm capitalize"
                    />
                  </label>
                ))}
                <label className="grid gap-2 sm:col-span-2">
                  <span className="atelier-label">Occasion tags</span>
                  <input
                    value={form.occasionTags}
                    onChange={(event) => setForm({ ...form, occasionTags: event.target.value })}
                    className="atelier-input py-3 text-sm"
                  />
                </label>
                <label className="grid gap-2 sm:col-span-2">
                  <span className="atelier-label">Season</span>
                  <input
                    value={form.season}
                    onChange={(event) => setForm({ ...form, season: event.target.value })}
                    className="atelier-input py-3 text-sm"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="mt-7 flex min-h-12 w-full items-center justify-center gap-3 rounded-[8px] border border-white/[0.15] bg-white/10 px-4 py-3 text-xs font-bold uppercase text-paper transition hover:bg-white/[0.15] disabled:opacity-60"
              >
                <Save size={17} strokeWidth={1.5} />
                {saving ? 'Saving...' : 'Update item'}
              </button>
            </form>
          </div>
        ) : null}
      </section>
    </AppShell>
  );
}
