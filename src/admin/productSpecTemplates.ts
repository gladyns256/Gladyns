import { CategorySlug } from '../types/marketplace';

export type ProductSpecTemplateId =
  | 'laptop'
  | 'desktop'
  | 'ram'
  | 'storage'
  | 'phone'
  | 'phone_part'
  | 'tablet'
  | 'cpu'
  | 'gpu'
  | 'monitor'
  | 'printer'
  | 'camera'
  | 'console'
  | 'headphones'
  | 'earbuds'
  | 'speaker'
  | 'watch'
  | 'networking'
  | 'power'
  | 'peripheral'
  | 'home'
  | 'general';

export type TemplateGroup =
  | 'Computers & Parts'
  | 'Mobile & Audio'
  | 'Displays, Gaming & Media'
  | 'Office, Power & Home';

export interface SpecFieldDefinition {
  key: string;
  label: string;
  placeholder: string;
  suggestions: string[];
  priority?: 'core' | 'extra';
}

export interface TemplateQuickPreset {
  label: string;
  sampleTitle: string;
  suggestedBrand?: string;
  values: Record<string, string>;
}

export interface ProductSpecTemplate {
  id: ProductSpecTemplateId;
  name: string;
  shortLabel: string;
  group: TemplateGroup;
  exampleHint: string;
  keywords: string[];
  defaultCategories?: CategorySlug[];
  quickPresets?: TemplateQuickPreset[];
  fields: SpecFieldDefinition[];
}

