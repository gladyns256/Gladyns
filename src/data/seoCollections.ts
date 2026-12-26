export interface LocalDeliveryZone {
  slug: string;
  name: string;
  region: string;
  neighborhoods: string[];
  eta: string;
  nearestHub: string;
  titleFr: string;
  titleEn: string;
  metaDesc: string;
  introFr: string;
  introEn: string;
  faqQ: string;
  faqA: string;
}

export interface SeoBuyingGuide {
  slug: string;
  title: string;
  metaDesc: string;
  badge: string;
  keywords: string[];
  introFr: string;
  introEn: string;
  tips: Array<{ heading: string; body: string }>;
  faqs: Array<{ q: string; a: string }>;
  /** Keywords/categories used to match live products from the catalog */
  matchTerms: string[];
  matchCategories?: string[];
  matchBrands?: string[];
}

export interface BudgetDealTier {
  slug: string;
  title: string;
  subtitle: string;
  metaDesc: string;
  maxPriceXof?: number;
  hotDealsOnly?: boolean;
}

export const LOCAL_DELIVERY_ZONES: LocalDeliveryZone[] = [
  {
    slug: 'cocody',
    name: 'Cocody',
    region: 'Abidjan',
    neighborhoods: ['Riviera Palmeraie', 'Riviera 2 & 3', 'Angré', 'Deux Plateaux', 'Saint-Jean', 'Mermoz'],
    eta: '30 – 90 min (Express le jour même)',
    nearestHub: 'Gladyns Marketplace Cocody Riviera Flagship (Boulevard François Mitterrand)',
    titleFr: 'Électronique, Pièces Téléphone & Accessoires à Cocody, Abidjan',
    titleEn: 'Electronics, Phone Parts & Tech Store in Cocody, Abidjan',
    metaDesc:
      'Achetez écrans iPhone/Samsung, batteries, accessoires PC, chargeurs et audio à Cocody (Riviera, Angré, Deux Plateaux). Livraison express 30–90 min & Paiement à la livraison, Wave, Orange Money, MTN MoMo.',
    introFr:
      'Livraison ultra-rapide en 30 à 90 minutes partout à Cocody : Riviera Palmeraie, Angré, Deux Plateaux, Faya et Riviera Bonoumin. Retrait gratuit disponible directement à notre showroom Cocody Riviera.',
    introEn:
      'Fast 30–90 minute doorstep delivery across Cocody including Riviera Palmeraie, Angré, Deux Plateaux, and Faya — or free express pickup at our Cocody Riviera Flagship.',
    faqQ: 'Combien de temps prend la livraison à Cocody (Angré, Riviera, Deux Plateaux) ?',
    faqA: 'Nos livreurs livrent partout à Cocody en 30 à 90 minutes le jour même. Vous pouvez inspecter le colis avant de payer en espèces (FCFA), Wave, Orange Money ou MTN MoMo.',
  },
  {
    slug: 'marcory',
    name: 'Marcory',
    region: 'Abidjan',
    neighborhoods: ['Zone 4C', 'Biétry', 'Marcory Résidentiel', 'Anoumabo', 'INJS'],
    eta: '30 – 60 min (Express depuis Zone 4)',
    nearestHub: 'Gladyns Marketplace Marcory Zone 4 Express Hub (Rue Pierre et Marie Curie)',
    titleFr: 'Boutique Tech & Pièces Détachées Téléphone à Marcory Zone 4, Abidjan',
    titleEn: 'Tech Store & Mobile Spare Parts in Marcory Zone 4, Abidjan',
    metaDesc:
      'Écrans téléphone, batteries, écouteurs Oraimo/JBL, accessoires PC et TV livrés en 30–60 min à Marcory, Zone 4 et Biétry. Paiement Wave, Orange Money, MTN MoMo ou Cash à la livraison.',
    introFr:
      'Profitez de notre point relais Marcory Zone 4 pour une livraison express en 30 à 60 minutes à Zone 4C, Biétry et Marcory Résidentiel, ou venez récupérer votre commande directement sur place.',
    introEn:
      'Served directly from our Marcory Zone 4 Express Hub with 30–60 minute courier delivery across Zone 4C, Biétry, and Marcory Résidentiel.',
    faqQ: 'Puis-je récupérer ma commande directement à Marcory Zone 4 ?',
    faqA: 'Oui ! Passez commande en ligne ou sur WhatsApp et choisissez le retrait gratuit à notre hub Marcory Zone 4C, ou recevez votre colis à domicile en moins d’une heure.',
  },
  {
    slug: 'plateau',
    name: 'Plateau',
    region: 'Abidjan',
    neighborhoods: ['Centre Administratif', 'Avenue Chardy', 'Boulevard de la République', 'Cité Administrative'],
    eta: '45 – 90 min (Livraison au bureau)',
    nearestHub: 'Gladyns Marketplace Marcory Zone 4 Express Hub',
    titleFr: 'Accessoires Informatiques, Chargeurs & Pièces Téléphone au Plateau, Abidjan',
    titleEn: 'Laptop Accessories, Chargers & Phone Parts Delivery in Plateau, Abidjan',
    metaDesc:
      'Livraison directe à votre bureau au Plateau, Abidjan : claviers, souris, câbles, batteries, écrans téléphone et audio officiel. Facture pro disponible · Wave, Orange Money, MTN MoMo, Cash.',
    introFr:
      'Commandez vos accessoires informatiques, chargeurs, batteries et pièces détachées avec livraison rapide directement à votre bureau au Plateau (Centre-Ville) avec reçu officiel.',
    introEn:
      'Same-day office delivery across Le Plateau business district for laptop accessories, chargers, mobile spare parts, and audio gear — complete with official Côte d’Ivoire receipts.',
    faqQ: 'Livrez-vous directement dans les bureaux au Plateau avec reçu ?',
    faqA: 'Oui, nous livrons dans tous les immeubles et bureaux du Plateau en 45 à 90 minutes avec reçu officiel Gladyns Marketplace.',
  },
  {
    slug: 'yopougon',
    name: 'Yopougon',
    region: 'Abidjan',
    neighborhoods: ['Maroc', 'Niangon', 'Siporex', 'Selmer', 'Sideci', 'Toits Rouges', 'Ananeraie'],
    eta: '1 – 3 heures (Livraison le jour même)',
    nearestHub: 'Gladyns Marketplace Cocody Riviera Flagship',
    titleFr: 'Écrans Téléphone, Batteries & Accessoires Tech livrés à Yopougon, Abidjan',
    titleEn: 'Phone Screens, Batteries & Tech Accessories Delivery in Yopougon, Abidjan',
    metaDesc:
      'Commandez vos écrans iPhone, Samsung, Infinix, Tecno, batteries, chargeurs et écouteurs à Yopougon (Maroc, Niangon, Siporex, Sideci). Livraison le jour même & Paiement à la livraison.',
    introFr:
      'Livraison rapide le jour même dans tous les quartiers de Yopougon : Maroc, Niangon, Siporex, Sideci, Selmer et Ananeraie. Vérifiez votre écran, batterie ou accessoire à la réception.',
    introEn:
      'Reliable same-day delivery across Yopougon (Maroc, Niangon, Siporex, Sideci, Ananeraie) with Cash on Delivery and Mobile Money inspection on arrival.',
    faqQ: 'Est-ce possible de payer à la livraison à Yopougon ?',
    faqA: 'Oui ! À Yopougon vous pouvez payer en espèces (FCFA) directement au livreur après vérification du produit, ou par Wave, Orange Money et MTN MoMo.',
  },
  {
    slug: 'treichville',
    name: 'Treichville',
    region: 'Abidjan',
    neighborhoods: ['Avenue 1 à 21', 'Zone 3', 'Arras', 'Belleville', 'Port Autonome'],
    eta: '45 – 90 min (Livraison express)',
    nearestHub: 'Gladyns Marketplace Marcory Zone 4 Express Hub',
    titleFr: 'Pièces Téléphone, Électronique & Accessoires à Treichville, Abidjan',
    titleEn: 'Mobile Parts, Electronics & Accessories in Treichville, Abidjan',
    metaDesc:
      'Pièces détachées téléphone, supports TV, accessoires PC et audio livrés en 45–90 min à Treichville et Zone 3. Paiement à la livraison, Wave, Orange Money & MTN MoMo.',
    introFr:
      'Livraison express en 45 à 90 minutes à Treichville et Zone 3 pour les particuliers, boutiques et techniciens réparateurs. Prix transparents en FCFA et garantie officielle.',
    introEn:
      'Fast 45–90 minute delivery across Treichville and Zone 3 for shoppers and repair technicians, backed by official warranty and FCFA pricing.',
    faqQ: 'Livrez-vous les réparateurs et particuliers à Treichville ?',
    faqA: 'Oui, nous livrons particuliers et techniciens à Treichville et Zone 3 en moins de 90 minutes tous les jours ouvrés et le dimanche.',
  },
  {
    slug: 'abobo',
    name: 'Abobo',
    region: 'Abidjan',
    neighborhoods: ['Abobo Mairie', 'Dokui', 'PK18', 'Avocatier', 'Anador', 'Ndotré'],
    eta: '1 – 3 heures (Livraison le jour même)',
    nearestHub: 'Gladyns Marketplace Cocody Riviera Flagship',
    titleFr: 'Écrans, Batteries & Accessoires Téléphone livrés à Abobo, Abidjan',
    titleEn: 'Phone Screens, Batteries & Tech Accessories in Abobo, Abidjan',
    metaDesc:
      'Livraison fiable à Abobo (Dokui, Mairie, PK18, Avocatier, Anador) pour écrans téléphone, batteries, chargeurs, écouteurs et accessoires PC. Payez à la livraison ou via Wave/Orange/MTN.',
    introFr:
      'Recevez vos écrans, batteries, chargeurs rapides et accessoires directement à Abobo (Dokui, Mairie, PK18, Anador, Avocatier) le jour même sans vous déplacer.',
    introEn:
      'Same-day doorstep delivery across Abobo (Dokui, Mairie, PK18, Anador, Avocatier) with upfront FCFA pricing and Cash on Delivery.',
    faqQ: 'Quels quartiers d’Abobo sont couverts par la livraison ?',
    faqA: 'Nous livrons à Dokui, Abobo Mairie, Avocatier, Anador, PK18 et Ndotré le jour même pour toute commande passée avant 17h.',
  },
  {
    slug: 'koumassi',
    name: 'Koumassi',
    region: 'Abidjan',
    neighborhoods: ['Remblais', 'Grand Carrefour', 'Sicogi', 'Camp Commando', 'Sophora'],
    eta: '45 – 120 min (Livraison le jour même)',
    nearestHub: 'Gladyns Marketplace Marcory Zone 4 Express Hub',
    titleFr: 'Boutique Électronique & Pièces Téléphone à Koumassi, Abidjan',
    titleEn: 'Electronics & Phone Spare Parts Delivery in Koumassi, Abidjan',
    metaDesc:
      'Commandez vos accessoires téléphone, écrans, batteries, supports TV et matériel informatique à Koumassi (Remblais, Grand Carrefour, Sicogi). Livraison rapide depuis Marcory Zone 4.',
    introFr:
      'Situé à quelques minutes de notre hub Marcory Zone 4, Koumassi bénéficie d’une livraison rapide en 45 à 120 minutes dans tous les quartiers (Remblais, Grand Carrefour, Sicogi).',
    introEn:
      'Minutes from our Marcory Zone 4 Express Hub — get 45–120 minute delivery across Koumassi (Remblais, Grand Carrefour, Sicogi) with Cash on Delivery or Mobile Money.',
    faqQ: 'Quel est le délai de livraison vers Koumassi Remblais ?',
    faqA: 'Depuis notre hub Zone 4 tout proche, la livraison à Koumassi prend en moyenne 45 à 90 minutes.',
  },
  {
    slug: 'bingerville',
    name: 'Bingerville',
    region: 'Abidjan',
    neighborhoods: ['Feh Kessé', 'Cité Feh', 'Jardin Botanique', 'Akouai Santai', 'Cité Marina'],
    eta: '45 – 120 min (Express depuis Riviera)',
    nearestHub: 'Gladyns Marketplace Cocody Riviera Flagship',
    titleFr: 'Électronique, PC & Pièces Téléphone livrés à Bingerville',
    titleEn: 'Electronics, PC & Phone Parts Delivery in Bingerville',
    metaDesc:
      'Livraison rapide depuis Cocody Riviera vers Bingerville (Feh Kessé, Cité Marina, Centre). Pièces téléphone, chargeurs, audio et accessoires PC avec garantie & paiement à la livraison.',
    introFr:
      'Grâce à notre flagship Cocody Riviera tout proche, nous livrons rapidement à Bingerville (Feh Kessé, Cité Marina, Centre) le jour même avec inspection du colis à la livraison.',
    introEn:
      'Fast same-day courier dispatch from our Cocody Riviera Flagship directly to Bingerville (Feh Kessé, Cité Marina, Centre).',
    faqQ: 'Livrez-vous à Bingerville Feh Kessé le jour même ?',
    faqA: 'Oui ! Toutes les commandes confirmées avant 17h sont livrées à Bingerville le jour même depuis Cocody Riviera.',
  },
  {
    slug: 'adjame',
    name: 'Adjamé',
    region: 'Abidjan',
    neighborhoods: ['Forum', 'Liberté', '220 Logements', 'Renault', 'Williamsville'],
    eta: '1 – 2 heures (Livraison le jour même)',
    nearestHub: 'Gladyns Marketplace Cocody Riviera Flagship',
    titleFr: 'Pièces Téléphone, Écrans & Accessoires livrés à Adjamé, Abidjan',
    titleEn: 'Phone Parts, Screens & Tech Accessories in Adjamé, Abidjan',
    metaDesc:
      'Commandez en ligne vos pièces détachées téléphone, batteries, chargeurs et accessoires PC à Adjamé (Liberté, 220 Logements, Williamsville) avec garantie officielle et livraison rapide.',
    introFr:
      'Évitez les déplacements et les contrefaçons : commandez des produits vérifiés avec reçu officiel et livraison rapide à Adjamé (220 Logements, Liberté, Williamsville).',
    introEn:
      'Verified, warranty-backed phone parts, chargers, and computer accessories delivered quickly across Adjamé (Liberté, 220 Logements, Williamsville).',
    faqQ: 'Les produits livrés à Adjamé ont-ils une garantie officielle ?',
    faqA: 'Oui, chaque commande est accompagnée d’un reçu Gladyns Marketplace avec garantie officielle et politique de retour claire.',
  },
  {
    slug: 'port-bouet',
    name: 'Port-Bouët',
    region: 'Abidjan',
    neighborhoods: ['Vridi', 'Gonzagueville', 'Aéroport FHB', 'Jean-Folly', 'Adjahui'],
    eta: '1 – 2 heures (Express depuis Zone 4)',
    nearestHub: 'Gladyns Marketplace Marcory Zone 4 Express Hub',
    titleFr: 'Accessoires Tech, Audio & Pièces Téléphone à Port-Bouët & Vridi',
    titleEn: 'Tech Accessories, Audio & Phone Parts in Port-Bouët & Vridi',
    metaDesc:
      'Livraison express vers Port-Bouët, Vridi, Gonzagueville et zone Aéroport depuis Marcory Zone 4. Chargeurs, batteries, écrans téléphone, audio et accessoires PC.',
    introFr:
      'Expédition rapide depuis notre hub Marcory Zone 4 vers Port-Bouët, Vridi, zone Aéroport et Gonzagueville avec paiement à la livraison ou Mobile Money.',
    introEn:
      'Express dispatch from Marcory Zone 4 across Port-Bouët, Vridi, Airport zone, and Gonzagueville with Cash on Delivery, Wave, Orange Money, or MTN MoMo.',
    faqQ: 'Livrez-vous à Vridi et Gonzagueville ?',
    faqA: 'Oui, nos livreurs couvrent Vridi, Port-Bouët centre, zone Aéroport et Gonzagueville le jour même.',
  },
  {
    slug: 'yamoussoukro',
    name: 'Yamoussoukro',
    region: "Côte d'Ivoire",
    neighborhoods: ['Centre-Ville', 'Millionnaire', '220 Logements', 'INP-HB', 'Habitat'],
    eta: '24h (Expédition Express Interurbaine)',
    nearestHub: 'Expédition sécurisée depuis Abidjan',
    titleFr: 'Électronique & Pièces Téléphone expédiées à Yamoussoukro',
    titleEn: 'Electronics & Mobile Spare Parts Shipping to Yamoussoukro',
    metaDesc:
      'Commandez vos écrans téléphone, batteries, accessoires PC et audio depuis Yamoussoukro. Expédition sécurisée en 24h depuis Abidjan · Paiement Wave, Orange Money & MTN MoMo.',
    introFr:
      'Nous expédions chaque jour vers Yamoussoukro (Centre-Ville, INP-HB, Millionnaire) via transporteurs sécurisés avec emballage anti-choc et suivi WhatsApp en direct.',
    introEn:
      'Daily protective 24-hour inter-city shipping from Abidjan to Yamoussoukro with live WhatsApp tracking and Mobile Money checkout.',
    faqQ: 'Comment recevoir ma commande à Yamoussoukro ?',
    faqA: 'Après confirmation par Wave, Orange Money ou MTN MoMo, votre colis est expédié le jour même en gare/colis express et arrive à Yamoussoukro en moins de 24h.',
  },
  {
    slug: 'bouake',
    name: 'Bouaké',
    region: "Côte d'Ivoire",
    neighborhoods: ['Commerce', 'Air France', 'Koko', 'Dar-es-Salam', 'Beaufort'],
    eta: '24 – 48h (Expédition Express Interurbaine)',
    nearestHub: 'Expédition sécurisée depuis Abidjan',
    titleFr: 'Pièces Téléphone, Écrans & Matériel Tech expédiés à Bouaké',
    titleEn: 'Phone Parts, Screens & Tech Gear Shipping to Bouaké',
    metaDesc:
      'Livraison rapide à Bouaké en 24–48h depuis Abidjan : écrans iPhone/Samsung/Infinix, batteries, chargeurs, écouteurs et accessoires PC. Paiement Wave, Orange Money, MTN MoMo.',
    introFr:
      'Expédition quotidienne vers Bouaké (Commerce, Air France, Koko) avec emballage renforcé pour écrans, batteries et matériel informatique, et suivi WhatsApp jusqu’à réception.',
    introEn:
      'Daily reinforced inter-city courier delivery from Abidjan to Bouaké (24–48h) with live WhatsApp dispatch tracking.',
    faqQ: 'Les écrans et batteries arrivent-ils bien protégés à Bouaké ?',
    faqA: 'Oui, chaque écran et pièce sensible est expédié dans une boîte rigide anti-choc testée avant départ.',
  },
  {
    slug: 'san-pedro',
    name: 'San-Pédro',
    region: "Côte d'Ivoire",
    neighborhoods: ['Cité', 'Bardot', 'Séwéké', 'Lac', 'Zone Portuaire'],
    eta: '24 – 48h (Expédition Express Interurbaine)',
    nearestHub: 'Expédition sécurisée depuis Abidjan',
    titleFr: 'Accessoires Tech & Pièces Détachées Téléphone expédiés à San-Pédro',
    titleEn: 'Tech Accessories & Mobile Parts Shipping to San-Pédro',
    metaDesc:
      'Recevez vos écrans téléphone, batteries, chargeurs, audio et accessoires informatiques à San-Pédro en 24–48h. Expédition sécurisée depuis Abidjan · Wave, Orange Money, MTN MoMo.',
    introFr:
      'Commandez depuis San-Pédro et recevez vos produits neufs et garantis en 24 à 48 heures par colis sécurisé depuis nos hubs d’Abidjan.',
    introEn:
      'Reliable 24–48h tracked shipping from Abidjan to San-Pédro for authentic phone spare parts, chargers, audio, and PC accessories.',
    faqQ: 'Quels moyens de paiement pour une livraison à San-Pédro ?',
    faqA: 'Réglez facilement par Wave, Orange Money, MTN MoMo ou carte bancaire avec reçu officiel envoyé instantanément sur WhatsApp.',
  },
];

