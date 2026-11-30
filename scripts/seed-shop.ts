import { db } from "@/lib/db";

const U = (id: string) => `https://images.unsplash.com/${id}?q=80&w=800&auto=format&fit=crop`;

const products = [
  {
    name: "Oraimo FreePods Lite True Wireless Earbuds",
    slug: "oraimo-freepods-lite",
    description:
      "Kenya's best-selling budget earbuds. Bluetooth 5.3 with low-latency game mode, ENC clear calls, and up to 36 hours total playtime with the charging case. Touch controls for music, calls and voice assistant. Lightweight in-ear fit ideal for matatu commutes, workouts and office calls. In the box: FreePods Lite, charging case, USB cable, extra ear tips and user manual. Sealed with 12-month Oraimo warranty card and shop receipt.",
    category: "audio",
    price: 1999,
    compareAtPrice: 2999,
    stock: 120,
    featured: true,
    commissionRate: 0.08,
    warranty: "12 months warranty",
    imageUrl: U("photo-1590658268037-6bf12165a8df"),
  },
  {
    name: "Oraimo 20000mAh Power Bank Fast Charging",
    slug: "oraimo-20000mah-power-bank",
    description:
      "Never go off-grid. Genuine 20000mAh capacity with 22.5W fast charging, dual output (Type-C + USB) so you can charge two phones at once, and an LED percentage display. Charges most smartphones 3–4 times on a single fill. Airline-safe capacity and built-in protection against overcharge and short circuits. In the box: power bank, charging cable and manual. Sealed with 12-month warranty. Perfect upsell for anyone buying a phone.",
    category: "accessories",
    price: 3299,
    compareAtPrice: 4299,
    stock: 150,
    featured: true,
    commissionRate: 0.08,
    warranty: "12 months warranty",
    imageUrl: U("photo-1609091839311-d5365f9ff1c5"),
  },
  {
    name: "Anker Soundcore Mini Bluetooth Speaker",
    slug: "anker-soundcore-mini-speaker",
    description:
      "Big sound, small body. Deep-bass Bluetooth speaker with 15-hour playtime, IPX7 waterproofing for poolside and rainy-season use, plus FM radio and micro-SD playback. Pair two for stereo sound at shops, salons, churches and outdoor events. Compact enough to carry in a handbag. In the box: speaker, micro-USB cable and quick-start guide. Original Anker stock with 18-month warranty card and receipt.",
    category: "audio",
    price: 4999,
    compareAtPrice: 6499,
    stock: 60,
    featured: true,
    commissionRate: 0.09,
    warranty: "18 months warranty",
    imageUrl: U("photo-1608043152269-423dbba4e7e1"),
  },
  {
    name: "Samsung Galaxy A05s 128GB + 4GB RAM",
    slug: "samsung-galaxy-a05s-128gb",
    description:
      "Samsung's best-value big-screen phone. 6.7\" display, 50MP triple camera for sharp photos day and night, 5000mAh battery that easily lasts a full day, and dual SIM + microSD expansion. 128GB storage holds thousands of photos, videos and apps. Brand new, factory sealed with Samsung Kenya warranty, Safaricom-line compatible and shop receipt. Ideal first smartphone or business line phone.",
    category: "phones",
    price: 16999,
    compareAtPrice: 18999,
    stock: 25,
    featured: true,
    commissionRate: 0.05,
    warranty: "24 months Samsung warranty",
    imageUrl: U("photo-1610945415295-d9bbf067e59c"),
  },
  {
    name: "Redmi 13C 128GB + 4GB RAM",
    slug: "redmi-13c-128gb",
    description:
      "Smooth 6.74\" 90Hz display, 50MP AI camera, side-mounted fingerprint reader and a 5000mAh battery with 18W fast charging. MIUI is clean and fast for M-Pesa, WhatsApp Business, TikTok and mobile gaming. 128GB storage plus dedicated microSD slot. Sealed box with Xiaomi Kenya warranty and receipt. One of the easiest phones to promote — flagship feel at a budget price.",
    category: "phones",
    price: 15499,
    compareAtPrice: 17499,
    stock: 30,
    featured: false,
    commissionRate: 0.05,
    warranty: "24 months Xiaomi warranty",
    imageUrl: U("photo-1598327105666-5b89351aff97"),
  },
  {
    name: "Vitron 32\" Frameless Smart Android TV",
    slug: "vitron-32-smart-android-tv",
    description:
      "32\" frameless HD smart TV running Android with Netflix, YouTube and Showmax ready out of the box. Built-in WiFi, HDMI x2, USB and AV ports for decoder, soundbar or laptop. Clear sound, slim bezels and low power consumption — perfect for bedsitters, sitting rooms and Airbnb units. Free wall bracket and installation guidance in Nairobi; countrywide delivery available. 24-month warranty with receipt and order tracking.",
    category: "tv",
    price: 18499,
    compareAtPrice: 21999,
    stock: 20,
    featured: true,
    commissionRate: 0.06,
    warranty: "24 months warranty",
    imageUrl: U("photo-1593359677879-a4bb92f829d1"),
  },
  {
    name: "HP Wireless Keyboard + Mouse Combo",
    slug: "hp-wireless-keyboard-mouse-combo",
    description:
      "Tidy up any desk. 2.4GHz wireless keyboard and mouse sharing one tiny plug-and-play USB receiver — no Bluetooth pairing needed. Silent keys for cyber cafés, offices and late-night study, plus 12-month battery life so you replace batteries rarely. Works with Windows, Mac and smart TVs. In the box: keyboard, mouse, USB receiver and batteries. Original HP with 12-month warranty.",
    category: "accessories",
    price: 2499,
    compareAtPrice: 3299,
    stock: 80,
    featured: false,
    commissionRate: 0.08,
    warranty: "12 months warranty",
    imageUrl: U("photo-1587829741301-dc798b83add3"),
  },
  {
    name: "Oraimo Watch Fit Smart Watch",
    slug: "oraimo-watch-fit",
    description:
      "1.69\" HD display, Bluetooth calling, heart-rate and SpO2 tracking, 100+ sport modes and 7-day battery life. IP68 water resistance for rain and sweat. Pairs with both Android and iPhone via the Oraimo app for notifications, alarms and music control. A great-value gift for fitness lovers. In the box: watch, magnetic charger, extra strap and manual. 12-month warranty with receipt.",
    category: "wearables",
    price: 3499,
    compareAtPrice: 4499,
    stock: 70,
    featured: false,
    commissionRate: 0.08,
    warranty: "12 months warranty",
    imageUrl: U("photo-1523275335684-37898b6baf30"),
  },
  {
    name: "Anker 65W GaN Fast Charger + Cable",
    slug: "anker-65w-gan-charger",
    description:
      "Charge a laptop and phone together from one tiny brick. 65W GaN II technology runs cooler and smaller than old chargers, with foldable pins for travel. Includes a 100W Type-C to Type-C cable in the box — ready for MacBook, HP, Samsung and iPhone 15. Automatic power distribution protects your devices. Original Anker Kenya stock with 18-month warranty. A must-have add-on for every laptop and phone buyer.",
    category: "accessories",
    price: 3999,
    compareAtPrice: 5299,
    stock: 90,
    featured: false,
    commissionRate: 0.09,
    warranty: "18 months warranty",
    imageUrl: U("photo-1583863788434-e58a36330cf0"),
  },
  {
    name: "JBL Tune 510BT Wireless Headphones",
    slug: "jbl-tune-510bt",
    description:
      "Legendary JBL Pure Bass in a foldable on-ear design. 40-hour battery means weeks between charges, multipoint Bluetooth keeps laptop and phone connected at once, and the flat-folding design slips into any bag. Crystal-clear calls for remote work and online classes. In the box: headphones, charging cable and quick-start guide. Sealed with JBL Kenya warranty card and shop receipt.",
    category: "audio",
    price: 7499,
    compareAtPrice: 9499,
    stock: 40,
    featured: true,
    commissionRate: 0.07,
    warranty: "12 months JBL warranty",
    imageUrl: U("photo-1505740420928-5e560c06d30e"),
  },
  // ---- LATEST 2024-2026 ----
  {
    name: "Samsung Galaxy A55 5G 128GB + 8GB RAM",
    slug: "samsung-galaxy-a55-5g-128gb",
    description:
      "Samsung's 2024 mid-range king. 6.6\" 120Hz Super AMOLED display, Exynos 1480 chip, 50MP camera with optical image stabilisation for blur-free night shots, and a 5000mAh battery with 25W fast charging. IP67 dust and water resistance plus 4 years of OS updates keep it fresh for years. 5G-ready for future Safaricom speeds. Factory sealed with 24-month Samsung Kenya warranty, receipt and free setup help.",
    category: "phones",
    price: 42999,
    compareAtPrice: 46999,
    stock: 18,
    featured: true,
    commissionRate: 0.05,
    warranty: "24 months Samsung warranty",
    imageUrl: U("photo-1610945265064-0e34e5519bbf"),
  },
  {
    name: "Tecno Spark 20 Pro 128GB + 8GB RAM",
    slug: "tecno-spark-20-pro-128gb",
    description:
      "Flagship camera on a budget. 108MP main camera, 6.78\" 120Hz display, Helio G99 gaming chip and 5000mAh battery with 33W fast charging. Dual speakers with Dolby Atmos for movies and music. 128GB storage plus up to 16GB extended RAM. Sealed with 24-month Tecno warranty and receipt. Easy to sell — buyers get premium specs without the premium price.",
    category: "phones",
    price: 18999,
    compareAtPrice: 21499,
    stock: 35,
    featured: true,
    commissionRate: 0.05,
    warranty: "24 months Tecno warranty",
    imageUrl: U("photo-1580910051074-3eb694886505"),
  },
  {
    name: "Infinix Note 40 Pro 256GB + 8GB RAM",
    slug: "infinix-note-40-pro-256gb",
    description:
      "Creator-grade phone with 108MP OIS camera, curved 6.78\" AMOLED 120Hz display and Infinix's signature 70W fast charging plus 20W MagCharge wireless charging — a first at this price. JBL-tuned dual speakers, in-display fingerprint and 256GB storage. Sealed box with 24-month Infinix warranty and shop receipt. High commission value per sale for promoters.",
    category: "phones",
    price: 28999,
    compareAtPrice: 32999,
    stock: 22,
    featured: true,
    commissionRate: 0.05,
    warranty: "24 months Infinix warranty",
    imageUrl: U("photo-1592899677977-9c10ca588bbd"),
  },
  {
    name: "Apple iPhone 13 128GB",
    slug: "apple-iphone-13-128gb",
    description:
      "Still the smart iPhone buy. 6.1\" Super Retina XDR display, A15 Bionic chip that flies through anything, dual 12MP cameras with Cinematic mode, 5G and all-day battery. Face ID, MagSafe and years of iOS updates ahead. Factory sealed, network-unlocked for all Kenyan lines, with 12-month Apple warranty and receipt. High-ticket sale — one promotion can earn you over KES 3,000 commission.",
    category: "phones",
    price: 79999,
    compareAtPrice: 89999,
    stock: 10,
    featured: true,
    commissionRate: 0.04,
    warranty: "12 months Apple warranty",
    imageUrl: U("photo-1592750475338-74b7b21085ab"),
  },
  {
    name: "Sony WH-1000XM5 Noise Cancelling Headphones",
    slug: "sony-wh-1000xm5",
    description:
      "The world's best noise cancelling. Two processors and eight microphones erase matatu noise, open offices and airplane cabins. 30-hour battery, crystal-clear hands-free calling, multipoint connection and touch controls. Lighter redesigned headband for all-day comfort. For music lovers, podcasters and remote workers who want the best. Sealed with 12-month Sony warranty and receipt.",
    category: "audio",
    price: 34999,
    compareAtPrice: 39999,
    stock: 15,
    featured: true,
    commissionRate: 0.06,
    warranty: "12 months Sony warranty",
    imageUrl: U("photo-1583394838336-acd977736f90"),
  },
  {
    name: "JBL Flip 6 Portable Bluetooth Speaker",
    slug: "jbl-flip-6-speaker",
    description:
      "The party speaker. Bold JBL Original Pro sound, IP67 waterproof and dustproof for beach, pool and countryside events, and 12 hours of playtime per charge. PartyBoost links multiple JBL speakers for bigger sound at weddings and rallies. Tough fabric design with carrying loop. Sealed with 12-month JBL warranty. A favourite for shops, salons and event MCs.",
    category: "audio",
    price: 15999,
    compareAtPrice: 18999,
    stock: 28,
    featured: false,
    commissionRate: 0.07,
    warranty: "12 months JBL warranty",
    imageUrl: U("photo-1593305841991-05c297ba4575"),
  },
  {
    name: "Hisense 43\" 4K UHD Smart TV",
    slug: "hisense-43-4k-smart-tv",
    description:
      "Step up to true 4K. 43\" UHD panel with Dolby Vision HDR, DTS Virtual-X audio, VIDAA smart OS with Netflix, YouTube and DSTV Stream apps, plus screen mirroring from your phone. Triple HDMI and dual USB for decoder, console and hard drive. Free wall bracket and setup guidance in Nairobi; secure countrywide delivery. 24-month Hisense warranty with receipt and order tracking.",
    category: "tv",
    price: 32999,
    compareAtPrice: 37999,
    stock: 14,
    featured: true,
    commissionRate: 0.06,
    warranty: "24 months Hisense warranty",
    imageUrl: U("photo-1593784991095-a205069470b6"),
  },
  {
    name: "HP 15s Laptop — Core i5, 8GB, 512GB SSD",
    slug: "hp-15s-laptop-i5-8gb-512gb",
    description:
      "Work and study machine. 15.6\" Full HD display, 13th-gen Intel Core i5, 8GB RAM and a fast 512GB SSD — boots in seconds and handles accounting packages, design tools and dozens of Chrome tabs. Windows 11 pre-installed, HD webcam for Zoom classes, and all-day battery. Ideal for students, accountants, cyber owners and remote workers. 12-month HP warranty, receipt and free basic setup.",
    category: "computing",
    price: 62999,
    compareAtPrice: 69999,
    stock: 8,
    featured: true,
    commissionRate: 0.04,
    warranty: "12 months HP warranty",
    imageUrl: U("photo-1496181133206-80ce9b88a853"),
  },
  {
    name: "Anker 737 Power Bank 24000mAh 120W",
    slug: "anker-737-power-bank-24000mah",
    description:
      "Laptop-grade portable power. 24000mAh with 120W two-port output — charge a MacBook and two phones simultaneously. Smart digital display shows remaining time and wattage. Ideal for creators, field workers and travellers during blackouts and long journeys. Premium build with active temperature monitoring. Original Anker with 18-month warranty. Pairs perfectly with laptop and phone sales.",
    category: "accessories",
    price: 8999,
    compareAtPrice: 11999,
    stock: 45,
    featured: false,
    commissionRate: 0.08,
    warranty: "18 months Anker warranty",
    imageUrl: U("photo-1619489646924-b4fce76b1db5"),
  },
  {
    name: "Oraimo Watch 2 Pro BT Calling Smart Watch",
    slug: "oraimo-watch-2-pro",
    description:
      "Oraimo's latest calling watch. Big 2.01\" display, stable Bluetooth calling with dial pad, heart-rate, sleep and SpO2 tracking, 100+ watch faces and IP68 water resistance. Long standby battery, TuneMoji and voice assistant support. Works with Android and iPhone. In the box: watch, magnetic charger, strap and manual. 12-month warranty with receipt — an easy gift item to promote.",
    category: "wearables",
    price: 5999,
    compareAtPrice: 7999,
    stock: 55,
    featured: true,
    commissionRate: 0.08,
    warranty: "12 months warranty",
    imageUrl: U("photo-1579586337278-3befd40fd17a"),
  },
  {
    name: "Logitech MX Master 3S Wireless Mouse",
    slug: "logitech-mx-master-3s-mouse",
    description:
      "The professional's mouse. 8K DPI sensor tracks even on glass, quiet clicks for shared offices, MagSpeed scroll wheel flies through 1,000 lines per second, and USB-C quick charging gives all-day use. Connects to three devices over Bluetooth or receiver — switch between laptop, desktop and tablet with one button. 12-month Logitech warranty. Perfect add-on for every laptop buyer.",
    category: "accessories",
    price: 12999,
    compareAtPrice: 15999,
    stock: 30,
    featured: false,
    commissionRate: 0.07,
    warranty: "12 months Logitech warranty",
    imageUrl: U("photo-1527864550417-7fd91fc51a46"),
  },
  {
    name: "Samsung 55\" Crystal 4K UHD Smart TV",
    slug: "samsung-55-crystal-uhd-tv",
    description:
      "Cinema at home. 55\" Crystal 4K panel with PurColor and Object Tracking Sound, Tizen smart OS with all major streaming apps, voice assistants, gaming mode with low input lag, and Slim AirSlim design that mounts flush to the wall. Free delivery, wall bracket and setup within Nairobi. 24-month Samsung warranty with receipt. Our highest-value single sale — promoters earn nearly KES 3,000 per TV.",
    category: "tv",
    price: 59999,
    compareAtPrice: 69999,
    stock: 9,
    featured: true,
    commissionRate: 0.05,
    warranty: "24 months Samsung warranty",
    imageUrl: U("photo-1615663245857-ac93bb7c39e7"),
  },
];

