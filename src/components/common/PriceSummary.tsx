import React, { useState } from 'react';
import {
  ShoppingCart,
  FileDown,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { useConfiguratorStore } from '../../store/configuratorStore';
import { generateConfigurationPdf } from '../../services/pdfService';

interface PriceSummaryProps {
  get3DSnapshot: () => string | null;
  get2DSnapshot: () => string | null;
}

export const PriceSummary: React.FC<PriceSummaryProps> = ({
  get3DSnapshot,
  get2DSnapshot,
}) => {
  const pricing = useConfiguratorStore((s) => s.pricing);
  const configurationId = useConfiguratorStore((s) => s.configurationId);
  const activeSection = useConfiguratorStore((s) => s.activeSection);
  const isPricingLoading = useConfiguratorStore((s) => s.isPricingLoading);
  const pricingError = useConfiguratorStore((s) => s.pricingError);
  const isCartLoading = useConfiguratorStore((s) => s.isCartLoading);
  const cartError = useConfiguratorStore((s) => s.cartError);
  const refreshPricing = useConfiguratorStore((s) => s.refreshPricing);
  const addToCart = useConfiguratorStore((s) => s.addToCart);
  const getSerializableConfiguration = useConfiguratorStore(
    (s) => s.getSerializableConfiguration
  );

  const [isPdfLoading, setIsPdfLoading] = useState(false);
  const [pdfFeedback, setPdfFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleDownloadPdf = async () => {
    setIsPdfLoading(true);
    setPdfFeedback(null);
    try {
      const cfg = getSerializableConfiguration();
      const preview3DDataUrl = get3DSnapshot();
      const preview2DDataUrl = get2DSnapshot();
      const fileName = await generateConfigurationPdf({
        configuration: cfg,
        activeSection,
        preview3DDataUrl,
        preview2DDataUrl,
      });
      setPdfFeedback({
        type: 'success',
        message: `Downloaded ${fileName}`,
      });
    } catch (err) {
      setPdfFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'PDF generation failed.',
      });
    } finally {
      setIsPdfLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Estimated Production Total
          </span>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              ${pricing.totalPrice.toFixed(2)}
            </span>
            <span className="text-xs font-medium text-slate-500">{pricing.currency}</span>
            {isPricingLoading && (
              <Loader2 className="w-4 h-4 text-slate-400 animate-spin ml-1" />
            )}
          </div>
        </div>

        <div className="text-right">
          <span className="inline-block text-[11px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
            {configurationId}
          </span>
          <p className="text-[11px] text-emerald-700 font-medium mt-1">2-Day Production</p>
        </div>
      </div>

      {/* Pricing Error State */}
      {pricingError && (
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Pricing API issue: {pricingError}</span>
          </div>
          <button
            type="button"
            onClick={() => void refreshPricing()}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-amber-300 font-medium hover:bg-amber-100"
          >
            <RefreshCw className="w-3 h-3" /> Retry
          </button>
        </div>
      )}

      {/* Itemized Pricing Lines */}
      <div className="space-y-1.5 text-xs">
        {pricing.lineItems.map((item) => (
          <div key={item.code} className="flex items-center justify-between text-slate-600 gap-2">
            <span className="truncate">{item.label}</span>
            <span className="font-mono font-medium text-slate-900 shrink-0">
              {item.amount < 0
                ? `-$${Math.abs(item.amount).toFixed(2)}`
                : `$${item.amount.toFixed(2)}`}
            </span>
          </div>
        ))}
      </div>

      {/* Primary Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2.5 pt-2">
        <button
          type="button"
          disabled={isCartLoading || isPricingLoading}
          onClick={() => void addToCart()}
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-sm font-semibold shadow-sm transition-colors"
        >
          {isCartLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ShoppingCart className="w-4 h-4" />
          )}
          Add to Cart
        </button>

        <button
          type="button"
          disabled={isPdfLoading}
          onClick={() => void handleDownloadPdf()}
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-800 text-sm font-semibold transition-colors"
        >
          {isPdfLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <FileDown className="w-4 h-4" />
          )}
          Download Config PDF
        </button>
      </div>

      {cartError && (
        <div className="flex items-center gap-2 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{cartError}</span>
        </div>
      )}

      {pdfFeedback && (
        <div
          className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs ${
            pdfFeedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {pdfFeedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{pdfFeedback.message}</span>
        </div>
      )}
    </div>
  );
};
