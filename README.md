# ⛺ 10×10 Custom Logo Canopy Tent Configurator

### Interactive 3D Product Customization | Full-Stack Web Application

<p align="center">
  <a href="https://canopy-configurator-lime.vercel.app/">
    <img src="https://img.shields.io/badge/🚀_LIVE_DEMO-Try_Configurator-16A34A?style=for-the-badge" alt="Live Demo"/>
  </a>
</p>

<p align="center">
  <a href="https://github.com/cse23r01a05cq/canopy-configurator">
    <img src="https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github" alt="GitHub Repository"/>
  </a>
</p>

A full-stack interactive product configurator that allows users to design and customize their own branded canopy tents through a synchronized **3D product preview and 2D canvas editor**.

Built using React, TypeScript, Three.js, React Three Fiber, Fabric.js, Zustand, and Node.js. The application supports real-time product customization, logo uploads, dynamic pricing, PDF specification generation, and an embeddable configurator interface.

Inspired by the [MVP Visuals 10×10 Custom Canopy Tent](https://mvpvisuals.com/products/10x10-custom-canopy-tent) customization experience.

---

## ✨ Key Features

### 🏕️ Interactive 3D Product Visualization
- Loads real GLB canopy models using Three.js and React Three Fiber.
- Supports multiple tent model sizes: 8×8, 6.5×6.5, and 5×5.
- Automatic model centering, scaling, and ground alignment.
- Interactive rotation and zoom using OrbitControls.
- Dedicated camera presets: 3/4 View, Front, Side, Top, and Reset.
- Studio lighting, shadows, and realistic material rendering.
- Dynamic side-wall and half-wall generation based on model dimensions.

### 🎨 Advanced Product Customization
- **Frame Kits:** Canopy with Frame, Canopy Only, and Light-Up LED Frame.
- **Full Side Walls:** None, 1 Wall, or 3 Walls.
- **Half Walls:** None or Set of 2.
- Single-sided and double-sided printing options.
- Independent customization of individual tent sections.
- Color selection and branded artwork placement.

### 🖌️ Synchronized 2D Design Editor
- Fabric.js-powered canvas editor.
- Separate editing areas for:
  - Roof and Valance
  - Back Wall
  - Left Side Wall
  - Right Side Wall
  - Half Walls
- Upload custom PNG, JPG, and SVG logos (up to 5 MB).
- Add and edit text with font, size, and color controls.
- Drag, resize, and rotate design elements.
- Layer management, deletion, undo, and reset.
- Real-time synchronization between 2D artwork and 3D tent textures.

### 💰 Dynamic Pricing Engine
- Backend-driven pricing calculations using Express.js.
- Independent pricing logic separated from frontend components.
- Automatic calculation of hardware and customization charges.
- Itemized pricing breakdown.
- Loading, error, and retry handling.

### 🛒 Mock Shopify Cart Integration
- Add customized products to the cart.
- Generate unique configuration IDs.
- Store selected variants, SKU information, and pricing.
- Preserve uploaded asset metadata and complete configuration JSON.
- Isolated storefront service designed for future Shopify integration.

### 📄 PDF Specification Export
Generate downloadable product specification PDFs containing:
- Configuration ID and timestamp.
- Selected frame and hardware options.
- Section colors and artwork details.
- Logo and text placement information.
- Itemized pricing breakdown.
- 3D product preview and 2D design screenshots.

### 🌐 Embeddable Configurator
- Supports `?embed=true` and `/embed` routes.
- Can be embedded into external websites using an iframe.
- Isolated styling to avoid conflicts with parent-page CSS.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| Styling | Tailwind CSS |
| 3D Rendering | Three.js, React Three Fiber, Drei |
| 2D Editor | Fabric.js v6 |
| State Management | Zustand |
| Backend | Node.js, Express.js |
| PDF Generation | jsPDF |
| Icons | Lucide React |
| Development | npm, tsx |

---

## 🏗️ Project Architecture

```text
canopy-configurator/
│
├── src/
│   ├── components/
│   │   ├── configurator/
│   │   │   ├── ProductOptions
│   │   │   ├── ColorPicker
│   │   │   ├── LogoUploader
│   │   │   ├── TextEditor
│   │   │   └── PositionControls
│   │   │
│   │   ├── editor/
│   │   │   └── CanvasEditor
│   │   │
│   │   ├── preview/
│   │   │   ├── Scene
│   │   │   └── Tent3D
│   │   │
│   │   └── common/
│   │       ├── PriceSummary
│   │       └── CartDrawer
│   │
│   ├── store/
│   │   └── configuratorStore.ts
│   │
│   ├── services/
│   │   ├── pricingService.ts
│   │   ├── shopifyService.ts
│   │   └── pdfService.ts
│   │
│   ├── utils/
│   │   ├── modelMapping.ts
│   │   ├── sectionSpecs.ts
│   │   └── textureCompositor.ts
│   │
│   └── types/
│
├── server/
│   ├── routes/
│   │   ├── pricing.ts
│   │   └── cart.ts
│   │
│   ├── services/
│   │   ├── pricingEngine.ts
│   │   └── shopifyService.ts
│   │
│   └── server.ts
│
├── public/
│   └── models/
│       ├── Tent_8_8.glb
│       ├── Tent 6.5_6.5.glb
│       └── Tent_5_5.glb
│
├── package.json
└── README.md
```

---

## ⚙️ Getting Started

### Prerequisites

- Node.js (18 or later recommended)
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/cse23r01a05cq/canopy-configurator.git
```

### 2. Navigate to the Project

```bash
cd canopy-configurator
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start Frontend and Backend

```bash
npm run dev
```

### 5. Open the Application

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:4000 |
| Embedded Mode | http://localhost:5173/?embed=true |

### Individual Commands

```bash
npm run dev:client
```

Starts the Vite frontend.

```bash
npm run dev:server
```

Starts the Express backend.

```bash
npm run build
```

Runs TypeScript type checking and builds the production frontend.

---

## 🔌 API Endpoints

### Dynamic Pricing

`POST /api/pricing/calculate`

Calculates the total product price based on:

- Product selection.
- Frame configuration.
- Side-wall and half-wall options.
- Fabric colors and artwork customizations.
- Printing and design surcharges.

Returns the base price, variant costs, customization costs, line items, and final price.

### Cart Integration

`POST /api/cart/add`

Accepts:
- Product ID.
- Selected variant and SKU.
- Final product price.
- Configuration ID.
- Uploaded asset metadata.
- Complete configuration JSON.

**Note:** The current implementation uses a mock Shopify integration. It does not create real Shopify orders or initiate checkout.

---

## 🔗 Iframe Integration

The configurator can be embedded into an external website or Shopify theme.

```html
<iframe
  src="https://canopy-configurator-lime.vercel.app/?embed=true"
  title="10x10 Custom Logo Canopy Tent Configurator"
  width="100%"
  height="860"
  style="border: 1px solid #e2e8f0; border-radius: 16px;"
  loading="lazy">
</iframe>
```

For local development:

```html
<iframe
  src="http://localhost:5173/?embed=true"
  width="100%"
  height="860">
</iframe>
```

---

## 🧩 Architecture & Extensibility

The application follows a modular architecture designed to support future product configurators.

| Module | Responsibility |
|---|---|
| Section Specs | Defines product sections, dimensions, and customization options |
| GLB Model Mapper | Resolves 3D model nodes and materials independently of mesh names |
| Zustand Store | Centralizes configuration state and undo history |
| Texture Compositor | Synchronizes artwork with 3D product surfaces |
| Pricing Engine | Maintains product-specific pricing rules |
| PDF Service | Generates downloadable product specifications |

### Extending to Other Products

The architecture can be extended to support products such as:

- Furniture
- Shoes
- Apparel
- Promotional displays
- Custom merchandise

New products can define their own section specifications, model mappings, and pricing rules without requiring a complete redesign of the configurator.

---

## ⚠️ Current Limitations

- The supplied GLB models contain roof, valance, and aluminum frame geometries. Side walls and half walls are dynamically generated in Three.js.
- Shopify integration is currently mocked. No real checkout or order creation is supported.
- Cart data is stored in an in-memory Express store and resets when the backend restarts.
- Uploaded logos are maintained as base64 Data URLs in configuration state rather than being uploaded to permanent cloud storage.

---

## 👩‍💻 Developer

**Sathwika Anumula**

Computer Science and Engineering | Full Stack Development

- GitHub: [@cse23r01a05cq](https://github.com/cse23r01a05cq)
- LinkedIn: [Sathwika Anumula](https://linkedin.com/in/sathwika-anumula-83bb87290)

---

<p align="center">
  <b>Designed to make product customization interactive, visual, and extensible.</b>
  <br/>
  ⭐ If you find this project interesting, consider giving the repository a star!
</p>
