'use client';

import { Trash2 } from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';

export function WardrobeCard({ item, onDelete, deleting = false }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="masonry-item relative mb-7"
    >
      <button
        type="button"
        onClick={() => onDelete?.(item)}
        disabled={deleting}
        className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-[8px] border border-white/10 bg-black/45 text-mist backdrop-blur transition hover:text-paper disabled:opacity-60"
        aria-label={deleting ? 'Deleting clothing item' : 'Delete clothing item'}
      >
        <Trash2 size={16} strokeWidth={1.5} />
      </button>

      <Link href={`/item/${item._id}`} className="group block">
        <div className="atelier-glass overflow-hidden rounded-[8px]">
          <div className="aspect-[3/4] bg-black/20">
            <img
              src={item.imageUrl}
              alt={item.category}
              className="h-full w-full object-cover grayscale transition duration-700 group-hover:scale-[1.03] group-hover:grayscale-0"
            />
          </div>
        </div>
        <div className="px-1 pt-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-light uppercase text-paper">{item.subcategory || item.category}</h3>
              <p className="mt-1 text-xs capitalize text-mist">
                {item.fit} fit / {item.color}
              </p>
            </div>
            <span className="rounded-[8px] border border-white/10 bg-white/5 px-2 py-1 text-[0.68rem] capitalize text-mist">
              {item.style}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {(item.occasionTags || []).slice(0, 3).map((tag) => (
              <span key={tag} className="rounded-[8px] border border-white/10 px-2 py-1 text-[0.68rem] text-mist">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
