import { useState } from 'react';
import { Check, Copy, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { WhatsAppIcon } from './SocialIcons';
import {
  buildWhatsAppUrl,
  BUSINESS,
  formatKes,
  type BagItem,
  type ThemePalette,
} from '../data/catalog';

interface BoxDrawerProps {
  open: boolean;
  items: BagItem[];
  theme: ThemePalette;
  onClose: () => void;
  onUpdateQty: (id: string, delta: number) => void;
  onClear: () => void;
  onWhatsAppClick?: (totalKes: number, summary: string) => void;
}

export function BoxDrawer({
  open,
  items,
  theme,
  onClose,
  onUpdateQty,
  onClear,
  onWhatsAppClick,
}: BoxDrawerProps) {
  const [eventDate, setEventDate] = useState('');
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const whatsappUrl = buildWhatsAppUrl(items, theme.name, eventDate, note);

  const handleCopy = async () => {
    const lines = [
      `${BUSINESS.name} — Order Summary`,
      ...items.map(
        (i) => `• ${i.quantity}x ${i.title} (${i.subtitle}) — ${formatKes(i.unitPrice * i.quantity)}`,
      ),
      `Colour Theme: ${theme.name}`,
      eventDate ? `Event Date: ${eventDate}` : '',
      note ? `Notes: ${note}` : '',
      `Estimated Total: ${formatKes(subtotal)}`,
      `WhatsApp: ${BUSINESS.whatsappDisplay}`,
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close your box"
        className="absolute inset-0 bg-black/60"
        onClick={onClose}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Your Box"
        className="relative z-10 flex h-full w-full max-w-[400px] flex-col bg-[#FAF5F3] text-[#1E1518] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#1E1518]/12 px-6 py-5">
          <div>
            <h2 className="font-display text-3xl font-semibold leading-none text-[#1E1518]">
              Your Box
            </h2>
            <p className="mt-1.5 text-xs text-[#5A484E]">
              {theme.name} · WhatsApp {BUSINESS.whatsappDisplay}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#1E1518]/75 transition-colors hover:bg-[#1E1518]/8"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#C93B6B]/12 text-[#9F2851]">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <h3 className="font-display text-2xl font-semibold text-[#1E1518]">
                Your box is empty.
              </h3>
              <p className="mt-2 max-w-[260px] text-sm leading-relaxed text-[#5A484E]">
                Add any indoor decor package or build a ribbon bouquet to prepare your WhatsApp order.
              </p>
              <a
                href="#packages"
                onClick={onClose}
                className="mt-6 rounded-full bg-[#1E1518] px-6 py-2.5 text-sm font-semibold text-[#FAF5F3] transition-colors hover:bg-[#9F2851]"
              >
                View packages
              </a>
            </div>
          ) : (
            <div className="space-y-5">
              <ul className="divide-y divide-[#1E1518]/12">
                {items.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-4 py-4 first:pt-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#1E1518]">{item.title}</p>
                      <p className="mt-0.5 text-xs leading-snug text-[#5A484E]">{item.subtitle}</p>
                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, -1)}
                          aria-label={`Remove one ${item.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#1E1518]/18 text-[#1E1518] transition-colors hover:bg-[#1E1518]/8"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[22px] text-center text-sm font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, 1)}
                          aria-label={`Add one more ${item.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#1E1518]/18 text-[#1E1518] transition-colors hover:bg-[#1E1518]/8"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="shrink-0 text-sm font-semibold tabular-nums text-[#1E1518]">
                      {formatKes(item.unitPrice * item.quantity)}
                    </p>
                  </li>
                ))}
              </ul>

              <div className="space-y-3 border-t border-[#1E1518]/12 pt-4">
                <div>
                  <label htmlFor="event-date" className="block text-xs font-semibold text-[#1E1518]/80">
                    Event date (optional)
                  </label>
                  <input
                    id="event-date"
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#1E1518]/18 bg-white px-3 py-2 text-sm text-[#1E1518] focus:border-[#C93B6B] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="booking-note" className="block text-xs font-semibold text-[#1E1518]/80">
                    Custom name / age / colours
                  </label>
                  <textarea
                    id="booking-note"
                    rows={2}
                    placeholder="e.g. Happy 25th Sarah, Black & Pink theme..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="mt-1 w-full resize-none rounded-lg border border-[#1E1518]/18 bg-white px-3 py-2 text-sm text-[#1E1518] placeholder:text-[#5A484E]/55 focus:border-[#C93B6B] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#1E1518]/12 bg-[#F2E7E4] px-6 py-5">
            <div className="mb-4 flex items-baseline justify-between">
              <span className="text-sm font-medium text-[#5A484E]">Estimated Total</span>
              <span className="font-display text-3xl font-bold tabular-nums text-[#1E1518]">
                {formatKes(subtotal)}
              </span>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                const summary = items.map((i) => `${i.quantity}x ${i.title}`).join(', ');
                onWhatsAppClick?.(subtotal, summary || 'Box Checkout');
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1C7448] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#155C39]"
            >
              <WhatsAppIcon className="h-4 w-4" />
              Book via WhatsApp ({BUSINESS.whatsappDisplay})
            </a>

            <div className="mt-2.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#1E1518]/18 py-2 text-xs font-medium text-[#1E1518] transition-colors hover:bg-[#1E1518]/6"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#1C7448]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy summary'}
              </button>
              <button
                type="button"
                onClick={onClear}
                className="flex items-center justify-center gap-1 rounded-full px-3 py-2 text-xs font-medium text-[#5A484E] transition-colors hover:bg-[#1E1518]/6 hover:text-[#9F2851]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