export const PRODUCT_SPEC_TEMPLATES: ProductSpecTemplate[] = [
  {
    id: 'laptop',
    name: 'Laptop / Notebook PC',
    shortLabel: 'Laptop / PC',
    group: 'Computers & Parts',
    exampleHint: 'HP EliteBook · Core i5 8th Gen · 2.40GHz · 8GB DDR4 · 256GB SSD · Windows 11',
    keywords: [
      'laptop',
      'macbook',
      'notebook',
      'thinkpad',
      'elitebook',
      'probook',
      'pavilion',
      'spectre',
      'envy',
      'omen',
      'victus',
      'vivobook',
      'zenbook',
      'rog',
      'tuf',
      'xps',
      'inspiron',
      'latitude',
      'vostro',
      'precision',
      'chromebook',
      'ultrabook',
      'ideapad',
      'yoga',
      'legion',
      'swift',
      'aspire',
      'predator',
      'surface laptop',
      'core i3',
      'core i5',
      'core i7',
      'core i9',
    ],
    defaultCategories: ['laptops-computers'],
    quickPresets: [
      {
        label: 'HP EliteBook Core i5 8th Gen',
        sampleTitle: 'HP EliteBook 840 G5 Core i5 8th Gen 2.40GHz 8GB RAM DDR4 256GB SSD Windows 11',
        suggestedBrand: 'HP',
        values: {
          model_series: 'HP EliteBook 840 G5',
          processor: 'Intel Core i5',
          cpu_gen: '8th Gen',
          clock_speed: '2.40 GHz',
          ram: '8GB',
          ram_type: 'DDR4',
          storage: '256GB',
          storage_type: 'NVMe M.2 SSD',
          screen_size: '14" Full HD (1920x1080)',
          graphics: 'Intel UHD Graphics 620',
          keyboard_layout: 'AZERTY Backlit',
          os: 'Windows 11 Pro',
          condition: 'Refurbished - Grade A',
          warranty: '6 Months Store Warranty',
        },
      },
      {
        label: 'MacBook Pro M4 · 16GB · 512GB',
        sampleTitle: 'Apple MacBook Pro 14" M4 16GB Unified Memory 512GB SSD macOS Sequoia',
        suggestedBrand: 'Apple',
        values: {
          model_series: 'MacBook Pro 14"',
          processor: 'Apple M4',
          cpu_gen: 'M4 Series',
          clock_speed: '4.40 GHz',
          ram: '16GB',
          ram_type: 'Unified LPDDR5X',
          storage: '512GB',
          storage_type: 'NVMe SSD',
          screen_size: '14.2" Liquid Retina XDR',
          graphics: 'Apple 10-Core GPU',
          keyboard_layout: 'AZERTY Backlit',
          os: 'macOS Sequoia',
          condition: 'Brand New Sealed',
          warranty: '12 Months Official',
        },
      },
      {
        label: 'Dell Latitude Core i7 11th Gen',
        sampleTitle: 'Dell Latitude 5420 Core i7 11th Gen 2.80GHz 16GB DDR4 512GB SSD Windows 11 Pro',
        suggestedBrand: 'Dell',
        values: {
          model_series: 'Dell Latitude 5420',
          processor: 'Intel Core i7',
          cpu_gen: '11th Gen',
          clock_speed: '2.80 GHz',
          ram: '16GB',
          ram_type: 'DDR4',
          storage: '512GB',
          storage_type: 'NVMe M.2 SSD',
          screen_size: '14" Full HD IPS',
          graphics: 'Intel Iris Xe Graphics',
          keyboard_layout: 'AZERTY Backlit',
          os: 'Windows 11 Pro',
          condition: 'Used - Like New',
          warranty: '6 Months Store Warranty',
        },
      },
    ],
    fields: [
      {
        key: 'model_series',
        label: 'Model / Series',
        placeholder: 'e.g. HP EliteBook 840 G5',
        suggestions: ['HP EliteBook', 'HP ProBook', 'Dell Latitude', 'Lenovo ThinkPad', 'MacBook Pro', 'MacBook Air', 'Asus Zenbook'],
        priority: 'core',
      },
      {
        key: 'processor',
        label: 'Processor (CPU)',
        placeholder: 'e.g. Intel Core i5',
        suggestions: ['Intel Core i3', 'Intel Core i5', 'Intel Core i7', 'Intel Core i9', 'AMD Ryzen 5', 'AMD Ryzen 7', 'Apple M3', 'Apple M4'],
        priority: 'core',
      },
      {
        key: 'cpu_gen',
        label: 'Processor Generation',
        placeholder: 'e.g. 8th Gen',
        suggestions: ['6th Gen', '7th Gen', '8th Gen', '10th Gen', '11th Gen', '12th Gen', '13th Gen', '14th Gen', 'Core Ultra'],
        priority: 'core',
      },
      {
        key: 'clock_speed',
        label: 'Clock Speed (GHz)',
        placeholder: 'e.g. 2.40 GHz',
        suggestions: ['1.80 GHz', '2.10 GHz', '2.40 GHz', '2.60 GHz', '2.80 GHz', '3.20 GHz', '4.20 GHz Boost'],
        priority: 'core',
      },
      {
        key: 'ram',
        label: 'RAM Capacity',
        placeholder: 'e.g. 8GB',
        suggestions: ['4GB', '8GB', '12GB', '16GB', '24GB', '32GB', '64GB'],
        priority: 'core',
      },
      {
        key: 'ram_type',
        label: 'RAM Type',
        placeholder: 'e.g. DDR4',
        suggestions: ['DDR3L', 'DDR4', 'DDR5', 'LPDDR4X', 'LPDDR5', 'Unified Memory'],
        priority: 'core',
      },
      {
        key: 'storage',
        label: 'Storage Capacity',
        placeholder: 'e.g. 256GB',
        suggestions: ['128GB', '256GB', '512GB', '1TB', '2TB'],
        priority: 'core',
      },
      {
        key: 'storage_type',
        label: 'Storage Type',
        placeholder: 'e.g. SSD / NVMe M.2',
        suggestions: ['NVMe M.2 SSD', 'SATA SSD', 'SSD + HDD Dual', 'HDD'],
        priority: 'core',
      },
      {
        key: 'os',
        label: 'Operating System',
        placeholder: 'e.g. Windows 11 Pro',
        suggestions: ['Windows 11 Pro', 'Windows 11 Home', 'Windows 10 Pro', 'macOS', 'Ubuntu Linux', 'FreeDOS'],
        priority: 'core',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Refurbished - Grade A', 'Used - Like New', 'Used - Good'],
        priority: 'core',
      },
      {
        key: 'screen_size',
        label: 'Screen Size & Display',
        placeholder: 'e.g. 14" Full HD IPS',
        suggestions: ['13.3" FHD', '14" Full HD', '14" Touchscreen', '15.6" Full HD', '15.6" OLED', '16" Retina'],
        priority: 'extra',
      },
      {
        key: 'graphics',
        label: 'Graphics (GPU)',
        placeholder: 'e.g. Intel UHD / NVIDIA RTX 4060',
        suggestions: ['Intel UHD Graphics', 'Intel Iris Xe', 'AMD Radeon', 'NVIDIA RTX 3050', 'NVIDIA RTX 4060', 'NVIDIA RTX 4070', 'Apple GPU'],
        priority: 'extra',
      },
      {
        key: 'keyboard_layout',
        label: 'Keyboard Layout',
        placeholder: 'e.g. AZERTY Backlit',
        suggestions: ['AZERTY (French)', 'AZERTY Backlit', 'QWERTY (US)', 'QWERTY Backlit'],
        priority: 'extra',
      },
      {
        key: 'battery_life',
        label: 'Battery Health / Life',
        placeholder: 'e.g. 5–7 Hours (Original Charger)',
        suggestions: ['Up to 6 Hours', 'Up to 10 Hours', 'Up to 18 Hours', '90%+ Health · Charger Included'],
        priority: 'extra',
      },
      {
        key: 'ports',
        label: 'Ports & Connectivity',
        placeholder: 'e.g. USB-C, HDMI, 2x USB 3.0, Wi-Fi 6',
        suggestions: ['USB-C + HDMI + 2x USB-A', 'Thunderbolt 4 + HDMI + Wi-Fi 6E', 'USB-C + RJ45 Ethernet + HDMI'],
        priority: 'extra',
      },
      {
        key: 'color',
        label: 'Color / Chassis',
        placeholder: 'e.g. Silver Aluminum',
        suggestions: ['Silver Aluminum', 'Space Gray', 'Matte Black', 'Midnight', 'Carbon Black'],
        priority: 'extra',
      },
      {
        key: 'warranty',
        label: 'Warranty',
        placeholder: 'e.g. 12 Months Official',
        suggestions: ['3 Months Store', '6 Months Store', '12 Months Official', '24 Months Official'],
        priority: 'extra',
      },
    ],
  },
  {
    id: 'desktop',
    name: 'Desktop / All-in-One PC',
    shortLabel: 'Desktop PC',
    group: 'Computers & Parts',
    exampleHint: 'HP ProDesk / iMac · Core i7 · 16GB DDR4 · 512GB SSD · Win 11',
    keywords: ['desktop', 'imac', 'mac mini', 'mac studio', 'optiplex', 'prodesk', 'elitedesk', 'thinkcentre', 'all-in-one', 'tower pc', 'gaming pc', 'workstation'],
    quickPresets: [
      {
        label: 'HP ProDesk Core i5 Tower',
        sampleTitle: 'HP ProDesk 600 G5 Core i5 9th Gen 3.0GHz 8GB DDR4 256GB SSD Windows 11 Pro',
        suggestedBrand: 'HP',
        values: {
          form_factor: 'Small Form Factor (SFF)',
          processor: 'Intel Core i5',
          cpu_gen: '9th Gen',
          clock_speed: '3.00 GHz',
          ram: '8GB',
          ram_type: 'DDR4',
          storage: '256GB NVMe SSD',
          graphics: 'Intel UHD Graphics 630',
          os: 'Windows 11 Pro',
          condition: 'Refurbished - Grade A',
        },
      },
    ],
    fields: [
      {
        key: 'form_factor',
        label: 'PC Form Factor',
        placeholder: 'e.g. Mini PC / Tower / All-in-One',
        suggestions: ['Mid-Tower', 'Small Form Factor (SFF)', 'Mini PC', 'All-in-One (AiO)', 'Gaming Tower'],
        priority: 'core',
      },
      {
        key: 'processor',
        label: 'Processor (CPU)',
        placeholder: 'e.g. Intel Core i7',
        suggestions: ['Intel Core i5', 'Intel Core i7', 'Intel Core i9', 'AMD Ryzen 5', 'AMD Ryzen 7', 'Apple M4'],
        priority: 'core',
      },
      {
        key: 'cpu_gen',
        label: 'Generation',
        placeholder: 'e.g. 12th Gen',
        suggestions: ['8th Gen', '9th Gen', '10th Gen', '12th Gen', '13th Gen', '14th Gen'],
        priority: 'core',
      },
      {
        key: 'clock_speed',
        label: 'Clock Speed',
        placeholder: 'e.g. 3.40 GHz',
        suggestions: ['2.90 GHz', '3.20 GHz', '3.60 GHz', '4.50 GHz Boost'],
        priority: 'core',
      },
      {
        key: 'ram',
        label: 'RAM Capacity',
        placeholder: 'e.g. 16GB',
        suggestions: ['8GB', '16GB', '32GB', '64GB'],
        priority: 'core',
      },
      {
        key: 'ram_type',
        label: 'RAM Type',
        placeholder: 'e.g. DDR4',
        suggestions: ['DDR4', 'DDR5', 'DDR3'],
        priority: 'core',
      },
      {
        key: 'storage',
        label: 'Storage',
        placeholder: 'e.g. 512GB NVMe SSD + 1TB HDD',
        suggestions: ['256GB SSD', '512GB NVMe SSD', '1TB NVMe SSD', '512GB SSD + 1TB HDD'],
        priority: 'core',
      },
      {
        key: 'graphics',
        label: 'Graphics (GPU)',
        placeholder: 'e.g. NVIDIA RTX 4060 8GB',
        suggestions: ['Integrated Graphics', 'NVIDIA RTX 3060 12GB', 'NVIDIA RTX 4060 8GB', 'NVIDIA RTX 4070 Ti'],
        priority: 'core',
      },
      {
        key: 'os',
        label: 'Operating System',
        placeholder: 'e.g. Windows 11 Pro',
        suggestions: ['Windows 11 Pro', 'Windows 11 Home', 'Windows 10 Pro', 'macOS'],
        priority: 'extra',
      },
      {
        key: 'psu',
        label: 'Power Supply (PSU)',
        placeholder: 'e.g. 650W 80+ Gold',
        suggestions: ['300W Standard', '550W 80+ Bronze', '650W 80+ Gold', '850W Modular'],
        priority: 'extra',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Refurbished - Grade A', 'Used - Like New'],
        priority: 'core',
      },
      {
        key: 'warranty',
        label: 'Warranty',
        placeholder: 'e.g. 12 Months Official',
        suggestions: ['6 Months Store', '12 Months Official', '24 Months Official'],
        priority: 'extra',
      },
    ],
  },
  {
    id: 'ram',
    name: 'RAM / Memory Module',
    shortLabel: 'RAM Memory',
    group: 'Computers & Parts',
    exampleHint: 'Capacity: 8GB, Type: DDR4, Speed: 3200 MHz, Form Factor: SO-DIMM',
    keywords: [
      'ram',
      'ddr',
      'ddr3',
      'ddr4',
      'ddr5',
      'lpddr',
      'dimm',
      'sodimm',
      'so-dimm',
      'memory stick',
      'memory module',
      'vengeance',
      'hyperx',
      'fury',
      'crucial',
      'kingston',
    ],
    quickPresets: [
      {
        label: '8GB DDR4 3200MHz Laptop RAM',
        sampleTitle: '8GB DDR4 3200MHz SO-DIMM Laptop RAM Memory Module',
        values: {
          capacity: '8GB',
          memory_type: 'DDR4',
          speed: '3200 MHz',
          form_factor: 'SO-DIMM (Laptop)',
          kit_config: '1 x 8GB Single Stick',
          voltage: '1.2V',
          condition: 'Brand New Sealed',
        },
      },
      {
        label: '16GB DDR5 4800MHz Desktop',
        sampleTitle: 'Corsair Vengeance 16GB DDR5 4800MHz Desktop RAM DIMM',
        values: {
          capacity: '16GB',
          memory_type: 'DDR5',
          speed: '4800 MHz',
          form_factor: 'DIMM (Desktop)',
          kit_config: '1 x 16GB Single Stick',
          voltage: '1.1V',
          condition: 'Brand New Sealed',
        },
      },
    ],
    fields: [
      {
        key: 'capacity',
        label: 'Capacity',
        placeholder: 'e.g. 8GB',
        suggestions: ['4GB', '8GB', '16GB', '32GB', '64GB'],
        priority: 'core',
      },
      {
        key: 'memory_type',
        label: 'Memory Type',
        placeholder: 'e.g. DDR4',
        suggestions: ['DDR3', 'DDR3L', 'DDR4', 'DDR5', 'LPDDR5'],
        priority: 'core',
      },
      {
        key: 'speed',
        label: 'Speed / Frequency',
        placeholder: 'e.g. 3200 MHz',
        suggestions: ['1600 MHz', '2400 MHz', '2666 MHz', '3200 MHz', '3600 MHz', '4800 MHz', '5600 MHz', '6000 MHz'],
        priority: 'core',
      },
      {
        key: 'form_factor',
        label: 'Form Factor',
        placeholder: 'e.g. SO-DIMM (Laptop)',
        suggestions: ['SO-DIMM (Laptop)', 'DIMM (Desktop)', 'ECC Server DIMM'],
        priority: 'core',
      },
      {
        key: 'kit_config',
        label: 'Kit Configuration',
        placeholder: 'e.g. 1 x 8GB or 2 x 8GB (16GB)',
        suggestions: ['1 x 8GB Single Stick', '1 x 16GB Single Stick', '2 x 8GB Dual Channel', '2 x 16GB Dual Channel'],
        priority: 'extra',
      },
      {
        key: 'voltage',
        label: 'Voltage',
        placeholder: 'e.g. 1.2V',
        suggestions: ['1.1V (DDR5)', '1.2V (DDR4)', '1.35V (DDR3L / XMP)', '1.5V (DDR3)'],
        priority: 'extra',
      },
      {
        key: 'cas_latency',
        label: 'CAS Latency',
        placeholder: 'e.g. CL16 / CL22',
        suggestions: ['CL16', 'CL18', 'CL22', 'CL36', 'CL40'],
        priority: 'extra',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Refurbished', 'Used - Tested OK'],
        priority: 'core',
      },
    ],
  },
  {
    id: 'storage',
    name: 'SSD / Hard Drive / Storage',
    shortLabel: 'SSD / Storage',
    group: 'Computers & Parts',
    exampleHint: 'Capacity: 512GB / 1TB, NVMe M.2, PCIe Gen4, 7000 MB/s',
    keywords: [
      'ssd',
      'hdd',
      'nvme',
      'hard drive',
      'hard disk',
      'flash drive',
      'usb drive',
      'sd card',
      'microsd',
      'm.2',
      'external drive',
      'portable ssd',
      'sandisk',
      'seagate',
      'western digital',
      'wd blue',
      'samsung 990',
      'samsung t7',
      'samsung t9',
    ],
    defaultCategories: ['gadgets-storage'],
    quickPresets: [
      {
        label: '512GB NVMe M.2 PCIe 4.0 SSD',
        sampleTitle: 'Samsung 990 Pro 512GB NVMe M.2 PCIe Gen4 Internal SSD',
        suggestedBrand: 'Samsung',
        values: {
          capacity: '512GB',
          drive_type: 'NVMe M.2 SSD',
          form_factor: 'M.2 2280',
          interface: 'PCIe Gen4 x4',
          read_speed: 'Up to 7000 MB/s',
          condition: 'Brand New Sealed',
          warranty: '24 Months Official',
        },
      },
    ],
    fields: [
      {
        key: 'capacity',
        label: 'Capacity',
        placeholder: 'e.g. 512GB or 1TB',
        suggestions: ['128GB', '256GB', '512GB', '1TB', '2TB', '4TB', '8TB'],
        priority: 'core',
      },
      {
        key: 'drive_type',
        label: 'Drive Type',
        placeholder: 'e.g. NVMe M.2 SSD',
        suggestions: ['NVMe M.2 SSD', 'SATA 2.5" SSD', 'Portable External SSD', 'External HDD', 'Internal 3.5" HDD', 'USB Flash', 'MicroSD Card'],
        priority: 'core',
      },
      {
        key: 'form_factor',
        label: 'Form Factor',
        placeholder: 'e.g. M.2 2280 or 2.5-inch',
        suggestions: ['M.2 2280', 'M.2 2230', '2.5-inch Internal', '3.5-inch Desktop', 'Pocket External'],
        priority: 'core',
      },
      {
        key: 'interface',
        label: 'Interface',
        placeholder: 'e.g. PCIe Gen4 x4',
        suggestions: ['PCIe Gen4 x4', 'PCIe Gen3 x4', 'SATA III (6Gb/s)', 'USB-C 3.2 Gen2', 'USB 3.0'],
        priority: 'core',
      },
      {
        key: 'read_speed',
        label: 'Read / Write Speed',
        placeholder: 'e.g. Up to 7000 MB/s',
        suggestions: ['Up to 550 MB/s', 'Up to 1050 MB/s', 'Up to 2000 MB/s', 'Up to 3500 MB/s', 'Up to 7000 MB/s'],
        priority: 'extra',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Refurbished', 'Used - Like New'],
        priority: 'core',
      },
      {
        key: 'warranty',
        label: 'Warranty',
        placeholder: 'e.g. 24 Months Official',
        suggestions: ['6 Months Store', '12 Months Official', '24 Months Official', '5 Years Manufacturer'],
        priority: 'extra',
      },
    ],
  },
  {
    id: 'phone',
    name: 'Smartphone',
    shortLabel: 'Smartphone',
    group: 'Mobile & Audio',
    exampleHint: 'iPhone 16 Pro · 256GB · 8GB RAM · 5G Dual SIM Unlocked · Battery 100%',
    keywords: [
      'iphone',
      'galaxy s',
      'galaxy a',
      'galaxy z',
      'smartphone',
      'phone',
      'pixel',
      'redmi',
      'xiaomi',
      'poco',
      'tecno',
      'infinix',
      'itel',
      'oppo',
      'vivo',
      'oneplus',
      'huawei',
      'honor',
    ],
    defaultCategories: ['phones-parts'],
    quickPresets: [
      {
        label: 'iPhone 16 Pro · 256GB · 5G',
        sampleTitle: 'Apple iPhone 16 Pro 256GB 5G Factory Unlocked Natural Titanium',
        suggestedBrand: 'Apple',
        values: {
          model_series: 'iPhone 16 Pro',
          storage: '256GB',
          ram: '8GB',
          processor: 'Apple A18 Pro',
          screen_size: '6.3" Super Retina XDR 120Hz',
          camera: '48MP Triple Pro Camera',
          network: '5G Factory Unlocked (eSIM + Nano)',
          battery: '100% Brand New',
          color: 'Natural Titanium',
          condition: 'Brand New Sealed',
          warranty: '12 Months Official',
        },
      },
      {
        label: 'Samsung Galaxy S25 Ultra · 512GB',
        sampleTitle: 'Samsung Galaxy S25 Ultra 512GB 12GB RAM 5G Dual SIM Titanium Black',
        suggestedBrand: 'Samsung',
        values: {
          model_series: 'Galaxy S25 Ultra',
          storage: '512GB',
          ram: '12GB',
          processor: 'Snapdragon 8 Elite',
          screen_size: '6.9" Dynamic AMOLED 2X 120Hz',
          camera: '200MP Quad Camera + S-Pen',
          network: '5G Dual SIM Unlocked',
          battery: '5000 mAh · 45W Fast Charge',
          color: 'Titanium Black',
          condition: 'Brand New Sealed',
          warranty: '12 Months Official',
        },
      },
    ],
    fields: [
      {
        key: 'model_series',
        label: 'Model / Series',
        placeholder: 'e.g. iPhone 16 Pro / Galaxy S25 Ultra',
        suggestions: ['iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 15', 'Galaxy S25 Ultra', 'Galaxy A55 5G', 'Redmi Note 14 Pro'],
        priority: 'core',
      },
      {
        key: 'storage',
        label: 'Storage Capacity',
        placeholder: 'e.g. 256GB',
        suggestions: ['64GB', '128GB', '256GB', '512GB', '1TB'],
        priority: 'core',
      },
      {
        key: 'ram',
        label: 'RAM Memory',
        placeholder: 'e.g. 8GB',
        suggestions: ['4GB', '6GB', '8GB', '12GB', '16GB'],
        priority: 'core',
      },
      {
        key: 'network',
        label: 'Network / SIM Lock',
        placeholder: 'e.g. 5G Dual SIM Factory Unlocked',
        suggestions: ['5G Factory Unlocked', '5G Dual SIM Unlocked', 'eSIM + Nano SIM', '4G LTE Dual SIM'],
        priority: 'core',
      },
      {
        key: 'battery',
        label: 'Battery Capacity / Health',
        placeholder: 'e.g. 100% Brand New / 5000 mAh',
        suggestions: ['100% Brand New', '95%+ Battery Health', '90%+ Battery Health', '5000 mAh Fast Charge'],
        priority: 'core',
      },
      {
        key: 'color',
        label: 'Color',
        placeholder: 'e.g. Natural Titanium',
        suggestions: ['Black', 'Natural Titanium', 'Silver', 'Desert Titanium', 'Midnight Blue', 'White'],
        priority: 'core',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Refurbished - Grade A', 'Used - Like New'],
        priority: 'core',
      },
      {
        key: 'processor',
        label: 'Chipset / Processor',
        placeholder: 'e.g. Apple A18 Pro / Snapdragon 8 Elite',
        suggestions: ['Apple A18 Pro', 'Apple A17 Pro', 'Snapdragon 8 Elite', 'Snapdragon 8 Gen 3', 'MediaTek Dimensity'],
        priority: 'extra',
      },
      {
        key: 'screen_size',
        label: 'Display Size & Type',
        placeholder: 'e.g. 6.7" OLED 120Hz',
        suggestions: ['6.1" OLED', '6.3" 120Hz ProMotion', '6.7" AMOLED 120Hz', '6.9" Dynamic AMOLED'],
        priority: 'extra',
      },
      {
        key: 'camera',
        label: 'Main Camera',
        placeholder: 'e.g. 48MP Triple / 200MP Quad',
        suggestions: ['48MP Dual Camera', '48MP Triple Pro', '50MP OIS Triple', '200MP Quad Camera'],
        priority: 'extra',
      },
      {
        key: 'warranty',
        label: 'Warranty',
        placeholder: 'e.g. 12 Months Official',
        suggestions: ['3 Months Store', '6 Months Store', '12 Months Official', '24 Months Official'],
        priority: 'extra',
      },
    ],
  },
  {
    id: 'tablet',
    name: 'Tablet / iPad',
    shortLabel: 'Tablet / iPad',
    group: 'Mobile & Audio',
    exampleHint: 'iPad Pro 13" · 256GB · Wi-Fi + 5G · Apple Pencil Support',
    keywords: ['ipad', 'tablet', 'tab s', 'tab a', 'surface pro', 'fire tablet', 'matepad', 'redmi pad'],
    fields: [
      {
        key: 'model_series',
        label: 'Model / Series',
        placeholder: 'e.g. iPad Pro M4 / Galaxy Tab S10',
        suggestions: ['iPad Air M2', 'iPad Pro M4', 'iPad 10th Gen', 'Galaxy Tab S10 Ultra', 'Galaxy Tab A9+'],
        priority: 'core',
      },
      {
        key: 'screen_size',
        label: 'Screen Size',
        placeholder: 'e.g. 11" OLED / 12.9"',
        suggestions: ['10.9"', '11" Liquid Retina', '12.4" AMOLED', '13" Tandem OLED'],
        priority: 'core',
      },
      {
        key: 'storage',
        label: 'Storage Capacity',
        placeholder: 'e.g. 256GB',
        suggestions: ['64GB', '128GB', '256GB', '512GB', '1TB'],
        priority: 'core',
      },
      {
        key: 'ram',
        label: 'RAM Memory',
        placeholder: 'e.g. 8GB',
        suggestions: ['4GB', '6GB', '8GB', '12GB', '16GB'],
        priority: 'core',
      },
      {
        key: 'connectivity',
        label: 'Connectivity',
        placeholder: 'e.g. Wi-Fi + 5G Cellular',
        suggestions: ['Wi-Fi Only', 'Wi-Fi + 5G Cellular', 'Wi-Fi + 4G LTE'],
        priority: 'core',
      },
      {
        key: 'stylus',
        label: 'Stylus / Keyboard Support',
        placeholder: 'e.g. S-Pen Included / Apple Pencil Pro',
        suggestions: ['S-Pen Included', 'Apple Pencil Pro Ready', 'Keyboard Case Included', 'Touch Only'],
        priority: 'extra',
      },
      {
        key: 'color',
        label: 'Color',
        placeholder: 'e.g. Space Black',
        suggestions: ['Space Black', 'Silver', 'Starlight', 'Blue', 'Graphite'],
        priority: 'extra',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Refurbished', 'Used - Like New'],
        priority: 'core',
      },
    ],
  },
  {
    id: 'cpu',
    name: 'Processor / CPU',
    shortLabel: 'CPU / Chip',
    group: 'Computers & Parts',
    exampleHint: 'Core i7-14700K · 20 Cores · 5.6 GHz · Socket LGA1700',
    keywords: ['processor', 'cpu', 'ryzen', 'lga1700', 'am5', 'am4', 'xeon', 'threadripper'],
    fields: [
      {
        key: 'model_series',
        label: 'CPU Model',
        placeholder: 'e.g. Intel Core i7-14700K',
        suggestions: ['Intel Core i5-14400F', 'Intel Core i7-14700K', 'AMD Ryzen 5 7600X', 'AMD Ryzen 7 7800X3D'],
        priority: 'core',
      },
      {
        key: 'socket',
        label: 'Socket Type',
        placeholder: 'e.g. LGA 1700 / AM5',
        suggestions: ['LGA 1700', 'LGA 1200', 'AM5', 'AM4', 'LGA 1851'],
        priority: 'core',
      },
      {
        key: 'cores_threads',
        label: 'Cores / Threads',
        placeholder: 'e.g. 12 Cores / 20 Threads',
        suggestions: ['6 Cores / 12 Threads', '8 Cores / 16 Threads', '14 Cores / 20 Threads', '24 Cores / 32 Threads'],
        priority: 'core',
      },
      {
        key: 'clock_speed',
        label: 'Base / Boost Clock',
        placeholder: 'e.g. 3.4 GHz / 5.6 GHz Boost',
        suggestions: ['3.5 GHz / 4.8 GHz', '4.2 GHz / 5.0 GHz', '3.4 GHz / 5.6 GHz'],
        priority: 'core',
      },
      {
        key: 'cooler',
        label: 'Cooler Included',
        placeholder: 'e.g. Boxed with Fan / Tray Only',
        suggestions: ['Boxed with Stock Cooler', 'Boxed (No Cooler)', 'OEM Tray Only'],
        priority: 'extra',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Used - Tested OK'],
        priority: 'core',
      },
    ],
  },
  {
    id: 'gpu',
    name: 'Graphics Card (GPU)',
    shortLabel: 'Graphics Card',
    group: 'Computers & Parts',
    exampleHint: 'RTX 4070 · VRAM: 12GB GDDR6X · PCIe 4.0 x16',
    keywords: ['rtx', 'gtx', 'radeon', 'gpu', 'graphics card', 'geforce', 'vram', 'video card'],
    fields: [
      {
        key: 'model_series',
        label: 'GPU Chipset / Model',
        placeholder: 'e.g. NVIDIA GeForce RTX 4060 Ti',
        suggestions: ['RTX 3060', 'RTX 4060', 'RTX 4070 Super', 'RTX 4080 Super', 'RX 7800 XT'],
        priority: 'core',
      },
      {
        key: 'vram',
        label: 'VRAM Capacity',
        placeholder: 'e.g. 12GB',
        suggestions: ['6GB', '8GB', '12GB', '16GB', '24GB'],
        priority: 'core',
      },
      {
        key: 'memory_type',
        label: 'Memory Type',
        placeholder: 'e.g. GDDR6X',
        suggestions: ['GDDR6', 'GDDR6X', 'GDDR7'],
        priority: 'core',
      },
      {
        key: 'interface',
        label: 'Bus Interface',
        placeholder: 'e.g. PCIe 4.0 x16',
        suggestions: ['PCIe 4.0 x16', 'PCIe 5.0 x16', 'PCIe 3.0 x16'],
        priority: 'core',
      },
      {
        key: 'cooling',
        label: 'Cooling System',
        placeholder: 'e.g. Triple Fan OC',
        suggestions: ['Dual Fan', 'Triple Fan OC', 'Founders Edition', 'Liquid Cooled'],
        priority: 'extra',
      },
      {
        key: 'outputs',
        label: 'Display Outputs',
        placeholder: 'e.g. HDMI 2.1 + 3x DisplayPort',
        suggestions: ['HDMI 2.1 + 3x DisplayPort', '2x HDMI + 2x DisplayPort'],
        priority: 'extra',
      },
      {
        key: 'psu_req',
        label: 'Recommended PSU',
        placeholder: 'e.g. 650W Minimum',
        suggestions: ['550W', '650W', '750W', '850W'],
        priority: 'extra',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Used - Like New'],
        priority: 'core',
      },
    ],
  },
  {
    id: 'monitor',
    name: 'Monitor / TV / Display',
    shortLabel: 'Monitor / TV',
    group: 'Displays, Gaming & Media',
    exampleHint: 'Size: 27" / 55" TV · 4K UHD · 144Hz · OLED · HDMI 2.1',
    keywords: ['monitor', 'oled', 'qled', 'smart tv', 'display', 'ultrawide', 'screen', 'television', 'tv'],
    fields: [
      {
        key: 'screen_size',
        label: 'Screen Size',
        placeholder: 'e.g. 27" or 55" Smart TV',
        suggestions: ['24"', '27"', '32"', '34" Ultrawide', '43" TV', '55" TV', '65" TV', '75" TV'],
        priority: 'core',
      },
      {
        key: 'resolution',
        label: 'Resolution',
        placeholder: 'e.g. 4K UHD (3840x2160)',
        suggestions: ['Full HD 1080p', 'QHD 1440p', '4K UHD', '5K Retina', '8K UHD'],
        priority: 'core',
      },
      {
        key: 'refresh_rate',
        label: 'Refresh Rate',
        placeholder: 'e.g. 144Hz',
        suggestions: ['60Hz', '75Hz', '120Hz', '144Hz', '165Hz', '240Hz'],
        priority: 'core',
      },
      {
        key: 'panel_type',
        label: 'Panel Type',
        placeholder: 'e.g. OLED / IPS / QLED',
        suggestions: ['OLED', 'QD-OLED', 'IPS', 'QLED', 'Mini-LED', 'VA'],
        priority: 'core',
      },
      {
        key: 'ports',
        label: 'Inputs / Ports',
        placeholder: 'e.g. 2x HDMI 2.1 + DisplayPort + USB-C',
        suggestions: ['HDMI + DisplayPort', '2x HDMI 2.1 + DP + USB-C 90W', '3x HDMI + Wi-Fi + Bluetooth'],
        priority: 'extra',
      },
      {
        key: 'response_time',
        label: 'Response Time',
        placeholder: 'e.g. 0.03ms / 1ms GTG',
        suggestions: ['0.03ms OLED', '1ms GTG', '4ms IPS', '5ms Standard'],
        priority: 'extra',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Refurbished'],
        priority: 'core',
      },
    ],
  },
  {
    id: 'printer',
    name: 'Printer / Scanner / Office',
    shortLabel: 'Printer / Office',
    group: 'Office, Power & Home',
    exampleHint: 'LaserJet Pro · Wi-Fi + Duplex · A4 · 30 ppm',
    keywords: ['printer', 'laserjet', 'ecotank', 'inkjet', 'scanner', 'photocopier', 'copier', 'epson', 'canon pixma', 'toner', 'cartridge'],
    fields: [
      {
        key: 'printer_type',
        label: 'Printer Type',
        placeholder: 'e.g. All-in-One EcoTank / Laser',
        suggestions: ['Ink Tank (EcoTank)', 'Laser Monochrome', 'Color LaserJet', 'All-in-One Print/Scan/Copy', 'Thermal POS Printer'],
        priority: 'core',
      },
      {
        key: 'color_mode',
        label: 'Color / Monochrome',
        placeholder: 'e.g. Full Color / Black & White',
        suggestions: ['Full Color', 'Black & White (Monochrome)'],
        priority: 'core',
      },
      {
        key: 'connectivity',
        label: 'Connectivity',
        placeholder: 'e.g. Wi-Fi + USB + Ethernet',
        suggestions: ['Wi-Fi + Mobile Print + USB', 'USB + Ethernet LAN', 'Bluetooth + USB', 'USB Only'],
        priority: 'core',
      },
      {
        key: 'paper_size',
        label: 'Paper Format',
        placeholder: 'e.g. A4 / A3',
        suggestions: ['A4 / Letter', 'A3 + A4', '80mm Thermal Receipt'],
        priority: 'core',
      },
      {
        key: 'print_speed',
        label: 'Print Speed',
        placeholder: 'e.g. 30 ppm',
        suggestions: ['15 ppm', '25 ppm', '35 ppm', '40+ ppm'],
        priority: 'extra',
      },
      {
        key: 'duplex',
        label: 'Auto Duplex (2-Sided)',
        placeholder: 'e.g. Automatic 2-Sided Printing',
        suggestions: ['Automatic 2-Sided (Duplex)', 'Manual Duplex'],
        priority: 'extra',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Refurbished'],
        priority: 'core',
      },
    ],
  },
  {
    id: 'camera',
    name: 'Camera / Lens / Drone',
    shortLabel: 'Camera / Drone',
    group: 'Displays, Gaming & Media',
    exampleHint: 'Sony Alpha / DJI · 4K 60fps · Full-Frame · 33MP',
    keywords: ['camera', 'dslr', 'mirrorless', 'alpha', 'eos', 'lumix', 'gopro', 'drone', 'mavic', 'dji', 'gimbal', 'lens', 'webcam'],
    fields: [
      {
        key: 'sensor',
        label: 'Sensor / Type',
        placeholder: 'e.g. Full-Frame CMOS / 1-inch Drone Sensor',
        suggestions: ['Full-Frame Mirrorless', 'APS-C Mirrorless', 'Action Camera', '4K Cinema Drone', '1080p/4K Webcam'],
        priority: 'core',
      },
      {
        key: 'megapixels',
        label: 'Photo Resolution',
        placeholder: 'e.g. 33MP / 48MP',
        suggestions: ['24MP', '33MP', '45MP', '48MP', '61MP'],
        priority: 'core',
      },
      {
        key: 'video_res',
        label: 'Video Recording',
        placeholder: 'e.g. 4K 60fps 10-bit',
        suggestions: ['4K 30fps', '4K 60fps', '4K 120fps 10-bit', '8K Raw Video'],
        priority: 'core',
      },
      {
        key: 'lens_kit',
        label: 'Lens / Kit Included',
        placeholder: 'e.g. Body + 28-70mm Lens / Fly More Combo',
        suggestions: ['Body Only', 'With 18-55mm Kit Lens', 'With 28-70mm Lens', 'Fly More Combo (3 Batteries)'],
        priority: 'core',
      },
      {
        key: 'stabilization',
        label: 'Stabilization',
        placeholder: 'e.g. 5-Axis IBIS / 3-Axis Gimbal',
        suggestions: ['5-Axis In-Body (IBIS)', '3-Axis Motorized Gimbal', 'Optical IS'],
        priority: 'extra',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Used - Like New'],
        priority: 'core',
      },
    ],
  },
  {
    id: 'console',
    name: 'Gaming Console / VR',
    shortLabel: 'Gaming / VR',
    group: 'Displays, Gaming & Media',
    exampleHint: 'PS5 Slim · 1TB SSD · Disc Edition · 2 Controllers',
    keywords: ['ps5', 'ps4', 'playstation', 'xbox', 'nintendo', 'switch', 'steam deck', 'rog ally', 'console', 'vr headset', 'quest 3'],
    fields: [
      {
        key: 'platform',
        label: 'Platform / Model',
        placeholder: 'e.g. PlayStation 5 Slim / Xbox Series X',
        suggestions: ['PlayStation 5 Slim', 'PlayStation 5 Pro', 'Xbox Series X', 'Xbox Series S', 'Nintendo Switch OLED', 'Meta Quest 3'],
        priority: 'core',
      },
      {
        key: 'storage',
        label: 'Storage Capacity',
        placeholder: 'e.g. 1TB SSD',
        suggestions: ['64GB', '256GB', '512GB SSD', '1TB SSD', '2TB SSD'],
        priority: 'core',
      },
      {
        key: 'edition',
        label: 'Edition',
        placeholder: 'e.g. Disc Edition / Digital Edition',
        suggestions: ['Disc Edition', 'Digital Edition', 'OLED Edition', 'Bundle + Games'],
        priority: 'core',
      },
      {
        key: 'controllers',
        label: 'Controllers Included',
        placeholder: 'e.g. 1 DualSense / 2 Controllers',
        suggestions: ['1 Original Controller', '2 Original Controllers', 'Joy-Con Pair + Dock'],
        priority: 'core',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Used - Like New'],
        priority: 'core',
      },
    ],
  },
  {
    id: 'headphones',
    name: 'Headphones / Over-Ear / Headset',
    shortLabel: 'Headphones',
    group: 'Mobile & Audio',
    exampleHint: 'Sony WH-1000XM5 · Over-Ear · Bluetooth 5.3 · ANC · 30 Hours · USB-C',
    keywords: [
      'airpods max',
      'headphone',
      'headphones',
      'headset',
      'over-ear',
      'on-ear',
      'wh-1000',
      'quietcomfort',
      'beats studio',
      'beats solo',
      'jbl tune',
      'jbl live',
      'jbl quantum',
      'casque',
      'studio monitor headphone',
      'hyperx cloud',
      'steelseries',
    ],
    defaultCategories: ['audio-headphones'],
    quickPresets: [
      {
        label: 'Sony WH-1000XM5 ANC',
        sampleTitle: 'Sony WH-1000XM5 Over-Ear Wireless Headphones Bluetooth 5.3 Active Noise Cancelling 30 Hours Matte Black',
        suggestedBrand: 'Sony',
        values: {
          model_series: 'WH-1000XM5',
          headphone_style: 'Over-Ear Closed-Back',
          connectivity: 'Bluetooth 5.3 + 3.5mm Aux',
          anc: 'Active Noise Cancelling (ANC)',
          battery_life: 'Up to 30 Hours (ANC On)',
          fast_charge: '3 min Charge = 3 Hours',
          driver_size: '30mm Carbon Fiber',
          microphone: '8-Mic AI Clear Calls',
          carry_case: 'Hard Travel Case Included',
          color: 'Matte Black',
          condition: 'Brand New Sealed',
          warranty: '12 Months Official',
        },
      },
      {
        label: 'AirPods Max USB-C',
        sampleTitle: 'Apple AirPods Max USB-C Over-Ear Headphones Adaptive ANC Spatial Audio 20 Hours Midnight',
        suggestedBrand: 'Apple',
        values: {
          model_series: 'AirPods Max (USB-C)',
          headphone_style: 'Over-Ear Aluminum',
          connectivity: 'Bluetooth 5.3 + USB-C Lossless',
          anc: 'Pro-Level ANC + Transparency',
          battery_life: 'Up to 20 Hours',
          fast_charge: '5 min = 1.5 Hours',
          driver_size: '40mm Apple Dynamic',
          microphone: '9-Mic Spatial Call Array',
          carry_case: 'Smart Case Included',
          color: 'Midnight',
          condition: 'Brand New Sealed',
          warranty: '12 Months Official',
        },
      },
      {
        label: 'JBL Tune 770NC Wireless',
        sampleTitle: 'JBL Tune 770NC Over-Ear Bluetooth 5.3 Adaptive ANC 70 Hours Foldable Headphones Black',
        suggestedBrand: 'JBL',
        values: {
          model_series: 'JBL Tune 770NC',
          headphone_style: 'Over-Ear Foldable',
          connectivity: 'Bluetooth 5.3 Multipoint + Aux',
          anc: 'Adaptive Noise Cancelling',
          battery_life: 'Up to 70 Hours',
          fast_charge: '5 min = 3 Hours',
          driver_size: '40mm Pure Bass',
          microphone: 'Built-in Hands-Free Mic',
          carry_case: 'Foldable Flat Design',
          color: 'Black',
          condition: 'Brand New Sealed',
          warranty: '12 Months Official',
        },
      },
    ],
    fields: [
      {
        key: 'model_series',
        label: 'Model / Series',
        placeholder: 'e.g. Sony WH-1000XM5 / JBL Tune 770NC',
        suggestions: ['Sony WH-1000XM5', 'Bose QuietComfort Ultra', 'AirPods Max', 'JBL Tune 770NC', 'Beats Studio Pro'],
        priority: 'core',
      },
      {
        key: 'headphone_style',
        label: 'Headphone Style',
        placeholder: 'e.g. Over-Ear / On-Ear / Gaming Headset',
        suggestions: ['Over-Ear Closed-Back', 'Over-Ear Foldable', 'On-Ear Wireless', 'Open-Back Studio', 'Gaming Headset'],
        priority: 'core',
      },
      {
        key: 'connectivity',
        label: 'Connectivity',
        placeholder: 'e.g. Bluetooth 5.3 + 3.5mm Aux',
        suggestions: ['Bluetooth 5.3 + 3.5mm Aux', 'Bluetooth 5.4 Multipoint', 'Bluetooth + USB-C Audio', '2.4GHz Wireless Dongle', 'Wired 3.5mm'],
        priority: 'core',
      },
      {
        key: 'anc',
        label: 'Noise Cancellation',
        placeholder: 'e.g. Active Noise Cancelling (ANC)',
        suggestions: ['Active Noise Cancelling (ANC)', 'Adaptive ANC + Transparency', 'Passive Noise Isolation', 'None'],
        priority: 'core',
      },
      {
        key: 'battery_life',
        label: 'Battery Life',
        placeholder: 'e.g. Up to 30 Hours / 70 Hours',
        suggestions: ['20 Hours', '30 Hours', '40 Hours', '50 Hours', '70 Hours', 'Wired (No Battery)'],
        priority: 'core',
      },
      {
        key: 'color',
        label: 'Color',
        placeholder: 'e.g. Matte Black / Silver',
        suggestions: ['Matte Black', 'Silver', 'Midnight Blue', 'White', 'Sandstone'],
        priority: 'core',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Refurbished', 'Used - Like New'],
        priority: 'core',
      },
      {
        key: 'driver_size',
        label: 'Driver Size',
        placeholder: 'e.g. 40mm Dynamic / 50mm Gaming',
        suggestions: ['30mm Carbon', '40mm Dynamic', '45mm Planar', '50mm Studio / Gaming'],
        priority: 'extra',
      },
      {
        key: 'fast_charge',
        label: 'Fast Charging',
        placeholder: 'e.g. 10 min = 5 Hours (USB-C)',
        suggestions: ['3 min = 3 Hours (USB-C)', '5 min = 3 Hours', '10 min = 5 Hours', 'USB-C Standard'],
        priority: 'extra',
      },
      {
        key: 'microphone',
        label: 'Microphone & Calls',
        placeholder: 'e.g. Multi-Mic AI Clear Calls / Boom Mic',
        suggestions: ['Built-in AI Clear Calls', 'Detachable Boom Mic', 'Spatial Mic Array'],
        priority: 'extra',
      },
      {
        key: 'carry_case',
        label: 'Foldable / Case Included',
        placeholder: 'e.g. Foldable + Hard Carry Case',
        suggestions: ['Hard Travel Case Included', 'Foldable + Soft Pouch', 'Smart Case Included', 'No Case'],
        priority: 'extra',
      },
      {
        key: 'warranty',
        label: 'Warranty',
        placeholder: 'e.g. 12 Months Official',
        suggestions: ['3 Months Store', '6 Months Store', '12 Months Official', '24 Months Official'],
        priority: 'extra',
      },
    ],
  },
  {
    id: 'earbuds',
    name: 'Earbuds / AirPods / In-Ear',
    shortLabel: 'Earbuds / AirPods',
    group: 'Mobile & Audio',
    exampleHint: 'AirPods Pro 2 · In-Ear · Adaptive ANC · 30h Case · MagSafe USB-C · IP54',
    keywords: [
      'earbud',
      'earbuds',
      'earphone',
      'earphones',
      'airpod',
      'airpods',
      'galaxy buds',
      'buds2',
      'buds3',
      'buds pro',
      'buds fe',
      'wf-1000',
      'in-ear',
      'tws',
      'true wireless',
      'tour pro',
      'jbl wave',
      'jbl vibe',
      'oraimo freepods',
      'freepods',
      'ecouteur',
      'écouteur',
      'buds',
    ],
    quickPresets: [
      {
        label: 'AirPods Pro 2 (USB-C)',
        sampleTitle: 'Apple AirPods Pro 2nd Gen USB-C MagSafe Adaptive ANC 30 Hours IP54 White',
        suggestedBrand: 'Apple',
        values: {
          model_series: 'AirPods Pro (2nd Gen · USB-C)',
          fit_type: 'In-Ear Silicone Tips (4 Sizes)',
          anc: 'Adaptive ANC + Transparency',
          battery_life: '6h Buds / 30h with Case',
          charging_case: 'MagSafe / Qi Wireless + USB-C',
          connectivity: 'Bluetooth 5.3 · Apple H2 Chip',
          water_resistance: 'IP54 Dust & Sweat Resistant',
          audio_codec: 'Spatial Audio + Dolby Atmos',
          color: 'White',
          condition: 'Brand New Sealed',
          warranty: '12 Months Official',
        },
      },
      {
        label: 'Galaxy Buds3 Pro ANC',
        sampleTitle: 'Samsung Galaxy Buds3 Pro True Wireless Earbuds Bluetooth 5.4 ANC 30 Hours IP57 Silver',
        suggestedBrand: 'Samsung',
        values: {
          model_series: 'Galaxy Buds3 Pro',
          fit_type: 'In-Ear Blade Lights',
          anc: 'Galaxy AI Adaptive ANC',
          battery_life: '7h Buds / 30h with Case',
          charging_case: 'Wireless Qi + USB-C Fast Charge',
          connectivity: 'Bluetooth 5.4 Auto Switch',
          water_resistance: 'IP57 Waterproof & Sweatproof',
          audio_codec: '24-bit Hi-Fi + 360 Audio',
          color: 'Silver',
          condition: 'Brand New Sealed',
          warranty: '12 Months Official',
        },
      },
      {
        label: 'JBL Tour Pro 3 Touchscreen',
        sampleTitle: 'JBL Tour Pro 3 True Wireless Earbuds Smart Touchscreen Case ANC 44 Hours Black',
        suggestedBrand: 'JBL',
        values: {
          model_series: 'JBL Tour Pro 3',
          fit_type: 'In-Ear Hybrid Dual Driver',
          anc: 'True Adaptive ANC 2.0',
          battery_life: '11h Buds / 44h with Case',
          charging_case: 'Smart Touchscreen Case + USB-C',
          connectivity: 'Bluetooth 5.3 + Auracast',
          water_resistance: 'IP55 Dust & Water Resistant',
          audio_codec: 'LDAC Hi-Res + Spatial 360',
          color: 'Black',
          condition: 'Brand New Sealed',
          warranty: '12 Months Official',
        },
      },
    ],
    fields: [
      {
        key: 'model_series',
        label: 'Model / Series',
        placeholder: 'e.g. AirPods Pro 2 / Galaxy Buds3 Pro',
        suggestions: ['AirPods Pro 2 (USB-C)', 'AirPods 4 ANC', 'Sony WF-1000XM5', 'Galaxy Buds3 Pro', 'JBL Tour Pro 3'],
        priority: 'core',
      },
      {
        key: 'fit_type',
        label: 'Earbud Fit Style',
        placeholder: 'e.g. In-Ear Silicone Tips / Open Fit',
        suggestions: ['In-Ear Silicone Tips', 'Semi-In-Ear Open Fit', 'Sport Ear-Hook', 'Noise-Isolating Foam Tips'],
        priority: 'core',
      },
      {
        key: 'anc',
        label: 'Noise Cancellation',
        placeholder: 'e.g. Adaptive ANC + Transparency',
        suggestions: ['Adaptive ANC + Transparency', 'Active Noise Cancelling (ANC)', 'ENC Call Noise Reduction', 'Passive Isolation'],
        priority: 'core',
      },
      {
        key: 'battery_life',
        label: 'Playtime + Charging Case',
        placeholder: 'e.g. 6h Buds / 30h with Case',
        suggestions: ['5h Buds / 24h Case', '6h Buds / 30h Case', '8h Buds / 32h Case', '10h Buds / 40h Case'],
        priority: 'core',
      },
      {
        key: 'charging_case',
        label: 'Charging Case Type',
        placeholder: 'e.g. MagSafe Wireless + USB-C',
        suggestions: ['MagSafe / Qi Wireless + USB-C', 'USB-C Fast Charge Case', 'Smart Touchscreen Case', 'Lightning + Wireless'],
        priority: 'core',
      },
      {
        key: 'water_resistance',
        label: 'Water / Sweat Rating',
        placeholder: 'e.g. IP54 / IPX7 Waterproof',
        suggestions: ['IPX4 Sweatproof', 'IP54 Dust & Sweat', 'IP55 Sport', 'IPX7 Waterproof'],
        priority: 'core',
      },
      {
        key: 'color',
        label: 'Color',
        placeholder: 'e.g. White / Matte Black',
        suggestions: ['White', 'Matte Black', 'Silver', 'Titanium Gray', 'Midnight Blue'],
        priority: 'core',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Used - Like New'],
        priority: 'core',
      },
      {
        key: 'connectivity',
        label: 'Bluetooth / Chip',
        placeholder: 'e.g. Bluetooth 5.3 / Apple H2 Chip',
        suggestions: ['Bluetooth 5.3', 'Bluetooth 5.4 Multipoint', 'Bluetooth 5.3 · Apple H2 Chip', 'Bluetooth + Low-Latency Gaming'],
        priority: 'extra',
      },
      {
        key: 'audio_codec',
        label: 'Spatial Audio / Codec',
        placeholder: 'e.g. Spatial Audio / LDAC Hi-Res',
        suggestions: ['Spatial Audio + Dolby Atmos', 'LDAC Hi-Res Wireless', 'aptX Adaptive', 'AAC / SBC'],
        priority: 'extra',
      },
      {
        key: 'warranty',
        label: 'Warranty',
        placeholder: 'e.g. 12 Months Official',
        suggestions: ['3 Months Store', '6 Months Store', '12 Months Official'],
        priority: 'extra',
      },
    ],
  },
  {
    id: 'speaker',
    name: 'Speaker / Soundbar / Mic',
    shortLabel: 'Speaker / Audio',
    group: 'Mobile & Audio',
    exampleHint: 'JBL Charge 6 · 40W RMS · Bluetooth 5.3 · 24 Hours · IP67 Waterproof',
    keywords: [
      'speaker',
      'soundbar',
      'subwoofer',
      'partybox',
      'boombox',
      'soundlink',
      'jbl charge',
      'jbl flip',
      'jbl xtreme',
      'jbl go',
      'jbl clip',
      'homepod',
      'sonos',
      'marshall',
      'mic',
      'microphone',
      'enceinte',
      'audio',
    ],
    quickPresets: [
      {
        label: 'JBL Charge 6 · 40W IP67',
        sampleTitle: 'JBL Charge 6 Portable Bluetooth 5.3 Speaker 40W RMS 24 Hours IP67 Waterproof Black',
        suggestedBrand: 'JBL',
        values: {
          model_series: 'JBL Charge 6',
          speaker_type: 'Portable Bluetooth Speaker',
          output_power: '40W RMS Pro Sound',
          connectivity: 'Bluetooth 5.3 + Auracast + USB-C',
          battery_life: 'Up to 24 Hours',
          water_resistance: 'IP67 Waterproof & Dustproof',
          extra_features: 'Built-in USB-C Powerbank',
          color: 'Black',
          condition: 'Brand New Sealed',
          warranty: '12 Months Official',
        },
      },
      {
        label: 'JBL PartyBox 320 · 240W',
        sampleTitle: 'JBL PartyBox Stage 320 Portable Party Speaker 240W RMS LED Lights 18 Hours IPX4',
        suggestedBrand: 'JBL',
        values: {
          model_series: 'JBL PartyBox Stage 320',
          speaker_type: 'Party / Karaoke Speaker',
          output_power: '240W RMS Deep Bass',
          connectivity: 'Bluetooth 5.4 + Dual Mic & Guitar In + USB',
          battery_life: 'Up to 18 Hours (Replaceable Battery)',
          water_resistance: 'IPX4 Splashproof',
          extra_features: 'RGB Lightshow + Telescopic Handle & Wheels',
          color: 'Black',
          condition: 'Brand New Sealed',
          warranty: '12 Months Official',
        },
      },
    ],
    fields: [
      {
        key: 'model_series',
        label: 'Model / Series',
        placeholder: 'e.g. JBL Charge 6 / Bose SoundLink Max',
        suggestions: ['JBL Charge 6', 'JBL Flip 6', 'JBL PartyBox 320', 'Bose SoundLink Max', 'Sonos Beam Gen 2'],
        priority: 'core',
      },
      {
        key: 'speaker_type',
        label: 'Speaker / Audio Type',
        placeholder: 'e.g. Portable Speaker / Soundbar / Studio Mic',
        suggestions: ['Portable Bluetooth Speaker', 'Party / Karaoke Speaker', 'Soundbar + Subwoofer', 'Studio Microphone', 'Smart Home Speaker'],
        priority: 'core',
      },
      {
        key: 'output_power',
        label: 'Output Power (Watts)',
        placeholder: 'e.g. 40W RMS / 240W Peak',
        suggestions: ['10W Compact', '20W RMS', '40W RMS', '100W Boombox', '240W Party Bass', '300W+ Soundbar'],
        priority: 'core',
      },
      {
        key: 'connectivity',
        label: 'Connectivity',
        placeholder: 'e.g. Bluetooth 5.3 + Aux + USB-C',
        suggestions: ['Bluetooth 5.3 + Auracast', 'Bluetooth + Aux + USB', 'HDMI eARC + Optical + Wi-Fi', 'USB-C / XLR Studio'],
        priority: 'core',
      },
      {
        key: 'battery_life',
        label: 'Battery Life',
        placeholder: 'e.g. Up to 24 Hours / Mains Powered',
        suggestions: ['12 Hours', '18 Hours', '24 Hours', '30 Hours', 'AC Mains Powered'],
        priority: 'core',
      },
      {
        key: 'water_resistance',
        label: 'Water & Dust Rating',
        placeholder: 'e.g. IP67 Waterproof & Dustproof',
        suggestions: ['IP67 Waterproof & Dustproof', 'IPX7 Waterproof', 'IPX4 Splashproof', 'Indoor Use Only'],
        priority: 'core',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Used - Like New'],
        priority: 'core',
      },
      {
        key: 'extra_features',
        label: 'Special Features',
        placeholder: 'e.g. Built-in Powerbank / LED Lights / Karaoke Mic',
        suggestions: ['Built-in Powerbank', 'RGB LED Lights + Mic Input', 'Dolby Atmos Surround', 'Multi-Speaker Stereo Pairing'],
        priority: 'extra',
      },
      {
        key: 'color',
        label: 'Color',
        placeholder: 'e.g. Black / Squad Camo / Blue',
        suggestions: ['Black', 'Blue', 'Red', 'Silver', 'White'],
        priority: 'extra',
      },
      {
        key: 'warranty',
        label: 'Warranty',
        placeholder: 'e.g. 12 Months Official',
        suggestions: ['6 Months Store', '12 Months Official', '24 Months Official'],
        priority: 'extra',
      },
    ],
  },
  {
    id: 'watch',
    name: 'Smartwatch / Watch',
    shortLabel: 'Watch',
    group: 'Mobile & Audio',
    exampleHint: 'Case: 45mm · Titanium Strap · GPS + Cellular · WR100',
    keywords: ['watch', 'smartwatch', 'band', 'tracker', 'chronograph', 'timepiece', 'garmin'],
    defaultCategories: ['fashion-watches'],
    fields: [
      {
        key: 'case_size',
        label: 'Case Size',
        placeholder: 'e.g. 45mm / 49mm',
        suggestions: ['40mm', '41mm', '44mm', '45mm', '47mm', '49mm'],
        priority: 'core',
      },
      {
        key: 'strap_material',
        label: 'Strap Material',
        placeholder: 'e.g. Titanium / Silicone Sport',
        suggestions: ['Titanium', 'Silicone Sport', 'Alpine Loop', 'Leather', 'Stainless Steel'],
        priority: 'core',
      },
      {
        key: 'connectivity',
        label: 'GPS / Cellular',
        placeholder: 'e.g. GPS + Cellular / Bluetooth Calls',
        suggestions: ['GPS + Cellular (eSIM)', 'GPS + Bluetooth Calls', 'Bluetooth Only'],
        priority: 'core',
      },
      {
        key: 'water_resistance',
        label: 'Water Resistance',
        placeholder: 'e.g. 50m / 5 ATM',
        suggestions: ['50m / 5 ATM', '100m / WR100 Dive', 'IP68'],
        priority: 'core',
      },
      {
        key: 'battery_life',
        label: 'Battery Life',
        placeholder: 'e.g. Up to 7 Days',
        suggestions: ['Up to 36 Hours', 'Up to 72 Hours', 'Up to 7 Days', 'Up to 14 Days'],
        priority: 'extra',
      },
      {
        key: 'compatibility',
        label: 'Phone Compatibility',
        placeholder: 'e.g. iOS & Android',
        suggestions: ['iOS (iPhone)', 'Android (Wear OS)', 'iOS & Android'],
        priority: 'extra',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Used - Like New'],
        priority: 'core',
      },
    ],
  },
  {
    id: 'networking',
    name: 'Router / Wi-Fi / Networking',
    shortLabel: 'Networking / Wi-Fi',
    group: 'Office, Power & Home',
    exampleHint: 'Wi-Fi 6E · AX5400 · 4G/5G SIM Slot · 4x Gigabit LAN',
    keywords: ['router', 'wifi', 'wi-fi', 'modem', 'mesh', 'starlink', 'switch', 'access point', 'tp-link', 'mikrotik', 'ubiquiti', 'netgear', 'repeater'],
    fields: [
      {
        key: 'device_type',
        label: 'Device Type',
        placeholder: 'e.g. 4G/5G SIM Router / Mesh Wi-Fi',
        suggestions: ['Wi-Fi Router', '4G / 5G SIM Router', 'Mesh Wi-Fi System', 'Gigabit Switch', 'Wi-Fi Range Extender'],
        priority: 'core',
      },
      {
        key: 'wifi_standard',
        label: 'Wi-Fi Standard',
        placeholder: 'e.g. Wi-Fi 6 (802.11ax)',
        suggestions: ['Wi-Fi 5 (AC)', 'Wi-Fi 6 (AX)', 'Wi-Fi 6E Tri-Band', 'Wi-Fi 7'],
        priority: 'core',
      },
      {
        key: 'speed_rating',
        label: 'Speed Rating',
        placeholder: 'e.g. AX3000 (3000 Mbps)',
        suggestions: ['AC1200 (1.2 Gbps)', 'AX1800 (1.8 Gbps)', 'AX3000 (3.0 Gbps)', 'AX5400 (5.4 Gbps)'],
        priority: 'core',
      },
      {
        key: 'ports',
        label: 'Ethernet / SIM Ports',
        placeholder: 'e.g. 4x Gigabit LAN + SIM Slot',
        suggestions: ['4x Gigabit LAN + 1x WAN', '4G/5G Unlocked SIM Slot + LAN', '8-Port Gigabit Switch', '16-Port PoE Switch'],
        priority: 'core',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Used - Like New'],
        priority: 'core',
      },
    ],
  },
  {
    id: 'power',
    name: 'Charger / Power Bank / UPS',
    shortLabel: 'Power / Charger',
    group: 'Office, Power & Home',
    exampleHint: '100W GaN USB-C / 20,000 mAh / 1500VA UPS Backup',
    keywords: ['charger', 'adapter', 'power bank', 'powerbank', 'ups', 'onduleur', 'inverter', 'battery', 'solar', 'surge', 'gan', 'magsafe'],
    fields: [
      {
        key: 'device_type',
        label: 'Power Type',
        placeholder: 'e.g. Laptop Charger / Power Bank / UPS',
        suggestions: ['GaN USB-C Fast Charger', 'Laptop Power Adapter', 'Portable Power Bank', 'UPS Backup (Onduleur)', 'MagSafe Wireless'],
        priority: 'core',
      },
      {
        key: 'wattage',
        label: 'Power Output (W / VA)',
        placeholder: 'e.g. 65W / 100W / 1200VA',
        suggestions: ['20W PD', '45W Super Fast', '65W USB-C PD', '100W GaN', '650VA UPS', '1500VA UPS'],
        priority: 'core',
      },
      {
        key: 'capacity',
        label: 'Battery Capacity (if any)',
        placeholder: 'e.g. 20,000 mAh',
        suggestions: ['10,000 mAh', '20,000 mAh', '30,000 mAh', 'AC Mains Direct'],
        priority: 'core',
      },
      {
        key: 'ports',
        label: 'Output Ports / Tip',
        placeholder: 'e.g. 2x USB-C + 1x USB-A',
        suggestions: ['2x USB-C + 1x USB-A', 'USB-C PD Single', 'HP Blue Pin 4.5mm', 'Dell / Lenovo Slim Tip', '4x Schuko Backup Outlets'],
        priority: 'core',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Original Pull'],
        priority: 'core',
      },
    ],
  },
  {
    id: 'peripheral',
    name: 'Keyboard / Mouse / Accessory',
    shortLabel: 'Accessories',
    group: 'Computers & Parts',
    exampleHint: 'Connectivity, AZERTY/QWERTY, DPI, Compatibility',
    keywords: [
      'keyboard',
      'mouse',
      'hub',
      'dock',
      'cable',
      'controller',
      'bag',
      'backpack',
      'stand',
      'cooling pad',
      'case',
      'sleeve',
    ],
    fields: [
      {
        key: 'accessory_type',
        label: 'Accessory Type',
        placeholder: 'e.g. Mechanical Keyboard / Wireless Mouse',
        suggestions: ['Mechanical Keyboard', 'Wireless Mouse', 'USB-C Docking Hub', 'Laptop Bag / Sleeve', 'Ergonomic Stand'],
        priority: 'core',
      },
      {
        key: 'connectivity',
        label: 'Connectivity',
        placeholder: 'e.g. Wireless 2.4GHz + Bluetooth',
        suggestions: ['Wireless 2.4GHz + Bluetooth', 'Bluetooth 5.3', 'USB-C Wired', 'USB-A'],
        priority: 'core',
      },
      {
        key: 'compatibility',
        label: 'Compatibility',
        placeholder: 'e.g. Windows, macOS & Linux',
        suggestions: ['Windows & macOS', 'Universal USB-C', 'iOS / Android / PC'],
        priority: 'core',
      },
      {
        key: 'highlight_feature',
        label: 'Key Feature',
        placeholder: 'e.g. AZERTY RGB / 8000 DPI',
        suggestions: ['AZERTY Backlit', 'QWERTY Mechanical RGB', '8000 DPI Quiet Click', '4K HDMI + 100W PD Pass-Through'],
        priority: 'core',
      },
      {
        key: 'color',
        label: 'Color',
        placeholder: 'e.g. Graphite',
        suggestions: ['Black', 'Graphite', 'White', 'Silver'],
        priority: 'extra',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Used - Like New'],
        priority: 'core',
      },
    ],
  },
  {
    id: 'home',
    name: 'Home & Living Appliance',
    shortLabel: 'Home Living',
    group: 'Office, Power & Home',
    exampleHint: 'Power: 220V CI Standard, Capacity, Energy Class, Warranty',
    keywords: [
      'purifier',
      'vacuum',
      'blender',
      'coffee',
      'fan',
      'air conditioner',
      'split',
      'fridge',
      'freezer',
      'microwave',
      'lamp',
      'heater',
      'kettle',
      'smart home',
      'iron',
      'washing machine',
    ],
    defaultCategories: ['home-living'],
    fields: [
      {
        key: 'appliance_type',
        label: 'Appliance Type',
        placeholder: 'e.g. HEPA Air Purifier / Split AC',
        suggestions: ['Air Purifier', 'Cordless Vacuum', 'Air Conditioner', 'Coffee Machine', 'Smart Lighting'],
        priority: 'core',
      },
      {
        key: 'power',
        label: 'Power / Voltage',
        placeholder: 'e.g. 220V-240V (CI Standard)',
        suggestions: ['220V-240V (CI Standard)', '110V-240V Dual Voltage', 'Rechargeable Cordless'],
        priority: 'core',
      },
      {
        key: 'capacity',
        label: 'Capacity / Coverage',
        placeholder: 'e.g. Up to 45 m² / 1.5 CV',
        suggestions: ['Up to 35 m²', 'Up to 60 m²', '1.5 CV / 12000 BTU', '2.5 Liters', '5 Liters'],
        priority: 'core',
      },
      {
        key: 'color',
        label: 'Color / Finish',
        placeholder: 'e.g. Matte White',
        suggestions: ['Matte White', 'Stainless Steel', 'Matte Black', 'Silver'],
        priority: 'extra',
      },
      {
        key: 'warranty',
        label: 'Warranty',
        placeholder: 'e.g. 12 Months Official',
        suggestions: ['12 Months Official', '24 Months Official', '6 Months Store'],
        priority: 'core',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Refurbished'],
        priority: 'core',
      },
    ],
  },
  {
    id: 'general',
    name: 'General / Custom Product',
    shortLabel: 'Custom',
    group: 'Office, Power & Home',
    exampleHint: 'Model, Condition, Color, Material, Warranty + Unlimited Custom Fields',
    keywords: [],
    fields: [
      {
        key: 'model_series',
        label: 'Model / Type',
        placeholder: 'e.g. Standard Edition',
        suggestions: ['Standard Edition', 'Pro Edition', 'Limited Edition'],
        priority: 'core',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'e.g. Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Open Box', 'Refurbished', 'Used - Like New'],
        priority: 'core',
      },
      {
        key: 'color',
        label: 'Color',
        placeholder: 'e.g. Black',
        suggestions: ['Black', 'White', 'Silver', 'Blue', 'Gold'],
        priority: 'core',
      },
      {
        key: 'material',
        label: 'Material / Build',
        placeholder: 'e.g. Aluminum / ABS',
        suggestions: ['Aluminum', 'Stainless Steel', 'Polycarbonate', 'Leather'],
        priority: 'extra',
      },
      {
        key: 'warranty',
        label: 'Warranty',
        placeholder: 'e.g. 12 Months Official',
        suggestions: ['6 Months Store', '12 Months Official', '24 Months Official'],
        priority: 'core',
      },
    ],
  },
  {
    id: 'phone_part',
    name: 'Phone Screen / Spare Part',
    shortLabel: 'Phone Screen & Parts',
    group: 'Mobile & Audio',
    exampleHint: 'iPhone 15 Pro · Original Soft OLED Screen Assembly · 120Hz · Frame Included',
    keywords: [
      'screen replacement',
      'lcd screen',
      'oled screen',
      'amoled screen',
      'touch digitizer',
      'digitizer',
      'display assembly',
      'screen assembly',
      'replacement battery',
      'phone battery',
      'charging port',
      'flex cable',
      'back glass',
      'rear housing',
      'camera module',
      'earpiece speaker',
      'motherboard',
      'spare part',
      'ecran',
      'écran',
      'afficheur',
    ],
    quickPresets: [
      {
        label: 'iPhone Original Soft OLED Screen',
        sampleTitle: 'iPhone 15 Pro Original Soft OLED Screen & Touch Digitizer Assembly 120Hz',
        suggestedBrand: 'Apple',
        values: {
          model_series: 'iPhone 15 Pro',
          part_type: 'OLED Screen + Touch Digitizer',
          quality_grade: 'Original Service Pack / Soft OLED',
          refresh_rate: '120Hz ProMotion True Tone Ready',
          frame_included: 'With Pre-Installed Frame & Seal',
          condition: 'Brand New Sealed',
          warranty: '3 Months Technician Warranty',
        },
      },
      {
        label: 'Samsung Service Pack Super AMOLED',
        sampleTitle: 'Samsung Galaxy S24 Ultra Original Service Pack AMOLED Screen with Frame',
        suggestedBrand: 'Samsung',
        values: {
          model_series: 'Samsung Galaxy S24 Ultra',
          part_type: 'Super AMOLED Display Assembly',
          quality_grade: '100% Original Service Pack',
          refresh_rate: '120Hz Dynamic AMOLED 2X',
          frame_included: 'With Original Metal Frame',
          condition: 'Brand New Sealed',
          warranty: '3 Months Technician Warranty',
        },
      },
      {
        label: 'Phone High-Capacity Battery',
        sampleTitle: 'iPhone 14 Pro Max Original Capacity Replacement Battery 4323mAh Zero Cycle',
        suggestedBrand: 'Apple',
        values: {
          model_series: 'iPhone 14 Pro Max',
          part_type: 'Internal Replacement Battery',
          quality_grade: 'Original 0-Cycle Cell + BMS IC',
          frame_included: 'Adhesive Strips Included',
          condition: 'Brand New Sealed',
          warranty: '6 Months Store Warranty',
        },
      },
    ],
    fields: [
      {
        key: 'model_series',
        label: 'Compatible Phone Model',
        placeholder: 'e.g. iPhone 15 Pro / Galaxy S24 / Tecno Camon 30',
        suggestions: ['iPhone 16 Pro Max', 'iPhone 15 Pro', 'iPhone 14 Pro Max', 'iPhone 13', 'iPhone 12', 'Samsung Galaxy S24 Ultra', 'Samsung Galaxy A55'],
        priority: 'core',
      },
      {
        key: 'part_type',
        label: 'Part / Component Type',
        placeholder: 'e.g. OLED Screen + Touch Digitizer',
        suggestions: [
          'OLED Screen + Touch Digitizer',
          'Incell LCD Screen Assembly',
          'Super AMOLED Service Pack',
          'Internal Replacement Battery',
          'Charging Port / Dock Flex Cable',
          'Back Glass / Complete Housing',
          'Rear / Front Camera Module',
        ],
        priority: 'core',
      },
      {
        key: 'quality_grade',
        label: 'Quality Grade',
        placeholder: 'e.g. Original Service Pack / Soft OLED',
        suggestions: [
          '100% Original Service Pack',
          'Original Pulled Grade A+',
          'Soft OLED (High Brightness)',
          'Hard OLED',
          'Incell FHD+ LCD',
          'OEM Factory Grade',
        ],
        priority: 'core',
      },
      {
        key: 'frame_included',
        label: 'Frame / Kit Contents',
        placeholder: 'e.g. With Frame & Waterproof Seal',
        suggestions: ['With Pre-Installed Frame', 'Screen Only (No Frame)', 'With Waterproof Seal & Tools', 'Adhesive Strips Included'],
        priority: 'core',
      },
      {
        key: 'refresh_rate',
        label: 'Display / Part Spec',
        placeholder: 'e.g. 120Hz True Tone Ready / 4422 mAh',
        suggestions: ['120Hz ProMotion True Tone', '120Hz AMOLED', '90Hz FHD+', '60Hz True Tone Ready', '0-Cycle High Capacity'],
        priority: 'extra',
      },
      {
        key: 'color',
        label: 'Part Color',
        placeholder: 'e.g. Black / Natural Titanium',
        suggestions: ['Black', 'Natural Titanium', 'White', 'Blue', 'Gold', 'Graphite'],
        priority: 'extra',
      },
      {
        key: 'condition',
        label: 'Condition',
        placeholder: 'Brand New Sealed',
        suggestions: ['Brand New Sealed', 'Original Pulled - Tested 100%'],
        priority: 'core',
      },
      {
        key: 'warranty',
        label: 'Warranty',
        placeholder: 'e.g. 3 Months Technician Warranty',
        suggestions: ['Tested Before Dispatch', '3 Months Technician Warranty', '6 Months Store Warranty'],
        priority: 'core',
      },
    ],
  },
];

