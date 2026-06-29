export interface UzbekistanRegion {
  name: string;
  districts: string[];
}

export const UZBEKISTAN_REGIONS: UzbekistanRegion[] = [
  {
    name: "Toshkent shahri",
    districts: [
      "Yunusobod tumani",
      "Chilonzor tumani",
      "Mirzo Ulug'bek tumani",
      "Yakkasaroy tumani",
      "Sergeli tumani",
      "Uchtepa tumani",
      "Olmazor tumani",
      "Shayxontohur tumani",
      "Mirobod tumani",
      "Yashnobod tumani",
      "Bektemir tumani"
    ]
  },
  {
    name: "Toshkent viloyati",
    districts: ["Chirchiq", "Angren", "Olmaliq", "Qibray tumani", "Zangiota tumani", "Bekobod", "G'azalkent"]
  },
  {
    name: "Samarqand viloyati",
    districts: ["Samarqand shahri", "Pastdarg'om tumani", "Urgut tumani", "Oqdaryo tumani", "Bulung'ur tumani", "Ishtixon tumani"]
  },
  {
    name: "Farg'ona viloyati",
    districts: ["Farg'ona shahri", "Qo'qon shahri", "Marg'ilon shahri", "Oltiariq tumani", "Rishton tumani", "Bag'dod tumani"]
  },
  {
    name: "Andijon viloyati",
    districts: ["Andijon shahri", "Asaka tumani", "Shahrixon tumani", "Xonobod shahri", "Buloqboshi tumani"]
  },
  {
    name: "Namangan viloyati",
    districts: ["Namangan shahri", "Chust tumani", "Pop tumani", "Uchqo'rg'on tumani", "Uychi tumani"]
  },
  {
    name: "Buxoro viloyati",
    districts: ["Buxoro shahri", "G'ijduvon tumani", "Qorako'l tumani", "Kogon shahri", "Vobkent tumani"]
  },
  {
    name: "Xorazm viloyati",
    districts: ["Urganch shahri", "Xiva shahri", "Gurlan tumani", "Shovot tumani", "Hazorasp tumani"]
  },
  {
    name: "Qashqadaryo viloyati",
    districts: ["Qarshi shahri", "Shahrisabz shahri", "Kitob tumani", "Koson tumani", "Yakkabog' tumani"]
  },
  {
    name: "Surxondaryo viloyati",
    districts: ["Termiz shahri", "Denov tumani", "Sherobod tumani", "Boysun tumani", "Jarqo'rg'on tumani"]
  },
  {
    name: "Jizzax viloyati",
    districts: ["Jizzax shahri", "Zamin tumani", "G'allaorol tumani", "Do'stlik tumani"]
  },
  {
    name: "Sirdaryo viloyati",
    districts: ["Guliston shahri", "Shirin shahri", "Yangiyer shahri", "Sardoba tumani"]
  },
  {
    name: "Navoiy viloyati",
    districts: ["Navoiy shahri", "Zarafshon shahri", "Uchquduq shahri", "Karmana tumani"]
  },
  {
    name: "Qoraqalpog'iston Respublikasi",
    districts: ["Nukus shahri", "Qo'ng'irot tumani", "To'rtko'l tumani", "Beruniy tumani", "Mo'ynoq tumani"]
  }
];

export const MASTER_CATEGORIES = [
  "Elektrik",
  "Santexnik",
  "Payvandchi",
  "Quruvchi",
  "Konditsioner ustasi",
  "Kompyuter ustasi",
  "Usta",
  "Mebel ustasi",
  "Usta xizmatlari"
];

