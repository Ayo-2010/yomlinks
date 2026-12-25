import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { DEFAULT_COMMERCE, DEFAULT_CONTENT, DEFAULT_SITE } from './settings'
import { hashPassword } from './auth'

/**
 * First-run seeding. Creates default settings, the initial administrator and a
 * realistic starter catalogue. Runs only once per database (tracked in `settings`).
 * Reviews/testimonials are intentionally NOT seeded — only real, approved reviews are shown.
 */

export const DEFAULT_ADMIN_EMAIL = 'admin@yomlinks.ng'
export const DEFAULT_ADMIN_PASSWORD = 'Yomlinks@2026'

interface SeedSpec {
  name: string
  slug: string
  icon: string
  description: string
  image?: string
  children: Array<{ name: string; slug: string; description?: string }>
}

const CATEGORIES: SeedSpec[] = [
  {
    name: 'Laptops & Computers',
    slug: 'computers',
    icon: 'Laptop',
    image: '/images/categories/computers.svg',
    description: 'Business laptops, gaming machines, desktops, all-in-ones and workstations for every kind of work.',
    children: [
      { name: 'Business Laptops', slug: 'business-laptops', description: 'Reliable, secure and portable laptops built for productivity.' },
      { name: 'Gaming Laptops', slug: 'gaming-laptops', description: 'High-refresh displays and dedicated graphics for gaming and creative work.' },
      { name: 'Desktop Computers', slug: 'desktop-computers', description: 'Dependable desktops for home, school and office.' },
      { name: 'All-in-One PCs', slug: 'all-in-one-pcs', description: 'Clean, space-saving computers with everything built into the display.' },
      { name: 'Workstations', slug: 'workstations', description: 'Professional-grade power for design, engineering and heavy workloads.' }
    ]
  },
  {
    name: 'Computer Accessories',
    slug: 'accessories',
    icon: 'Keyboard',
    image: '/images/categories/accessories.svg',
    description: 'Keyboards, mice, monitors, headsets, bags, chargers and everything that completes your setup.',
    children: [
      { name: 'Keyboards', slug: 'keyboards' },
      { name: 'Mice', slug: 'mice' },
      { name: 'Monitors', slug: 'monitors' },
      { name: 'Headphones', slug: 'headphones' },
      { name: 'Laptop Bags', slug: 'laptop-bags' },
      { name: 'Laptop Chargers', slug: 'laptop-chargers' },
      { name: 'USB Hubs', slug: 'usb-hubs' },
      { name: 'External Storage', slug: 'external-storage' },
      { name: 'Webcams', slug: 'webcams' }
    ]
  },
  {
    name: 'Printers & Office Equipment',
    slug: 'printers',
    icon: 'Printer',
    image: '/images/categories/printers.svg',
    description: 'Inkjet and laser printers, multifunction devices, scanners, toners and printing supplies.',
    children: [
      { name: 'Inkjet Printers', slug: 'inkjet-printers' },
      { name: 'Laser Printers', slug: 'laser-printers' },
      { name: 'Multifunction Printers', slug: 'multifunction-printers' },
      { name: 'Scanners', slug: 'scanners' },
      { name: 'Toners', slug: 'toners' },
      { name: 'Ink Cartridges', slug: 'ink-cartridges' },
      { name: 'Printing Accessories', slug: 'printing-accessories' }
    ]
  },
  {
    name: 'Computer Components',
    slug: 'components',
    icon: 'Cpu',
    image: '/images/categories/components.svg',
    description: 'Genuine RAM, SSDs, hard drives, graphics cards, processors, motherboards and cooling.',
    children: [
      { name: 'RAM', slug: 'ram' },
      { name: 'SSDs', slug: 'ssds' },
      { name: 'Hard Drives', slug: 'hard-drives' },
      { name: 'Graphics Cards', slug: 'graphics-cards' },
      { name: 'Processors', slug: 'processors' },
      { name: 'Motherboards', slug: 'motherboards' },
      { name: 'Cooling Systems', slug: 'cooling-systems' }
    ]
  },
  {
    name: 'Networking Equipment',
    slug: 'networking',
    icon: 'Router',
    image: '/images/categories/networking.svg',
    description: 'Routers, switches and access points for fast, stable home and office networks.',
    children: [
      { name: 'Routers', slug: 'routers' },
      { name: 'Network Switches', slug: 'switches' },
      { name: 'Access Points', slug: 'access-points' }
    ]
  },
  {
    name: 'Storage Devices',
    slug: 'storage',
    icon: 'HardDrive',
    image: '/images/categories/storage.svg',
    description: 'Portable SSDs, external hard drives and flash drives to keep your files safe and close.',
    children: [
      { name: 'Portable SSDs', slug: 'portable-ssds' },
      { name: 'External Hard Drives', slug: 'external-hard-drives' },
      { name: 'Flash Drives', slug: 'flash-drives' }
    ]
  },
  {
    name: 'Office Equipment',
    slug: 'office-equipment',
    icon: 'Projector',
    image: '/images/categories/office-equipment.svg',
    description: 'Projectors, power backup and presentation equipment that keep the office running.',
    children: [
      { name: 'Projectors', slug: 'projectors' },
      { name: 'Power Backup', slug: 'power-backup' }
    ]
  }
]

const BRANDS: Array<[string, string]> = [
  ['HP', 'hp'],
  ['Dell', 'dell'],
  ['Lenovo', 'lenovo'],
  ['ASUS', 'asus'],
  ['Acer', 'acer'],
  ['Apple', 'apple'],
  ['Canon', 'canon'],
  ['Epson', 'epson'],
  ['Brother', 'brother'],
  ['Samsung', 'samsung'],
  ['Logitech', 'logitech'],
  ['Kingston', 'kingston'],
  ['Corsair', 'corsair'],
  ['TP-Link', 'tp-link'],
  ['Anker', 'anker'],
  ['Targus', 'targus'],
  ['SanDisk', 'sandisk'],
  ['WD', 'wd'],
  ['Cooler Master', 'cooler-master'],
  ['Intel', 'intel'],
  ['NVIDIA', 'nvidia'],
  ['APC', 'apc'],
  ['Ubiquiti', 'ubiquiti']
]

const BRAND_DESCRIPTIONS: Record<string, string> = {
  hp: 'Business laptops, desktops, printers and original supplies.',
  dell: 'Latitude and OptiPlex business systems plus UltraSharp displays.',
  lenovo: 'ThinkPad and ThinkCentre systems known for durability.',
  asus: 'ROG gaming machines, motherboards and components.',
  apple: 'MacBook laptops and accessories.',
  canon: 'Laser printers and imaging equipment.',
  epson: 'Printers, scanners and projectors.',
  logitech: 'Keyboards, mice, webcams and video conferencing gear.',
  samsung: 'Portable SSDs, displays and memory.',
  kingston: 'Memory and solid-state storage.'
}

interface SeedProduct {
  slug: string
  name: string
  sku: string
  brand: string
  category: string
  type: string
  price: number
  previous?: number
  stock: number
  low?: number
  condition?: string
  warranty?: string
  featured?: boolean
  best?: boolean
  fresh?: boolean
  short: string
  details: string
  specs: Array<[string, string]>
  highlights: string[]
  tags?: string[]
  colour?: string
  weight?: string
  model?: string
  manufacturer?: string
  allowBackorders?: boolean
}

const S = (specs: Array<[string, string]>) => specs

