// Category -> group -> filter tree shared by the sidebar and the category pages.
// A group id must also appear as a tag on a deal (for example "women") for that deal to match.
export type Filter = { label: string; sub?: string; kind?: string };
export type Group = { id: string; label: string; filters: Filter[] };
export type Category = { id: string; name: string; icon: string; blurb: string; groups: Group[]; kinds?: Filter[] };

export const KIND_FILTERS: Filter[] = [
  { label: 'Discounts', kind: 'discount' },
  { label: 'Free trials', kind: 'trial' },
  { label: 'Freebies', kind: 'free' },
  { label: 'Promo codes', kind: 'promo' },
  { label: 'Credits & bonus', kind: 'credits' },
];

// Free trials, free plans and credits only make sense for software, so other categories get codes and vouchers.
export const SHOPPING_KINDS: Filter[] = [
  { label: 'Promo codes', kind: 'promo' },
  { label: 'Vouchers', kind: 'voucher' },
];

export const ALL_KIND_LABELS: Record<string, string> = {
  discount: 'Discounts',
  trial: 'Free trials',
  free: 'Freebies',
  promo: 'Promo codes',
  voucher: 'Vouchers',
  credits: 'Credits & bonus',
};

const group = (id: string, label: string, allLabel: string, filters: Filter[]): Group => ({
  id,
  label,
  filters: [{ label: allLabel }, ...filters],
});

const aiGroup = (id: string, label: string): Group => group(id, label, `All ${label} tools`, KIND_FILTERS);

const withShoppingKinds = (category: Category): Category => ({ ...category, kinds: SHOPPING_KINDS });