async function main() {
  for (const p of products) {
    await db.product.upsert({
      where: { slug: p.slug },
      update: {
        name: p.name,
        description: p.description,
        category: p.category,
        price: p.price,
        compareAtPrice: p.compareAtPrice,
        stock: p.stock,
        featured: p.featured,
        commissionRate: p.commissionRate,
        warranty: p.warranty,
        imageUrl: p.imageUrl,
        isActive: true,
      },
      create: {
        name: p.name,
        slug: p.slug,
        description: p.description,
        category: p.category,
        price: p.price,
        compareAtPrice: p.compareAtPrice,
        stock: p.stock,
        featured: p.featured,
        commissionRate: p.commissionRate,
        warranty: p.warranty,
        imageUrl: p.imageUrl,
        isActive: true,
      },
    });
  }

  const defaults: Record<string, string> = {
    product_commission_default: "0.08",
    delivery_fee_nairobi: "200",
    delivery_fee_upcountry: "300",
    shop_enabled: "true",
    business_name: "Zuri Agency",
    business_location: "Nairobi, Kenya",
    business_phone: "0700000000",
    business_support_hours: "Mon-Sat 8am-8pm EAT",
    warranty_policy: "7-day replacement for dead-on-arrival + manufacturer warranty (12-24 months).",
  };
  for (const [key, value] of Object.entries(defaults)) {
    await db.setting.upsert({
      where: { key },
      update: {},
      create: { key, value },
    });
  }

  console.log(`Seeded ${products.length} products + shop settings`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