export const SEO_BUYING_GUIDES: SeoBuyingGuide[] = [
  {
    slug: 'ecrans-batteries-iphone-abidjan',
    title: 'Guide Complet : Écrans & Batteries iPhone à Abidjan (Qualité, Prix FCFA & Compatibilité)',
    metaDesc:
      'Comment choisir le bon écran LCD/OLED et la bonne batterie iPhone à Abidjan (iPhone 7, 8, X, XR, 11, 12, 13, 14, 15). Prix en FCFA, vérification et livraison express.',
    badge: 'Guide Apple / iPhone',
    keywords: ['écran iPhone Abidjan', 'batterie iPhone Abidjan', 'prix écran iPhone FCFA'],
    introFr:
      'Remplacer un écran fissuré ou une batterie fatiguée sur iPhone à Abidjan demande de vérifier le numéro de modèle exact (ex: iPhone 11, 11 Pro, XR, 12, 13). Voici nos conseils techniques et les pièces disponibles en stock aujourd’hui.',
    introEn:
      'Choosing the right iPhone replacement screen or Li-Ion battery in Abidjan starts with matching your exact model number. Below are our technician tips and live in-stock Apple parts priced in FCFA.',
    tips: [
      {
        heading: '1. Vérifiez toujours le modèle exact dans Réglages → Général → Informations',
        body: 'Un écran iPhone 11 ne s’adapte pas sur un iPhone 11 Pro ni un iPhone XR. Utilisez nos boutons de sélection rapide sur chaque fiche produit pour basculer entre modèles compatibles.',
      },
      {
        heading: '2. Testez la nappe tactile avant collage définitif',
        body: 'Pour les techniciens et réparateurs à Abidjan : connectez toujours l’écran neuf pour vérifier l’affichage et le tactile avant de retirer les films de protection.',
      },
      {
        heading: '3. Batterie neuve 0 cycle avec protection surtension',
        body: 'Nos batteries iPhone sont testées avec puce de régulation pour éviter la surchauffe et garantir une autonomie durable.',
      },
    ],
    faqs: [
      {
        q: 'Livrez-vous les écrans et batteries iPhone le jour même à Abidjan ?',
        a: 'Oui, livraison express le jour même à Cocody, Marcory, Plateau, Yopougon, Treichville, Abobo, Koumassi et Bingerville.',
      },
      {
        q: 'Puis-je commander sur WhatsApp si je ne connais pas mon modèle exact ?',
        a: 'Oui ! Envoyez une photo de votre téléphone ou de l’écran "Informations" sur notre WhatsApp et notre technicien vous confirme la pièce exacte en 2 minutes.',
      },
    ],
    matchTerms: ['iphone', 'apple', 'battery', 'batterie', 'screen', 'lcd', 'oled'],
    matchBrands: ['apple'],
  },
  {
    slug: 'pieces-detachees-samsung-galaxy-abidjan',
    title: 'Guide Pièces Détachées Samsung Galaxy à Abidjan : Écrans, Batteries & Connecteurs',
    metaDesc:
      'Trouvez votre écran ou batterie Samsung Galaxy (A12, A13, A21s, A32, A52, S-Series) à Abidjan. Vérification des codes EB-BA et livraison rapide en Côte d’Ivoire.',
    badge: 'Guide Samsung Galaxy',
    keywords: ['écran Samsung Abidjan', 'batterie Samsung Abidjan', 'pièces Samsung Côte d’Ivoire'],
    introFr:
      'Les smartphones Samsung Galaxy (Séries A, M et S) utilisent souvent des codes précis sur la batterie (ex: EB-BA217ABY) et sur la nappe d’écran. Découvrez comment identifier la bonne pièce et nos stocks immédiats à Abidjan.',
    introEn:
      'Samsung Galaxy A, M, and S series parts rely on exact battery codes (such as EB-BA217ABY) and screen connectors. Here is how to match your Samsung part accurately in Abidjan.',
    tips: [
      {
        heading: '1. Lisez le code imprimé sur l’ancienne batterie (ex: EB-BA...)',
        body: 'Plusieurs modèles Samsung (comme Galaxy A21s, A13 et M12) partagent parfois la même référence de batterie. Vérifier le code EB-BA garantit une compatibilité à 100%.',
      },
      {
        heading: '2. Écran complet avec châssis vs sans châssis',
        body: 'Si votre cadre est tordu après une chute, vérifiez l’alignement avant montage afin d’éviter toute pression sur la dalle.',
      },
    ],
    faqs: [
      {
        q: 'Avez-vous des pièces pour Samsung Galaxy Série A en stock à Abidjan ?',
        a: 'Oui, nous gardons un stock régulier de batteries, écrans, connecteurs et accessoires Samsung prêts pour livraison express.',
      },
    ],
    matchTerms: ['samsung', 'galaxy', 'eb-ba'],
    matchBrands: ['samsung'],
  },
  {
    slug: 'chargeurs-rapides-cables-usb-c-abidjan',
    title: 'Guide Chargeurs Rapides, Câbles USB-C, Lightning & Power Banks à Abidjan',
    metaDesc:
      'Comment choisir un chargeur rapide sécurisé (20W, 33W, 65W), un câble USB-C / Lightning solide ou une Power Bank à Abidjan. Prix FCFA et livraison express.',
    badge: 'Guide Énergie & Charge',
    keywords: ['chargeur rapide Abidjan', 'câble USB-C Abidjan', 'power bank Abidjan'],
    introFr:
      'Un mauvais chargeur peut endommager la batterie ou le circuit de charge (IC) de votre smartphone ou PC. Voici comment choisir un adaptateur et un câble fiables, disponibles en livraison rapide à Abidjan.',
    introEn:
      'Low-quality chargers can damage your phone battery or charging IC. Learn how to pick safe fast-charging adapters, USB-C cables, and power banks in Abidjan.',
    tips: [
      {
        heading: '1. Adaptez la puissance (W) à votre appareil',
        body: 'iPhone et Samsung récents chargent idéalement en USB-C PD 20W à 45W ; les ordinateurs portables USB-C nécessitent 65W ou plus.',
      },
      {
        heading: '2. Privilégiez les câbles renforcés pour transfert de données + charge rapide',
        body: 'Un câble certifié 3A/5A évite les coupures de charge et protège le port de votre téléphone.',
      },
    ],
    faqs: [
      {
        q: 'Puis-je tester mon chargeur ou câble à la livraison ?',
        a: 'Oui, avec le Paiement à la livraison à Abidjan vous pouvez vérifier votre article dès la remise par le livreur.',
      },
    ],
    matchTerms: ['charger', 'chargeur', 'cable', 'câble', 'usb', 'type-c', 'power bank', 'adapter', 'adaptateur'],
  },
  {
    slug: 'ecouteurs-audio-oraimo-jbl-abidjan',
    title: 'Guide Écouteurs Bluetooth, Casques & Enceintes Oraimo, JBL & Sony à Abidjan',
    metaDesc:
      'Comparez les meilleurs écouteurs sans fil, casques studio et enceintes Bluetooth Oraimo, JBL et Sony à Abidjan. Produits authentiques neufs avec garantie.',
    badge: 'Guide Audio & Bluetooth',
    keywords: ['écouteurs Oraimo Abidjan', 'enceinte JBL Abidjan', 'casque Bluetooth Abidjan'],
    introFr:
      'Que vous cherchiez des écouteurs Oraimo FreePods pour vos appels quotidiens, un casque Bluetooth pour le travail ou une enceinte JBL pour vos soirées, choisissez toujours du matériel neuf et authentique.',
    introEn:
      'Whether you need Oraimo wireless earbuds for daily calls, studio headphones, or portable JBL speakers, explore authentic sealed audio gear available in Abidjan.',
    tips: [
      {
        heading: '1. Autonomie réelle et boîtier de charge',
        body: 'Les écouteurs Oraimo et JBL récents offrent entre 20h et 40h d’autonomie cumulée avec le boîtier de charge USB-C.',
      },
      {
        heading: '2. Vérifiez l’étanchéité IPX pour le sport et la pluie',
        body: 'Une certification IPX4 ou IPX5 protège vos écouteurs contre la transpiration et les éclaboussures à Abidjan.',
      },
    ],
    faqs: [
      {
        q: 'Les produits Oraimo et JBL vendus sur Gladyns sont-ils originaux ?',
        a: 'Oui, 100% neufs sous scellé d’usine avec garantie officielle et reçu Gladyns Marketplace.',
      },
    ],
    matchTerms: ['oraimo', 'jbl', 'sony', 'earbud', 'headphone', 'speaker', 'audio', 'airpods', 'bluetooth', 'micro'],
    matchCategories: ['audio-headphones'],
    matchBrands: ['oraimo', 'jbl', 'sony', 'bose'],
  },
  {
    slug: 'accessoires-pc-laptops-abidjan',
    title: 'Guide Accessoires PC, Claviers, Souris, Wi-Fi USB & Stockage SSD à Abidjan',
    metaDesc:
      'Claviers sans fil HP/Logitech, souris, adaptateurs Wi-Fi USB, câbles imprimante, RAM et SSD disponibles à Abidjan. Livraison express bureau et domicile.',
    badge: 'Guide Informatique & PC',
    keywords: ['accessoires PC Abidjan', 'clavier souris sans fil Abidjan', 'adaptateur Wi-Fi USB Abidjan'],
    introFr:
      'Équipez votre bureau ou réparez votre ordinateur portable rapidement à Abidjan : claviers et souris sans fil, clés Wi-Fi Dual Band, câbles imprimante et périphériques fiables livrés le jour même.',
    introEn:
      'Upgrade your workstation or fix your laptop fast in Abidjan with wireless keyboard/mouse combos, Dual Band USB Wi-Fi adapters, printer cables, and SSD storage.',
    tips: [
      {
        heading: '1. Clé Wi-Fi Dual Band 2.4GHz / 5GHz pour les PC fixes et anciens laptops',
        body: 'Idéal si la carte Wi-Fi interne de votre ordinateur est en panne ou lente sur la fibre à Abidjan.',
      },
      {
        heading: '2. Combo clavier + souris sans fil sur un seul récepteur USB',
        body: 'Libère vos ports USB et offre un confort immédiat au bureau comme à la maison.',
      },
    ],
    faqs: [
      {
        q: 'Proposez-vous la livraison directe aux entreprises et bureaux à Abidjan ?',
        a: 'Oui, livraison express au Plateau, Cocody, Marcory Zone 4 et dans tout Abidjan avec reçu officiel.',
      },
    ],
    matchTerms: ['keyboard', 'clavier', 'mouse', 'souris', 'wifi', 'wi-fi', 'laptop', 'ssd', 'ram', 'printer', 'usb', 'hp', 'dell', 'lenovo'],
    matchCategories: ['laptops-computers', 'gadgets-storage'],
  },
  {
    slug: 'pieces-supports-tv-abidjan',
    title: 'Guide Supports Muraux TV, Télécommandes & Pièces Télévision à Abidjan',
    metaDesc:
      'Choisissez le bon support mural TV (32 à 100 pouces), télécommande ou pièce détachée télévision à Abidjan. Livraison rapide & paiement à la livraison.',
    badge: 'Guide TV & Maison',
    keywords: ['support mural TV Abidjan', 'pièces TV Abidjan', 'télécommande TV Abidjan'],
    introFr:
      'Pour installer votre téléviseur LED, QLED ou Smart TV en toute sécurité au mur à Abidjan, vérifiez toujours la taille en pouces et la norme VESA de votre téléviseur.',
    introEn:
      'Safely mount your LED, OLED, or Smart TV in Abidjan by matching screen inch size and VESA mounting pattern. Browse heavy-duty TV mounts and parts in stock.',
    tips: [
      {
        heading: '1. Vérifiez la charge maximale et la plage de pouces (ex: 32"–65" ou 40"–100")',
        body: 'Un support en acier renforcé avec niveau à bulle intégré garantit une pose droite et sécurisée.',
      },
      {
        heading: '2. Support fixe, inclinable ou articulé',
        body: 'Un modèle inclinable réduit les reflets de fenêtre dans le salon ; un modèle articulé permet d’orienter l’écran vers la salle à manger.',
      },
    ],
    faqs: [
      {
        q: 'Les chevilles et vis de fixation sont-elles incluses avec les supports TV ?',
        a: 'Oui, nos supports muraux sont livrés complets avec kit de visserie standard dans la boîte scellée.',
      },
    ],
    matchTerms: ['tv', 'television', 'mount', 'wall', 'bracket', 'remote', 'hdmi'],
    matchCategories: ['television-parts', 'home-living'],
  },
  {
    slug: 'pieces-infinix-tecno-itel-abidjan',
    title: 'Guide Écrans, Batteries & Pièces Infinix, Tecno & Itel à Abidjan',
    metaDesc:
      'Trouvez des écrans complets, batteries et connecteurs compatibles Infinix Hot/Smart/Note, Tecno Spark/Camon/Pop et Itel à Abidjan. Prix en FCFA & livraison rapide.',
    badge: 'Guide Infinix / Tecno / Itel',
    keywords: ['écran Infinix Abidjan', 'écran Tecno Abidjan', 'batterie Itel Abidjan'],
    introFr:
      'Infinix, Tecno et Itel sont parmi les téléphones les plus utilisés en Côte d’Ivoire. Beaucoup de séries (Hot, Smart, Spark, Camon, Pop) partagent des codes de carte mère spécifiques — vérifiez toujours le numéro exact (ex: X657, KG5, BF7).',
    introEn:
      'Infinix, Tecno, and Itel screens and batteries often depend on exact model/board codes (like X657, KG5, BF7). Check our live in-stock parts in Abidjan.',
    tips: [
      {
        heading: '1. Notez le code modèle exact dans Paramètres → Mon Téléphone',
        body: 'Par exemple, un Tecno Spark 8C et un Spark 8P n’utilisent pas le même écran. Le code modèle garantit zéro erreur.',
      },
      {
        heading: '2. Commandez via WhatsApp avec photo du téléphone',
        body: 'Notre équipe peut vérifier immédiatement la disponibilité de votre écran ou batterie à Abidjan.',
      },
    ],
    faqs: [
      {
        q: 'Puis-je commander plusieurs pièces pour mon atelier de réparation ?',
        a: 'Oui ! Contactez-nous sur WhatsApp pour des commandes groupées avec livraison express à Abidjan ou expédition en intérieur.',
      },
    ],
    matchTerms: ['infinix', 'tecno', 'itel', 'spark', 'camon', 'hot', 'smart', 'pop'],
    matchBrands: ['infinix', 'tecno', 'itel'],
  },
  {
    slug: 'paiement-wave-orange-mtn-livraison-abidjan',
    title: 'Comment Commander sur Gladyns Marketplace : Livraison Abidjan, Wave, Orange Money & MTN MoMo',
    metaDesc:
      'Tout savoir sur la livraison le jour même à Abidjan, les retraits à Cocody Riviera & Marcory Zone 4, le paiement à la livraison et Wave / Orange Money / MTN MoMo.',
    badge: 'Guide Livraison & Paiement',
    keywords: ['livraison Abidjan paiement à la livraison', 'achat en ligne Wave Côte d’Ivoire', 'Gladyns Marketplace Abidjan'],
    introFr:
      'Commander sur Gladyns Marketplace est simple, rapide et 100% sécurisé en Côte d’Ivoire. Vous pouvez payer en espèces à la livraison après vérification du colis, ou par Wave, Orange Money, MTN MoMo et carte bancaire.',
    introEn:
      'Shopping on Gladyns Marketplace is fast and transparent across Côte d’Ivoire: inspect your package on delivery with Cash on Delivery, or pay with Wave, Orange Money, MTN MoMo, or Card.',
    tips: [
      {
        heading: '1. Livraison Express le Jour Même à Abidjan',
        body: 'Commandez avant 17h pour être livré le jour même à Cocody, Marcory, Plateau, Treichville, Yopougon, Abobo, Koumassi, Bingerville, Adjamé et Port-Bouët.',
      },
      {
        heading: '2. Paiement Flexible Sans Frais Cachés',
        body: 'Choisissez Paiement à la livraison (espèces FCFA), Wave, Orange Money, MTN MoMo ou carte Visa/Mastercard.',
      },
      {
        heading: '3. Retrait Gratuit en Showroom',
        body: 'Venez récupérer vos articles gratuitement à Cocody Riviera Palmeraie ou Marcory Zone 4C.',
      },
    ],
    faqs: [
      {
        q: 'Puis-je ouvrir et vérifier mon colis avant de payer le livreur ?',
        a: 'Oui ! Vous pouvez vérifier la conformité et l’état du produit avant de régler le livreur.',
      },
    ],
    matchTerms: [],
  },
];

