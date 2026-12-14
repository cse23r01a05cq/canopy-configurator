# 10x10 Custom Logo Canopy Tent — 3D Interactive Product Configurator

A full-stack, interactive 3D + 2D product configurator inspired by the [MVP Visuals 10x10 Custom Canopy Tent](https://mvpvisuals.com/products/10x10-custom-canopy-tent) customization experience. Built with React, TypeScript, Three.js / React Three Fiber, Fabric.js, Zustand, Tailwind CSS, jsPDF, and Node.js + Express.

---

## Features

- **Real GLB 3D Tent Rendering (`public/models/`)**:
  - Loads supplied `.glb` canopy models (`Tent_8_8.glb`, `Tent 6.5_6.5.glb`, `Tent_5_5.glb`) via React Three Fiber and `@react-three/drei`.
  - Automatic centering, ground alignment, dynamic scale normalization, OrbitControls, studio lighting, shadows, and camera angle presets (`3/4`, `Front`, `Side`, `Top`, `Reset`).
  - Reusable node/material mapping system (`src/utils/modelMapping.ts`) handles geometry/material differences across all three supplied GLBs.
- **Independent Product & Hardware Configuration**:
  - **Frame Kits**: Canopy with Frame (`$849` base), Canopy Only (No Frame), Canopy with Light-Up Frame (with glowing LED truss strips and interior lighting).
  - **Side Walls**: None, 1 Wall (Single/Double-Sided Print), 3 Walls (Single/Double-Sided Print).
  - **Half Walls**: None, Set of 2 (Single/Double-Sided Print).
- **Synchronized 2D Fabric.js Editor & 3D Preview**:
  - Centralized Zustand configuration state (`src/store/configuratorStore.ts`).
  - Live 2D editing per independent tent section (`roof`, `frontWall`, `leftWall`, `rightWall`, `halfWalls`) with drag, resize, rotate, inline text editing, PNG/JPG/SVG logo upload (max 5 MB), font family/size/color controls, layer deletion, and undo/reset.
  - Real-time texture compositing onto both the GLB roof/valance UV atlas (`flipY = false`) and dynamically fitted 3D wall panels.
- **Backend Dynamic Pricing API (`POST /api/pricing/calculate`)**:
  - All variant pricing and customization surcharges live in `server/services/pricingEngine.ts` (isolated from React UI components) with loading and error/retry states.
- **Mock Shopify Cart Integration (`POST /api/cart/add`)**:
  - Isolated mock Shopify Storefront service (`server/services/shopifyService.ts`) recording `configurationId`, variant SKU, itemized pricing, uploaded asset metadata, and full configuration JSON. *(Explicitly mocked — no real Shopify checkout or order is created.)*
- **Production Summary PDF Export (`jsPDF`)**:
  - Generates a downloadable specification PDF (`src/services/pdfService.ts`) containing Configuration ID, timestamp, hardware selections, section color swatches, logo/text placement metrics, itemized pricing, and live **3D + 2D preview screenshots**.
- **Embeddable Iframe Mode**:
  - Supports `?embed=true` and `/embed` routes with zero dependency on parent page CSS.

---

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide React
- **3D Engine**: Three.js, `@react-three/fiber`, `@react-three/drei`
- **2D Canvas**: Fabric.js v6
- **State Management**: Zustand
- **PDF Export**: jsPDF
- **Backend**: Node.js, Express, CORS, `tsx`

---

## Installation & Running Locally

### 1. Install dependencies
```bash
npm install
```

### 2. Start both Frontend (Vite) and Backend (Express)
```bash
npm run dev
```
- **Frontend UI**: `http://localhost:5173`
- **Embeddable Iframe Route**: `http://localhost:5173/?embed=true` (or `/embed`)
- **Backend API**: `http://localhost:4000` (proxied automatically via `/api` in Vite)

### Individual Scripts
- `npm run dev:server` — Run Express API (`server/server.ts`) on port `4000`
- `npm run dev:client` — Run Vite dev server on port `5173`
- `npm run build` — Typecheck (`tsc --noEmit`) and build production frontend (`dist/`)

---

## Architecture & Reusability

```text
src/
  components/
    configurator/   # ProductOptions, ColorPicker, LogoUploader, TextEditor, PositionControls, Configurator
    editor/         # Fabric.js 2D CanvasEditor synchronized with Zustand
    preview/        # Three.js Scene + GLB Tent3D viewer with wall attachment & LED kit
    common/         # PriceSummary & Mock Shopify Cart drawer
  store/            # Centralized Zustand store + undo history + API actions
  services/         # pricingService, shopifyService, pdfService (clean API boundaries)
  utils/            # modelMapping (GLB inspector/mapper), sectionSpecs, textureCompositor
  types/            # Shared TypeScript interfaces for client & server
server/
  routes/           # Express endpoints (/api/pricing, /api/cart)
  services/         # pricingEngine (catalog & rules), shopifyService (mock storefront store)
  server.ts         # Express app entrypoint
public/
  models/           # Extracted GLB 3D models (Tent_8_8.glb, Tent 6.5_6.5.glb, Tent_5_5.glb)
```

### Extending to Future Products (Shoes, Furniture, Apparel)
- **Section Specs (`src/utils/sectionSpecs.ts`)**: New products only declare their own `SectionSpec` dimensions and option lists.
- **GLB Mapper (`src/utils/modelMapping.ts`)**: Material/node role resolution decouples React components from specific mesh names.
- **Pricing Catalog (`server/services/pricingEngine.ts`)**: Keyed by `productId`, allowing multi-product pricing rules without touching UI code.

---

## Configuration Data Structure

```json
{
  "configurationId": "CFG-26A9K2P",
  "productId": "custom-canopy-10x10",
  "productName": "10x10 Logo Canopy Tent",
  "modelKey": "tent-8x8",
  "frameOption": "with-frame",
  "sideWallOption": "3-walls-single",
  "halfWallOption": "set-of-2-single",
  "sections": {
    "roof": { "id": "roof", "label": "Roof & Valance", "color": "#FFFFFF", "elements": [] },
    "frontWall": { "id": "frontWall", "label": "Back Wall (Main)", "color": "#FFFFFF", "elements": [] },
    "leftWall": { "id": "leftWall", "label": "Left Side Wall", "color": "#FFFFFF", "elements": [] },
    "rightWall": { "id": "rightWall", "label": "Right Side Wall", "color": "#FFFFFF", "elements": [] },
    "halfWalls": { "id": "halfWalls", "label": "Half Walls (Set of 2)", "color": "#FFFFFF", "elements": [] }
  },
  "customizations": [],
  "pricing": {
    "basePrice": 849,
    "variantCosts": 568,
    "customizationCost": 0,
    "totalPrice": 1417,
    "currency": "USD",
    "lineItems": []
  }
}
```

---

## APIs & Integration Boundaries

### Dynamic Pricing API (`POST /api/pricing/calculate`)
Accepts `productId`, `frameOption`, `sideWallOption`, `halfWallOption`, and `sections`, and returns itemized `lineItems`, `basePrice`, `variantCosts`, `customizationCost`, and `totalPrice`. Base kit starts at `$849`, with dynamic adjustments for:
- Canopy-only (`-$260`) or Light-Up LED Frame (`+$195`)
- 1 or 3 Full Side Walls (Single-Sided vs. Double-Sided print)
- Set of 2 Half Walls (Single-Sided vs. Double-Sided print)
- Non-white dye-sublimation colors, multi-panel graphic setup, extended artwork elements, and double-sided wall graphic proofing.

### Mock Shopify Integration (`POST /api/cart/add`)
`server/services/shopifyService.ts` and `src/services/shopifyService.ts` isolate all cart operations. Submitting **Add to Cart** sends `productId`, `selectedVariant` (SKU + options), `finalPrice`, `configurationId`, `uploadedAssets`, and full `configuration` JSON. To connect a live Shopify store, swap `MockShopifyCartStore.addItem` with a Shopify Storefront GraphQL `cartLinesAdd` mutation attaching custom attributes and uploaded asset CDN URLs.

### PDF Generation (`src/services/pdfService.ts`)
Uses `jsPDF` client-side to compile the production summary with the WebGL 3D screenshot (`preserveDrawingBuffer: true`), active 2D Fabric canvas snapshot, color swatches, artwork coordinates, and itemized pricing bound to `configurationId`.

---

## Iframe Embedding

Embed the configurator on any external page or Shopify theme section with:

```html
<iframe
  src="http://localhost:5173/?embed=true"
  title="10x10 Custom Logo Canopy Tent Configurator"
  width="100%"
  height="860"
  style="border: 1px solid #e2e8f0; border-radius: 16px;"
  loading="lazy"
></iframe>
```

---

## Known Limitations

- The supplied GLB archives contain the canopy fabric roof/valance and aluminum leg/truss frame, without baked side/half wall geometries; full walls and half walls are dynamically generated in Three.js anchored to each GLB's inspected bounding box and eave height.
- Cart persistence uses an in-memory mock Express store (reset on server restart) rather than a live Shopify Storefront checkout session.
- Uploaded logo images are stored as base64 Data URLs in configuration state rather than uploaded to an external object store (e.g., S3/Shopify Files).