/**
 * Facebook Marketplace-style intelligent product type detector.
 * Prioritizes product title keywords (so typing "HP EliteBook Core i5 8th Gen 8GB DDR4" selects Laptop,
 * while "8GB DDR4 3200MHz RAM" selects RAM Memory), then falls back to the category's default template.
 */
export function detectProductSpecTemplate(
  productName: string,
  categorySlug: CategorySlug,
  subCategorySlug?: string
): ProductSpecTemplateId {
  const normalized = ` ${productName.toLowerCase()} `;
  const subLower = (subCategorySlug || '').toLowerCase();

  if (
    subLower.includes('screen') ||
    subLower.includes('lcd') ||
    subLower.includes('part') ||
    subLower.includes('display') && categorySlug === 'phones-parts' ||
    subLower.includes('housing')
  ) {
    return 'phone_part';
  }

  // Check phone spare parts BEFORE 'phone' so "iPhone 15 Pro OLED Screen Assembly" chooses 'phone_part'
  const phonePartTemplate = PRODUCT_SPEC_TEMPLATES.find((t) => t.id === 'phone_part');
  if (phonePartTemplate) {
    for (const kw of phonePartTemplate.keywords) {
      if (normalized.includes(kw.toLowerCase())) return 'phone_part';
    }
  }

  // Priority order: if title mentions laptop models (elitebook, macbook, thinkpad, latitude, laptop)
  // check laptop BEFORE 'ram'/'ssd' so "HP EliteBook 8GB RAM 256GB SSD" stays Laptop, not RAM!
  const laptopTemplate = PRODUCT_SPEC_TEMPLATES.find((t) => t.id === 'laptop');
  if (laptopTemplate) {
    for (const kw of laptopTemplate.keywords) {
      if (kw.length <= 4 && !kw.includes(' ')) {
        const re = new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (re.test(normalized)) return 'laptop';
      } else if (normalized.includes(kw.toLowerCase())) {
        return 'laptop';
      }
    }
  }

  // Check headphones / earbuds / speaker + phone / tablet BEFORE storage/ram/power
  // (AirPods Max checks 'headphones' before 'airpods' -> 'earbuds'; iPhone 256GB stays 'phone')
  for (const priorityId of [
    'headphones',
    'earbuds',
    'speaker',
    'phone',
    'tablet',
    'desktop',
    'console',
    'printer',
    'camera',
    'monitor',
  ] as ProductSpecTemplateId[]) {
    const tpl = PRODUCT_SPEC_TEMPLATES.find((t) => t.id === priorityId);
    if (!tpl) continue;
    for (const kw of tpl.keywords) {
      if (kw.length <= 4 && !kw.includes(' ')) {
        const re = new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (re.test(normalized)) return tpl.id;
      } else if (normalized.includes(kw.toLowerCase())) {
        return tpl.id;
      }
    }
  }

  // Then check component & remaining templates (RAM, SSD, GPU, CPU, Audio, Watch, Networking, Power, Accessory, Home)
  for (const template of PRODUCT_SPEC_TEMPLATES) {
    if (template.keywords.length === 0) continue;
    for (const kw of template.keywords) {
      if (kw.length <= 4 && !kw.includes(' ')) {
        const re = new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (re.test(normalized)) {
          return template.id;
        }
      } else if (normalized.includes(kw.toLowerCase())) {
        return template.id;
      }
    }
  }

  // Fall back to the selected category's default template
  const byCategory = PRODUCT_SPEC_TEMPLATES.find((t) =>
    t.defaultCategories?.includes(categorySlug)
  );
  if (byCategory) return byCategory.id;

  return 'general';
}