export const BUDGET_DEAL_TIERS: BudgetDealTier[] = [
  {
    slug: 'under-5000-fcfa',
    title: 'Accessoires & Pièces Téléphone à Moins de 5 000 FCFA à Abidjan',
    subtitle: 'Écrans, batteries, câbles, adaptateurs et accessoires neufs à petit prix (≤ 5 000 FCFA)',
    metaDesc:
      'Découvrez tous nos accessoires téléphone, batteries, câbles, chargeurs et pièces détachées à moins de 5 000 FCFA à Abidjan. Stock réel & livraison rapide.',
    maxPriceXof: 5000,
  },
  {
    slug: 'under-10000-fcfa',
    title: 'Bons Plans Tech & Pièces à Moins de 10 000 FCFA à Abidjan',
    subtitle: 'Large choix de pièces détachées, audio, supports TV et accessoires à 10 000 FCFA ou moins',
    metaDesc:
      'Shoppez nos meilleurs produits tech, écouteurs, supports muraux TV, batteries et pièces détachées à moins de 10 000 FCFA à Abidjan. Paiement à la livraison & Wave.',
    maxPriceXof: 10000,
  },
  {
    slug: 'under-25000-fcfa',
    title: 'Meilleurs Produits Tech à Moins de 25 000 FCFA à Abidjan',
    subtitle: 'Électronique, périphériques PC, audio Bluetooth et pièces officielles ≤ 25 000 FCFA',
    metaDesc:
      'Tous nos produits électroniques, périphériques PC, casques Bluetooth et pièces officielles à moins de 25 000 FCFA à Abidjan avec garantie et livraison express.',
    maxPriceXof: 25000,
  },
  {
    slug: 'best-sellers',
    title: 'Meilleures Ventes & Promos Tech à Abidjan — Gladyns Marketplace',
    subtitle: 'Les produits les plus demandés et nos réductions actives en stock aujourd’hui',
    metaDesc:
      'Découvrez les meilleures ventes et promotions en cours sur Gladyns Marketplace à Abidjan : pièces téléphone, accessoires PC, audio et électronique garantis.',
    hotDealsOnly: true,
  },
];