const PRODUCTS: SeedProduct[] = [
  {
    slug: 'hp-elitebook-840-g8',
    name: 'HP EliteBook 840 G8 Business Laptop',
    sku: 'YL-LAP-001',
    brand: 'hp',
    category: 'business-laptops',
    type: 'laptop',
    price: 785000,
    previous: 850000,
    stock: 8,
    condition: 'UK Used',
    warranty: '3 months warranty',
    featured: true,
    best: true,
    short: 'A slim, lightweight 14-inch business ultrabook with an Intel Core i7, 16GB RAM and a fast 512GB SSD.',
    details:
      'Professionally inspected and cleaned, this EliteBook 840 G8 is ready for work from day one. Its 14-inch Full HD display, comfortable backlit keyboard and all-day battery make it ideal for professionals, students and business owners who need reliability on the move. Windows 11 Pro and essential software are pre-installed.',
    specs: S([
      ['Processor', 'Intel Core i7-1165G7 (4 cores, up to 4.7GHz)'],
      ['Memory', '16GB DDR4 (upgradeable)'],
      ['Storage', '512GB NVMe SSD'],
      ['Display', '14-inch Full HD IPS, anti-glare'],
      ['Graphics', 'Intel Iris Xe Graphics'],
      ['Operating System', 'Windows 11 Pro (installed)'],
      ['Battery', 'Up to 7 hours typical use'],
      ['Ports', '2x Thunderbolt 4, 2x USB-A, HDMI, headphone'],
      ['Weight', '1.32 kg'],
      ['Colour', 'Silver'],
      ['Condition', 'UK Used — Grade A']
    ]),
    highlights: [
      'Fast Intel Core i7 processor for demanding work',
      '16GB RAM for smooth multitasking',
      '512GB SSD for quick boot and file access',
      'Lightweight 1.32kg aluminium chassis',
      'Backlit keyboard and fingerprint reader',
      'Excellent for business, programming and study'
    ],
    tags: ['ultrabook', 'business', 'windows 11', 'core i7'],
    colour: 'Silver',
    weight: '1.32 kg',
    model: '840 G8',
    manufacturer: 'HP'
  },
  {
    slug: 'dell-latitude-5420',
    name: 'Dell Latitude 5420 Business Laptop',
    sku: 'YL-LAP-002',
    brand: 'dell',
    category: 'business-laptops',
    type: 'laptop',
    price: 620000,
    stock: 12,
    condition: 'UK Used',
    warranty: '3 months warranty',
    featured: true,
    short: 'A dependable 14-inch business laptop with 11th Gen Intel Core i5, 16GB RAM and a 512GB NVMe SSD.',
    details:
      'The Latitude 5420 is built for everyday professional work: spreadsheets, documents, video calls and browsing without slowdowns. It features a durable chassis, a comfortable keyboard and a Full HD display. Supplied with a charger, freshly installed Windows 11 Pro and ready for your files.',
    specs: S([
      ['Processor', 'Intel Core i5-1145G7 (4 cores, up to 4.4GHz)'],
      ['Memory', '16GB DDR4'],
      ['Storage', '512GB NVMe SSD'],
      ['Display', '14-inch Full HD (1920 x 1080)'],
      ['Graphics', 'Intel Iris Xe Graphics'],
      ['Operating System', 'Windows 11 Pro (installed)'],
      ['Ports', 'Thunderbolt 4, USB-A, HDMI, RJ-45, microSD'],
      ['Weight', '1.46 kg'],
      ['Colour', 'Grey'],
      ['Condition', 'UK Used — Grade A']
    ]),
    highlights: [
      'Reliable Intel Core i5 performance',
      '16GB RAM for comfortable multitasking',
      'Fast 512GB NVMe storage',
      'Built-in HD webcam for meetings',
      'Great battery life for lectures and travel'
    ],
    tags: ['business', 'work', 'windows 11', 'core i5'],
    colour: 'Grey',
    weight: '1.46 kg',
    model: 'Latitude 5420',
    manufacturer: 'Dell'
  },
  {
    slug: 'lenovo-thinkpad-x1-carbon-gen-9',
    name: 'Lenovo ThinkPad X1 Carbon Gen 9',
    sku: 'YL-LAP-003',
    brand: 'lenovo',
    category: 'business-laptops',
    type: 'laptop',
    price: 980000,
    previous: 1050000,
    stock: 4,
    condition: 'UK Used',
    warranty: '3 months warranty',
    featured: true,
    fresh: true,
    short: 'Premium carbon-fibre ultrabook with Core i7, 16GB RAM, a 1TB SSD and a stunning 14-inch WUXGA display.',
    details:
      'At just 1.13kg, the X1 Carbon Gen 9 is one of the lightest serious work laptops you can buy. The vivid WUXGA display, legendary ThinkPad keyboard and enterprise security features make it a favourite of consultants, developers and executives. Professionally refurbished with a fresh Windows 11 Pro installation.',
    specs: S([
      ['Processor', 'Intel Core i7-1185G7 vPro (up to 4.8GHz)'],
      ['Memory', '16GB LPDDR4x'],
      ['Storage', '1TB PCIe NVMe SSD'],
      ['Display', '14-inch WUXGA (1920 x 1200) IPS, 400 nits'],
      ['Graphics', 'Intel Iris Xe Graphics'],
      ['Operating System', 'Windows 11 Pro (installed)'],
      ['Ports', '2x Thunderbolt 4, 2x USB-A, HDMI, headphone'],
      ['Weight', '1.13 kg'],
      ['Colour', 'Carbon Black'],
      ['Condition', 'UK Used — Grade A']
    ]),
    highlights: [
      'Feather-light 1.13kg carbon-fibre chassis',
      '1TB SSD for large project files',
      'Bright 400-nit WUXGA display',
      'Best-in-class ThinkPad keyboard',
      'Suitable for business, programming and travel',
      'Built-in privacy shutter and fingerprint reader'
    ],
    tags: ['ultrabook', 'thinkpad', 'premium', 'core i7'],
    colour: 'Carbon Black',
    weight: '1.13 kg',
    model: 'X1 Carbon Gen 9',
    manufacturer: 'Lenovo'
  },
  {
    slug: 'hp-victus-15-gaming-laptop',
    name: 'HP Victus 15 Gaming Laptop',
    sku: 'YL-LAP-004',
    brand: 'hp',
    category: 'gaming-laptops',
    type: 'laptop',
    price: 1150000,
    stock: 6,
    condition: 'New',
    warranty: '6 months warranty',
    featured: true,
    fresh: true,
    short: 'A value-packed gaming laptop with Ryzen 5 power, RTX 2050 graphics and a 144Hz Full HD display.',
    details:
      'The Victus 15 balances performance and price for gamers, students and entry-level creators. The 144Hz display makes fast-paced games feel fluid, while the NVIDIA RTX 2050 adds dedicated graphics for editing and design work. Brand new, sealed and backed by our 6-month warranty.',
    specs: S([
      ['Processor', 'AMD Ryzen 5 7535HS (6 cores, 12 threads)'],
      ['Memory', '16GB DDR5'],
      ['Storage', '512GB PCIe NVMe SSD'],
      ['Display', '15.6-inch Full HD IPS, 144Hz'],
      ['Graphics', 'NVIDIA GeForce RTX 2050 4GB'],
      ['Operating System', 'Windows 11 Home'],
      ['Keyboard', 'Backlit gaming keyboard with numpad'],
      ['Weight', '2.29 kg'],
      ['Colour', 'Mica Silver'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      '144Hz display for smooth gaming',
      'Dedicated NVIDIA RTX 2050 graphics',
      '16GB DDR5 memory out of the box',
      'Gaming-ready for FIFA, Valorant, GTA V and more',
      'Great for students who also game and create content'
    ],
    tags: ['gaming', 'rtx', '144hz', 'new'],
    colour: 'Mica Silver',
    weight: '2.29 kg',
    model: 'Victus 15-fa1xxx',
    manufacturer: 'HP'
  },
  {
    slug: 'asus-rog-strix-g16',
    name: 'ASUS ROG Strix G16 Gaming Laptop',
    sku: 'YL-LAP-005',
    brand: 'asus',
    category: 'gaming-laptops',
    type: 'laptop',
    price: 2350000,
    previous: 2490000,
    stock: 3,
    condition: 'New',
    warranty: '6 months warranty',
    featured: true,
    best: true,
    short: 'Serious gaming power: Core i7-13650HX, RTX 4060 graphics, 16GB DDR5 and a 165Hz FHD+ display.',
    details:
      'Built for competitive gamers and content creators, the ROG Strix G16 pairs a 13th Gen Intel HX processor with the RTX 4060 and a fast 165Hz display. The upgraded cooling system keeps performance steady during long sessions. Brand new with our 6-month warranty.',
    specs: S([
      ['Processor', 'Intel Core i7-13650HX (14 cores, up to 4.9GHz)'],
      ['Memory', '16GB DDR5 4800MHz'],
      ['Storage', '1TB PCIe 4.0 NVMe SSD'],
      ['Display', '16-inch FHD+ (1920 x 1200), 165Hz, 100% sRGB'],
      ['Graphics', 'NVIDIA GeForce RTX 4060 8GB GDDR6'],
      ['Operating System', 'Windows 11 Home'],
      ['Keyboard', 'Per-key RGB backlit keyboard'],
      ['Weight', '2.50 kg'],
      ['Colour', 'Eclipse Gray'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'RTX 4060 graphics for high-frame-rate gaming',
      '165Hz display with 100% sRGB colour',
      '1TB SSD for a large game library',
      'Powerful 14-core Intel Core i7 HX processor',
      'Gaming ready, streaming ready, creator ready'
    ],
    tags: ['gaming', 'rtx 4060', 'rog', '165hz'],
    colour: 'Eclipse Gray',
    weight: '2.50 kg',
    model: 'G614JV',
    manufacturer: 'ASUS'
  },
  {
    slug: 'apple-macbook-air-13-m2',
    name: 'Apple MacBook Air 13" M2 (2022)',
    sku: 'YL-LAP-006',
    brand: 'apple',
    category: 'business-laptops',
    type: 'laptop',
    price: 1480000,
    previous: 1550000,
    stock: 5,
    condition: 'UK Used',
    warranty: '3 months warranty',
    fresh: true,
    featured: true,
    short: 'Silent, fanless and fast — the M2 MacBook Air with a 13.6-inch Liquid Retina display and all-day battery.',
    details:
      'The MacBook Air M2 is a superb choice for students, writers, designers and developers who value portability and battery life. This UK-used unit has been fully tested, battery health verified and reset to factory settings. Includes original Apple 35W charger.',
    specs: S([
      ['Processor', 'Apple M2 (8-core CPU, 8-core GPU)'],
      ['Memory', '8GB Unified Memory'],
      ['Storage', '256GB SSD'],
      ['Display', '13.6-inch Liquid Retina (2560 x 1664)'],
      ['Operating System', 'macOS (latest supported)'],
      ['Battery', 'Up to 18 hours'],
      ['Ports', '2x Thunderbolt / USB 4, MagSafe 3, headphone'],
      ['Weight', '1.24 kg'],
      ['Colour', 'Midnight'],
      ['Condition', 'UK Used — Grade A']
    ]),
    highlights: [
      'Fanless design — completely silent',
      'Up to 18 hours of battery life',
      'Brilliant Liquid Retina display',
      'Lightweight 1.24kg aluminium body',
      'Excellent for students, writers and developers'
    ],
    tags: ['macbook', 'apple', 'm2', 'ultrabook'],
    colour: 'Midnight',
    weight: '1.24 kg',
    model: 'A2681',
    manufacturer: 'Apple'
  },
  {
    slug: 'dell-optiplex-7090-desktop',
    name: 'Dell OptiPlex 7090 SFF Desktop',
    sku: 'YL-DSK-001',
    brand: 'dell',
    category: 'desktop-computers',
    type: 'desktop',
    price: 850000,
    stock: 7,
    condition: 'UK Used',
    warranty: '3 months warranty',
    short: 'Compact small-form-factor desktop with Core i7, 16GB RAM and dual storage for busy offices.',
    details:
      'A space-saving business desktop that handles office suites, accounting software, browsing and multitasking with ease. The small form factor fits neatly under or beside a monitor. Supplied with keyboard and mouse, freshly installed Windows 11 Pro.',
    specs: S([
      ['Processor', 'Intel Core i7-11700 (8 cores, up to 4.9GHz)'],
      ['Memory', '16GB DDR4'],
      ['Storage', '512GB NVMe SSD + 1TB HDD'],
      ['Graphics', 'Intel UHD Graphics 750'],
      ['Operating System', 'Windows 11 Pro (installed)'],
      ['Ports', 'DisplayPort, HDMI, USB-C, USB-A, RJ-45'],
      ['Includes', 'Keyboard and mouse'],
      ['Form Factor', 'Small Form Factor (SFF)'],
      ['Condition', 'UK Used — Grade A']
    ]),
    highlights: [
      'Fast 8-core Intel Core i7 processor',
      'Dual storage: SSD speed plus 1TB capacity',
      'Compact footprint for busy desks',
      'Ideal for offices, cyber cafés and home study',
      'Ready to use with keyboard and mouse included'
    ],
    tags: ['desktop', 'office', 'optiplex'],
    colour: 'Black',
    model: 'OptiPlex 7090 SFF',
    manufacturer: 'Dell'
  },
  {
    slug: 'hp-all-in-one-24-cr0000',
    name: 'HP All-in-One 24-cr0000 Desktop',
    sku: 'YL-DSK-002',
    brand: 'hp',
    category: 'all-in-one-pcs',
    type: 'all-in-one',
    price: 1120000,
    stock: 4,
    condition: 'New',
    warranty: '6 months warranty',
    fresh: true,
    short: 'A clean 23.8-inch all-in-one with Ryzen 5 performance, 16GB RAM and wireless keyboard and mouse.',
    details:
      'Everything you need in one elegant device: a Full HD IPS display, speakers, webcam and powerful internals with minimal cables. Perfect for reception areas, family use and home offices. Brand new, sealed, with wireless keyboard and mouse included.',
    specs: S([
      ['Processor', 'AMD Ryzen 5 7520U (4 cores, 8 threads)'],
      ['Memory', '16GB LPDDR5'],
      ['Storage', '512GB PCIe NVMe SSD'],
      ['Display', '23.8-inch Full HD IPS, anti-glare'],
      ['Graphics', 'AMD Radeon 610M'],
      ['Operating System', 'Windows 11 Home'],
      ['Extras', 'HD webcam with privacy shutter, dual speakers'],
      ['Wireless', 'Wi-Fi 6, Bluetooth 5.3'],
      ['Includes', 'Wireless keyboard and mouse'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'All-in-one design with minimal cables',
      'Vivid 23.8-inch Full HD IPS display',
      '16GB RAM and fast 512GB SSD',
      'Pop-up privacy camera',
      'Great for home, reception and study'
    ],
    tags: ['all-in-one', 'desktop', 'new'],
    colour: 'White',
    weight: '5.6 kg',
    model: '24-cr0000',
    manufacturer: 'HP'
  },
  {
    slug: 'hp-z2-g9-workstation',
    name: 'HP Z2 G9 Tower Workstation',
    sku: 'YL-WKS-001',
    brand: 'hp',
    category: 'workstations',
    type: 'workstation',
    price: 3200000,
    stock: 2,
    condition: 'New',
    warranty: '6 months warranty',
    featured: true,
    short: 'Professional workstation with Core i9, 32GB DDR5, 1TB NVMe SSD and RTX A2000 graphics.',
    details:
      'Certified for demanding professional applications including CAD, 3D rendering, video editing and data analysis. The Z2 Tower G9 is built for reliability under sustained load, with generous expansion for future upgrades. Brand new with our 6-month warranty.',
    specs: S([
      ['Processor', 'Intel Core i9-12900K (16 cores, up to 5.2GHz)'],
      ['Memory', '32GB DDR5 4800MHz (expandable)'],
      ['Storage', '1TB PCIe 4.0 NVMe SSD'],
      ['Graphics', 'NVIDIA RTX A2000 12GB GDDR6'],
      ['Operating System', 'Windows 11 Pro'],
      ['Power Supply', '700W 90% efficiency'],
      ['Ports', 'USB-C, USB-A, DisplayPort, RJ-45'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      '16-core Intel Core i9 performance',
      'RTX A2000 12GB for professional graphics',
      '32GB DDR5 with room to expand',
      'Certified for CAD, 3D and video editing software',
      'Built for engineering, architecture and studios'
    ],
    tags: ['workstation', 'creator', 'cad', 'rtx a2000'],
    colour: 'Black',
    model: 'Z2 Tower G9',
    manufacturer: 'HP'
  },
  {
    slug: 'dell-ultrasharp-u2724d-27-monitor',
    name: 'Dell UltraSharp U2724D 27" QHD Monitor',
    sku: 'YL-MON-001',
    brand: 'dell',
    category: 'monitors',
    type: 'monitor',
    price: 465000,
    previous: 520000,
    stock: 10,
    condition: 'New',
    warranty: '6 months warranty',
    featured: true,
    best: true,
    short: '27-inch QHD IPS Black monitor with 120Hz refresh rate and accurate, comfortable colour.',
    details:
      'The UltraSharp U2724D brings sharper text, smoother motion and accurate colour to your desk. IPS Black technology delivers deeper blacks and a 2000:1 contrast ratio. Fully adjustable stand with height, tilt, swivel and pivot. Ideal for productivity, design and coding.',
    specs: S([
      ['Screen Size', '27 inches'],
      ['Resolution', 'QHD (2560 x 1440)'],
      ['Panel', 'IPS Black'],
      ['Refresh Rate', '120Hz'],
      ['Contrast Ratio', '2000:1'],
      ['Colour Coverage', '98% DCI-P3'],
      ['Ports', 'HDMI, DisplayPort, USB hub'],
      ['Ergonomics', 'Height, tilt, swivel, pivot adjustable'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Sharp QHD resolution with 120Hz smoothness',
      'IPS Black panel with deeper contrast',
      'Accurate colour for design and photo work',
      'Comfortable ergonomic stand',
      'Built-in USB hub for peripherals'
    ],
    tags: ['monitor', 'qhd', '120hz', 'ultrasharp'],
    colour: 'Black',
    model: 'U2724D',
    manufacturer: 'Dell'
  },
  {
    slug: 'logitech-mx-keys-s-keyboard',
    name: 'Logitech MX Keys S Wireless Keyboard',
    sku: 'YL-KEY-001',
    brand: 'logitech',
    category: 'keyboards',
    type: 'accessory',
    price: 165000,
    stock: 18,
    condition: 'New',
    warranty: '3 months warranty',
    best: true,
    short: 'Low-profile wireless keyboard with smart backlighting, quiet keys and multi-device switching.',
    details:
      'Type comfortably for hours with spherically dished keys shaped for your fingertips. Connect up to three devices via Bluetooth or the Logi Bolt USB receiver and switch between them with one press. Smart backlighting adjusts to the room automatically.',
    specs: S([
      ['Connectivity', 'Bluetooth Low Energy, Logi Bolt USB receiver'],
      ['Battery', 'Up to 10 days with backlighting, 5 months without'],
      ['Charging', 'USB-C'],
      ['Multi-device', 'Connect and switch between up to 3 devices'],
      ['Compatibility', 'Windows, macOS, Linux, iPadOS, Android'],
      ['Backlighting', 'Smart illumination with hand proximity detection'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Quiet, comfortable low-profile keys',
      'Smart backlighting that adapts to your room',
      'Switch between three devices instantly',
      'Rechargeable USB-C battery',
      'Works with Windows, macOS and tablets'
    ],
    tags: ['keyboard', 'wireless', 'logitech'],
    colour: 'Graphite',
    weight: '810 g',
    model: '920-011564',
    manufacturer: 'Logitech'
  },
  {
    slug: 'logitech-mx-master-3s-mouse',
    name: 'Logitech MX Master 3S Wireless Mouse',
    sku: 'YL-MOU-001',
    brand: 'logitech',
    category: 'mice',
    type: 'accessory',
    price: 142000,
    previous: 158000,
    stock: 22,
    condition: 'New',
    warranty: '3 months warranty',
    featured: true,
    best: true,
    short: 'The productivity mouse professionals ask for: 8K DPI tracking, silent clicks and MagSpeed scrolling.',
    details:
      'Scroll through long documents at speed with MagSpeed electromagnetic scrolling and work quietly thanks to 90% quieter clicks. Track on virtually any surface, including glass, and connect to up to three computers.',
    specs: S([
      ['Sensor', 'Darkfield optical, up to 8000 DPI'],
      ['Buttons', '7 customizable buttons'],
      ['Scrolling', 'MagSpeed electromagnetic wheel + thumb wheel'],
      ['Battery', 'Up to 70 days on a full charge'],
      ['Charging', 'USB-C, 1 minute = 3 hours of use'],
      ['Connectivity', 'Bluetooth, Logi Bolt USB receiver'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Silent clicks — 90% quieter',
      'MagSpeed scrolling at 1000 lines per second',
      'Tracks on glass and almost any surface',
      'Ergonomic shape for all-day comfort',
      'Up to 70 days of battery life'
    ],
    tags: ['mouse', 'wireless', 'ergonomic', 'logitech'],
    colour: 'Graphite',
    weight: '141 g',
    model: '910-006559',
    manufacturer: 'Logitech'
  },
  {
    slug: 'hyperx-cloud-iii-headset',
    name: 'HyperX Cloud III Gaming Headset',
    sku: 'YL-HDS-001',
    brand: 'hp',
    category: 'headphones',
    type: 'accessory',
    price: 138000,
    stock: 9,
    condition: 'New',
    warranty: '3 months warranty',
    short: 'Angled 53mm drivers, plush memory foam and a 10mm noise-cancelling microphone for clear comms.',
    details:
      'The Cloud III delivers the signature comfort of the Cloud series with upgraded drivers, durable aluminium forks and multi-platform connectivity. Great for gaming, online classes and meetings.',
    specs: S([
      ['Drivers', 'Angled 53mm dynamic'],
      ['Microphone', '10mm unidirectional, noise-cancelling, detachable'],
      ['Connectivity', 'USB-C, USB-A and 3.5mm'],
      ['Cable', 'USB-C to USB-A, 3.5mm audio cable'],
      ['Ear Cushions', 'Memory foam and premium leatherette'],
      ['Compatibility', 'PC, PS5, Xbox, Switch, mobile'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Rich, clear audio with angled drivers',
      'Detachable noise-cancelling microphone',
      'Memory foam comfort for long sessions',
      'Works with PC, consoles and mobile',
      'Durable aluminium frame'
    ],
    tags: ['headset', 'gaming', 'headphones'],
    colour: 'Black',
    weight: '320 g',
    manufacturer: 'HyperX'
  },
  {
    slug: 'targus-156-laptop-bag',
    name: 'Targus 15.6" Laptop Bag',
    sku: 'YL-BAG-001',
    brand: 'targus',
    category: 'laptop-bags',
    type: 'accessory',
    price: 38500,
    stock: 30,
    condition: 'New',
    warranty: '3 months warranty',
    short: 'Padded, water-resistant laptop bag with organised pockets for work and travel.',
    details:
      'Protect your laptop on the way to work, school or the airport. The padded compartment fits laptops up to 15.6 inches, while front and side pockets keep chargers, documents and accessories organised.',
    specs: S([
      ['Fits', 'Laptops up to 15.6 inches'],
      ['Material', 'Water-resistant polyester'],
      ['Pockets', 'Padded laptop sleeve, front organiser, side pockets'],
      ['Carry Options', 'Shoulder strap and top handles'],
      ['Colour', 'Black'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Padded protection for laptops up to 15.6"',
      'Multiple pockets for accessories',
      'Comfortable shoulder strap',
      'Water-resistant fabric',
      'Great for work, school and travel'
    ],
    tags: ['bag', 'laptop bag', 'accessory'],
    colour: 'Black',
    manufacturer: 'Targus'
  },
  {
    slug: 'hp-65w-usb-c-charger',
    name: 'HP 65W USB-C Laptop Charger',
    sku: 'YL-CHG-001',
    brand: 'hp',
    category: 'laptop-chargers',
    type: 'accessory',
    price: 46000,
    stock: 15,
    condition: 'New',
    warranty: '3 months warranty',
    short: 'Compact 65W USB-C power adapter compatible with HP and other USB-C laptops.',
    details:
      'A genuine-quality replacement charger for USB-C laptops that require 65W Power Delivery. Compact enough for a bag and built with safety protections against overcurrent and overheating.',
    specs: S([
      ['Output', '65W USB-C Power Delivery'],
      ['Input', '100–240V AC, 50/60Hz'],
      ['Compatibility', 'USB-C laptops including HP EliteBook, ProBook, Spectre'],
      ['Cable Length', '1.8 m'],
      ['Safety', 'Over-voltage, over-current and short-circuit protection'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Fast 65W USB-C charging',
      'Compact travel-friendly design',
      'Universal voltage for international use',
      'Built-in safety protections'
    ],
    tags: ['charger', 'usb-c', 'power adapter'],
    colour: 'Black',
    manufacturer: 'HP'
  },
  {
    slug: 'anker-7-in-1-usb-c-hub',
    name: 'Anker 7-in-1 USB-C Hub',
    sku: 'YL-HUB-001',
    brand: 'anker',
    category: 'usb-hubs',
    type: 'accessory',
    price: 58000,
    stock: 14,
    condition: 'New',
    warranty: '3 months warranty',
    short: 'Expand one USB-C port into HDMI, USB, Ethernet and card readers.',
    details:
      'Turn a thin laptop into a full workstation. The Anker 7-in-1 hub adds 4K HDMI output, three USB ports, Gigabit Ethernet and SD/microSD card readers through a single USB-C connection.',
    specs: S([
      ['Ports', 'HDMI 4K, 3x USB-A, Gigabit Ethernet, SD, microSD'],
      ['Video Output', '4K @ 30Hz'],
      ['Power Delivery', 'Up to 100W pass-through charging'],
      ['Compatibility', 'Windows, macOS, ChromeOS, Android'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Connect a 4K monitor through USB-C',
      'Three extra USB ports for peripherals',
      'Wired Gigabit internet',
      'Pass-through charging up to 100W',
      'Slim and pocketable'
    ],
    tags: ['usb hub', 'usb-c', 'anker'],
    colour: 'Grey',
    manufacturer: 'Anker'
  },
  {
    slug: 'samsung-t7-shield-1tb-ssd',
    name: 'Samsung T7 Shield 1TB Portable SSD',
    sku: 'YL-STO-001',
    brand: 'samsung',
    category: 'external-storage',
    type: 'storage',
    price: 168000,
    previous: 185000,
    stock: 16,
    condition: 'New',
    warranty: '6 months warranty',
    featured: true,
    best: true,
    short: 'Rugged, rubber-armoured 1TB portable SSD with transfer speeds up to 1,050MB/s.',
    details:
      'Built to survive bumps, dust and water, the T7 Shield is a dependable drive for photographers, videographers and anyone who moves large files. USB 3.2 Gen 2 delivers fast transfers, and it works with PC, Mac, Android and consoles.',
    specs: S([
      ['Capacity', '1TB'],
      ['Interface', 'USB 3.2 Gen 2 (10Gbps)'],
      ['Sequential Read', 'Up to 1,050 MB/s'],
      ['Sequential Write', 'Up to 1,000 MB/s'],
      ['Durability', 'IP65 dust and water resistant, 3m drop tested'],
      ['Compatibility', 'Windows, macOS, Android, gaming consoles'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Blazing-fast 1,050MB/s transfers',
      'Rugged, IP65-rated design',
      '1TB pocket-sized capacity',
      'Works across PC, Mac and mobile',
      'Ideal for video editing and backups'
    ],
    tags: ['ssd', 'portable ssd', 'storage', 'samsung'],
    colour: 'Black',
    weight: '98 g',
    model: 'MU-PE1T0S',
    manufacturer: 'Samsung'
  },
  {
    slug: 'logitech-c920-hd-webcam',
    name: 'Logitech C920 HD Pro Webcam',
    sku: 'YL-WEB-001',
    brand: 'logitech',
    category: 'webcams',
    type: 'accessory',
    price: 112000,
    stock: 11,
    condition: 'New',
    warranty: '3 months warranty',
    short: 'Full HD 1080p video with automatic light correction for sharp video calls and streaming.',
    details:
      'Look and sound professional on every call. The C920 records in Full HD 1080p at 30fps with a 78-degree field of view, dual microphones and automatic light correction for great image quality in dim rooms.',
    specs: S([
      ['Video', '1080p Full HD at 30fps'],
      ['Field of View', '78 degrees'],
      ['Microphones', 'Dual stereo'],
      ['Focus', 'Autofocus'],
      ['Mount', 'Clip-on, fits monitors and tripods'],
      ['Connectivity', 'USB-A (USB-C adapter available)'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Sharp Full HD 1080p video',
      'Clear stereo audio for meetings',
      'Automatic light correction',
      'Works with Zoom, Teams, Meet and more',
      'Simple clip-on setup'
    ],
    tags: ['webcam', 'video calls', 'logitech'],
    colour: 'Black',
    model: '960-001055',
    manufacturer: 'Logitech'
  },
  {
    slug: 'hp-smart-tank-580-printer',
    name: 'HP Smart Tank 580 All-in-One Printer',
    sku: 'YL-PRN-001',
    brand: 'hp',
    category: 'inkjet-printers',
    type: 'printer',
    price: 285000,
    previous: 310000,
    stock: 8,
    condition: 'New',
    warranty: '6 months warranty',
    featured: true,
    best: true,
    fresh: true,
    short: 'Print, scan and copy in colour with refillable ink tanks that cut the cost per page dramatically.',
    details:
      'The Smart Tank 580 is perfect for homes and small offices that print regularly. Spill-free refillable tanks deliver thousands of pages at a very low cost, with wireless printing from phones and laptops through the HP Smart app. Print, copy and scan from one compact device.',
    specs: S([
      ['Functions', 'Print, Scan, Copy'],
      ['Print Technology', 'HP Thermal Inkjet'],
      ['Print Speed', 'Up to 12 ppm black, 5 ppm colour'],
      ['Connectivity', 'Wi-Fi, Bluetooth LE, USB 2.0'],
      ['Mobile Printing', 'HP Smart app, Apple AirPrint, Mopria'],
      ['Paper Tray', '100-sheet input tray'],
      ['Scanner', 'Flatbed colour scanner'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Ultra-low cost per page with refillable ink tanks',
      'Print, scan and copy in one device',
      'Wireless printing from your phone',
      'Great for homes, schools and small offices',
      'Spill-free ink refills'
    ],
    tags: ['printer', 'inkjet', 'all-in-one', 'wifi'],
    colour: 'White',
    weight: '5.03 kg',
    model: 'Smart Tank 580',
    manufacturer: 'HP'
  },
  {
    slug: 'canon-i-sensys-lbp243dw-printer',
    name: 'Canon i-SENSYS LBP243dw Laser Printer',
    sku: 'YL-PRN-002',
    brand: 'canon',
    category: 'laser-printers',
    type: 'printer',
    price: 395000,
    stock: 5,
    condition: 'New',
    warranty: '6 months warranty',
    short: 'Fast, crisp monochrome laser printing with automatic duplex and Wi-Fi for busy offices.',
    details:
      'Designed for small workgroups, the LBP243dw prints sharp black-and-white documents at up to 36 pages per minute with automatic double-sided printing. Connect over Wi-Fi, Ethernet or USB and print securely from mobile devices.',
    specs: S([
      ['Print Technology', 'Monochrome Laser'],
      ['Print Speed', 'Up to 36 ppm (A4)'],
      ['Duplex', 'Automatic two-sided printing'],
      ['Connectivity', 'Wi-Fi, Ethernet, USB 2.0'],
      ['Mobile Printing', 'AirPrint, Mopria, Canon PRINT app'],
      ['Paper Capacity', '250-sheet cassette + 100-sheet multipurpose tray'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Fast 36 ppm monochrome printing',
      'Automatic double-sided printing saves paper',
      'Sharp, professional text quality',
      'Wi-Fi, Ethernet and mobile printing',
      'Low running costs for busy offices'
    ],
    tags: ['printer', 'laser', 'monochrome', 'duplex'],
    colour: 'White',
    weight: '9.6 kg',
    model: 'LBP243dw',
    manufacturer: 'Canon'
  },
  {
    slug: 'hp-laserjet-mfp-m236sdw',
    name: 'HP LaserJet MFP M236sdw Multifunction Printer',
    sku: 'YL-PRN-003',
    brand: 'hp',
    category: 'multifunction-printers',
    type: 'printer',
    price: 540000,
    stock: 6,
    condition: 'New',
    warranty: '6 months warranty',
    featured: true,
    short: 'Print, scan, copy and fax with automatic duplex and fast 30-sheet ADF for the office.',
    details:
      'A complete monochrome office workhorse. Print at up to 29 ppm, scan and copy multi-page documents with the automatic document feeder, and send faxes when needed. Automatic duplexing and Wi-Fi Direct keep the whole team productive.',
    specs: S([
      ['Functions', 'Print, Scan, Copy, Fax'],
      ['Print Technology', 'Monochrome Laser'],
      ['Print Speed', 'Up to 29 ppm (A4)'],
      ['Duplex', 'Automatic two-sided printing'],
      ['Document Feeder', '40-sheet Automatic Document Feeder'],
      ['Connectivity', 'Wi-Fi, Wi-Fi Direct, Ethernet, USB 2.0'],
      ['Display', '2-line LCD'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Print, scan, copy and fax in one machine',
      'Automatic document feeder for multi-page scans',
      'Fast 29 ppm with automatic duplex',
      'Wi-Fi Direct for quick connections',
      'Built for small and medium offices'
    ],
    tags: ['printer', 'laser', 'mfp', 'office'],
    colour: 'White',
    weight: '9.5 kg',
    model: 'M236sdw',
    manufacturer: 'HP'
  },
  {
    slug: 'epson-perfection-v39-ii-scanner',
    name: 'Epson Perfection V39 II Flatbed Scanner',
    sku: 'YL-SCN-001',
    brand: 'epson',
    category: 'scanners',
    type: 'scanner',
    price: 128000,
    stock: 7,
    condition: 'New',
    warranty: '6 months warranty',
    short: 'Slim flatbed scanner with 4800 dpi resolution for photos, documents and artwork.',
    details:
      'Digitise old photos, certificates, receipts and artwork with impressive detail. The V39 II scans at up to 4800 dpi, is powered by a single USB connection and includes tools for restoring faded photos and creating searchable PDFs.',
    specs: S([
      ['Optical Resolution', '4800 dpi'],
      ['Scanner Type', 'Flatbed colour CIS'],
      ['Scan Area', 'Up to A4 / Letter'],
      ['Connectivity', 'USB 2.0 (bus powered)'],
      ['Extras', 'Photo restoration and PDF tools included'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'High 4800 dpi detail for photos',
      'Slim, space-saving flatbed design',
      'Single-cable USB power and data',
      'Restore old photos to vibrant colour',
      'Scan to PDF, email and cloud'
    ],
    tags: ['scanner', 'epson', 'flatbed'],
    colour: 'Black',
    weight: '1.5 kg',
    model: 'V39 II',
    manufacturer: 'Epson'
  },
  {
    slug: 'hp-106a-laser-toner',
    name: 'HP 106A Original Laser Toner Cartridge',
    sku: 'YL-TNR-001',
    brand: 'hp',
    category: 'toners',
    type: 'printer',
    price: 92000,
    stock: 2,
    condition: 'New',
    warranty: '3 months warranty',
    low: 4,
    short: 'Genuine HP 106A black toner cartridge for sharp, reliable laser printing.',
    details:
      'Original HP toner formulated for consistent, crisp output page after page. Designed for HP Laser printers such as the Laser 107 and MFP 135/137 series. Always check your printer model before ordering, or ask our team for help.',
    specs: S([
      ['Type', 'Original laser toner'],
      ['Colour', 'Black'],
      ['Part Number', 'W1106A / 106A'],
      ['Page Yield', 'Approximately 1,000 pages (ISO/IEC 19752)'],
      ['Compatibility', 'HP Laser 107a/w, MFP 135a/w and 137fnw'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Genuine HP quality and reliability',
      'Crisp black text and graphics',
      'Easy to install',
      'Consistent page yield'
    ],
    tags: ['toner', 'hp 106a', 'consumable'],
    manufacturer: 'HP'
  },
  {
    slug: 'corsair-vengeance-16gb-ddr4-ram',
    name: 'Corsair Vengeance 16GB DDR4 3200MHz RAM',
    sku: 'YL-RAM-001',
    brand: 'corsair',
    category: 'ram',
    type: 'component',
    price: 78000,
    stock: 25,
    condition: 'New',
    warranty: '6 months warranty',
    short: 'Fast, reliable 16GB DDR4 desktop memory for smoother multitasking and gaming.',
    details:
      'Upgrade a sluggish desktop with 16GB of DDR4 3200MHz memory. The low-profile aluminium heat spreader fits under most CPU coolers, and XMP 2.0 support makes enabling full speed simple.',
    specs: S([
      ['Capacity', '16GB (1 x 16GB)'],
      ['Type', 'DDR4 DIMM (desktop)'],
      ['Speed', '3200MHz'],
      ['Latency', 'CL16'],
      ['Voltage', '1.35V'],
      ['Profile', 'Intel XMP 2.0'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      '16GB capacity for heavy multitasking',
      '3200MHz speed with XMP 2.0',
      'Low-profile heat spreader',
      'Great for gaming and content creation',
      'Free fitting guidance from our technicians'
    ],
    tags: ['ram', 'ddr4', 'memory', 'upgrade'],
    colour: 'Black',
    manufacturer: 'Corsair'
  },
  {
    slug: 'kingston-nv3-1tb-nvme-ssd',
    name: 'Kingston NV3 1TB NVMe SSD',
    sku: 'YL-SSD-001',
    brand: 'kingston',
    category: 'ssds',
    type: 'component',
    price: 118000,
    previous: 135000,
    stock: 28,
    condition: 'New',
    warranty: '6 months warranty',
    best: true,
    short: 'Blazing-fast 1TB PCIe 4.0 NVMe storage that dramatically speeds up boot and app loading.',
    details:
      'One of the easiest and most impactful upgrades for any modern laptop or desktop. The NV3 delivers up to 6,000MB/s read speeds, making Windows boot in seconds and applications feel instant.',
    specs: S([
      ['Capacity', '1TB'],
      ['Form Factor', 'M.2 2280'],
      ['Interface', 'PCIe 4.0 x4 NVMe'],
      ['Sequential Read', 'Up to 6,000 MB/s'],
      ['Sequential Write', 'Up to 4,000 MB/s'],
      ['Compatibility', 'Desktops and laptops with M.2 NVMe slot'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Up to 6,000MB/s read speeds',
      '1TB capacity for apps, games and projects',
      'Fast boot and instant app loading',
      'Easy M.2 installation',
      'Ask us about cloning your existing drive'
    ],
    tags: ['ssd', 'nvme', '1tb', 'upgrade'],
    colour: 'Blue',
    model: 'SNV3S/1000G',
    manufacturer: 'Kingston'
  },
  {
    slug: 'wd-blue-2tb-desktop-hdd',
    name: 'WD Blue 2TB 3.5" Desktop Hard Drive',
    sku: 'YL-HDD-001',
    brand: 'wd',
    category: 'hard-drives',
    type: 'component',
    price: 135000,
    stock: 13,
    condition: 'New',
    warranty: '6 months warranty',
    short: 'Reliable 2TB desktop hard drive for bulk storage, backups and media libraries.',
    details:
      'WD Blue drives are a dependable choice for everyday desktop storage. Use it as a secondary drive for documents, photos, videos and backups alongside your SSD.',
    specs: S([
      ['Capacity', '2TB'],
      ['Form Factor', '3.5-inch'],
      ['Interface', 'SATA 6Gb/s'],
      ['Speed', '7200 RPM'],
      ['Cache', '256MB'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Large 2TB capacity for files and backups',
      'Proven WD Blue reliability',
      'Fast 7200 RPM performance',
      'Easy installation in desktop towers'
    ],
    tags: ['hdd', 'hard drive', '2tb', 'storage'],
    manufacturer: 'WD'
  },
  {
    slug: 'wd-elements-2tb-external-hdd',
    name: 'WD Elements 2TB Portable External HDD',
    sku: 'YL-STO-002',
    brand: 'wd',
    category: 'external-hard-drives',
    type: 'storage',
    price: 152000,
    stock: 9,
    condition: 'New',
    warranty: '6 months warranty',
    short: 'Plug-and-play 2TB portable drive with USB 3.2 for simple backups on the go.',
    details:
      'A simple, reliable way to carry or back up large amounts of data. Compact enough to slip into a laptop bag, with USB 3.2 speeds and no external power adapter needed.',
    specs: S([
      ['Capacity', '2TB'],
      ['Interface', 'USB 3.2 Gen 1'],
      ['Power', 'USB bus powered'],
      ['Compatibility', 'Windows, macOS (reformat required for Time Machine)'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Massive 2TB portable capacity',
      'USB 3.2 fast file transfers',
      'Pocket-sized and bus powered',
      'Plug-and-play with Windows',
      'Ideal for backups and media'
    ],
    tags: ['external hdd', 'storage', 'backup'],
    colour: 'Black',
    manufacturer: 'WD'
  },
  {
    slug: 'sandisk-extreme-1tb-portable-ssd',
    name: 'SanDisk Extreme 1TB Portable SSD',
    sku: 'YL-STO-003',
    brand: 'sandisk',
    category: 'portable-ssds',
    type: 'storage',
    price: 172000,
    stock: 12,
    condition: 'New',
    warranty: '6 months warranty',
    short: 'Fast, durable 1TB portable SSD with up to 1,050MB/s reads and IP65 protection.',
    details:
      'Carry your projects at SSD speed. The SanDisk Extreme is shock-resistant, dust- and water-resistant and includes both USB-C and USB-A cables, making it easy to move footage and files between devices.',
    specs: S([
      ['Capacity', '1TB'],
      ['Interface', 'USB 3.2 Gen 2'],
      ['Read Speed', 'Up to 1,050 MB/s'],
      ['Write Speed', 'Up to 1,000 MB/s'],
      ['Protection', 'IP65 water and dust resistance, 2m drop protection'],
      ['Includes', 'USB-C and USB-A cables'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Up to 1,050MB/s read speeds',
      'Tough IP65-rated design',
      'USB-C and USB-A cables included',
      'Perfect for creators on the move',
      '1TB capacity in the palm of your hand'
    ],
    tags: ['portable ssd', 'storage', 'sandisk'],
    colour: 'Black',
    manufacturer: 'SanDisk'
  },
  {
    slug: 'sandisk-ultra-64gb-flash-drive',
    name: 'SanDisk Ultra 64GB USB 3.2 Flash Drive',
    sku: 'YL-STO-004',
    brand: 'sandisk',
    category: 'flash-drives',
    type: 'storage',
    price: 9500,
    stock: 45,
    condition: 'New',
    warranty: '3 months warranty',
    short: 'Everyday 64GB USB 3.2 flash drive for quick file transfers and storage.',
    details:
      'A dependable flash drive for moving documents, presentations, photos and media between computers. USB 3.2 speeds make transfers quick, and the compact design fits on a keyring.',
    specs: S([
      ['Capacity', '64GB'],
      ['Interface', 'USB 3.2 Gen 1'],
      ['Read Speed', 'Up to 150 MB/s'],
      ['Compatibility', 'Windows, macOS, Linux'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      '64GB of portable storage',
      'Fast USB 3.2 transfers',
      'Compact keyring design',
      'Great for students and office documents'
    ],
    tags: ['flash drive', 'usb', 'storage'],
    colour: 'Black',
    manufacturer: 'SanDisk'
  },
  {
    slug: 'rtx-4060-8gb-graphics-card',
    name: 'NVIDIA GeForce RTX 4060 8GB Graphics Card',
    sku: 'YL-GPU-001',
    brand: 'nvidia',
    category: 'graphics-cards',
    type: 'component',
    price: 640000,
    stock: 4,
    condition: 'New',
    warranty: '6 months warranty',
    short: 'Efficient Ada Lovelace graphics card with 8GB GDDR6, DLSS 3 and ray tracing.',
    details:
      'A superb 1080p gaming and creator graphics card. The RTX 4060 delivers smooth frame rates with DLSS 3, hardware ray tracing and NVENC for fast video exports, while running cool and efficiently.',
    specs: S([
      ['Memory', '8GB GDDR6'],
      ['Memory Interface', '128-bit'],
      ['Boost Clock', 'Up to 2.46 GHz'],
      ['Interface', 'PCI Express 4.0 x8'],
      ['Outputs', 'DisplayPort 1.4a, HDMI 2.1'],
      ['Power Connector', '1x 8-pin'],
      ['Recommended PSU', '550W'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Smooth 1080p gaming with ray tracing',
      'DLSS 3 for higher frame rates',
      '8GB GDDR6 memory',
      'NVENC for fast video editing and streaming',
      'Cool and power-efficient design'
    ],
    tags: ['gpu', 'rtx 4060', 'gaming', 'graphics card'],
    colour: 'Black',
    manufacturer: 'NVIDIA'
  },
  {
    slug: 'intel-core-i5-12400f-processor',
    name: 'Intel Core i5-12400F Processor',
    sku: 'YL-CPU-001',
    brand: 'intel',
    category: 'processors',
    type: 'component',
    price: 215000,
    stock: 9,
    condition: 'New',
    warranty: '6 months warranty',
    short: 'Six-core 12th Gen Intel processor that delivers excellent gaming and everyday performance.',
    details:
      'A proven mid-range CPU with six performance cores and 12 threads. Pairs well with B660/B760 motherboards and mid-range graphics cards for gaming, office work and content creation. Note: F-series requires a discrete graphics card.',
    specs: S([
      ['Cores / Threads', '6 performance cores / 12 threads'],
      ['Max Turbo Frequency', '4.4 GHz'],
      ['Socket', 'LGA 1700'],
      ['Base Power', '65W'],
      ['Integrated Graphics', 'None (requires discrete GPU)'],
      ['Cooler', 'Intel Laminar RM1 included'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Six cores and 12 threads',
      'Up to 4.4GHz turbo speed',
      'Excellent value for gaming builds',
      'Cooler included in the box',
      'Works with Intel 600 and 700 series boards'
    ],
    tags: ['processor', 'cpu', 'intel', 'lga 1700'],
    manufacturer: 'Intel'
  },
  {
    slug: 'asus-prime-b760m-a-motherboard',
    name: 'ASUS Prime B760M-A Motherboard',
    sku: 'YL-MB-001',
    brand: 'asus',
    category: 'motherboards',
    type: 'component',
    price: 245000,
    stock: 6,
    condition: 'New',
    warranty: '6 months warranty',
    short: 'Rock-solid micro-ATX motherboard for 12th–14th Gen Intel builds with DDR5 and PCIe 4.0.',
    details:
      'The Prime B760M-A pairs reliability with generous connectivity: DDR5 memory support, PCIe 4.0 M.2 storage, 2.5Gb Ethernet and robust power delivery. A great foundation for a new office or gaming PC.',
    specs: S([
      ['Socket', 'LGA 1700 (Intel 12th/13th/14th Gen)'],
      ['Chipset', 'Intel B760'],
      ['Memory', '4x DDR5 DIMM slots, up to 128GB'],
      ['Expansion', 'PCIe 4.0 x16, PCIe 4.0 M.2'],
      ['Form Factor', 'Micro-ATX'],
      ['Networking', '2.5Gb Ethernet'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Supports 12th–14th Gen Intel processors',
      'Fast DDR5 memory support',
      'PCIe 4.0 M.2 for NVMe SSDs',
      '2.5Gb Ethernet for fast networking',
      'Reliable ASUS build quality'
    ],
    tags: ['motherboard', 'b760', 'asus', 'ddr5'],
    manufacturer: 'ASUS'
  },
  {
    slug: 'cooler-master-hyper-212-cooler',
    name: 'Cooler Master Hyper 212 CPU Cooler',
    sku: 'YL-CLG-001',
    brand: 'cooler-master',
    category: 'cooling-systems',
    type: 'component',
    price: 65000,
    stock: 12,
    condition: 'New',
    warranty: '3 months warranty',
    short: 'Four heat-pipe tower cooler that keeps processors cool and quiet under load.',
    details:
      'A trusted air cooler for Intel and AMD builds. Four direct-contact heat pipes and a 120mm fan deliver strong cooling with low noise, keeping your system stable during long gaming or work sessions.',
    specs: S([
      ['Type', 'Air CPU cooler (tower)'],
      ['Heat Pipes', '4 direct contact'],
      ['Fan', '120mm PWM'],
      ['Height', '152mm'],
      ['Socket Support', 'Intel LGA 1700/1200/115x, AMD AM4/AM5'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Keeps CPUs cool under heavy load',
      'Quiet 120mm PWM fan',
      'Supports Intel and AMD sockets',
      'Simple installation',
      'Improves performance and longevity'
    ],
    tags: ['cooler', 'cpu cooler', 'cooling'],
    colour: 'Black',
    manufacturer: 'Cooler Master'
  },
  {
    slug: 'tp-link-archer-c6-router',
    name: 'TP-Link Archer C6 AC1200 Router',
    sku: 'YL-NET-001',
    brand: 'tp-link',
    category: 'routers',
    type: 'networking',
    price: 84000,
    stock: 17,
    condition: 'New',
    warranty: '6 months warranty',
    short: 'Dual-band AC1200 Wi-Fi router with four antennas and 4 Gigabit LAN ports.',
    details:
      'Upgrade your home or small office network with reliable dual-band Wi-Fi. MU-MIMO keeps multiple devices fast at the same time, and four Gigabit ports support wired connections for desktops and printers.',
    specs: S([
      ['Wi-Fi Standard', '802.11ac (Wi-Fi 5), dual-band'],
      ['Speed', 'Up to 867Mbps (5GHz) + 300Mbps (2.4GHz)'],
      ['Antennas', '4 external + 1 internal'],
      ['Ports', '4x Gigabit LAN, 1x Gigabit WAN'],
      ['Features', 'MU-MIMO, WPA2, parental controls'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Smooth HD streaming and gaming',
      'Four Gigabit Ethernet ports',
      'Strong coverage with five antennas',
      'Easy setup from your phone',
      'MU-MIMO for multiple devices'
    ],
    tags: ['router', 'wifi', 'networking', 'tp-link'],
    colour: 'Black',
    manufacturer: 'TP-Link'
  },
  {
    slug: 'tp-link-tl-sg108-switch',
    name: 'TP-Link TL-SG108 8-Port Gigabit Switch',
    sku: 'YL-NET-002',
    brand: 'tp-link',
    category: 'switches',
    type: 'networking',
    price: 72000,
    stock: 10,
    condition: 'New',
    warranty: '6 months warranty',
    short: 'Plug-and-play 8-port Gigabit switch for expanding wired office networks.',
    details:
      'Add eight fast wired connections to your network without configuration. Ideal for connecting desktops, printers, NAS drives and access points in offices and cyber cafés. Durable metal housing with energy-efficient operation.',
    specs: S([
      ['Ports', '8x 10/100/1000 Mbps RJ-45'],
      ['Switching Capacity', '16 Gbps'],
      ['Housing', 'Metal'],
      ['Features', 'Plug and play, auto MDI/MDIX, energy efficient'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Eight Gigabit Ethernet ports',
      'No configuration needed',
      'Durable metal casing',
      'Energy-efficient operation',
      'Perfect for offices and cyber cafés'
    ],
    tags: ['switch', 'network switch', 'gigabit'],
    colour: 'Black',
    manufacturer: 'TP-Link'
  },
  {
    slug: 'ubiquiti-unifi-u6-plus-access-point',
    name: 'Ubiquiti UniFi U6+ Access Point',
    sku: 'YL-NET-003',
    brand: 'ubiquiti',
    category: 'access-points',
    type: 'networking',
    price: 285000,
    stock: 0,
    condition: 'New',
    warranty: '6 months warranty',
    allowBackorders: true,
    short: 'Ceiling-mounted Wi-Fi 6 access point for seamless coverage across offices and large spaces.',
    details:
      'Designed for professional deployments, the UniFi U6+ delivers Wi-Fi 6 speeds and reliable coverage for dozens of devices. Managed through the UniFi Network application (controller sold separately). Currently out of stock — place an order to reserve from the next delivery.',
    specs: S([
      ['Wi-Fi Standard', 'Wi-Fi 6 (802.11ax), dual-band'],
      ['Speed', 'Up to 2.4Gbps aggregate'],
      ['Antennas', '2x 2.4GHz, 2x 5GHz internal'],
      ['Ports', '1x Gigabit Ethernet (PoE)'],
      ['Power', '802.3af PoE'],
      ['Mounting', 'Ceiling or wall'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Wi-Fi 6 speeds for busy offices',
      'Seamless roaming between access points',
      'Clean ceiling-mounted design',
      'Managed centrally with UniFi Network',
      'PoE powered with a single cable'
    ],
    tags: ['access point', 'wifi 6', 'unifi', 'networking'],
    colour: 'White',
    manufacturer: 'Ubiquiti'
  },
  {
    slug: 'epson-eh-tw740-projector',
    name: 'Epson EH-TW740 Full HD Projector',
    sku: 'YL-OFF-001',
    brand: 'epson',
    category: 'projectors',
    type: 'office-equipment',
    price: 780000,
    stock: 3,
    condition: 'New',
    warranty: '6 months warranty',
    featured: true,
    short: 'Bright 3,300-lumen Full HD projector for boardrooms, classrooms, churches and home cinema.',
    details:
      'A versatile Full HD projector with 3LCD colour technology for vivid, true-to-life images. The 3,300-lumen brightness works well in rooms with ambient light, and HDMI inputs connect easily to laptops and media players.',
    specs: S([
      ['Resolution', 'Full HD 1080p'],
      ['Brightness', '3,300 lumens'],
      ['Technology', '3LCD'],
      ['Contrast Ratio', '16,000:1'],
      ['Screen Size', 'Up to 300 inches'],
      ['Inputs', '2x HDMI, USB, VGA'],
      ['Lamp Life', 'Up to 12,000 hours (eco)'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Bright, colourful Full HD picture',
      'Great for boardrooms and classrooms',
      'Long-life lamp up to 12,000 hours',
      'Dual HDMI inputs',
      'Easy setup and keystone correction'
    ],
    tags: ['projector', 'full hd', 'epson', 'office'],
    colour: 'White',
    weight: '2.8 kg',
    model: 'EH-TW740',
    manufacturer: 'Epson'
  },
  {
    slug: 'apc-back-ups-650va',
    name: 'APC Back-UPS 650VA UPS',
    sku: 'YL-OFF-002',
    brand: 'apc',
    category: 'power-backup',
    type: 'office-equipment',
    price: 115000,
    stock: 8,
    condition: 'New',
    warranty: '6 months warranty',
    short: 'Reliable battery backup that keeps desktops, routers and POS systems running through power cuts.',
    details:
      'Protect your work from sudden power outages and surges. The Back-UPS 650VA provides several minutes of runtime for a desktop or network equipment — enough to save work and shut down safely — and includes surge-protected outlets.',
    specs: S([
      ['Capacity', '650VA / 400W'],
      ['Outlets', '4 battery backup + surge protection'],
      ['Runtime', 'Up to 20 minutes for routers/modems'],
      ['Type', 'Line interactive, simulated sine wave'],
      ['Transfer Time', '6–10 ms typical'],
      ['Condition', 'Brand New']
    ]),
    highlights: [
      'Keeps working through power cuts',
      'Protects against surges and spikes',
      'Ideal for desktops, routers and POS',
      'Audible alarms and status LEDs',
      'Automatic voltage regulation'
    ],
    tags: ['ups', 'power backup', 'apc'],
    colour: 'Black',
    weight: '4.5 kg',
    manufacturer: 'APC'
  }
]

const SERVICES = [
  {
    slug: 'laptop-repairs',
    name: 'Laptop Repairs',
    icon: 'Laptop',
    turnaround: '24–72 hours after diagnosis',
    summary: 'Complete diagnostics and repair for all laptop brands — power faults, overheating, broken hinges, liquid damage and more.',
    description:
      'Our technicians diagnose laptop faults properly before recommending any work. We repair all major brands including HP, Dell, Lenovo, ASUS, Acer and Apple, using quality parts and clear pricing. You will always receive an update and approve the quote before repairs begin.',
    problems: ['Laptop not powering on', 'Overheating and sudden shutdowns', 'Broken hinges and cracked casing', 'Liquid spill damage', 'Damaged charging ports', 'Slow performance'],
    benefits: ['Honest diagnosis before any work', 'Quality compatible and original parts', 'Clear quote approved by you', 'Progress updates along the way']
  },
  {
    slug: 'desktop-repairs',
    name: 'Desktop Repairs',
    icon: 'PcCase',
    turnaround: '1–3 working days',
    summary: 'Troubleshooting and repair for home and office desktops, from power supply faults to no-display issues.',
    description:
      'From desktops that will not boot to systems that randomly restart, we identify the root cause and fix it. We service all-in-ones and custom-built PCs too, and can advise on cost-effective upgrades when a repair is no longer economical.',
    problems: ['No power or no display', 'Frequent crashes and blue screens', 'Failing power supplies', 'Overheating and fan noise', 'Faulty motherboards and storage'],
    benefits: ['Thorough component-level testing', 'Repairs for branded and custom PCs', 'Upgrade advice when it saves money', 'Clean-up and cable management included']
  },
  {
    slug: 'screen-replacement',
    name: 'Screen Replacement',
    icon: 'MonitorSmartphone',
    turnaround: 'Same day – 48 hours',
    summary: 'Cracked, flickering or dim laptop screens replaced with quality panels and careful workmanship.',
    description:
      'A damaged screen does not mean a new laptop. We replace cracked, flickering, lined or backlight-failed displays with compatible panels, matched for size, resolution and connector type. Most replacements are completed within 24–48 hours.',
    problems: ['Cracked or shattered screen', 'Lines, blotches or discolouration', 'Flickering display', 'Dim or black screen with faint image', 'Hinge damage affecting the screen'],
    benefits: ['Quality replacement panels', 'Fast turnaround', 'Careful disassembly and reassembly', 'Old screen disposed of responsibly']
  },
  {
    slug: 'keyboard-replacement',
    name: 'Keyboard & Touchpad Replacement',
    icon: 'Keyboard',
    turnaround: '24–72 hours',
    summary: 'Sticky, unresponsive or damaged laptop keyboards and touchpads replaced with fully tested parts.',
    description:
      'Spilled a drink or worn out your keys? We replace faulty laptop keyboards and touchpads with tested parts, matching your layout and backlight where available. We also handle palmrest replacements when the keyboard is fused to the top case.',
    problems: ['Keys not responding or repeating', 'Liquid-damaged keyboard', 'Worn or missing keycaps', 'Faulty touchpad or buttons', 'Broken palmrest'],
    benefits: ['Correct layout and backlight matched', 'Tested before handover', 'No shortcuts on disassembly', 'Warranty on replacement parts']
  },
  {
    slug: 'battery-replacement',
    name: 'Battery Replacement',
    icon: 'BatteryCharging',
    turnaround: 'Same day – 48 hours',
    summary: 'Restore battery life with genuine-quality replacement batteries for laptops and all-in-ones.',
    description:
      'If your laptop only works when plugged in, or the battery drains within minutes, a replacement battery restores true portability. We source quality cells matched to your model and check charging circuitry at the same time.',
    problems: ['Battery not charging', 'Very short battery life', 'Laptop shuts down when unplugged', 'Swollen battery', 'Charger or DC jack faults'],
    benefits: ['Quality replacement cells', 'Charging circuit check included', 'Safe removal and disposal of swollen batteries', 'Portable performance restored']
  },
  {
    slug: 'os-installation',
    name: 'Operating System Installation',
    icon: 'AppWindow',
    turnaround: '2–6 hours',
    summary: 'Clean installation and configuration of Windows or macOS, drivers, office apps and essential software.',
    description:
      'We install a genuine, up-to-date operating system, activate it where a licence is available, install the correct drivers and set up the software you need — browsers, Office, PDF readers, antivirus and more. Your data can be backed up and restored as part of the service.',
    problems: ['Corrupted or slow Windows installation', 'Blue screen loops', 'Driver problems', 'New SSD needing an OS', 'Software not working'],
    benefits: ['Genuine Windows or macOS setup', 'All drivers installed and updated', 'Essential software preconfigured', 'Optional data backup and transfer']
  },
  {
    slug: 'virus-removal',
    name: 'Virus & Malware Removal',
    icon: 'ShieldCheck',
    turnaround: '2–6 hours',
    summary: 'Clean infected systems, remove pop-ups and ransomware, and harden your computer against future threats.',
    description:
      'Persistent pop-ups, browser hijacks, suspicious slowdowns or locked files can all be treated. We scan deeply, remove malware and unwanted programs, repair browser settings and install reputable protection with safe configuration.',
    problems: ['Pop-up ads and browser redirects', 'Ransomware and locked files', 'Suspicious slowdown and high CPU use', 'Unknown programs starting automatically', 'Compromised email or social accounts'],
    benefits: ['Deep multi-engine scanning', 'Browser and startup repair', 'Reputable antivirus installed and configured', 'Practical safety advice']
  },
  {
    slug: 'hardware-upgrades',
    name: 'Hardware Upgrades',
    icon: 'MemoryStick',
    turnaround: 'Same day – 24 hours',
    summary: 'Make your existing laptop or desktop feel new again with SSD, RAM and other targeted upgrades.',
    description:
      'Before spending on a new computer, ask us whether an upgrade will solve the problem. Replacing a hard drive with an SSD and adding RAM transforms most older laptops and desktops for a fraction of the cost. We advise honestly on what is worth upgrading.',
    problems: ['Slow boot and application loading', 'Freezing with many browser tabs', 'Not enough storage space', 'Struggling with design or gaming software', 'Old hard drive making noise'],
    benefits: ['SSD, RAM and Wi-Fi upgrades', 'Clone your existing drive — keep your files', 'Honest advice on cost vs benefit', 'Compatibility checked before you buy']
  },
  {
    slug: 'data-recovery',
    name: 'Data Recovery',
    icon: 'HardDriveDownload',
    turnaround: '1–5 working days',
    summary: 'Recover important documents, photos and project files from failing drives, corrupted systems and deleted partitions.',
    description:
      'Accidentally formatted a drive, deleted irreplaceable photos or have a failing hard disk? Stop using the device and bring it in. We assess the situation honestly and attempt recovery from logical and firmware-level faults. If we cannot recover your data, you do not pay recovery fees.',
    problems: ['Accidentally deleted or formatted files', 'Drive not detected or clicking', 'Corrupted partitions', 'OS will not boot — files trapped inside', 'Water or physical damage (assessment required)'],
    benefits: ['Confidential handling of your data', 'No recovery, no recovery fee', 'Recovered files supplied on your storage media', 'Advice on backup for the future']
  },
  {
    slug: 'computer-maintenance',
    name: 'Preventive Maintenance',
    icon: 'Settings2',
    turnaround: '2–4 hours',
    summary: 'Scheduled servicing that keeps computers fast and reliable: cleaning, thermal paste, updates and tune-ups.',
    description:
      'Dust, dried thermal paste and accumulated software clutter slowly strangle performance. Our maintenance service strips and cleans the cooling system, renews thermal paste, updates software and removes junk — extending the life of your devices and preventing costly breakdowns. Ask about maintenance plans for offices.',
    problems: ['Overheating and loud fans', 'Gradual slowdown over time', 'Dust-clogged vents', 'Outdated software and failing backups', 'Fleet of office computers needing servicing'],
    benefits: ['Full internal cleaning and thermal service', 'Software and driver updates', 'System health report', 'Discounted office maintenance plans']
  }
]

const PROMOTIONS = [
  {
    title: 'Laptop Deals',
    subtitle: 'Work-ready machines at honest prices',
    description: 'Save on selected business laptops — professionally tested, cleaned and ready to work.',
    badge: 'Limited-time offer',
    discount_text: 'Save up to ₦70,000',
    image_url: '/images/products/hp-elitebook-840-g8.svg',
    cta_label: 'Shop laptops',
    cta_url: '/shop?category=computers',
    theme: 'blue',
    display_order: 1
  },
  {
    title: 'Printer Offers',
    subtitle: 'Print more for less',
    description: 'Save on the HP Smart Tank 580 All-in-One — low-cost colour printing for home and office.',
    badge: 'Printer offer',
    discount_text: 'Save ₦25,000',
    image_url: '/images/products/hp-smart-tank-580-printer.svg',
    cta_label: 'View printer offer',
    cta_url: '/products/hp-smart-tank-580-printer',
    theme: 'dark',
    display_order: 2
  },
  {
    title: 'Accessories Bundle',
    subtitle: 'Complete your setup',
    description: 'Pair any laptop with a keyboard, mouse or bag and ask our team about bundle pricing.',
    badge: 'Bundle & save',
    discount_text: 'Bundle deals available',
    image_url: '/images/products/logitech-mx-keys-s-keyboard.svg',
    cta_label: 'Shop accessories',
    cta_url: '/shop?category=accessories',
    theme: 'cyan',
    display_order: 3
  },
  {
    title: 'Back-to-School Technology Deals',
    subtitle: 'Ready for the new session',
    description: 'Reliable laptops, printers and storage for students — with options for every budget.',
    badge: 'Student friendly',
    discount_text: 'Deals from ₦9,500',
    image_url: '/images/products/sandisk-ultra-64gb-flash-drive.svg',
    cta_label: 'Browse deals',
    cta_url: '/shop?sort=price_asc',
    theme: 'amber',
    display_order: 4
  }
]

const PAGES = [
  {
    slug: 'faqs',
    title: 'Frequently Asked Questions',
    meta_description: 'Answers to common questions about buying, delivery, warranty and repairs at Yomlinks.',
    body: `## Buying from Yomlinks
How do I know whether a product is new or used?
Every product page clearly states the condition — Brand New, UK Used, Refurbished or Open Box — along with the warranty included. If you are unsure which option suits you, contact us and we will recommend honestly.

Can I request a quote before buying?
Yes. Add products to your cart and choose "Request a quote", or use the contact form. We will confirm availability and pricing, including bundle or bulk discounts where applicable.

Do you offer bulk or corporate pricing?
Yes. For offices, schools and organisations we can prepare a formal quotation for multiple units, accessories and installation. Send us your requirements and we will respond with a tailored quote.

## Payment & delivery
What payment methods do you accept?
We accept bank transfer, card and transfer payments through Paystack (when enabled), and cash or POS on pickup. Payment details are confirmed when your order is placed.

Do you deliver?
Delivery is available within Lagos and nationwide through trusted couriers. Delivery fees are calculated at checkout, and orders above the free-delivery threshold ship free. You can also choose free pickup at our store.

Can I inspect a product before paying?
Absolutely. Choose "Pickup" at checkout, or contact us to arrange a time to see the device in person before you commit.

## Warranty & repairs
What does the warranty cover?
Warranty periods depend on the product and are shown on each product page. Our warranty covers manufacturing or hardware faults under normal use. It does not cover physical damage, liquid damage or software issues caused by misuse.

How do I book a repair?
Use the repair booking form to describe the problem and upload photos if helpful. You will receive a reference number immediately, which you can use to track progress on our repair tracking page.

How long do repairs take?
Most diagnostics are completed within 24–48 hours. Actual repair time depends on the fault and parts availability. We confirm an estimated completion date after diagnosis and keep you updated at each stage.

Do you charge for diagnosis?
Diagnosis terms are confirmed when you drop off your device. Any repair work only begins after you approve the quote.`
  },
  {
    slug: 'warranty-information',
    title: 'Warranty Information',
    meta_description: 'How the Yomlinks product and repair warranty works, what is covered and how to make a claim.',
    body: `## Our warranty promise
Every product we sell comes with the warranty period stated on its product page and receipt. Repair services carry a warranty on the parts replaced and the work carried out, as stated on your repair record.

## What is covered
- Hardware faults that develop under normal use during the warranty period.
- Defective components or workmanship on repairs we performed.
- For brand-new products, the manufacturer's warranty terms apply alongside our support.

## What is not covered
- Physical damage, cracks or broken screens caused by drops or impact.
- Liquid or moisture damage.
- Damage from power surges, wrong chargers or unauthorised repairs.
- Software problems, viruses or data loss.
- Normal wear such as battery capacity reducing gradually over time.

## How to make a claim
Bring the product and your receipt or order number to our store, or contact us first so we can guide you. We will inspect the item, confirm the fault and repair or replace it in line with the warranty terms. Please back up your data before handing over any device — we are not responsible for data stored on devices left with us.`
  },
  {
    slug: 'shipping-information',
    title: 'Shipping & Delivery Information',
    meta_description: 'Delivery options, timelines and pickup information for orders from Yomlinks.',
    body: `## Delivery options
We deliver within Lagos and nationwide through trusted courier partners. Delivery is also available free of charge for orders above the threshold shown at checkout.

## Processing times
Orders are confirmed by phone or email before dispatch. Orders paid by bank transfer are dispatched once payment is confirmed. Orders placed on weekends or public holidays are processed on the next business day.

## Delivery timelines
- Lagos mainland and island: typically 1–2 business days.
- Other states in Nigeria: typically 2–5 business days depending on the courier.
- Large or fragile items such as printers and projectors may require special handling; we will confirm the timeline with you.

## Store pickup
Choose "Pickup" at checkout and collect from our store at no cost. We will notify you when your order is ready, together with the pickup address and opening hours.

## Inspecting your delivery
Please inspect packages on arrival and report any visible damage immediately. If a product arrives faulty or not as described, contact us within 48 hours so we can resolve it quickly.`
  },
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    meta_description: 'How Yomlinks collects, uses and protects the personal information you share with us.',
    body: `## Overview
Yomlinks respects your privacy. This policy explains what information we collect through this website and in our store, why we collect it, and how we protect it.

## Information we collect
- Contact details you provide when placing an order, requesting a quote, booking a repair or sending an enquiry — such as your name, phone number, email address and delivery address.
- Details about the device or products relevant to your enquiry or repair.
- Basic technical information such as your IP address and browser type, used for security and to keep the site working reliably.

## How we use your information
We use your information only to respond to your requests, process orders and repairs, keep you updated about your repair, and meet our legal and accounting obligations. We may contact you about an active order, quote or repair by phone, WhatsApp or email — we do not send marketing messages without your consent.

## Sharing
We do not sell your personal information. We share it only with service providers who help us operate the business (for example payment processors and delivery partners) and only to the extent needed to serve you.

## Data retention & security
We keep records only as long as needed for customer service, warranty and legal purposes. Access to administrative systems is restricted to authorised staff and protected by authentication.

## Your choices
You can ask us to update or delete your personal information, or request a copy of what we hold about you, by contacting us using the details on our contact page.`
  }
]

function insertSetting(key: string, value: unknown) {
  run(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [key, JSON.stringify(value), nowIso()]
  )
}

export function seedDatabase(_db: DatabaseSync): void {
  const seeded = get<{ value: string }>("SELECT value FROM settings WHERE key = 'seeded'")
  if (seeded) return

  transaction(() => {
    insertSetting('site', DEFAULT_SITE)
    insertSetting('content', DEFAULT_CONTENT)
    insertSetting('commerce', DEFAULT_COMMERCE)

    // Initial administrator
    const adminCount = get<{ c: number }>('SELECT COUNT(*) AS c FROM admin_users')?.c ?? 0
    if (adminCount === 0) {
      const now = nowIso()
      run(
        `INSERT INTO admin_users (id, name, email, password_hash, role, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'super_admin', 1, ?, ?)`,
        [randomUUID(), 'Yomlinks Admin', DEFAULT_ADMIN_EMAIL, hashPassword(DEFAULT_ADMIN_PASSWORD), now, now]
      )
    }

    const now = nowIso()

    /* ---------- Categories ---------- */
    const catIds = new Map<string, string>()
    CATEGORIES.forEach((top, ti) => {
      const id = randomUUID()
      catIds.set(top.slug, id)
      run(
        `INSERT INTO categories (id, parent_id, name, slug, description, image_url, display_order, is_active, created_at, updated_at)
         VALUES (?, NULL, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [id, top.name, top.slug, top.description, top.image ?? '', ti + 1, now, now]
      )
      top.children.forEach((child, ci) => {
        const cid = randomUUID()
        catIds.set(child.slug, cid)
        run(
          `INSERT INTO categories (id, parent_id, name, slug, description, image_url, display_order, is_active, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, '', ?, 1, ?, ?)`,
          [cid, id, child.name, child.slug, child.description ?? '', ci + 1, now, now]
        )
      })
    })

    /* ---------- Brands ---------- */
    const brandIds = new Map<string, string>()
    BRANDS.forEach(([name, slug], i) => {
      const id = randomUUID()
      brandIds.set(slug, id)
      run(
        `INSERT INTO brands (id, name, slug, logo_url, description, display_order, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [id, name, slug, `/images/brands/${slug}.svg`, BRAND_DESCRIPTIONS[slug] ?? '', i + 1, now, now]
      )
    })

    /* ---------- Products ---------- */
    const base = Date.now()
    PRODUCTS.forEach((p, idx) => {
      const id = randomUUID()
      const created = new Date(base - (PRODUCTS.length - idx) * 6 * 3600 * 1000).toISOString()
      run(
        `INSERT INTO products (
           id, name, slug, sku, brand_id, category_id, product_type, short_description, description,
           price, previous_price, cost_price, stock_quantity, min_stock_level, allow_backorders,
           warranty, condition, weight, colour, model_number, manufacturer, tags, related_product_ids,
           is_published, is_featured, is_best_seller, is_new_arrival, show_discount_badge, views, sales_count,
           created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', 1, ?, ?, ?, ?, ?, 0, ?, ?)`,
        [
          id,
          p.name,
          p.slug,
          p.sku,
          brandIds.get(p.brand) ?? null,
          catIds.get(p.category) ?? null,
          p.type,
          p.short,
          p.details,
          p.price,
          p.previous ?? null,
          p.previous ? Math.round(p.price * 0.82) : Math.round(p.price * 0.84),
          p.stock,
          p.low ?? 3,
          p.allowBackorders ? 1 : 0,
          p.warranty ?? '3 months warranty',
          p.condition ?? 'New',
          p.weight ?? '',
          p.colour ?? '',
          p.model ?? '',
          p.manufacturer ?? '',
          JSON.stringify(p.tags ?? []),
          p.featured ? 1 : 0,
          p.best ? 1 : 0,
          p.fresh ? 1 : 0,
          p.previous ? 1 : 0,
          Math.floor(20 + Math.random() * 180),
          created,
          created
        ]
      )
      // Images: primary + alternate
      run('INSERT INTO product_images (id, product_id, url, alt, display_order) VALUES (?, ?, ?, ?, 0)', [
        randomUUID(),
        id,
        `/images/products/${p.slug}.svg`,
        `${p.name} — front view`
      ])
      run('INSERT INTO product_images (id, product_id, url, alt, display_order) VALUES (?, ?, ?, ?, 1)', [
        randomUUID(),
        id,
        `/images/products/${p.slug}-alt.svg`,
        `${p.name} — studio view`
      ])
      p.specs.forEach(([label, value], si) => {
        run('INSERT INTO product_specifications (id, product_id, label, value, display_order) VALUES (?, ?, ?, ?, ?)', [
          randomUUID(),
          id,
          label,
          value,
          si
        ])
      })
      p.highlights.forEach((h, hi) => {
        run('INSERT INTO product_highlights (id, product_id, text, display_order) VALUES (?, ?, ?, ?)', [randomUUID(), id, h, hi])
      })
    })

    /* ---------- Services ---------- */
    SERVICES.forEach((s, i) => {
      run(
        `INSERT INTO services (id, name, slug, summary, description, image_url, icon, problems, benefits, turnaround, is_published, display_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, '', ?, ?, ?, ?, 1, ?, ?, ?)`,
        [
          randomUUID(),
          s.name,
          s.slug,
          s.summary,
          s.description,
          s.icon,
          JSON.stringify(s.problems),
          JSON.stringify(s.benefits),
          s.turnaround,
          i + 1,
          now,
          now
        ]
      )
    })

    /* ---------- Promotions ---------- */
    PROMOTIONS.forEach((promo) => {
      run(
        `INSERT INTO promotions (id, title, subtitle, description, badge, discount_text, image_url, cta_label, cta_url, theme, display_order, is_active, starts_at, ends_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, '', '', ?, ?)`,
        [
          randomUUID(),
          promo.title,
          promo.subtitle,
          promo.description,
          promo.badge,
          promo.discount_text,
          promo.image_url,
          promo.cta_label,
          promo.cta_url,
          promo.theme,
          promo.display_order,
          now,
          now
        ]
      )
    })

    /* ---------- Content pages ---------- */
    PAGES.forEach((pg) => {
      run(
        `INSERT INTO content_pages (id, slug, title, body, meta_description, is_published, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
        [randomUUID(), pg.slug, pg.title, pg.body, pg.meta_description, now, now]
      )
    })

    insertSetting('seeded', { at: now, version: 1 })
  })
}