const baseCategories: Category[] = [
  {
    id: 'clothing-fashion',
    name: 'Fashion & Clothing',
    icon: 'apparel',
    blurb: 'Menswear, womenswear and footwear. Pick a group, then narrow down to trousers, co-ord sets, unstitched and more.',
    groups: [
      group('men', "Men's", "All men's clothing", [
        { label: 'Stitched (shalwar kameez)', sub: 'stitched' },
        { label: 'Unstitched', sub: 'unstitched' },
        { label: 'Shirts & T-shirts', sub: 'shirts' },
        { label: 'Trousers & jeans', sub: 'trousers' },
        { label: 'Co-ord sets', sub: 'coord' },
        { label: 'Kurta & waistcoats', sub: 'kurta' },
        { label: 'Winter wear', sub: 'winter' },
        { label: 'Activewear', sub: 'activewear' },
        { label: 'Accessories', sub: 'accessories' },
      ]),
      group('women', "Women's", "All women's clothing", [
        { label: 'Unstitched', sub: 'unstitched' },
        { label: 'Pret / Ready to wear', sub: 'pret' },
        { label: 'Co-ord sets', sub: 'coord' },
        { label: 'Trousers & bottoms', sub: 'trousers' },
        { label: 'Western wear', sub: 'western' },
        { label: 'Bridal & formal', sub: 'formal' },
        { label: 'Winter wear', sub: 'winter' },
        { label: 'Activewear', sub: 'activewear' },
        { label: 'Bags', sub: 'bags' },
        { label: 'Jewellery & accessories', sub: 'accessories' },
      ]),
    ],
  },
  {
    id: 'footwear',
    name: 'Footwear',
    icon: 'shoe',
    blurb: "Men's, women's, and athletic footwear brands. Find seasonal shoe sales, sneakers, formals, and sandals.",
    groups: [
      group('mens-footwear', "Men's Footwear", "All men's footwear", [
        { label: 'Sneakers', sub: 'sneakers' },
        { label: 'Formal & loafers', sub: 'formal' },
        { label: 'Sandals & Peshawari', sub: 'sandals' },
        { label: 'Boots & winter', sub: 'boots' },
      ]),
      group('womens-footwear', "Women's Footwear", "All women's footwear", [
        { label: 'Heels & formals', sub: 'heels' },
        { label: 'Flats & khussas', sub: 'flats' },
        { label: 'Sneakers & casual', sub: 'sneakers' },
        { label: 'Boots & winter', sub: 'boots' },
      ]),
      group('sports-athletic', 'Sports & Athletic', 'All sports footwear', [
        { label: 'Running shoes', sub: 'running' },
        { label: 'Training & gym', sub: 'training' },
        { label: 'Slippers & slides', sub: 'slides' },
      ]),
    ],
  },
  {
    id: 'kids-baby',
    name: 'Kids & Baby',
    icon: 'kids',
    blurb: 'Dedicated kids fashion, baby and newborn care, toys, school wear, and children footwear brands.',
    groups: [
      group('kids-clothing', 'Kids Clothing', 'All kids clothing', [
        { label: 'Boys', sub: 'boys' },
        { label: 'Girls', sub: 'girls' },
        { label: 'Winter wear', sub: 'winter' },
        { label: 'Eastern & festive', sub: 'eastern' },
      ]),
      group('baby-newborn', 'Baby & Newborn', 'All baby & newborn', [
        { label: 'Newborn essentials', sub: 'newborn' },
        { label: 'Baby clothes', sub: 'baby' },
        { label: 'Baby care & gear', sub: 'baby-care' },
        { label: 'Toys & games', sub: 'toys' },
      ]),
      group('kids-shoes-school', 'Shoes, School & Accessories', 'All shoes & school', [
        { label: 'Kids footwear', sub: 'footwear' },
        { label: 'School wear & bags', sub: 'school' },
        { label: 'Accessories', sub: 'accessories' },
      ]),
    ],
  },
  {
    id: 'ai-tools',
    name: 'AI Tools',
    icon: 'ai',
    blurb: 'Discounts, free trials, credits and promo codes for AI tools, by type of tool.',
    groups: [
      aiGroup('video', 'AI Video'),
      aiGroup('image', 'AI Image'),
      aiGroup('voice', 'AI Voice & Audio'),
      aiGroup('3d', 'AI 3D'),
      aiGroup('writing', 'AI Writing'),
      aiGroup('coding', 'AI Coding'),
      aiGroup('website-builder', 'AI Website Builders'),
      aiGroup('productivity', 'AI Productivity'),
    ],
  },
  {
    id: 'tech-electronics',
    name: 'Tech & Electronics',
    icon: 'tech',
    blurb: 'Phones, computers, appliances, audio and finance tools.',
    groups: [
      group('mobiles', 'Mobiles & Tablets', 'All mobiles & tablets', [
        { label: 'Smartphones', sub: 'smartphones' },
        { label: 'Tablets', sub: 'tablets' },
        { label: 'Accessories', sub: 'accessories' },
      ]),
      group('computers', 'Computers', 'All computers', [
        { label: 'Laptops', sub: 'laptops' },
        { label: 'Desktops', sub: 'desktops' },
        { label: 'Peripherals', sub: 'peripherals' },
      ]),
      group('appliances', 'Home Appliances', 'All home appliances', [
        { label: 'Kitchen', sub: 'kitchen' },
        { label: 'Cooling & heating', sub: 'climate' },
      ]),
      group('audio', 'Audio & Wearables', 'All audio & wearables', [
        { label: 'Headphones', sub: 'headphones' },
        { label: 'Smartwatches', sub: 'smartwatches' },
      ]),
      group('finance', 'Finance Tools', 'All finance tools', [
        { label: 'Charting', sub: 'charting' },
        { label: 'Stocks & trading', sub: 'stocks' },
      ]),
    ],
  },
  {
    id: 'beauty-wellness',
    name: 'Beauty & Wellness',
    icon: 'beauty',
    blurb: 'Skincare, makeup, fragrance, grooming and wellness.',
    groups: [
      group('women', "Women's", "All women's beauty", [
        { label: 'Skincare', sub: 'skincare' },
        { label: 'Makeup', sub: 'makeup' },
        { label: 'Fragrance', sub: 'fragrance' },
        { label: 'Hair care', sub: 'hair' },
      ]),
      group('men', "Men's grooming", "All men's grooming", [
        { label: 'Skincare', sub: 'skincare' },
        { label: 'Fragrance', sub: 'fragrance' },
        { label: 'Hair & beard', sub: 'hair' },
      ]),
      group('wellness', 'Health & Wellness', 'All health & wellness', [
        { label: 'Supplements', sub: 'supplements' },
        { label: 'Fitness', sub: 'fitness' },
      ]),
    ],
  },
  {
    id: 'personal-care',
    name: 'Personal Care',
    icon: 'beauty',
    blurb: 'Personal care essentials, vitamin C serums, sunscreens, glutathione tablets, collagen powders, protein supplements, and daily wellness brands.',
    groups: [
      group('serums', 'Serums & Actives', 'All serums & actives', [
        { label: 'Vitamin C serum', sub: 'vitamin-c' },
        { label: 'Niacinamide & acids', sub: 'actives' },
      ]),
      group('sunscreen', 'Sunscreen & SPF', 'All sunscreens', [
        { label: 'Oily skin SPF', sub: 'oily-skin' },
        { label: 'Daily SPF', sub: 'spf' },
      ]),
      group('supplements', 'Glutathione & Collagen', 'All supplements', [
        { label: 'Glutathione tablets', sub: 'glutathione' },
        { label: 'Collagen powder', sub: 'collagen' },
        { label: 'Protein powder', sub: 'protein' },
      ]),
      group('personal-care', 'Personal Care', 'All personal care', []),
    ],
  },
  {
    id: 'food-dining',
    name: 'Food & Dining',
    icon: 'food',
    blurb: 'Restaurants, fast food, cafes and food delivery.',
    groups: [
      group('restaurants', 'Restaurants', 'All restaurants', [
        { label: 'Fine dining', sub: 'fine-dining' },
        { label: 'Casual dining', sub: 'casual' },
      ]),
      group('fast-food', 'Fast Food', 'All fast food', [
        { label: 'Burgers', sub: 'burgers' },
        { label: 'Pizza', sub: 'pizza' },
        { label: 'Chicken', sub: 'chicken' },
      ]),
      group('cafes', 'Cafes & Bakery', 'All cafes & bakery', []),
      group('delivery', 'Food Delivery', 'All food delivery', []),
    ],
  },
  {
    id: 'travel-lifestyle',
    name: 'Travel & Hotels',
    icon: 'travel',
    blurb: 'Hotels, flights, tours and car rentals.',
    groups: [
      group('hotels', 'Hotels & Stays', 'All hotels & stays', []),
      group('flights', 'Flights', 'All flights', []),
      group('experiences', 'Tours & Experiences', 'All tours & experiences', []),
      group('car-rental', 'Car Rentals', 'All car rentals', []),
    ],
  },
  {
    id: 'pets',
    name: 'Pets',
    icon: 'paw',
    blurb: 'Food, clothing and accessories for dogs, cats and other pets.',
    groups: [
      group('pet-food', 'Pet food', 'All pet food', []),
      group('pet-clothing', 'Pet clothing', 'All pet clothing', []),
      group('pet-accessories', 'Pet accessories', 'All pet accessories', []),
    ],
  },
  {
    id: 'groceries-essentials',
    name: 'Groceries',
    icon: 'grocery',
    blurb: 'Supermarkets, household essentials and fresh produce.',
    groups: [
      group('supermarkets', 'Supermarkets', 'All supermarkets', []),
      group('household', 'Household Essentials', 'All household essentials', []),
      group('fresh', 'Fresh & Organic', 'All fresh & organic', []),
    ],
  },
  {
    id: 'health-labs',
    name: 'Health',
    icon: 'health',
    blurb: 'Diagnostic laboratories, hospitals, clinics, and pharmacies with verified bank card discounts and member savings.',
    groups: [
      group('labs', 'Diagnostic Labs & Tests', 'All diagnostic labs', [
        { label: 'Blood tests', sub: 'blood-tests' },
        { label: 'Radiology & MRI', sub: 'radiology' },
      ]),
      group('hospitals', 'Hospitals & Clinics', 'All hospitals & clinics', []),
      group('pharmacies', 'Pharmacies & Medicine', 'All pharmacies', []),
    ],
  },
];

export const categories: Category[] = baseCategories.map((category) =>
  category.id === 'ai-tools' ? category : withShoppingKinds(category)
);

export const categoryById = new Map(categories.map((category) => [category.id, category]));
