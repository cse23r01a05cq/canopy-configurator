import React from 'react';
import { X, ShoppingBag, Trash2, Info, Tag } from 'lucide-react';
import { useConfiguratorStore } from '../../store/configuratorStore';

export const Cart: React.FC = () => {
  const isCartOpen = useConfiguratorStore((s) => s.isCartOpen);
  const cartItems = useConfiguratorStore((s) => s.cartItems);
  const lastCartNotice = useConfiguratorStore((s) => s.lastCartNotice);
  const setCartOpen = useConfiguratorStore((s) => s.setCartOpen);
  const removeCartItem = useConfiguratorStore((s) => s.removeCartItem);

  if (!isCartOpen) return null;

  const subtotal = cartItems.reduce((acc, item) => acc + item.finalPrice, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-slate-900" />
            <h2 className="text-base font-bold text-slate-900">
              Configured Cart ({cartItems.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mock Shopify Integration Banner */}
        <div className="mx-5 mt-4 p-3 rounded-xl bg-blue-50 border border-blue-200 flex items-start gap-2.5 text-xs text-blue-900">
          <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Mock Shopify Storefront Integration</p>
            <p className="text-blue-700 mt-0.5 leading-relaxed">
              {lastCartNotice ||
                'Items are stored in the Express mock cart with full configuration JSON & asset refs. No real Shopify order or checkout is created.'}
            </p>
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {cartItems.length === 0 ? (
            <div className="text-center py-14 text-slate-400">
              <ShoppingBag className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm font-medium text-slate-600">Your cart is empty</p>
              <p className="text-xs mt-1">
                Customize your 10x10 canopy tent and click Add to Cart.
              </p>
            </div>
          ) : (
            cartItems.map((item) => (
              <div
                key={item.cartItemId}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{item.productName}</h3>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono bg-white border border-slate-200 px-2 py-0.5 rounded-md text-slate-700">
                        <Tag className="w-3 h-3" /> {item.configurationId}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {item.selectedVariant.sku}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void removeCartItem(item.cartItemId)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Selected Options */}
                <div className="text-xs text-slate-600 space-y-1 bg-white p-2.5 rounded-xl border border-slate-200/70">
                  <div>
                    <span className="font-semibold text-slate-800">Frame:</span>{' '}
                    {item.selectedVariant.frameOption}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Side Walls:</span>{' '}
                    {item.selectedVariant.sideWallOption}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Half Walls:</span>{' '}
                    {item.selectedVariant.halfWallOption}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <span className="font-semibold text-slate-800">Roof Color:</span>
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-slate-300 inline-block"
                      style={{ backgroundColor: item.customizationSummary.roofColor }}
                    />
                    <span className="font-mono text-[11px]">
                      {item.customizationSummary.roofColor}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Artwork:</span>{' '}
                    {item.customizationSummary.totalLogos} logo(s),{' '}
                    {item.customizationSummary.totalTexts} text layer(s)
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-slate-400 truncate max-w-[200px]">
                    {item.shopifyMockLineId}
                  </span>
                  <span className="text-base font-bold text-slate-900">
                    ${item.finalPrice.toFixed(2)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-600">Mock Cart Subtotal</span>
            <span className="text-xl font-bold text-slate-900">${subtotal.toFixed(2)} USD</span>
          </div>
          <button
            type="button"
            disabled={cartItems.length === 0}
            onClick={() => setCartOpen(false)}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-sm font-semibold transition-colors"
          >
            Continue Customizing
          </button>
        </div>
      </div>
    </div>
  );
};
