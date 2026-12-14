/**
 * Catalog seed — Vélour.
 *
 * Six categories, 30 products with variants and a handful of reviews, four
 * discount codes and two paid historical orders so the admin dashboard has
 * something real to show on first load.
 *
 * Run with: npx tsx prisma/seed.ts
 */
import { PrismaClient, Role, DiscountType, OrderStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

type SeedProduct = {
  title: string;
  slug: string;
  description: string;
  brand: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  materials: string;
  featured?: boolean;
  variants?: { label: string; stock: number; priceDelta?: number }[];
};

const CATALOG: Record<
  string,
  { name: string; slug: string; description: string; tone: string; products: SeedProduct[] }
> = {
  table: {
    name: "Art de la table",
    slug: "art-de-la-table",
    description: "Grès émaillé, verrerie soufflée et couverts de service pensés pour tous les jours.",
    tone: "213",
    products: [
      {
        title: "Assiette plate Roanne",
        slug: "assiette-plate-roanne",
        description:
          "Grès émaillé tourné à la main dans le Berry. L'émail mat laisse voir la terre sous la lumière rasante. Passe au four et au lave-vaisselle.",
        brand: "Atelier Roanne",
        price: 24,
        stock: 42,
        materials: "Grès émaillé, cuisson haute température",
        featured: true,
        variants: [
          { label: "Écru", stock: 24 },
          { label: "Argile", stock: 18 },
        ],
      },
      {
        title: "Assiette creuse Roanne",
        slug: "assiette-creuse-roanne",
        description:
          "La même terre que l'assiette plate, creusée pour les soupes et les pâtes. Bord légèrement irrégulier, volontairement.",
        brand: "Atelier Roanne",
        price: 26,
        stock: 30,
        materials: "Grès émaillé",
        variants: [
          { label: "Écru", stock: 16 },
          { label: "Argile", stock: 14 },
        ],
      },
      {
        title: "Carafe soufflée Vime",
        slug: "carafe-soufflee-vime",
        description:
          "Soufflée à la bouche, verre clair épais, col resserré. 1,2 litre, pour l'eau du service et le vin de tous les jours.",
        brand: "Verrerie Vime",
        price: 48,
        stock: 18,
        materials: "Verre soufflé à la bouche",
        featured: true,
      },
      {
        title: "Verre à eau Vime (x4)",
        slug: "verre-a-eau-vime-4",
        description:
          "Quatre verres de 25 cl, paroi fine, base épaisse. Le petit défaut de soufflage est la signature de la série.",
        brand: "Verrerie Vime",
        price: 56,
        compareAtPrice: 68,
        stock: 22,
        materials: "Verre soufflé",
      },
      {
        title: "Couteau de chef Sable",
        slug: "couteau-de-chef-sable",
        description:
          "Lame en acier carbone 21 cm, manche en frêne huilé. S'affûte facilement, se patine avec l'usage.",
        brand: "Coutellerie Sable",
        price: 118,
        stock: 9,
        materials: "Acier carbone, frêne huilé",
      },
      {
        title: "Plateau de service Rive",
        slug: "plateau-de-service-rive",
        description:
          "Chêne massif, finition à l'huile dure. Deux anses creusées dans la masse, pour porter le petit-déjeuner au lit.",
        brand: "Ébénisterie Rive",
        price: 74,
        compareAtPrice: 92,
        stock: 12,
        materials: "Chêne massif huilé",
        featured: true,
      },
    ],
  },
  textiles: {
    name: "Textiles",
    slug: "textiles",
    description: "Lin lavé, laine mérinos et coton bio, tissés et cousus en Europe.",
    tone: "85",
    products: [
      {
        title: "Housse de couette Lin lavé",
        slug: "housse-de-couette-lin-lave",
        description:
          "Lin lavé 165 g/m², fermeture par rabats intérieurs. Se froisse bien : c'est ce qu'on aime. Assouplit à chaque lavage.",
        brand: "Maison Flax",
        price: 149,
        stock: 20,
        materials: "100 % lin lavé, tissé au Portugal",
        featured: true,
        variants: [
          { label: "Blanc craie", stock: 8 },
          { label: "Sable", stock: 7 },
          { label: "Pétrole", stock: 5 },
        ],
      },
      {
        title: "Drap-housse Flax",
        slug: "drap-housse-flax",
        description:
          "Bonnet de 35 cm, élastique sur tout le tour. Le drap qui reste en place quand on tourne.",
        brand: "Maison Flax",
        price: 69,
        stock: 26,
        materials: "100 % lin lavé",
        variants: [
          { label: "Blanc craie", stock: 14 },
          { label: "Sable", stock: 12 },
        ],
      },
      {
        title: "Plaid mérinos Ulla",
        slug: "plaid-merinos-ulla",
        description:
          "Laine mérinos tissée en chevrons, 130 × 190 cm. Chaude sans peser, ne pique pas, se plie en deux au pied du lit.",
        brand: "Tissage Ulla",
        price: 189,
        stock: 11,
        materials: "100 % laine mérinos",
        variants: [
          { label: "Gris laine", stock: 6 },
          { label: "Pétrole", stock: 5 },
        ],
      },
      {
        title: "Torchon à tisser Flax (x3)",
        slug: "torchon-flax-3",
        description:
          "Trois torchons en lin nid d'abeille, 50 × 70 cm. Absorbent vite, sèchent debout, durent des années.",
        brand: "Maison Flax",
        price: 28,
        compareAtPrice: 36,
        stock: 40,
        materials: "Lin nid d'abeille",
      },
      {
        title: "Serviettes de bain Ulla (x2)",
        slug: "serviettes-de-bain-ulla-2",
        description:
          "Deux serviettes 70 × 140 cm en coton bouclé long, 600 g/m². Éponge, sèche et tient le lavage à 60.",
        brand: "Tissage Ulla",
        price: 96,
        stock: 15,
        materials: "Coton biologique bouclé",
        variants: [
          { label: "Blanc", stock: 9 },
          { label: "Argile", stock: 6 },
        ],
      },
    ],
  },
  lumiere: {
    name: "Lumière",
    slug: "lumiere",
    description: "Lampes portatives et suspensions dessinées pour la lumière du soir.",
    tone: "75",
    products: [
      {
        title: "Lampe portative Lueur",
        slug: "lampe-portative-lueur",
        description:
          "Aluminium brossé, batterie de 12 h, variateur tactile à trois niveaux. Se pose sur la table, s'emporte sur la terrasse.",
        brand: "Studio Lueur",
        price: 135,
        stock: 14,
        materials: "Aluminium brossé, LED 2700 K",
        featured: true,
      },
      {
        title: "Suspension Alba",
        slug: "suspension-alba",
        description:
          "Abat-jour en papier washi plissé, câble textile de 2 m. Diffuse une lumière basse et large, sans éblouir.",
        brand: "Studio Lueur",
        price: 210,
        stock: 7,
        materials: "Papier washi, acier poudré",
        variants: [
          { label: "Naturel", stock: 4 },
          { label: "Pétrole", stock: 3 },
        ],
      },
      {
        title: "Lampe de bureau Sablé",
        slug: "lampe-de-bureau-sable",
        description:
          "Bras articulé en acier, base lestée en fonte. Orientation précise, ampoule E14 fournie.",
        brand: "Atelier Sablé",
        price: 168,
        compareAtPrice: 199,
        stock: 10,
        materials: "Acier poudré, fonte",
      },
      {
        title: "Bougeoir en céramique Rive",
        slug: "bougeoir-ceramique-rive",
        description:
          "Céramique tournée, émail brillant. Pour un cierge de 22 mm, se décline en trois hauteurs.",
        brand: "Ébénisterie Rive",
        price: 34,
        stock: 32,
        materials: "Grès émaillé",
        variants: [
          { label: "Petit", stock: 12 },
          { label: "Moyen", stock: 11 },
          { label: "Grand", stock: 9, priceDelta: 8 },
        ],
      },
      {
        title: "Guirlande de lumière douce",
        slug: "guirlande-lumiere-douce",
        description:
          "4,5 m de câble textile, 20 points lumineux chauds. Pour la crédence de la cuisine ou une tringle de rideau.",
        brand: "Studio Lueur",
        price: 42,
        stock: 25,
        materials: "Câble textile, LED 2200 K",
      },
    ],
  },
  mobilier: {
    name: "Mobilier",
    slug: "mobilier",
    description: "Pièces en bois massif, assemblées à tenons, faites pour durer trente ans.",
    tone: "120",
    products: [
      {
        title: "Chaise Rive en frêne",
        slug: "chaise-rive-frene",
        description:
          "Frêne massif, assise galbée, assemblage à tenons chevillés. Empilable par deux, 4,5 kg.",
        brand: "Ébénisterie Rive",
        price: 245,
        stock: 16,
        materials: "Frêne massif, huile dure",
        featured: true,
        variants: [
          { label: "Frêne naturel", stock: 10 },
          { label: "Frêne noir", stock: 6, priceDelta: 15 },
        ],
      },
      {
        title: "Tabouret Rive",
        slug: "tabouret-rive",
        description:
          "Même famille que la chaise, hauteur 45 cm. Se glisse sous le plan de travail et sert de marchepied.",
        brand: "Ébénisterie Rive",
        price: 168,
        stock: 22,
        materials: "Frêne massif",
      },
      {
        title: "Table d'appoint Sablé",
        slug: "table-appoint-sable",
        description:
          "Plateau rond de 45 cm, piètement tripode. Assez petite pour un appartement, assez stable pour une lampe.",
        brand: "Atelier Sablé",
        price: 320,
        compareAtPrice: 380,
        stock: 6,
        materials: "Chêne massif",
      },
      {
        title: "Étagère murale Rive",
        slug: "etagere-murale-rive",
        description:
          "120 cm de long, 20 cm de profondeur, équerres en acier incluses. Fixation murale porteuse 25 kg.",
        brand: "Ébénisterie Rive",
        price: 139,
        stock: 13,
        materials: "Chêne massif, acier noir",
        variants: [
          { label: "80 cm", stock: 7, priceDelta: -30 },
          { label: "120 cm", stock: 6 },
        ],
      },
      {
        title: "Banc d'entrée Sablé",
        slug: "banc-entree-sable",
        description:
          "1,10 m, assise en lattes chanfreinées, tablette basse pour les chaussures. Se patine au contact.",
        brand: "Atelier Sablé",
        price: 430,
        stock: 4,
        materials: "Chêne massif huilé",
      },
    ],
  },
  vetements: {
    name: "Vêtements",
    slug: "vetements",
    description: "Pièces en laine et coton, coupées en petites séries en France.",
    tone: "160",
    products: [
      {
        title: "Pull col rond mérinos",
        slug: "pull-col-rond-merinos",
        description:
          "Mérinos extra-fin 18,5 microns, maille serrée, col rond côtelé. Se porte sur une chemise ou à même la peau.",
        brand: "Atelier Merrain",
        price: 165,
        stock: 24,
        materials: "100 % laine mérinos extra-fine",
        featured: true,
        variants: [
          { label: "Pétrole / S", stock: 4 },
          { label: "Pétrole / M", stock: 6 },
          { label: "Pétrole / L", stock: 5 },
          { label: "Écru / M", stock: 5 },
          { label: "Écru / L", stock: 4 },
        ],
      },
      {
        title: "Chemise oxford Merrain",
        slug: "chemise-oxford-merrain",
        description:
          "Coton oxford 140 g/m², col boutonné, coupe droite. Le blanc qui reste blanc après cinquante lavages.",
        brand: "Atelier Merrain",
        price: 128,
        stock: 19,
        materials: "100 % coton oxford",
        variants: [
          { label: "Blanc / S", stock: 5 },
          { label: "Blanc / M", stock: 7 },
          { label: "Blanc / L", stock: 4 },
          { label: "Bleu pâle / M", stock: 3 },
        ],
      },
      {
        title: "Chaussettes laine (x3)",
        slug: "chaussettes-laine-3",
        description:
          "Trois paires en laine mérinos et polyamide, renfort au talon. Tailles 39-42 et 43-46.",
        brand: "Atelier Merrain",
        price: 42,
        compareAtPrice: 54,
        stock: 48,
        materials: "Laine mérinos, polyamide",
      },
      {
        title: "Écharpe tissée Ulla",
        slug: "echarpe-tissee-ulla",
        description:
          "200 × 35 cm, laine et cachemire, franges nouées à la main. Chaude, légère, sans gratter.",
        brand: "Tissage Ulla",
        price: 96,
        stock: 17,
        materials: "90 % laine, 10 % cachemire",
        variants: [
          { label: "Gris laine", stock: 9 },
          { label: "Argile", stock: 8 },
        ],
      },
      {
        title: "Tablier de cuisine Merrain",
        slug: "tablier-cuisine-merrain",
        description:
          "Lin épais, deux poches, sangle réglable en cuir. Se lave à 40, s'assouplit à l'usage.",
        brand: "Atelier Merrain",
        price: 58,
        stock: 21,
        materials: "Lin épais, cuir",
      },
    ],
  },
  entretien: {
    name: "Entretien",
    slug: "entretien",
    description: "Produits simples, sans parfum, pour faire durer les choses.",
    tone: "30",
    products: [
      {
        title: "Savon de Marseille 1 kg",
        slug: "savon-de-marseille-1kg",
        description:
          "72 % d'huile d'olive, cuit au chaudron, sans parfum ni colorant. Pour le linge, la vaisselle et la peau.",
        brand: "Savonnerie Sud",
        price: 18,
        stock: 60,
        materials: "Huile d'olive, soude",
      },
      {
        title: "Vinaigre blanc ménager 2 L",
        slug: "vinaigre-blanc-2l",
        description:
          "9°, sans additif. Détartre, ravive le laiton, remplace trois produits de la cuisine.",
        brand: "Maison Sud",
        price: 9,
        stock: 80,
        materials: "Vinaigre blanc 9°",
      },
      {
        title: "Brosse à vaisselle Rive",
        slug: "brosse-vaisselle-rive",
        description:
          "Manche en hêtre et fibres en tampico. Tête remplaçable, manche qui survit à plusieurs têtes.",
        brand: "Ébénisterie Rive",
        price: 14,
        stock: 44,
        materials: "Hêtre, fibres de tampico",
      },
      {
        title: "Huile de couteau Sable",
        slug: "huile-couteau-sable",
        description:
          "Mélange de cire et d'huile de lin, 100 ml. Nourrit les manches en bois et protège la lame.",
        brand: "Coutellerie Sable",
        price: 16,
        stock: 35,
        materials: "Cire d'abeille, huile de lin",
      },
      {
        title: "Cire à meuble Rive",
        slug: "cire-a-meuble-rive",
        description:
          "Pâte de cire naturelle, 250 ml. Une noisette par tiroir, un chiffon doux, et le bois revit.",
        brand: "Ébénisterie Rive",
        price: 22,
        stock: 28,
        materials: "Cire de carnauba, essence de térébenthine",
      },
    ],
  },
};

const REVIEW_SEEDS: { rating: number; title: string; body: string }[] = [
  {
    rating: 5,
    title: "Exactement ce que je cherchais",
    body: "Finitions impeccables, arrivé très bien emballé. Deux mois d'usage quotidien et rien n'a bougé.",
  },
  {
    rating: 4,
    title: "Très bien, livraison en avance",
    body: "La couleur est un peu plus foncée qu'en photo, mais le rendu est meilleur en vrai. Je reprendrai.",
  },
  {
    rating: 5,
    title: "La qualité se sent au premier contact",
    body: "On sent le travail à la main. C'est cher, mais je préfère acheter une fois que trois.",
  },
  {
    rating: 4,
    title: "Solide, un détail perfectible",
    body: "Rien à reprocher sur l'usage. Le petit livret d'entretien pourrait être plus détaillé.",
  },
];

async function main() {
  console.log("Seeding Vélour…");

  // ---------------------------------------------------------------- accounts
  const passwordHash = await bcrypt.hash("Velour2026!", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@velour.example" },
    update: { role: Role.ADMIN, passwordHash },
    create: {
      email: "admin@velour.example",
      name: "Camille Roussel",
      phone: "+33 6 12 34 56 78",
      role: Role.ADMIN,
      passwordHash,
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: "client@velour.example" },
    update: { passwordHash },
    create: {
      email: "client@velour.example",
      name: "Julien Berthier",
      phone: "+33 6 88 44 22 11",
      role: Role.CUSTOMER,
      passwordHash,
    },
  });

  await prisma.address.deleteMany({ where: { userId: customer.id } });
  const address = await prisma.address.create({
    data: {
      userId: customer.id,
      fullName: "Julien Berthier",
      line1: "24 rue de Charonne",
      city: "Paris",
      postalCode: "75011",
      country: "France",
      phone: "+33 6 88 44 22 11",
      isDefault: true,
    },
  });

  // ---------------------------------------------------------------- catalog
  await prisma.discountCode.deleteMany({});
  const codes = await Promise.all([
    prisma.discountCode.create({
      data: { code: "BIENVENUE10", type: DiscountType.PERCENT, value: 10, isActive: true },
    }),
    prisma.discountCode.create({
      data: {
        code: "VELOUR20",
        type: DiscountType.PERCENT,
        value: 20,
        minSubtotal: 150,
        maxUses: 200,
        isActive: true,
      },
    }),
    prisma.discountCode.create({
      data: {
        code: "LIVRAISONOFFERTE",
        type: DiscountType.FIXED,
        value: 5.9,
        minSubtotal: 40,
        isActive: true,
      },
    }),
    prisma.discountCode.create({
      data: { code: "PRINTEMPS25", type: DiscountType.PERCENT, value: 25, isActive: false },
    }),
  ]);

  // Recreate the catalog from scratch so re-seeding is deterministic.
  await prisma.cartItem.deleteMany({});
  await prisma.orderItem.deleteMany({});
  await prisma.orderEvent.deleteMany({});
  await prisma.order.deleteMany({});
  await prisma.review.deleteMany({});
  await prisma.wishlistItem.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.category.deleteMany({});

  const productsBySlug = new Map<string, { id: string; price: number; title: string; image: string }>();

  let sortOrder = 0;
  for (const [, category] of Object.entries(CATALOG)) {
    const created = await prisma.category.create({
      data: {
        name: category.name,
        slug: category.slug,
        description: category.description,
        sortOrder: sortOrder++,
      },
    });

    for (const [index, p] of category.products.entries()) {
      const product = await prisma.product.create({
        data: {
          title: p.title,
          slug: p.slug,
          description: p.description,
          brand: p.brand,
          price: p.price,
          compareAtPrice: p.compareAtPrice ?? null,
          stock: p.variants
            ? p.variants.reduce((sum, v) => sum + v.stock, 0)
            : p.stock,
          materials: p.materials,
          isFeatured: p.featured ?? false,
          isActive: true,
          categoryId: created.id,
          ratingAvg: 0,
          ratingCount: 0,
          createdAt: new Date(Date.now() - index * 86400000 * 3),
          variants: p.variants
            ? {
                create: p.variants.map((v, vi) => ({
                  label: v.label,
                  sku: `${p.slug.slice(0, 10).toUpperCase()}-V${vi + 1}`,
                  stock: v.stock,
                  priceDelta: v.priceDelta ?? 0,
                })),
              }
            : undefined,
        },
      });

      // A deterministic slice of products carries reviews.
      if (index % 2 === 0) {
        const count = 2 + (index % 2);
        for (let i = 0; i < count; i++) {
          const seed = REVIEW_SEEDS[(index + i) % REVIEW_SEEDS.length];
          await prisma.review.create({
            data: {
              productId: product.id,
              userId: customer.id,
              rating: seed.rating,
              title: seed.title,
              body: seed.body,
              createdAt: new Date(Date.now() - (i + 1) * 86400000 * 4),
            },
          }).catch(() => {
            /* one review per user per product — skip duplicates */
          });
        }
        const agg = await prisma.review.aggregate({
          where: { productId: product.id },
          _avg: { rating: true },
          _count: true,
        });
        await prisma.product.update({
          where: { id: product.id },
          data: {
            ratingAvg: agg._avg.rating ?? 0,
            ratingCount: agg._count,
          },
        });
      }

      productsBySlug.set(p.slug, {
        id: product.id,
        price: p.price,
        title: p.title,
        image: `/api/product-image/${p.slug}`,
      });
    }
  }

  // ------------------------------------------------------------ demo orders
  const orderSpecs: {
    number: string;
    daysAgo: number;
    status: OrderStatus;
    lines: { slug: string; qty: number; variant?: string }[];
    discountCode?: string;
  }[] = [
    {
      number: "VLR-2401",
      daysAgo: 12,
      status: OrderStatus.DELIVERED,
      lines: [
        { slug: "assiette-plate-roanne", qty: 4, variant: "Écru" },
        { slug: "carafe-soufflee-vime", qty: 1 },
      ],
      discountCode: "BIENVENUE10",
    },
    {
      number: "VLR-2402",
      daysAgo: 6,
      status: OrderStatus.SHIPPED,
      lines: [
        { slug: "pull-col-rond-merinos", qty: 1, variant: "Pétrole / M" },
        { slug: "chaussettes-laine-3", qty: 2 },
      ],
    },
    {
      number: "VLR-2403",
      daysAgo: 2,
      status: OrderStatus.PAID,
      lines: [{ slug: "lampe-portative-lueur", qty: 1 }],
      discountCode: "LIVRAISONOFFERTE",
    },
  ];

  for (const spec of orderSpecs) {
    const createdAt = new Date(Date.now() - spec.daysAgo * 86400000);
    const items = spec.lines.map((line) => {
      const product = productsBySlug.get(line.slug)!;
      return {
        productId: product.id,
        title: product.title,
        slug: line.slug,
        imageUrl: product.image,
        variantLabel: line.variant ?? null,
        unitPrice: product.price,
        quantity: line.qty,
      };
    });

    const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const code = spec.discountCode
      ? codes.find((c) => c.code === spec.discountCode)
      : undefined;
    const discountTotal = code
      ? code.type === DiscountType.PERCENT
        ? Math.round(subtotal * (Number(code.value) / 100) * 100) / 100
        : Math.min(Number(code.value), subtotal)
      : 0;
    const net = subtotal - discountTotal;
    const shippingTotal = net >= 80 ? 0 : 5.9;
    const total = Math.round((net + shippingTotal) * 100) / 100;

    const order = await prisma.order.create({
      data: {
        orderNumber: spec.number,
        userId: customer.id,
        email: customer.email,
        status: spec.status,
        subtotal,
        discountTotal,
        shippingTotal,
        taxTotal: Math.round((total - total / 1.2) * 100) / 100,
        total,
        discountCodeId: code?.id ?? null,
        addressId: address.id,
        shippingAddress: {
          fullName: address.fullName,
          line1: address.line1,
          line2: null,
          city: address.city,
          postalCode: address.postalCode,
          country: address.country,
          phone: address.phone,
        },
        paymentRef: `sim_${spec.number.toLowerCase()}`,
        createdAt,
        items: { create: items },
      },
    });

    const timeline: { status: OrderStatus; message: string; offsetH: number }[] = [
      { status: OrderStatus.PENDING, message: "Commande reçue", offsetH: 0 },
      { status: OrderStatus.PAID, message: "Paiement confirmé", offsetH: 1 },
    ];
    if (
      spec.status === OrderStatus.PROCESSING ||
      spec.status === OrderStatus.SHIPPED ||
      spec.status === OrderStatus.DELIVERED
    )
      timeline.push({ status: OrderStatus.PROCESSING, message: "Préparation en atelier", offsetH: 20 });
    if (spec.status === OrderStatus.SHIPPED || spec.status === OrderStatus.DELIVERED)
      timeline.push({
        status: OrderStatus.SHIPPED,
        message: "Colis remis à La Poste — suivi 6A" + spec.number.slice(-4),
        offsetH: 44,
      });
    if (spec.status === OrderStatus.DELIVERED)
      timeline.push({ status: OrderStatus.DELIVERED, message: "Livré, remis en main propre", offsetH: 70 });

    for (const event of timeline) {
      await prisma.orderEvent.create({
        data: {
          orderId: order.id,
          status: event.status,
          message: event.message,
          createdAt: new Date(createdAt.getTime() + event.offsetH * 3600000),
        },
      });
    }

    // A couple of in-app notifications per historical order.
    await prisma.notification.create({
      data: {
        userId: customer.id,
        type: "order",
        title: `Commande ${spec.number} confirmée`,
        body: "Nous avons reçu votre paiement et préparons votre colis.",
        orderId: order.id,
        readAt: spec.daysAgo > 6 ? new Date() : null,
        createdAt: new Date(createdAt.getTime() + 3600000),
      },
    });
  }

  // A small wishlist so the account area is not empty on first look.
  const wishSlugs = ["plaid-merinos-ulla", "suspension-alba", "chaise-rive-frene"];
  for (const slug of wishSlugs) {
    const product = productsBySlug.get(slug);
    if (!product) continue;
    await prisma.wishlistItem
      .create({ data: { userId: customer.id, productId: product.id } })
      .catch(() => undefined);
  }

  console.log(
    `Seeded: 1 admin (${admin.email}), 1 customer (${customer.email}), 6 categories, ${productsBySlug.size} products, 3 orders, 4 discount codes.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