export function getSpecTemplateById(id: ProductSpecTemplateId): ProductSpecTemplate {
  return (
    PRODUCT_SPEC_TEMPLATES.find((t) => t.id === id) ||
    PRODUCT_SPEC_TEMPLATES[PRODUCT_SPEC_TEMPLATES.length - 1]
  );
}

/**
 * Smart Facebook Marketplace-style spec extractor.
 * Given a freeform title like:
 *   "hp elitebook 840 g5 core i5 8th gen 2.40ghz 8gb ram ddr4 256gb ssd windows 11"
 * automatically parses matching fields (Model, CPU, Gen, Clock Speed, RAM, RAM Type, Storage, Storage Type, OS, Screen, GPU, Color, etc.).
 */
export function parseSpecsFromTitle(
  title: string,
  templateId: ProductSpecTemplateId
): Record<string, string> {
  const clean = title.trim();
  if (!clean) return {};

  const tpl = getSpecTemplateById(templateId);
  const validKeys = new Set(tpl.fields.map((f) => f.key));
  const out: Record<string, string> = {};

  const setIfValid = (key: string, val: string) => {
    if (validKeys.has(key) && val.trim() && !out[key]) {
      out[key] = val.trim();
    }
  };

  // 1. Model / Series extraction (leading model phrase before CPU / capacity / network / audio tokens)
  const modelMatch = clean.match(
    /\b((?:hp\s+)?(?:elitebook|probook|pavilion|spectre|envy|omen|victus|prodesk|elitedesk)|(?:dell\s+)?(?:latitude|xps|inspiron|vostro|optiplex|precision)|(?:lenovo\s+)?(?:thinkpad|ideapad|legion|yoga|thinkcentre)|(?:apple\s+)?(?:macbook\s+(?:pro|air)|imac|mac\s+mini|iphone\s+\d+(?:\s+(?:pro\s+max|pro|plus|mini))?|ipad(?:\s+(?:pro|air|mini))?|airpods(?:\s+(?:pro(?:\s+\d+)?|max|\d+))?)|(?:samsung\s+)?(?:galaxy\s+(?:s|a|z|tab|buds)\w*(?:\s+(?:ultra|plus|pro|fe))?)|(?:sony\s+)?(?:wh-1000xm\d|wf-1000xm\d)|(?:bose\s+)?(?:quietcomfort(?:\s+ultra)?|soundlink(?:\s+(?:max|flex|revolve))?)|(?:jbl\s+)?(?:charge\s+\d+|flip\s+\d+|xtreme\s+\d+|partybox(?:\s+\w+){0,2}|tune\s+\w+|tour\s+pro\s+\d+|live\s+\w+)|(?:beats\s+)?(?:studio\s+pro|solo\s+\d+)|(?:asus\s+)?(?:zenbook|vivobook|rog\s+\w+|tuf\s+\w+)|(?:acer\s+)?(?:swift|aspire|predator|nitro)|(?:playstation|ps5|ps4|xbox\s+series\s+[xs]|nintendo\s+switch)(?:\s+(?:slim|pro|oled))?)(?:\s+(?!(?:core|ryzen|intel|amd|apple|ddr\d|ram|ssd|hdd|nvme|win|windows|macos|ubuntu|5g|4g|lte|dual|unlocked|over-ear|on-ear|in-ear|wireless|bluetooth|anc|active|adaptive|waterproof|ipx?\d+|magsafe|usb-c|portable|speaker|headphone|headphones|earbud|earbuds|true|\d+\s*(?:gb|tb|go|to|ghz|mhz|w|hz|hours?|hrs?|h|mm))\b)[a-z0-9-]{2,8}){0,2}/i
  );
  if (modelMatch) {
    const prettyModel = modelMatch[0]
      .replace(/\s+/g, ' ')
      .replace(/\bhp\b/gi, 'HP')
      .replace(/\bjbl\b/gi, 'JBL')
      .replace(/\belitebook\b/gi, 'EliteBook')
      .replace(/\bprobook\b/gi, 'ProBook')
      .replace(/\bthinkpad\b/gi, 'ThinkPad')
      .replace(/\bmacbook\b/gi, 'MacBook')
      .replace(/\biphone\b/gi, 'iPhone')
      .replace(/\bipad\b/gi, 'iPad')
      .replace(/\bairpods\b/gi, 'AirPods')
      .replace(/\bpartybox\b/gi, 'PartyBox')
      .replace(/\bsoundlink\b/gi, 'SoundLink')
      .replace(/\bquietcomfort\b/gi, 'QuietComfort')
      .replace(/\bwh-1000xm(\d)\b/gi, 'WH-1000XM$1')
      .replace(/\bwf-1000xm(\d)\b/gi, 'WF-1000XM$1')
      .replace(/\b([a-z])(\d+)\b/g, (_, l, d) => `${l.toUpperCase()}${d}`);
    setIfValid('model_series', prettyModel);
    setIfValid('platform', prettyModel);
  }

  // 2. Processor (Intel Core i3/i5/i7/i9, Core Ultra, AMD Ryzen, Apple M1-M4, Snapdragon)
  const cpuMatch = clean.match(
    /\b(intel\s+)?(core\s+i[3579](?:-\d{4,5}[a-z]{0,2})?|core\s+ultra\s+[579]|amd\s+ryzen\s+[3579](?:\s+\d{4}[a-z]{0,2})?|ryzen\s+[3579](?:\s+\d{4}[a-z]{0,2})?|apple\s+m[1-4](?:\s+(?:pro|max|ultra))?|\bm[1-4]\s+(?:pro|max|ultra)\b|celeron|pentium|xeon|snapdragon\s+\d+(?:\s+\w+)?|a1[5-9]\s*(?:pro|bionic)?)/i
  );
  if (cpuMatch) {
    let cpuVal = cpuMatch[0].replace(/\s+/g, ' ').trim();
    if (/^core\s+i/i.test(cpuVal)) cpuVal = `Intel ${cpuVal.replace(/^core/i, 'Core')}`;
    if (/^ryzen/i.test(cpuVal)) cpuVal = `AMD ${cpuVal.replace(/^ryzen/i, 'Ryzen')}`;
    setIfValid('processor', cpuVal);
  }

  // 3. Processor Generation (e.g. 8th Gen, 11th Gen, 13e gen)
  const genMatch = clean.match(/\b(\d{1,2})\s*(?:st|nd|rd|th|e|eme|ème)?\s*gen(?:eration|ération)?\b/i);
  if (genMatch) {
    const num = Number(genMatch[1]);
    const suffix = num === 1 ? 'st' : num === 2 ? 'nd' : num === 3 ? 'rd' : 'th';
    setIfValid('cpu_gen', `${num}${suffix} Gen`);
  }

  // 4. Clock Speed (GHz)
  const ghzMatch = clean.match(/\b(\d+(?:[.,]\d+)?)\s*ghz\b/i);
  if (ghzMatch) {
    setIfValid('clock_speed', `${ghzMatch[1].replace(',', '.')} GHz`);
  }

  // 5. RAM Type / Memory Type (DDR3, DDR3L, DDR4, DDR5, LPDDR5, GDDR6X)
  const ddrMatch = clean.match(/\b(lpddr5x?|lpddr4x?|gddr[567]x?|ddr[345]l?)\b/i);
  if (ddrMatch) {
    const upper = ddrMatch[1].toUpperCase();
    setIfValid('ram_type', upper);
    setIfValid('memory_type', upper);
  }

  // 6. RAM Speed (MHz)
  const mhzMatch = clean.match(/\b(\d{3,4})\s*mhz\b/i);
  if (mhzMatch) {
    setIfValid('speed', `${mhzMatch[1]} MHz`);
  }

  // 7. RAM Form Factor
  if (/\bso-?dimm\b/i.test(clean)) {
    setIfValid('form_factor', 'SO-DIMM (Laptop)');
  } else if (/\bdimm\b/i.test(clean)) {
    setIfValid('form_factor', 'DIMM (Desktop)');
  }

  // 8. RAM Capacity (e.g. "8GB RAM", "16GB DDR4", or standalone for RAM template)
  const explicitRamMatch = clean.match(
    /\b(\d{1,3})\s*(gb|go)\s*(?:ram|ddr[345]l?|lpddr\w*|unified\s+memory|memory)\b/i
  );
  const ramBeforeMatch = clean.match(/\bram\s*[:\-]?\s*(\d{1,3})\s*(gb|go)\b/i);
  if (explicitRamMatch) {
    const cap = `${explicitRamMatch[1]}GB`;
    setIfValid('ram', cap);
    if (templateId === 'ram') setIfValid('capacity', cap);
  } else if (ramBeforeMatch) {
    const cap = `${ramBeforeMatch[1]}GB`;
    setIfValid('ram', cap);
    if (templateId === 'ram') setIfValid('capacity', cap);
  } else if (templateId === 'ram') {
    const anyGb = clean.match(/\b(4|8|16|32|64|128)\s*(gb|go)\b/i);
    if (anyGb) setIfValid('capacity', `${anyGb[1]}GB`);
  }

  // 9. Storage Capacity & Storage Type (e.g. "256GB SSD", "1TB NVMe", "512GB HDD")
  const storageMatch = clean.match(
    /\b(\d{1,4})\s*(gb|go|tb|to)\s*(nvme(?:\s*m\.2)?(?:\s*ssd)?|m\.2(?:\s*ssd)?|sata\s*ssd|ssd|hdd|hard\s*drive|rom|storage)\b/i
  );
  if (storageMatch) {
    const unit = storageMatch[2].toUpperCase().replace('GO', 'GB').replace('TO', 'TB');
    const sizeStr = `${storageMatch[1]}${unit}`;
    const rawType = storageMatch[3].toLowerCase();
    let niceType = 'SSD';
    if (rawType.includes('nvme')) niceType = 'NVMe M.2 SSD';
    else if (rawType.includes('m.2')) niceType = 'NVMe M.2 SSD';
    else if (rawType.includes('sata')) niceType = 'SATA SSD';
    else if (rawType.includes('hdd') || rawType.includes('hard')) niceType = 'HDD';

    if (templateId === 'laptop') {
      setIfValid('storage', sizeStr);
      setIfValid('storage_type', niceType);
    } else if (templateId === 'storage') {
      setIfValid('capacity', sizeStr);
      setIfValid('drive_type', niceType);
    } else {
      setIfValid('storage', `${sizeStr} ${niceType}`);
    }
  } else if (templateId === 'phone' || templateId === 'tablet' || templateId === 'storage' || templateId === 'console') {
    const capMatch = clean.match(/\b(64|128|256|512)\s*(gb|go)\b|\b([1248])\s*(tb|to)\b/i);
    if (capMatch) {
      const capStr = capMatch[1] ? `${capMatch[1]}GB` : `${capMatch[3]}TB`;
      setIfValid('storage', capStr);
      if (templateId === 'storage') setIfValid('capacity', capStr);
    }
  }

  // 10. Operating System (Windows 11 Pro, Windows 11, Windows 10, macOS, Ubuntu)
  const osMatch = clean.match(
    /\b(windows\s*(?:11|10)(?:\s*(?:pro|home|enterprise))?|win\s*(?:11|10)(?:\s*(?:pro|home))?|macos(?:\s+\w+)?|ubuntu(?:\s+linux)?|chrome\s*os|linux)\b/i
  );
  if (osMatch) {
    const niceOs = osMatch[1]
      .replace(/^win\b\s*/i, 'Windows ')
      .replace(/\bwindows\b/i, 'Windows')
      .replace(/\bpro\b/i, 'Pro')
      .replace(/\bhome\b/i, 'Home')
      .replace(/\s+/g, ' ');
    setIfValid('os', niceOs);
  }

  // 11. Screen Size (13.3", 14", 15.6", 27", 55")
  const screenMatch = clean.match(/\b(\d{2}(?:\.\d)?)\s*(?:"|''|inch|inches|pouces)\b/i);
  if (screenMatch) {
    setIfValid('screen_size', `${screenMatch[1]}"`);
  }

  // 12. GPU / Graphics (RTX 4060, GTX 1650, Iris Xe, Radeon)
  const gpuMatch = clean.match(
    /\b((?:nvidia\s+)?(?:geforce\s+)?(?:rtx|gtx)\s*\d{4}(?:\s*(?:ti|super))?|radeon\s+rx\s*\d{4}(?:\s*xt)?|intel\s+(?:uhd|iris\s*xe)(?:\s+graphics)?)/i
  );
  if (gpuMatch) {
    setIfValid('graphics', gpuMatch[1].replace(/\s+/g, ' '));
    if (templateId === 'gpu') setIfValid('model_series', gpuMatch[1].replace(/\s+/g, ' '));
  }

  // 13. Refresh Rate & Resolution (144Hz, 4K, OLED)
  const hzMatch = clean.match(/\b(60|75|90|120|144|165|240|360)\s*hz\b/i);
  if (hzMatch) setIfValid('refresh_rate', `${hzMatch[1]}Hz`);
  if (/\b4k\b|\buhd\b/i.test(clean)) setIfValid('resolution', '4K UHD');
  else if (/\bqhd\b|\b1440p\b/i.test(clean)) setIfValid('resolution', 'QHD 1440p');
  else if (/\bfhd\b|\b1080p\b|\bfull\s*hd\b/i.test(clean)) setIfValid('resolution', 'Full HD 1080p');
  if (/\bqd-?oled\b/i.test(clean)) setIfValid('panel_type', 'QD-OLED');
  else if (/\boled\b/i.test(clean)) setIfValid('panel_type', 'OLED');
  else if (/\bqled\b/i.test(clean)) setIfValid('panel_type', 'QLED');
  else if (/\bips\b/i.test(clean)) setIfValid('panel_type', 'IPS');

  // 14. Keyboard Layout (AZERTY / QWERTY)
  if (/\bazerty\b/i.test(clean)) {
    setIfValid('keyboard_layout', /backlit|rétro/i.test(clean) ? 'AZERTY Backlit' : 'AZERTY (French)');
  } else if (/\bqwerty\b/i.test(clean)) {
    setIfValid('keyboard_layout', /backlit|rétro/i.test(clean) ? 'QWERTY Backlit' : 'QWERTY (US)');
  }

  // 15. Network / Connectivity
  if (/\b5g\b/i.test(clean)) {
    setIfValid('network', /dual\s*sim/i.test(clean) ? '5G Dual SIM Unlocked' : '5G Factory Unlocked');
  } else if (/\b4g\b|\blte\b/i.test(clean)) {
    setIfValid('network', '4G LTE Dual SIM');
  }

  // 16. Wattage & mAh (Power / Chargers / Speakers)
  const wattMatch = clean.match(/\b(\d{2,4})\s*(w|va)\b/i);
  if (wattMatch) {
    const wVal = `${wattMatch[1]}${wattMatch[2].toUpperCase()}`;
    setIfValid('wattage', wVal);
    if (wattMatch[2].toLowerCase() === 'w') {
      setIfValid('output_power', `${wattMatch[1]}W RMS`);
    }
  }
  const mahMatch = clean.match(/\b(\d{4,6})\s*mah\b/i);
  if (mahMatch) {
    setIfValid('capacity', `${Number(mahMatch[1]).toLocaleString()} mAh`);
    setIfValid('battery', `${Number(mahMatch[1]).toLocaleString()} mAh`);
  }

  // 16b. Audio-specific tokens (Headphones, Earbuds, Speakers)
  if (/\bover-?ear\b/i.test(clean)) setIfValid('headphone_style', 'Over-Ear Closed-Back');
  else if (/\bon-?ear\b/i.test(clean)) setIfValid('headphone_style', 'On-Ear Wireless');
  else if (/\bgaming\s+headset\b/i.test(clean)) setIfValid('headphone_style', 'Gaming Headset');
  else if (/\bin-?ear\b|\btrue\s+wireless\b|\btws\b/i.test(clean)) setIfValid('fit_type', 'In-Ear Silicone Tips');

  const btMatch = clean.match(/\bbluetooth\s*(\d\.\d)\b/i);
  if (btMatch) {
    setIfValid('connectivity', `Bluetooth ${btMatch[1]}`);
  } else if (/\bbluetooth\b/i.test(clean)) {
    setIfValid('connectivity', 'Bluetooth 5.3');
  }

  if (/\badaptive\s+anc\b|\badaptive\s+noise\b/i.test(clean)) {
    setIfValid('anc', 'Adaptive ANC + Transparency');
  } else if (/\banc\b|\bnoise\s+cancell?ing\b|\bnoise\s+cancellation\b/i.test(clean)) {
    setIfValid('anc', 'Active Noise Cancelling (ANC)');
  }

  const hrsMatch = clean.match(/\b(\d{1,3})\s*(?:hours?|hrs?|heures?|h)\b/i);
  if (hrsMatch) {
    setIfValid('battery_life', `Up to ${hrsMatch[1]} Hours`);
  }

  const ipMatch = clean.match(/\b(ip[x0-6][0-9])\b/i);
  if (ipMatch) {
    setIfValid('water_resistance', `${ipMatch[1].toUpperCase()} Waterproof`);
  } else if (/\bwaterproof\b|\bétanche\b/i.test(clean)) {
    setIfValid('water_resistance', 'IPX7 Waterproof');
  }

  if (/\bmagsafe\b/i.test(clean)) {
    setIfValid('charging_case', 'MagSafe / Qi Wireless + USB-C');
  } else if (/\btouchscreen\s+case\b/i.test(clean)) {
    setIfValid('charging_case', 'Smart Touchscreen Case + USB-C');
  } else if (/\busb-?c\b/i.test(clean) && templateId === 'earbuds') {
    setIfValid('charging_case', 'USB-C Fast Charge Case');
  }

  const driverMatch = clean.match(/\b(30|40|45|50)\s*mm\b/i);
  if (driverMatch) {
    setIfValid('driver_size', `${driverMatch[1]}mm Dynamic`);
  }

  if (/\bspatial\s+audio\b|\bdolby\s+atmos\b/i.test(clean)) {
    setIfValid('audio_codec', 'Spatial Audio + Dolby Atmos');
  } else if (/\bldac\b/i.test(clean)) {
    setIfValid('audio_codec', 'LDAC Hi-Res Wireless');
  }

  // 17. Color detection
  const colorMatch = clean.match(
    /\b(natural titanium|desert titanium|titanium black|space gray|space black|matte black|midnight blue|midnight|silver|black|white|gold|blue|graphite|red)\b/i
  );
  if (colorMatch) {
    const formatted = colorMatch[1]
      .split(' ')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
    setIfValid('color', formatted);
  }

  // 18. Condition detection
  if (/\bbrand\s*new|sealed|neuf\b/i.test(clean)) setIfValid('condition', 'Brand New Sealed');
  else if (/\brefurbished|reconditionn/i.test(clean)) setIfValid('condition', 'Refurbished - Grade A');
  else if (/\bopen\s*box\b/i.test(clean)) setIfValid('condition', 'Open Box');
  else if (/\bused|occasion\b/i.test(clean)) setIfValid('condition', 'Used - Like New');

  return out;
}

/**
 * Builds a clean, Facebook Marketplace-style product title from selected template properties.
 */
export function buildTitleFromSpecs(
  templateId: ProductSpecTemplateId,
  brand: string,
  values: Record<string, string>
): string {
  const clean = (k: string) => (values[k] || '').trim();
  const parts: string[] = [];

  const pushUnique = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (!parts.some((p) => p.toLowerCase() === trimmed.toLowerCase())) {
      parts.push(trimmed);
    }
  };

  const model = clean('model_series') || clean('platform') || clean('device_type') || clean('accessory_type') || clean('appliance_type');
  if (model) {
    const hasBrand = brand && model.toLowerCase().includes(brand.toLowerCase());
    pushUnique(hasBrand ? model : `${brand} ${model}`);
  } else if (brand) {
    pushUnique(brand);
  }

  if (templateId === 'laptop' || templateId === 'desktop') {
    const cpuBits = [clean('processor'), clean('cpu_gen'), clean('clock_speed')].filter(Boolean).join(' ');
    if (cpuBits) pushUnique(cpuBits);
    const ramBits = [clean('ram'), clean('ram_type')].filter(Boolean).join(' ');
    if (ramBits) pushUnique(`${ramBits} RAM`);
    const storageBits = [clean('storage'), clean('storage_type')].filter(Boolean).join(' ');
    if (storageBits) pushUnique(storageBits);
    if (clean('os')) pushUnique(clean('os'));
  } else if (templateId === 'ram') {
    const ramTitle = [clean('capacity'), clean('memory_type'), clean('speed'), clean('form_factor')]
      .filter(Boolean)
      .join(' ');
    if (ramTitle) pushUnique(`${ramTitle} RAM`);
  } else if (templateId === 'storage') {
    const st = [clean('capacity'), clean('drive_type'), clean('interface')].filter(Boolean).join(' ');
    if (st) pushUnique(st);
  } else if (templateId === 'phone' || templateId === 'tablet') {
    if (clean('storage')) pushUnique(clean('storage'));
    if (clean('ram')) pushUnique(`${clean('ram')} RAM`);
    if (clean('network')) pushUnique(clean('network'));
    if (clean('color')) pushUnique(clean('color'));
  } else if (templateId === 'headphones') {
    if (clean('headphone_style')) pushUnique(clean('headphone_style'));
    if (clean('anc')) pushUnique(clean('anc'));
    if (clean('connectivity')) pushUnique(clean('connectivity'));
    if (clean('battery_life')) pushUnique(clean('battery_life'));
    if (clean('color')) pushUnique(clean('color'));
  } else if (templateId === 'earbuds') {
    if (clean('anc')) pushUnique(clean('anc'));
    if (clean('battery_life')) pushUnique(clean('battery_life'));
    if (clean('charging_case')) pushUnique(clean('charging_case'));
    if (clean('water_resistance')) pushUnique(clean('water_resistance'));
    if (clean('color')) pushUnique(clean('color'));
  } else if (templateId === 'speaker') {
    if (clean('output_power')) pushUnique(clean('output_power'));
    if (clean('connectivity')) pushUnique(clean('connectivity'));
    if (clean('battery_life')) pushUnique(clean('battery_life'));
    if (clean('water_resistance')) pushUnique(clean('water_resistance'));
  } else {
    const tpl = getSpecTemplateById(templateId);
    for (const field of tpl.fields.slice(0, 4)) {
      if (field.key === 'model_series' || field.key === 'condition') continue;
      const v = clean(field.key);
      if (v) pushUnique(v);
    }
  }

  return parts.join(' · ');
}
