export function optimizeImgUrl(url, width = 380, quality = 74) {
  if (!url || typeof url !== 'string') return url;
  if (!url.includes('images.unsplash.com')) return url;
  try {
    const u = new URL(url);
    u.searchParams.set('auto', 'format');
    u.searchParams.set('fit', 'crop');
    u.searchParams.set('w', String(width));
    u.searchParams.set('q', String(quality));
    return u.toString();
  } catch {
    return url;
  }
}

export const CATEGORIES = [
  { name: 'Электроника', name_uz: 'Elektronika', name_en: 'Electronics', img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=480&q=76', subcats: ['Смартфоны', 'Ноутбуки', 'Планшеты', 'Аудио', 'Телевизоры', 'Дроны', 'Камеры'] },
  { name: 'Одежда', name_uz: 'Kiyim-kechak', name_en: 'Fashion', img: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=360&q=74', subcats: ['Мужская одежда', 'Женская одежда', 'Обувь', 'Детская одежда'] },
  { name: 'Красота', name_uz: "Go'zallik", name_en: 'Beauty', img: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=360&q=74', subcats: ['Уход за кожей', 'Парфюмерия'] },
  { name: 'Дом', name_uz: 'Uy uchun', name_en: 'Home', img: 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=360&q=74', subcats: ['Мебель', 'Техника для дома', 'Текстиль', 'Кухонная утварь'] },
  { name: 'Спорт', name_uz: 'Sport', name_en: 'Sport', img: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=360&q=74', subcats: ['Кардио', 'Силовой'] },
];

export const CITIES_PVZ = {
  'Ташкент': ['Ташкент — Юнусабад (ул. А. Темура, 108)', 'Ташкент — Чиланзар (ТЦ Интегро)', 'Ташкент — Мирабад (ул. Ойбек, 24)'],
  'Самарканд': ['Самарканд — Центр (ул. Мирзо Улугбека, 15)', 'Самарканд — Сиаб (ул. Рудаки, 42)'],
  'Бухара': ['Бухара — Центр (ул. И. Каримова, 8)', 'Бухара — 5-й мкр. (ТЦ Бухара)'],
  'Наманган': ['Наманган — Центр (ул. А. Навои, 31)'],
  'Фергана': ['Фергана — Центр (ул. Мустакиллик, 19)'],
  'Андижан': ['Андижан — Центр (пр. Бабура, 44)'],
  'Ургенч': ['Ургенч — Центр (ул. Ал-Хорезми, 12)'],
};

export const ORDER_STATUS_META = {
  processing: { label: 'В обработке', color: 'warning' },
  shipping: { label: 'В пути', color: 'info' },
  delivered: { label: 'Доставлен', color: 'success' },
  cancelled: { label: 'Отменён', color: 'error' },
};

export const PAYMENT_METHOD_LABELS = {
  card: 'Uzcard / Humo',
  cash: 'Наличными',
  installment: 'Рассрочка',
};

export const I18N = {
  RU: {
    searchPlaceholder: 'Искать товары и категории',
    loginBtn: 'Войти',
    home: 'Главная',
    catalog: 'Каталог',
    search: 'Поиск',
    cart: 'Корзина',
    wishlist: 'Избранное',
    profile: 'Профиль',
    compare: 'Сравнение',
    sellerDash: 'Кабинет продавца',
    adminPanel: 'Админ-панель',
    logout: 'Выйти',
    deliveryFree: 'Бесплатная доставка в ПВЗ за 1 день',
    addToCart: 'В корзину',
    inCart: 'В корзине',
    outOfStock: 'Нет в наличии',
    pcs: 'шт.',
    fromPerMo: 'от',
    perMo: '/ мес',
    reviewsWord: 'отзывов',
    catsTitle: 'Популярные категории',
    dealTitle: 'Товар дня',
    dealEnds: 'До конца акции',
    seeAll: 'Смотреть все →',
    popularTitle: 'Популярные предложения',
    allProducts: 'Все товары',
    checkout: 'Оформить заказ',
    emptyCart: 'Корзина пуста',
    goCatalog: 'Перейти в каталог',
    recentTitle: 'Вы недавно смотрели',
    promoTitle: 'Подборка недели: скидки до -20%',
    promoSub: 'Бытовая техника, наушники и текстиль в наличии на складе в Ташкенте с доставкой в ПВЗ.',
    promoBtn: 'Смотреть подборку',
    back: 'Назад',
  },
  UZ: {
    searchPlaceholder: 'Mahsulot va toifalarni izlash',
    loginBtn: 'Kirish',
    home: 'Bosh sahifa',
    catalog: 'Katalog',
    search: 'Qidiruv',
    cart: 'Savat',
    wishlist: 'Saralangan',
    profile: 'Profil',
    compare: 'Taqqoslash',
    sellerDash: 'Sotuvchi kabineti',
    adminPanel: 'Admin panel',
    logout: 'Chiqish',
    deliveryFree: 'Topshirish punktiga 1 kunda bepul yetkazish',
    addToCart: 'Savatga',
    inCart: 'Savatda',
    outOfStock: 'Sotuvda yo‘q',
    pcs: 'dona',
    fromPerMo: '',
    perMo: '/ oyiga',
    reviewsWord: 'sharh',
    catsTitle: 'Ommabop toifalar',
    dealTitle: 'Kun mahsuloti',
    dealEnds: 'Aksiya tugashigacha',
    seeAll: 'Barchasini ko‘rish →',
    popularTitle: 'Ommabop takliflar',
    allProducts: 'Barcha mahsulotlar',
    checkout: 'Buyurtma berish',
    emptyCart: "Savat bo'sh",
    goCatalog: "Katalogga o'tish",
    recentTitle: "Yaqinda ko'rilganlar",
    promoTitle: 'Hafta tanlovi: -20% gacha chegirma',
    promoSub: 'Maishiy texnika, quloqchinlar va uy to‘qimachiligi Toshkent omboridan 1 kunda yetkaziladi.',
    promoBtn: "Tanlovni ko'rish",
    back: 'Orqaga',
  },
  EN: {
    searchPlaceholder: 'Search products & categories',
    loginBtn: 'Sign in',
    home: 'Home',
    catalog: 'Catalog',
    search: 'Search',
    cart: 'Cart',
    wishlist: 'Saved',
    profile: 'Profile',
    compare: 'Compare',
    sellerDash: 'Seller Studio',
    adminPanel: 'Admin Panel',
    logout: 'Sign out',
    deliveryFree: 'Free next-day pickup delivery',
    addToCart: 'Add to cart',
    inCart: 'In cart',
    outOfStock: 'Out of stock',
    pcs: 'pcs',
    fromPerMo: 'from',
    perMo: '/ mo',
    reviewsWord: 'reviews',
    catsTitle: 'Popular categories',
    dealTitle: 'Deal of the day',
    dealEnds: 'Ends in',
    seeAll: 'View all →',
    popularTitle: 'Popular picks',
    allProducts: 'All products',
    checkout: 'Checkout',
    emptyCart: 'Your cart is empty',
    goCatalog: 'Browse catalog',
    recentTitle: 'Recently viewed',
    promoTitle: 'Weekly picks: up to -20% off',
    promoSub: 'Home appliances, headphones and textiles in stock in Tashkent with next-day pickup delivery.',
    promoBtn: 'Explore deals',
    back: 'Back',
  },
};

export function catLabel(name, lang) {
  const c = CATEGORIES.find((x) => x.name === name);
  if (!c) return name;
  if (lang === 'UZ') return c.name_uz || name;
  if (lang === 'EN') return c.name_en || name;
  return name;
}

export function fmtPrice(n) {
  return `${Number(n || 0).toLocaleString('ru-RU')} сум`;
}

export function fmtDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}