export const SEED_MASTERS = [
  {
    user: {
      id: "master_seed_1",
      firstName: "Rustam",
      lastName: "Karimov",
      phone: "+998 90 123 45 67",
      role: "master" as const,
      status: "active" as const,
      createdAt: "2026-01-10T12:00:00Z"
    },
    master: {
      userId: "master_seed_1",
      category: "Elektrik",
      experience: 12,
      region: "Toshkent shahri",
      district: "Yunusobod tumani",
      bio: "Barcha turdagi yuqori va past kuchlanishli elektr xizmatlari. Avtomatlar, rozetkalar, lyustralarni sifatli o'rnatish.",
      about: "Sizning xavfsizligingiz mening ustuvor vazifam. 12 yillik tajribaga ega usta. Har qanday murakkablikdagi elektr montaj ishlari kafolati bilan amalga oshiriladi. Yevro-remont standartlari bo'yicha kabellar tortish va sxema tuzish.",
      rating: 4.9,
      status: "active" as const,
      jobsCount: 148,
      portfolio: [
        "https://images.unsplash.com/photo-1621905252507-b354bc25edac?auto=format&fit=crop&q=80&w=400",
        "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400"
      ]
    }
  },
  {
    user: {
      id: "master_seed_2",
      firstName: "Jasur",
      lastName: "Turdiyev",
      phone: "+998 93 321 00 11",
      role: "master" as const,
      status: "active" as const,
      createdAt: "2026-02-15T09:30:00Z"
    },
    master: {
      userId: "master_seed_2",
      category: "Santexnik",
      experience: 8,
      region: "Toshkent shahri",
      district: "Chilonzor tumani",
      bio: "Sifatli santexnik xizmatlari. Smesitellar, radiatorlar va quvurlar almashtirish.",
      about: "8 yil davomida Toshkent shahrida santexnika ishlarini bajarib kelaman. Mukammal germetiklik va sifat kafolati. Uy-joy va ofislar uchun dush kabinalari o'rnatish, isitish tizimini noldan yig'ish.",
      rating: 4.8,
      status: "active" as const,
      jobsCount: 95,
      portfolio: [
        "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&q=80&w=400"
      ]
    }
  },
  {
    user: {
      id: "master_seed_3",
      firstName: "Anvar",
      lastName: "Soliyev",
      phone: "+998 94 444 55 66",
      role: "master" as const,
      status: "active" as const,
      createdAt: "2026-03-01T15:10:00Z"
    },
    master: {
      userId: "master_seed_3",
      category: "Mebel ustasi",
      experience: 15,
      region: "Samarqand viloyati",
      district: "Samarqand shahri",
      bio: "Oshxona va mehmonxona mebellarini yasash, yig'ish va ta'mirlash xizmati.",
      about: "Buyurtma asosida premium sifatdagi mebellarni chizamiz va yig'amiz. Faqat eng sifatli Turkiya va Rossiya LDSP materiallaridan foydalanamiz. Siz xohlagan dizayndagi zamonaviy oshxona garniturlari va shkaflar.",
      rating: 5.0,
      status: "active" as const,
      jobsCount: 210,
      portfolio: [
        "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&q=80&w=400",
        "https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&q=80&w=400"
      ]
    }
  },
  {
    user: {
      id: "master_seed_4",
      firstName: "Dilshod",
      lastName: "Zokirov",
      phone: "+998 91 555 77 88",
      role: "master" as const,
      status: "active" as const,
      createdAt: "2026-03-12T11:45:00Z"
    },
    master: {
      userId: "master_seed_4",
      category: "Konditsioner ustasi",
      experience: 6,
      region: "Toshkent shahri",
      district: "Mirzo Ulug'bek tumani",
      bio: "Konditsionerlarni o'rnatish, tozalash va freon bilan to'ldirish xizmati.",
      about: "Konditsionerlarni yuvish va profilaktika qilish. Sovutmayotgan bo'lsa, sababini aniqlab tuzatish. Toshkent shahrida istalgan joyga tezkor yetib boramiz va muammoni joyida hal qilamiz.",
      rating: 4.7,
      status: "active" as const,
      jobsCount: 78,
      portfolio: []
    }
  },
  {
    user: {
      id: "master_seed_5",
      firstName: "Bahodir",
      lastName: "Yunusov",
      phone: "+998 90 999 88 77",
      role: "master" as const,
      status: "active" as const,
      createdAt: "2026-04-02T13:20:00Z"
    },
    master: {
      userId: "master_seed_5",
      category: "Quruvchi",
      experience: 10,
      region: "Farg'ona viloyati",
      districts: ["Farg'ona shahri"],
      regionFullName: "Farg'ona viloyati",
      district: "Farg'ona shahri",
      bio: "Gipsokarton, kafel tushirish, devorlarni tekislash (remont usta).",
      about: "Zamonaviy dizayndagi uylarni pardozlash (otdelka). Shpatlyovka, kraska, oboy, travertin va kafel quyish ishlari tez va mukammal tarzda. Katta jamoamiz bor, katta ob'ektlarni ham qabul qilamiz.",
      rating: 4.9,
      status: "active" as const,
      jobsCount: 165,
      portfolio: [
        "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&q=80&w=400",
        "https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&q=80&w=400"
      ]
    }
  }
];
