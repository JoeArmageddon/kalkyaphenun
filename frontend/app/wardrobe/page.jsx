'use client';

import { Plus, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { AppShell } from '@/components/AppShell';
import { LoadingStrip } from '@/components/LoadingStrip';
import { WardrobeCard } from '@/components/WardrobeCard';
import { api } from '@/lib/api';

const categories = ['All', 'Tops', 'Bottoms', 'Outerwear', 'Footwear', 'Accessories'];
const categoryTerms = {
  Tops: ['top', 'shirt', 'tee', 't-shirt', 'kurta', 'blouse'],
  Bottoms: ['bottom', 'pant', 'trouser', 'jean', 'skirt', 'jogger'],
  Outerwear: ['outerwear', 'coat', 'jacket', 'blazer', 'hoodie'],
  Footwear: ['footwear', 'sneaker', 'loafer', 'shoe', 'sandal', 'juttis'],
  Accessories: ['accessory', 'shoes', 'shoe', 'bag', 'belt', 'watch']
};

export default function WardrobePage() {
  const [items, setItems] = useState([]);
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [error, setError] = useState('');

  const loadItems = async () => {
    try {
      const payload = await api.listWardrobe();
      setItems(payload.items);
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const filteredItems = useMemo(() => {
    if (category === 'All') {
      return items;
    }

    const terms = categoryTerms[category] || [];
    return items.filter((item) => {
      const searchable = `${item.category || ''} ${item.subcategory || ''}`.toLowerCase();
      return terms.some((term) => searchable.includes(term));
    });
  }, [category, items]);

  const upload = async (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setUploading(true);
    setError('');

    try {
      await api.uploadClothing(file);
      await loadItems();
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const deleteItem = async (item) => {
    if (!window.confirm(`Delete ${item.subcategory || item.category}?`)) {
      return;
    }

    setDeletingId(item._id);
    setError('');

    try {
      await api.deleteItem(item._id);
      setItems((current) => current.filter((entry) => entry._id !== item._id));
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setDeletingId('');
    }
  };

  return (
    <AppShell>
      <section className="space-y-7">
        <div className="flex items-start justify-between gap-5">
          <div>
            <p className="atelier-label">Wardrobe</p>
            <h1 className="display-font mt-2 text-4xl leading-tight text-paper">Your archive.</h1>
          </div>
          <button type="button" className="grid h-11 w-11 place-items-center rounded-[8px] text-mist">
            <Search size={19} strokeWidth={1.4} />
          </button>
        </div>

        <div className="-mx-4 overflow-x-auto px-4">
          <div className="flex min-w-max gap-3 border-b border-white/10 pb-3">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={`rounded-[8px] px-3 py-2 text-xs font-semibold transition ${
                  category === item ? 'text-paper' : 'text-mist hover:text-paper'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <label className="atelier-glass flex cursor-pointer items-center justify-center gap-3 rounded-[8px] px-5 py-4 text-sm font-semibold text-paper transition hover:bg-white/10">
          <Plus size={18} strokeWidth={1.5} />
          Add clothing
          <input type="file" accept="image/*" onChange={upload} className="hidden" />
        </label>

        <div className="grid gap-4">
          {uploading ? <LoadingStrip label="Generating mannequin..." /> : null}
          {error ? <p className="rounded-[8px] border border-signal/30 bg-signal/10 px-4 py-3 text-sm font-semibold text-signal">{error}</p> : null}
        </div>

        {loading ? (
          <LoadingStrip label="Opening wardrobe..." />
        ) : filteredItems.length ? (
          <div className="masonry">
            {filteredItems.map((item) => (
              <WardrobeCard key={item._id} item={item} onDelete={deleteItem} deleting={deletingId === item._id} />
            ))}
          </div>
        ) : (
          <div className="atelier-glass rounded-[8px] p-7">
            <h2 className="display-font text-3xl text-paper">No garments yet.</h2>
            <p className="mt-3 text-sm leading-6 text-mist">Add one image to begin building tomorrow's look.</p>
          </div>
        )}
      </section>
    </AppShell>
  );
}
