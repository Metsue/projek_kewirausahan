import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";
import { api, CurrentUser } from "./api";
import CoverArtwork from "./CoverArtwork";
import MaterialReader, { LessonPage, type LearningSection } from "./MaterialReader";

type Page =
  | "home"
  | "about"
  | "guide"
  | "login"
  | "register"
  | "unauthorized"
  | "catalog"
  | "public-detail"
  | "user-dashboard"
  | "library"
  | "favorites"
  | "transactions"
  | "premium"
  | "checkout"
  | "review"
  | "user-profile"
  | "admin-dashboard"
  | "curation"
  | "curation-detail"
  | "catalog-management"
  | "creators"
  | "admin-history"
  | "users"
  | "admin-profile"
  | "dashboard"
  | "products"
  | "add"
  | "preview"
  | "detail"
  | "revision"
  | "history"
  | "sales"
  | "profile";

type Role = "creator" | "user" | "admin" | null;
type LoginRole = Exclude<Role, null>;
type Status =
  | "Draft"
  | "Menunggu Kurasi"
  | "Sedang Diperiksa"
  | "Memerlukan Revisi"
  | "Disetujui"
  | "Ditolak";
type MediaType = "Modul" | "LKPD Interaktif" | "Slide Presentasi" | "Kuis" | "Poster Edukasi" | "Lainnya";
type AccessType = "Gratis" | "Pay-per-download";

type Product = {
  id: number;
  title: string;
  description: string;
  level: "SMP" | "SMA" | "SMK";
  subject: string;
  topic: string;
  type: MediaType;
  format: string;
  access: AccessType;
  price: number;
  status: Status;
  submitted: string;
  published: boolean;
  palette: string;
  pages: number;
  mainFile: string;
  mainSize: string;
  mainPath?: string;
  previewFile: string;
  previewSize: string;
  previewPath?: string;
  editable: boolean;
  objective: string;
  usage: string;
  curriculum: string;
  tpack: string;
  license: string;
  adminNote?: string;
  creatorName?: string;
  creatorId?: number;
  fileTitle?: string;
  learningContent?: LearningSection[];
  sampleOnly?: boolean;
  totalSections?: number;
  hasFilePreview?: boolean;
  previewPageCount?: number;
};

function productFileFormat(product: Product): string {
  const filename = product.mainFile || product.mainPath || "";
  const extension = filename.match(/\.([a-z0-9]+)$/i)?.[1];
  const format = extension ? extension.toUpperCase() : product.format;
  if (format === "HTML" && ["Slide Presentasi Ekosistem", "Kuis Matematika Kelas VII"].includes(product.title)) {
    return "PPTX";
  }
  return format;
}

type FormData = {
  id?: number;
  title: string;
  description: string;
  level: "SMP" | "SMA" | "SMK" | "";
  subject: string;
  topic: string;
  type: MediaType | "";
  format: string;
  objective: string;
  usage: string;
  curriculum: string;
  tpack: string;
  mainFile: string;
  mainSize: string;
  mainPath?: string;
  previewFile: string;
  previewSize: string;
  previewPath?: string;
  editable: boolean;
  access: AccessType;
  price: number;
  license: string;
  ownership: boolean;
  attribution: boolean;
  copyright: boolean;
  terms: boolean;
};

type HistoryEntry = {
  id: string;
  productId: number;
  product: string;
  submitted: string;
  reviewed: string;
  decision: "Disetujui" | "Memerlukan Revisi" | "Ditolak";
  note: string;
  reviewer: string;
};

type Sale = {
  id: string;
  productId: number;
  product: string;
  date: string;
  dateGroup: "Mei 2025" | "April 2025";
  price: number;
  status: "Selesai" | "Diproses" | "Dibatalkan";
};

type Transaction = {
  id: string;
  productId?: number;
  item: string;
  date: string;
  amount: number;
  status: "Berhasil" | "Menunggu" | "Gagal";
  kind: "Produk" | "Premium";
};

type PremiumSubscription = {
  plan: "Bulanan" | "Tahunan";
  price: number;
  limit: number;
  startedAt: string;
  expiresAt: string;
  month: string;
  productIds: number[];
  claimedProductIds: number[];
};

type Review = {
  id: number;
  productId: number;
  author: string;
  rating: number;
  text: string;
  date: string;
};

const emptyForm: FormData = {
  title: "",
  description: "",
  level: "",
  subject: "",
  topic: "",
  type: "",
  format: "PPTX",
  objective: "",
  usage: "",
  curriculum: "",
  tpack: "",
  mainFile: "",
  mainSize: "",
  mainPath: "",
  previewFile: "",
  previewSize: "",
  previewPath: "",
  editable: false,
  access: "Pay-per-download",
  price: 25000,
  license: "",
  ownership: false,
  attribution: false,
  copyright: false,
  terms: false,
};

const initialProducts: Product[] = [
  {
    id: 1,
    title: "LKPD Interaktif Sistem Pencernaan",
    description:
      "LKPD berbasis eksplorasi yang membantu peserta didik memahami organ dan proses sistem pencernaan melalui aktivitas visual dan reflektif.",
    level: "SMP",
    subject: "IPA",
    topic: "Sistem Pencernaan",
    type: "LKPD Interaktif",
    format: "DOCX, PDF",
    access: "Pay-per-download",
    price: 35000,
    status: "Disetujui",
    submitted: "10 Mei 2025",
    published: true,
    palette: "mint",
    pages: 24,
    mainFile: "lkpd-sistem-pencernaan.docx",
    mainSize: "8,4 MB",
    previewFile: "preview-sistem-pencernaan.pdf",
    previewSize: "2,1 MB",
    editable: true,
    objective:
      "Peserta didik mampu mengidentifikasi organ dan menjelaskan proses pencernaan manusia.",
    usage: "Digunakan untuk kegiatan observasi visual, diskusi kelompok, dan refleksi mandiri.",
    curriculum: "Selaras dengan Capaian Pembelajaran IPA Fase D Kurikulum Merdeka.",
    tpack: "Menggabungkan konten sistem organ, aktivitas inkuiri, dan media visual editable.",
    license:
      "Lisensi personal untuk penggunaan pembelajaran. Boleh diedit, tidak boleh dijual ulang.",
  },
  {
    id: 2,
    title: "Slide Presentasi Ekosistem",
    description:
      "Presentasi visual mengenai komponen ekosistem, rantai makanan, dan interaksi makhluk hidup.",
    level: "SMP",
    subject: "IPA",
    topic: "Ekosistem",
    type: "Slide Presentasi",
    format: "PPTX",
    access: "Pay-per-download",
    price: 30000,
    status: "Menunggu Kurasi",
    submitted: "19 Mei 2025",
    published: false,
    palette: "forest",
    pages: 42,
    mainFile: "slide-ekosistem.pptx",
    mainSize: "14,2 MB",
    previewFile: "preview-ekosistem.pdf",
    previewSize: "3,4 MB",
    editable: true,
    objective: "Peserta didik memahami hubungan antar komponen dalam ekosistem.",
    usage: "Materi presentasi untuk penjelasan konsep dan diskusi kelas.",
    curriculum: "Kurikulum Merdeka IPA Fase D.",
    tpack: "Visualisasi interaktif mendukung pembelajaran kontekstual.",
    license: "Lisensi personal EduKit Banua dengan atribusi kreator.",
  },
  {
    id: 3,
    title: "Kuis Matematika Kelas VII",
    description:
      "Kuis interaktif untuk mengukur pemahaman awal tentang bentuk aljabar dan operasi sederhana.",
    level: "SMP",
    subject: "Matematika",
    topic: "Aljabar",
    type: "Kuis",
    format: "PPTX, PDF",
    access: "Pay-per-download",
    price: 25000,
    status: "Memerlukan Revisi",
    submitted: "17 Mei 2025",
    published: false,
    palette: "gold",
    pages: 30,
    mainFile: "kuis-aljabar-kelas-vii.pptx",
    mainSize: "6,8 MB",
    previewFile: "preview-kuis-aljabar.pdf",
    previewSize: "1,7 MB",
    editable: true,
    objective: "Mengukur kemampuan peserta didik menyederhanakan bentuk aljabar.",
    usage: "Digunakan sebagai asesmen formatif setelah pembelajaran.",
    curriculum: "Kurikulum Merdeka Matematika Fase D.",
    tpack: "Kuis visual interaktif untuk umpan balik langsung di kelas.",
    license: "Lisensi penggunaan pembelajaran gratis dengan atribusi.",
    adminNote:
      "Tambahkan tujuan pembelajaran yang lebih terukur dan perjelas petunjuk pada soal nomor 8–10. Ganti preview agar mewakili versi file terbaru.",
  },
  {
    id: 4,
    title: "Poster Edukasi Perubahan Iklim",
    description:
      "Seri poster mengenai penyebab, dampak, dan tindakan sederhana menghadapi perubahan iklim.",
    level: "SMA",
    subject: "Geografi",
    topic: "Perubahan Iklim",
    type: "Poster Edukasi",
    format: "PDF, PNG",
    access: "Gratis",
    price: 0,
    status: "Disetujui",
    submitted: "2 Mei 2025",
    published: true,
    palette: "blue",
    pages: 12,
    mainFile: "poster-perubahan-iklim.zip",
    mainSize: "22,5 MB",
    previewFile: "preview-poster-iklim.pdf",
    previewSize: "4,2 MB",
    editable: true,
    objective: "Peserta didik mengenali penyebab dan dampak perubahan iklim.",
    usage: "Media penguatan konsep dan kampanye lingkungan sekolah.",
    curriculum: "Geografi Fase E Kurikulum Merdeka.",
    tpack: "Visual ringkas untuk pembelajaran dan komunikasi publik.",
    license: "Lisensi personal penggunaan pendidikan.",
  },
  {
    id: 5,
    title: "LKPD Struktur Jaringan Tumbuhan",
    description:
      "LKPD observasi jaringan tumbuhan dengan tabel pengamatan dan pertanyaan refleksi.",
    level: "SMA",
    subject: "Biologi",
    topic: "Jaringan Tumbuhan",
    type: "LKPD Interaktif",
    format: "DOCX, PDF",
    access: "Pay-per-download",
    price: 40000,
    status: "Draft",
    submitted: "Belum diajukan",
    published: false,
    palette: "sage",
    pages: 36,
    mainFile: "lkpd-jaringan-tumbuhan.docx",
    mainSize: "9,1 MB",
    previewFile: "",
    previewSize: "",
    editable: true,
    objective: "Peserta didik membedakan struktur dan fungsi jaringan tumbuhan.",
    usage: "Panduan praktikum pengamatan preparat tumbuhan.",
    curriculum: "Biologi Fase F.",
    tpack: "Aktivitas observasi didukung dokumen digital editable.",
    license: "",
  },
  {
    id: 6,
    title: "Slide Eksperimen Fotosintesis",
    description: "Presentasi panduan eksperimen sederhana untuk memahami faktor fotosintesis.",
    level: "SMA",
    subject: "Biologi",
    topic: "Fotosintesis",
    type: "Slide Presentasi",
    format: "PPTX",
    access: "Pay-per-download",
    price: 30000,
    status: "Ditolak",
    submitted: "24 Apr 2025",
    published: false,
    palette: "clay",
    pages: 34,
    mainFile: "eksperimen-fotosintesis.pptx",
    mainSize: "11,3 MB",
    previewFile: "preview-fotosintesis.pdf",
    previewSize: "2,6 MB",
    editable: true,
    objective: "Peserta didik melakukan eksperimen faktor fotosintesis.",
    usage: "Panduan eksperimen kelas.",
    curriculum: "Biologi Fase E.",
    tpack: "Presentasi digital mendukung demonstrasi eksperimen.",
    license: "Lisensi penggunaan pendidikan.",
    adminNote:
      "Sumber tiga ilustrasi utama belum dapat diverifikasi. Produk dapat diajukan kembali sebagai pengajuan baru setelah seluruh aset memiliki izin yang jelas.",
  },
];

const initialHistory: HistoryEntry[] = [
  {
    id: "KRS-250512-014",
    productId: 1,
    product: "LKPD Interaktif Sistem Pencernaan",
    submitted: "10 Mei 2025",
    reviewed: "12 Mei 2025",
    decision: "Disetujui",
    note: "Metadata, format editable, kesesuaian kurikulum, dan lisensi telah lengkap.",
    reviewer: "Anisa Putri",
  },
  {
    id: "KRS-250518-017",
    productId: 3,
    product: "Kuis Matematika Kelas VII",
    submitted: "17 Mei 2025",
    reviewed: "18 Mei 2025",
    decision: "Memerlukan Revisi",
    note: "Tambahkan tujuan pembelajaran terukur, perjelas petunjuk soal 8–10, dan perbarui preview.",
    reviewer: "Anisa Putri",
  },
  {
    id: "KRS-250504-009",
    productId: 4,
    product: "Poster Edukasi Perubahan Iklim",
    submitted: "2 Mei 2025",
    reviewed: "4 Mei 2025",
    decision: "Disetujui",
    note: "Visual, atribusi, dan lisensi lengkap. Materi layak diterbitkan.",
    reviewer: "Bima Satrio",
  },
  {
    id: "KRS-250426-006",
    productId: 6,
    product: "Slide Eksperimen Fotosintesis",
    submitted: "24 Apr 2025",
    reviewed: "26 Apr 2025",
    decision: "Ditolak",
    note: "Sumber ilustrasi pihak ketiga belum dapat diverifikasi.",
    reviewer: "Anisa Putri",
  },
];

const initialSales: Sale[] = [
  {
    id: "TRX-250520-1084",
    productId: 1,
    product: "LKPD Interaktif Sistem Pencernaan",
    date: "20 Mei 2025",
    dateGroup: "Mei 2025",
    price: 35000,
    status: "Selesai",
  },
  {
    id: "TRX-250519-1071",
    productId: 11,
    product: "LKPD Persamaan Linear Satu Variabel",
    date: "19 Mei 2025",
    dateGroup: "Mei 2025",
    price: 45000,
    status: "Selesai",
  },
  {
    id: "TRX-250518-1055",
    productId: 1,
    product: "LKPD Interaktif Sistem Pencernaan",
    date: "18 Mei 2025",
    dateGroup: "Mei 2025",
    price: 35000,
    status: "Selesai",
  },
  {
    id: "TRX-250516-1032",
    productId: 1,
    product: "LKPD Interaktif Sistem Pencernaan",
    date: "16 Mei 2025",
    dateGroup: "Mei 2025",
    price: 35000,
    status: "Selesai",
  },
  {
    id: "TRX-250515-1019",
    productId: 11,
    product: "LKPD Persamaan Linear Satu Variabel",
    date: "15 Mei 2025",
    dateGroup: "Mei 2025",
    price: 45000,
    status: "Diproses",
  },
  {
    id: "TRX-250429-0872",
    productId: 11,
    product: "LKPD Persamaan Linear Satu Variabel",
    date: "29 Apr 2025",
    dateGroup: "April 2025",
    price: 45000,
    status: "Selesai",
  },
  {
    id: "TRX-250425-0844",
    productId: 1,
    product: "LKPD Interaktif Sistem Pencernaan",
    date: "25 Apr 2025",
    dateGroup: "April 2025",
    price: 35000,
    status: "Dibatalkan",
  },
];

const pageLabels: Record<Page, string> = {
  home: "Beranda",
  about: "Tentang Kami",
  guide: "Cara Kerja",
  login: "Masuk",
  register: "Daftar",
  unauthorized: "Akses Ditolak",
  catalog: "Katalog",
  "public-detail": "Detail Produk",
  "user-dashboard": "Dashboard Pengguna",
  library: "Perpustakaan",
  favorites: "Favorit",
  transactions: "Riwayat Transaksi",
  premium: "Paket Premium",
  checkout: "Checkout",
  review: "Rating & Ulasan",
  "user-profile": "Profil Pengguna",
  "admin-dashboard": "Dashboard Admin",
  curation: "Antrean Kurasi",
  "curation-detail": "Detail Pemeriksaan",
  "catalog-management": "Manajemen Katalog",
  creators: "Data Kreator",
  "admin-history": "Riwayat Kurasi Admin",
  users: "Manajemen Pengguna",
  "admin-profile": "Profil Admin",
  dashboard: "Dashboard",
  products: "Produk Saya",
  add: "Tambah Produk",
  preview: "Preview Produk",
  detail: "Detail Produk",
  revision: "Revisi Produk",
  history: "Riwayat Kurasi",
  sales: "Penjualan & Pendapatan",
  profile: "Profil Creator",
};

const rupiah = (value: number) => (value === 0 ? "Gratis" : `Rp${value.toLocaleString("id-ID")}`);

function Icon({ name, size = 20, fill = false }: { name: string; size?: number; fill?: boolean }) {
  const paths: Record<string, ReactNode> = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    book: (
      <>
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5v13Z" />
        <path d="M4 7h16" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    history: (
      <>
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5M12 7v5l3 2" />
      </>
    ),
    chart: (
      <>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    arrow: (
      <>
        <path d="M5 12h14" />
        <path d="m13 6 6 6-6 6" />
      </>
    ),
    back: (
      <>
        <path d="M19 12H5" />
        <path d="m11 18-6-6 6-6" />
      </>
    ),
    chevron: <path d="m9 18 6-6-6-6" />,
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    alert: (
      <>
        <path d="M12 3 2.5 20h19L12 3Z" />
        <path d="M12 9v5M12 17h.01" />
      </>
    ),
    eye: (
      <>
        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
        <circle cx="12" cy="12" r="2.5" />
      </>
    ),
    file: (
      <>
        <path d="M6 2h8l4 4v16H6V2Z" />
        <path d="M14 2v5h5M9 12h6M9 16h6" />
      </>
    ),
    upload: (
      <>
        <path d="M12 16V4m0 0L7 9m5-5 5 5" />
        <path d="M4 16v5h16v-5" />
      </>
    ),
    shield: (
      <>
        <path d="M12 2 4 5v6c0 5 3.4 9 8 11 4.6-2 8-6 8-11V5l-8-3Z" />
        <path d="m8.5 12 2.2 2.2 4.8-5" />
      </>
    ),
    edit: <path d="M13.5 5.5 18.5 10.5M4 20l3.5-.7L19 7.8a2.1 2.1 0 0 0-3-3L4.7 16.2 4 20Z" />,
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
    logout: <path d="M10 5H5v14h5M14 8l4 4-4 4m4-4H9" />,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    dots: (
      <>
        <circle cx="5" cy="12" r="1" fill="currentColor" />
        <circle cx="12" cy="12" r="1" fill="currentColor" />
        <circle cx="19" cy="12" r="1" fill="currentColor" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v12m0 0 5-5m-5 5-5-5" />
        <path d="M5 21h14" />
      </>
    ),
    trash: (
      <>
        <path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14M10 11v6M14 11v6" />
      </>
    ),
    external: <path d="M14 4h6v6M20 4l-9 9M18 13v7H4V6h7" />,
    money: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="12" cy="12" r="3" />
        <path d="M7 9h.01M17 15h.01" />
      </>
    ),
    star: (
      <path d="m12 2.5 2.9 6 6.6.9-4.8 4.7 1.2 6.5-5.9-3.1-5.9 3.1 1.2-6.5-4.8-4.7 6.6-.9 2.9-6Z" />
    ),
  };
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function App() {
  const parsePage = (): Page => {
    const hash = location.hash.replace("#", "").split("?")[0] as Page;
    return pageLabels[hash] ? hash : "home";
  };
  const [page, setPage] = useState<Page>(parsePage);
  const [role, setRole] = useState<Role>(null);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [profileDetails, setProfileDetails] = useState({ profession: "", bio: "" });
  const [ready, setReady] = useState(false);
  const [loginRole, setLoginRole] = useState<LoginRole>("user");
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [history, setHistory] = useState<HistoryEntry[]>(initialHistory);
  const [selectedId, setSelectedId] = useState(1);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [formStep, setFormStep] = useState(1);
  const [toast, setToast] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);
  const [favorites, setFavorites] = useState<number[]>([1, 4]);
  const [library, setLibrary] = useState<number[]>([1]);
  const [demoPurchases, setDemoPurchases] = useState<number[]>([]);
  const [recentViewedId, setRecentViewedId] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([
    {
      id: "TRX-250520-1084",
      productId: 1,
      item: "LKPD Interaktif Sistem Pencernaan",
      date: "20 Mei 2025",
      amount: 15000,
      status: "Berhasil",
      kind: "Produk",
    },
  ]);
  const [reviews, setReviews] = useState<Review[]>([
    {
      id: 1,
      productId: 1,
      author: "Rina Pratiwi",
      rating: 5,
      text: "Materinya runtut dan file sangat mudah disesuaikan untuk kelas saya.",
      date: "18 Mei 2025",
    },
  ]);
  const [premiumSubscription, setPremiumSubscription] = useState<PremiumSubscription | null>(null);
  const [premiumDemoAvailable, setPremiumDemoAvailable] = useState(false);
  const premium = Boolean(premiumDemoAvailable && premiumSubscription && new Date(premiumSubscription.expiresAt).getTime() > Date.now());
  const [sales, setSales] = useState<Sale[]>(initialSales);
  const [creatorCount, setCreatorCount] = useState(0);

  const selected = products.find((product) => product.id === selectedId) || products[0];

  const loadMarketplace = async () => {
    const data = await api<{
      user: CurrentUser | null;
      products: Product[];
      history: HistoryEntry[];
      sales: Sale[];
      creatorCount: number;
      state: Record<string, unknown>;
      premiumDemoAvailable: boolean;
    }>("/marketplace/data");
    setCurrentUser(data.user);
    setProfileDetails({
      profession: String(data.state.profession ?? ""),
      bio: String(data.state.bio ?? ""),
    });
    setRole(data.user?.role ?? null);
    setProducts(data.products);
    setHistory(data.history);
    setSales(data.sales);
    setCreatorCount(data.creatorCount);
    setFavorites((data.state.favorites as number[]) ?? []);
    setLibrary((data.state.library as number[]) ?? []);
    setDemoPurchases((data.state.demoPurchases as number[]) ?? []);
    setRecentViewedId((data.state.recentViewedId as number | null) ?? null);
    setTransactions((data.state.transactions as Transaction[]) ?? []);
    setReviews((data.state.reviews as Review[]) ?? []);
    let subscription = (data.state.premiumSubscription as PremiumSubscription | null) ?? null;
    if (!subscription && data.user?.role === "user" && data.premiumDemoAvailable && data.state.premium === true) {
      const previousTransaction = ((data.state.transactions as Transaction[] | undefined) ?? []).find((transaction) => transaction.kind === "Premium");
      const plan = previousTransaction?.item.includes("Tahunan") ? "Tahunan" : "Bulanan";
      try {
        const upgrade = await api<{ subscription: PremiumSubscription }>("/premium/activate", { method: "POST", body: JSON.stringify({ plan }) });
        subscription = upgrade.subscription;
      } catch {
        setToast("Status Premium lama belum dapat diperbarui. Coba muat ulang halaman.");
      }
    }
    setPremiumSubscription(subscription);
    setPremiumDemoAvailable(data.premiumDemoAvailable);
    setReady(true);
    return data.user;
  };

  useEffect(() => {
    loadMarketplace().catch(() => {
      setReady(true);
      setToast("Gagal memuat data marketplace. Periksa koneksi lalu muat ulang halaman.");
    });
  }, []);

  useEffect(() => {
    if (!ready || page !== "catalog" || (role !== null && role !== "user")) return;

    let active = true;
    const refreshProducts = () => {
      if (document.hidden) return;
      api<{ products: Product[] }>("/marketplace/data", { cache: "no-store" })
        .then((data) => { if (active) setProducts(data.products); })
        .catch(() => {});
    };
    refreshProducts();
    const timer = window.setInterval(refreshProducts, 15000);
    window.addEventListener("focus", refreshProducts);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshProducts);
    };
  }, [ready, page, role]);

  useEffect(() => {
    if (!ready || role !== "user") return;
    const timer = setTimeout(() => {
      api("/account/state", {
        method: "PUT",
        body: JSON.stringify({ favorites, library, recentViewedId, transactions, reviews }),
      }).catch(() => setToast("Perubahan akun belum tersimpan. Periksa koneksi."));
    }, 400);
    return () => clearTimeout(timer);
  }, [ready, role, favorites, library, recentViewedId, transactions, reviews]);

  useEffect(() => {
    const onHash = () => {
      setPage(parsePage());
      setSidebarOpen(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    document.title = `${pageLabels[page]} — EduKit Banua`;
  }, [page]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const go = (next: Page) => {
    if (location.hash === `#${next}`) {
      setPage(next);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      location.hash = next;
    }
  };

  const login = async (email: string, password: string, requestedRole: LoginRole) => {
    await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, role: requestedRole }),
    });
    setReady(false);
    const user = await loadMarketplace();
    setToast(`Selamat datang, ${user?.name ?? "pengguna"}`);
    go(
      requestedRole === "creator"
        ? "dashboard"
        : requestedRole === "admin"
          ? "admin-dashboard"
          : "user-dashboard",
    );
  };

  const logout = async () => {
    await api("/auth/logout", { method: "POST" });
    setLogoutOpen(false);
    setReady(false);
    await loadMarketplace();
    setToast("Anda telah keluar dari EduKit Banua");
    go("home");
  };

  const updateProfile = async (details: { name: string; email: string; profession?: string; bio?: string }) => {
    const response = await api<{ user: CurrentUser }>("/account/profile", {
      method: "PUT",
      body: JSON.stringify(details),
    });
    setCurrentUser(response.user);
    setProfileDetails({ profession: details.profession ?? "", bio: details.bio ?? "" });
    setToast("Profil berhasil diperbarui");
  };

  const startNew = () => {
    setForm(emptyForm);
    setFormStep(1);
    setSubmissionSuccess(false);
    go("add");
  };

  const formFromProduct = (product: Product): FormData => ({
    id: product.id,
    title: product.title,
    description: product.description,
    level: product.level,
    subject: product.subject,
    topic: product.topic,
    type: product.type,
    format: product.format.split(",")[0],
    objective: product.objective,
    usage: product.usage,
    curriculum: product.curriculum,
    tpack: product.tpack,
    mainFile: product.mainFile,
    mainSize: product.mainSize,
    mainPath: product.mainPath ?? "",
    previewFile: product.previewFile,
    previewSize: product.previewSize,
    previewPath: product.previewPath ?? "",
    editable: product.editable,
    access: product.access,
    price: product.price,
    license: product.license,
    ownership: false,
    attribution: false,
    copyright: false,
    terms: false,
  });

  const editProduct = (product: Product) => {
    setSelectedId(product.id);
    setForm(formFromProduct(product));
    setFormStep(1);
    setSubmissionSuccess(false);
    go(product.status === "Memerlukan Revisi" ? "revision" : "add");
  };

  const openProduct = (product: Product) => {
    setSelectedId(product.id);
    go("detail");
  };

  const validateSubmission = () => {
    const requiredText = [
      form.title,
      form.description,
      form.level,
      form.subject,
      form.topic,
      form.type,
      form.objective,
      form.usage,
      form.curriculum,
      form.tpack,
      form.mainFile,
      form.mainPath,
      form.previewFile,
      form.previewPath,
      form.license,
    ];
    if (requiredText.some((value) => !value)) {
      return "Lengkapi seluruh informasi, pembelajaran, file, preview, dan lisensi.";
    }
    if (!form.editable) return "Konfirmasi bahwa format utama dapat diedit.";
    if (form.access === "Pay-per-download" && (form.price < 25000 || form.price > 70000)) {
      return "Harga Pay-per-download harus antara Rp25.000 dan Rp70.000.";
    }
    if (![form.ownership, form.attribution, form.copyright, form.terms].every(Boolean)) {
      return "Semua pernyataan hak cipta dan lisensi wajib disetujui.";
    }
    return "";
  };

  const saveForm = async (status: "Draft" | "Menunggu Kurasi"): Promise<string> => {
    if (status === "Menunggu Kurasi") {
      const error = validateSubmission();
      if (error) return error;
    }
    const existing = form.id ? products.find((product) => product.id === form.id) : null;
    const id = form.id || Math.max(0, ...products.map((product) => product.id)) + 1;
    const product: Product = {
      id,
      title: form.title || "Produk Tanpa Judul",
      description: form.description,
      level: form.level || "SMP",
      subject: form.subject || "Belum ditentukan",
      topic: form.topic || "Belum ditentukan",
      type: form.type || "Lainnya",
      format: form.format,
      access: form.access,
      price: form.access === "Gratis" ? 0 : form.price,
      status,
      submitted: status === "Draft" ? "Belum diajukan" : "Hari ini",
      published: false,
      palette: existing?.palette || "mint",
      pages: existing?.pages || 24,
      mainFile: form.mainFile,
      mainSize: form.mainSize,
      mainPath: form.mainPath,
      previewFile: form.previewFile,
      previewSize: form.previewSize,
      previewPath: form.previewPath,
      editable: form.editable,
      objective: form.objective,
      usage: form.usage,
      curriculum: form.curriculum,
      tpack: form.tpack,
      license: form.license,
      adminNote: existing?.adminNote,
    };
    try {
      const response = await api<{ product: Product }>(form.id ? `/creator/products/${form.id}` : "/creator/products", {
        method: form.id ? "PUT" : "POST",
        body: JSON.stringify(product),
      });
      const saved = response.product;
      setProducts((items) =>
        items.some((item) => item.id === saved.id)
          ? items.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...items],
      );
      setForm({ ...form, id: saved.id });
      setSelectedId(saved.id);
    } catch (error) {
      return error instanceof Error ? error.message : "Produk gagal disimpan.";
    }
    if (status === "Draft") {
      setToast("Produk disimpan sebagai Draft");
      go("products");
    } else {
      setSubmissionSuccess(true);
      setToast("Produk berhasil dikirim ke antrean kurasi Admin");
      go("add");
    }
    return "";
  };

  if (!ready) {
    return <div className="app-loading">Menyiapkan EduKit Banua...</div>;
  }

  if (page === "home") {
    return (
      <Landing
        products={products}
        go={go}
        openProduct={(product) => { setSelectedId(product.id); go("public-detail"); }}
        goCatalog={() => go("catalog")}
        chooseRegister={(selectedRole) => {
          setLoginRole(selectedRole);
          go("register");
        }}
        chooseLogin={(selectedRole) => {
          setLoginRole(selectedRole);
          go("login");
        }}
      />
    );
  }

  if (page === "about" || page === "guide") {
    return (
      <PublicInfoPage
        page={page}
        go={go}
        chooseLogin={(selectedRole) => { setLoginRole(selectedRole); go("login"); }}
        chooseRegister={() => { setLoginRole("user"); go("register"); }}
      />
    );
  }

  if (page === "register") {
    return (
      <RegisterPage
        role={loginRole === "creator" ? "creator" : "user"}
        goHome={() => go("home")}
        goLogin={() => go("login")}
        onRegister={async (name, email, password, registeredRole) => {
          await api("/auth/register", {
            method: "POST",
            body: JSON.stringify({ name, email, password, role: registeredRole }),
          });
          setReady(false);
          await loadMarketplace();
          setToast("Akun berhasil dibuat");
          go(registeredRole === "creator" ? "dashboard" : "user-dashboard");
        }}
      />
    );
  }

  if ((page === "catalog" || page === "public-detail") && role === null) {
    return (
      <PublicMarketplace
        page={page}
        products={products}
        selected={selected}
        openProduct={(product) => {
          setSelectedId(product.id);
          go("public-detail");
        }}
        go={go}
        chooseLogin={(nextRole) => {
          setLoginRole(nextRole);
          go("login");
        }}
        chooseRegister={() => { setLoginRole("user"); go("register"); }}
      />
    );
  }

  if (page === "login" || role === null) {
    return (
      <>
        <CreatorLogin role={loginRole} onLogin={login} goHome={() => go("home")} />
        {toast && <Toast message={toast} />}
      </>
    );
  }

  if (page === "unauthorized") {
    return (
      <Unauthorized
        role={role}
        back={() => {
          setRole(null);
          go("login");
        }}
        goHome={() => {
          setRole(null);
          go("home");
        }}
      />
    );
  }

  const rolePages: Record<Exclude<Role, null>, Page[]> = {
    user: [
      "user-dashboard",
      "catalog",
      "public-detail",
      "library",
      "favorites",
      "transactions",
      "premium",
      "checkout",
      "review",
      "user-profile",
    ],
    admin: [
      "admin-dashboard",
      "curation",
      "curation-detail",
      "catalog-management",
      "creators",
      "admin-history",
      "users",
      "admin-profile",
    ],
    creator: [
      "dashboard",
      "products",
      "add",
      "preview",
      "detail",
      "revision",
      "history",
      "sales",
      "profile",
    ],
  };
  if (role && !rolePages[role].includes(page)) {
    return (
      <Unauthorized
        role={role}
        back={() =>
          go(
            role === "admin"
              ? "admin-dashboard"
              : role === "creator"
                ? "dashboard"
                : "user-dashboard",
          )
        }
        goHome={() => {
          setRole(null);
          go("home");
        }}
      />
    );
  }

  if (role === "user") {
    return (
      <>
      <UserWorkspace
        currentUser={currentUser}
        updateProfile={updateProfile}
        page={page}
        go={go}
        products={products}
        selected={selected}
        setSelectedId={setSelectedId}
        favorites={favorites}
        setFavorites={setFavorites}
        library={library}
        setLibrary={setLibrary}
        demoPurchases={demoPurchases}
        setDemoPurchases={setDemoPurchases}
        recentViewedId={recentViewedId}
        setRecentViewedId={setRecentViewedId}
        transactions={transactions}
        setTransactions={setTransactions}
        reviews={reviews}
        setReviews={setReviews}
        premium={premium}
        premiumDemoAvailable={premiumDemoAvailable}
        premiumSubscription={premiumSubscription}
        setPremiumSubscription={setPremiumSubscription}
        sales={sales}
        setSales={setSales}
        notify={setToast}
        toast={toast}
        logout={() => setLogoutOpen(true)}
      />
      {logoutOpen && (
        <ConfirmModal
          icon="logout"
          title="Keluar dari akun?"
          text="Apakah Anda yakin ingin mengakhiri sesi ini?"
          confirmLabel="Ya, Keluar"
          danger
          onCancel={() => setLogoutOpen(false)}
          onConfirm={logout}
        />
      )}
      </>
    );
  }

  if (role === "admin") {
    return (
      <>
      <AdminWorkspace
        currentUser={currentUser}
        updateProfile={updateProfile}
        creatorCount={creatorCount}
        setCreatorCount={setCreatorCount}
        page={page}
        go={go}
        products={products}
        setProducts={setProducts}
        selected={selected}
        setSelectedId={setSelectedId}
        history={history}
        setHistory={setHistory}
        notify={setToast}
        toast={toast}
        logout={() => setLogoutOpen(true)}
      />
      {logoutOpen && (
        <ConfirmModal
          icon="logout"
          title="Keluar dari akun?"
          text="Apakah Anda yakin ingin mengakhiri sesi ini?"
          confirmLabel="Ya, Keluar"
          danger
          onCancel={() => setLogoutOpen(false)}
          onConfirm={logout}
        />
      )}
      </>
    );
  }

  return (
    <div className="creator-app">
      <Sidebar
        name={currentUser?.name ?? "Kreator"}
        page={page}
        go={go}
        startNew={startNew}
        open={sidebarOpen}
        close={() => setSidebarOpen(false)}
        logout={() => setLogoutOpen(true)}
        revisionCount={products.filter((product) => product.status === "Memerlukan Revisi").length}
      />
      <div className="creator-main">
        <Topbar name={currentUser?.name ?? "Kreator"} page={page} go={go} openMenu={() => setSidebarOpen(true)} notify={setToast} />
        <div className="creator-content">
          {page === "dashboard" && (
            <Dashboard
              products={products}
              sales={sales}
              go={go}
              startNew={startNew}
              openProduct={openProduct}
            />
          )}
          {page === "products" && (
            <Products
              products={products}
              openProduct={openProduct}
              editProduct={editProduct}
              notify={setToast}
              startNew={startNew}
            />
          )}
          {page === "add" && (
            <AddProduct
              form={form}
              setForm={setForm}
              step={formStep}
              setStep={setFormStep}
              go={go}
              saveForm={saveForm}
              success={submissionSuccess}
              startNew={startNew}
            />
          )}
          {page === "preview" && (
            <ProductPreview form={form} go={go} saveForm={saveForm} notify={setToast} />
          )}
          {page === "detail" && (
            <ProductDetail
              product={selected}
              history={history.filter((entry) => entry.productId === selected.id)}
              go={go}
              editProduct={editProduct}
              notify={setToast}
            />
          )}
          {page === "revision" && (
            <Revision
              product={selected}
              products={products}
              setProducts={setProducts}
              go={go}
              notify={setToast}
            />
          )}
          {page === "history" && (
            <History history={history} products={products} openProduct={openProduct} />
          )}
          {page === "sales" && <Sales sales={sales} products={products} />}
          {page === "profile" && <Profile currentUser={currentUser} details={profileDetails} updateProfile={updateProfile} products={products} notify={setToast} logout={() => setLogoutOpen(true)} />}
        </div>
      </div>
      {logoutOpen && (
        <ConfirmModal
          icon="logout"
          title="Keluar dari Portal Kreator?"
          text="Pastikan draft dan perubahan produk Anda telah tersimpan sebelum mengakhiri sesi."
          confirmLabel="Ya, Keluar"
          danger
          onCancel={() => setLogoutOpen(false)}
          onConfirm={logout}
        />
      )}
      {toast && <Toast message={toast} />}
    </div>
  );
}

function PublicMarketplace({
  page,
  products,
  selected,
  openProduct,
  go,
  chooseLogin,
  chooseRegister,
}: {
  page: Page;
  products: Product[];
  selected: Product;
  openProduct: (product: Product) => void;
  go: (page: Page) => void;
  chooseLogin: (role: LoginRole) => void;
  chooseRegister: () => void;
}) {
  return (
    <main className="public-market">
      <PublicNavigation page={page} go={go} onLogin={() => chooseLogin("user")} onRegister={chooseRegister} />
      {page === "catalog" ? (
        <MarketplaceCatalog products={products} openProduct={openProduct} />
      ) : (
        <MarketplaceDetail
          product={selected}
          reviews={[]}
          favorite={false}
          onFavorite={() => chooseLogin("user")}
          onAccess={() => chooseLogin("user")}
          back={() => go("catalog")}
        />
      )}
    </main>
  );
}

function RoleShell({
  role,
  page,
  go,
  items,
  name,
  subtitle,
  logout,
  children,
}: {
  role: "user" | "admin";
  page: Page;
  go: (page: Page) => void;
  items: [Page, string, string][];
  name: string;
  subtitle: string;
  logout: () => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`role-app ${role}-workspace`}>
      <aside className={`role-sidebar ${open ? "open" : ""}`}>
        <button className="mobile-close" onClick={() => setOpen(false)} aria-label="Tutup menu">
          <Icon name="close" />
        </button>
        <button
          className="shell-logo"
          onClick={() => go(role === "admin" ? "admin-dashboard" : "user-dashboard")}
        >
          <Logo light />
        </button>
        <div className="workspace-tag">
          {role === "admin" ? "ADMINISTRATOR" : "PERPUSTAKAAN SAYA"}
        </div>
        <nav>
          {items.map(([target, icon, label]) => (
            <button
              key={target}
              className={page === target ? "active" : ""}
              onClick={() => {
                go(target);
                setOpen(false);
              }}
            >
              <Icon name={icon} size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <button className="role-logout" onClick={logout}>
          <Icon name="logout" size={18} /> Keluar
        </button>
      </aside>
      {open && (
        <button className="sidebar-scrim" onClick={() => setOpen(false)} aria-label="Tutup menu" />
      )}
      <div className="role-main">
        <header className="role-topbar">
          <button className="mobile-menu" onClick={() => setOpen(true)} aria-label="Buka menu">
            <Icon name="menu" />
          </button>
          <div>
            <span>{pageLabels[page]}</span>
            <small>EduKit Banua / {pageLabels[page]}</small>
          </div>
          <button className="top-notification" aria-label="Notifikasi">
            <Icon name="bell" size={19} />
            <i />
          </button>
          <div className="shell-user">
            <span className="avatar">{initials(name)}</span>
            <span>
              <b>{name}</b>
              <small>{subtitle}</small>
            </span>
          </div>
        </header>
        <div className="role-content">{children}</div>
      </div>
    </div>
  );
}

const userNav: [Page, string, string][] = [
  ["user-dashboard", "grid", "Beranda"],
  ["catalog", "search", "Katalog"],
  ["library", "book", "Perpustakaan"],
  ["favorites", "star", "Favorit"],
  ["transactions", "history", "Riwayat Transaksi"],
  ["premium", "shield", "Paket Premium"],
  ["user-profile", "user", "Profil"],
];

function UserWorkspace({
  currentUser,
  updateProfile,
  page,
  go,
  products,
  selected,
  setSelectedId,
  favorites,
  setFavorites,
  library,
  setLibrary,
  demoPurchases,
  setDemoPurchases,
  recentViewedId,
  setRecentViewedId,
  transactions,
  setTransactions,
  reviews,
  setReviews,
  premium,
  premiumDemoAvailable,
  premiumSubscription,
  setPremiumSubscription,
  sales,
  setSales,
  notify,
  toast,
  logout,
}: {
  currentUser: CurrentUser | null;
  updateProfile: (details: { name: string; email: string; profession?: string; bio?: string }) => Promise<void>;
  page: Page;
  go: (page: Page) => void;
  products: Product[];
  selected: Product;
  setSelectedId: (id: number) => void;
  favorites: number[];
  setFavorites: (ids: number[]) => void;
  library: number[];
  setLibrary: (ids: number[]) => void;
  demoPurchases: number[];
  setDemoPurchases: (ids: number[]) => void;
  recentViewedId: number | null;
  setRecentViewedId: (id: number) => void;
  transactions: Transaction[];
  setTransactions: (items: Transaction[]) => void;
  reviews: Review[];
  setReviews: (items: Review[]) => void;
  premium: boolean;
  premiumDemoAvailable: boolean;
  premiumSubscription: PremiumSubscription | null;
  setPremiumSubscription: (value: PremiumSubscription | null) => void;
  sales: Sale[];
  setSales: (items: Sale[]) => void;
  notify: (message: string) => void;
  toast: string;
  logout: () => void;
}) {
  const published = products.filter(
    (product) => product.published && product.status === "Disetujui",
  );
  const open = (product: Product) => {
    setSelectedId(product.id);
    setRecentViewedId(product.id);
    go("public-detail");
  };
  const toggleFavorite = (id: number) => {
    setFavorites(
      favorites.includes(id) ? favorites.filter((item) => item !== id) : [...favorites, id],
    );
    notify(favorites.includes(id) ? "Dihapus dari favorit" : "Disimpan ke favorit");
  };
  const startAccess = async (product: Product) => {
    if ((product.access === "Gratis" && library.includes(product.id)) || demoPurchases.includes(product.id)) return go("library");
    if (product.access === "Gratis") {
      setLibrary([...library, product.id]);
      notify("Materi gratis ditambahkan ke perpustakaan");
      return go("library");
    }
    if (premium && product.type === "Modul") {
      try {
        const result = await api<{ library: number[]; subscription: PremiumSubscription }>(`/products/${product.id}/premium-access`, { method: "POST" });
        setLibrary(result.library);
        setPremiumSubscription(result.subscription);
        notify("Modul siap diunduh tanpa biaya tambahan dengan Premium.");
        return go("library");
      } catch (error) {
        notify(error instanceof Error ? error.message : "Akses Premium belum tersedia.");
        return;
      }
    }
    go("checkout");
  };
  let content: ReactNode;
  if (page === "user-dashboard") {
    content = (
      <UserDashboard
        name={currentUser?.name ?? "Pengguna"}
        products={published}
        library={library}
        recentViewedId={recentViewedId}
        favorites={favorites}
        premium={premium}
        go={go}
        open={open}
      />
    );
  } else if (page === "catalog") {
    content = (
      <MarketplaceCatalog
        products={published}
        openProduct={open}
        favorites={favorites}
        toggleFavorite={toggleFavorite}
      />
    );
  } else if (page === "public-detail") {
    content = (
      <MarketplaceDetail
        product={selected}
        reviews={reviews.filter((review) => review.productId === selected.id)}
        favorite={favorites.includes(selected.id)}
        onFavorite={() => toggleFavorite(selected.id)}
        onAccess={() => startAccess(selected)}
        premiumEligible={premium && selected.type === "Modul"}
        back={() => go("catalog")}
        obtained={(selected.access === "Gratis" && library.includes(selected.id)) || demoPurchases.includes(selected.id)}
        review={() => go("review")}
      />
    );
  } else if (page === "library") {
    content = (
      <UserLibrary
        products={published.filter((product) => library.includes(product.id))}
        demoPurchases={demoPurchases}
        premiumSubscription={premiumSubscription}
        setPremiumSubscription={setPremiumSubscription}
        open={open}
        notify={notify}
        go={go}
      />
    );
  } else if (page === "favorites") {
    content = (
      <SimpleProductPage
        title="Favorit Saya"
        text="Materi yang Anda simpan untuk dilihat kembali."
        products={published.filter((product) => favorites.includes(product.id))}
        open={open}
        emptyAction={() => go("catalog")}
        remove={(id) => toggleFavorite(id)}
      />
    );
  } else if (page === "checkout") {
    content = (
      <Checkout
        product={selected}
        go={go}
        complete={async (status, verified = false) => {
          if (status === "Berhasil" && !verified) {
            const result = await api<{ demoPurchases: number[]; library: number[] }>(`/products/${selected.id}/demo-purchase`, { method: "POST" });
            setDemoPurchases(result.demoPurchases);
            setLibrary(result.library);
          }
          const transaction: Transaction = {
            id: `TRX-${Date.now().toString().slice(-8)}`,
            productId: selected.id,
            item: selected.title,
            date: "Hari ini",
            amount: selected.price,
            status,
            kind: "Produk",
          };
          setTransactions([transaction, ...transactions]);
          if (status === "Berhasil") notify("Materi ditambahkan ke perpustakaan.");
        }}
      />
    );
  } else if (page === "transactions") {
    content = <TransactionHistory transactions={transactions} />;
  } else if (page === "premium") {
    content = (
      <PremiumPage
        active={premium}
        demoAvailable={premiumDemoAvailable}
        subscription={premiumSubscription}
        activate={async (plan) => {
          const response = await api<{ subscription: PremiumSubscription }>("/premium/activate", { method: "POST", body: JSON.stringify({ plan }) });
          setPremiumSubscription(response.subscription);
          setTransactions([
            {
              id: `SUB-${Date.now().toString().slice(-8)}`,
              item: `Premium ${plan}`,
              date: "Hari ini",
              amount: response.subscription.price,
              status: "Berhasil",
              kind: "Premium",
            },
            ...transactions,
          ]);
          notify(`Simulasi Premium ${plan} aktif. Kuota modul siap digunakan.`);
        }}
      />
    );
  } else if (page === "review") {
    content = (
      <ReviewPage
        product={selected}
        eligible={(selected.access === "Gratis" && library.includes(selected.id)) || demoPurchases.includes(selected.id)}
        reviews={reviews.filter((review) => review.productId === selected.id)}
        submit={(rating, text) => {
          setReviews([
            {
              id: Date.now(),
              productId: selected.id,
              author: currentUser?.name ?? "Pengguna",
              rating,
              text,
              date: "Hari ini",
            },
            ...reviews,
          ]);
          notify("Ulasan berhasil diterbitkan");
        }}
      />
    );
  } else {
    content = (
      <ProfilePage
        role="Pengguna"
        name={currentUser?.name ?? "Pengguna"}
        email={currentUser?.email ?? ""}
        updateProfile={updateProfile}
        notify={notify}
        logout={logout}
      />
    );
  }
  return (
    <RoleShell
      role="user"
      page={page}
      go={go}
      items={userNav}
      name={currentUser?.name ?? "Pengguna"}
      subtitle="Pengguna"
      logout={logout}
    >
      {content}
      {toast && <Toast message={toast} />}
    </RoleShell>
  );
}

function WorkspaceHeading({
  eyebrow,
  title,
  text,
  action,
}: {
  eyebrow: string;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="workspace-heading">
      <div>
        <span className="overline">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
      {action}
    </div>
  );
}

function UserDashboard({
  name,
  products,
  library,
  recentViewedId,
  favorites,
  premium,
  go,
  open,
}: {
  name: string;
  products: Product[];
  library: number[];
  recentViewedId: number | null;
  favorites: number[];
  premium: boolean;
  go: (page: Page) => void;
  open: (product: Product) => void;
}) {
  const lastOpened = products.find((product) => product.id === recentViewedId)
    ?? [...library].reverse().map((id) => products.find((product) => product.id === id)).find((product): product is Product => Boolean(product));
  const favoriteProducts = products.filter((product) => favorites.includes(product.id)).slice(0, 3);
  return (
    <>
      <section className="welcome-banner">
        <div>
          <span className="overline">SELAMAT DATANG KEMBALI</span>
          <h1>Halo, {name.split(" ")[0]}. Siap mengajar lebih bermakna?</h1>
          <p>Lanjutkan materi terakhir atau temukan media terkurasi untuk kelas berikutnya.</p>
          <button className="button gold" onClick={() => go("catalog")}>
            Jelajahi Katalog <Icon name="arrow" size={16} />
          </button>
        </div>
        <div className="welcome-book">
          <Icon name="book" size={42} />
          <span>KOLEKSI TERKURASI</span>
        </div>
      </section>
      <div className="metric-grid">
        <StatCard
          icon="book"
          label="Materi diperoleh"
          value={`${library.length}`}
          note="Tersimpan aman"
        />
        <StatCard
          icon="star"
          label="Materi favorit"
          value={`${favorites.length}`}
          note="Siap dilihat lagi"
        />
        <StatCard
          icon="shield"
          label="Status Premium"
          value={premium ? "Aktif" : "Belum aktif"}
          note={premium ? "Simulasi aktif" : "Fitur demo"}
        />
        <StatCard icon="download" label="Materi tersedia" value={`${library.length}`} note="Di perpustakaan" />
      </div>
      <div className="learning-panels">
        <section className="learning-panel">
          <div className="panel-title"><div><span className="overline">LANJUTKAN BELAJAR</span><h2>Materi terakhir dibuka</h2></div><button onClick={() => go("library")}>Perpustakaan <Icon name="arrow" size={15} /></button></div>
          {lastOpened ? <button className="last-material" onClick={() => open(lastOpened)}><ProductCover product={lastOpened} /><span><small>{lastOpened.subject} • {lastOpened.level}</small><strong>{lastOpened.title}</strong><em>Lihat materi <Icon name="arrow" size={15} /></em></span></button> : <div className="panel-empty"><Icon name="book" size={26} /><p>Perpustakaan Anda masih kosong. Mulai dari materi gratis di katalog.</p><button onClick={() => go("catalog")}>Cari materi <Icon name="arrow" size={14} /></button></div>}
        </section>
        <section className="learning-panel">
          <div className="panel-title"><div><span className="overline">SIMPAN UNTUK NANTI</span><h2>Koleksi favorit</h2></div><button onClick={() => go("favorites")}>Lihat semua <Icon name="arrow" size={15} /></button></div>
          {favoriteProducts.length ? <div className="favorite-mini-list">{favoriteProducts.map((product) => <button key={product.id} onClick={() => open(product)}><ProductCover product={product} /><span><strong>{product.title}</strong><small>{product.subject} • {product.level}</small></span><Icon name="arrow" size={16} /></button>)}</div> : <div className="panel-empty"><Icon name="star" size={26} /><p>Belum ada favorit. Tandai materi yang menarik saat menjelajahi katalog.</p><button onClick={() => go("catalog")}>Jelajahi katalog <Icon name="arrow" size={14} /></button></div>}
        </section>
      </div>
      <div className="section-title">
        <div>
          <span className="overline">REKOMENDASI PILIHAN</span>
          <h2>Materi terbaru untuk Anda</h2>
        </div>
        <button onClick={() => go("catalog")}>
          Lihat semua <Icon name="arrow" size={14} />
        </button>
      </div>
      <div className="market-grid compact-grid">
        {products.slice(0, 3).map((product) => (
          <MarketCard key={product.id} product={product} open={() => open(product)} />
        ))}
      </div>
    </>
  );
}

function MarketplaceCatalog({
  products,
  openProduct,
  favorites = [],
  toggleFavorite,
}: {
  products: Product[];
  openProduct: (product: Product) => void;
  favorites?: number[];
  toggleFavorite?: (id: number) => void;
}) {
  const [query, setQuery] = useState(() => new URLSearchParams(location.hash.split("?")[1] ?? "").get("q") ?? "");
  const [level, setLevel] = useState("Semua Jenjang");
  const [type, setType] = useState("Semua Media");
  const [sort, setSort] = useState("Terbaru");
  const filtered = products
    .filter((product) =>
      `${product.title} ${product.subject} ${product.topic} ${product.type}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    )
    .filter((product) => level === "Semua Jenjang" || product.level === level)
    .filter((product) => type === "Semua Media" || product.type === type)
    .sort((a, b) =>
      sort === "Harga Terendah"
        ? a.price - b.price
        : sort === "Terpopuler"
          ? b.pages - a.pages
          : b.id - a.id,
    );
  return (
    <section className="market-page">
      <WorkspaceHeading
        eyebrow="MEDIA PEMBELAJARAN TERKURASI"
        title="Temukan materi yang tepat"
        text="Cari, lihat pratinjau, dan pilih sumber belajar untuk kebutuhan kelas Anda."
      />
      <div className="catalog-toolbar">
        <label className="market-search">
          <Icon name="search" size={18} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari judul, mata pelajaran, atau topik..."
          />
        </label>
        <select aria-label="Filter jenjang pendidikan" value={level} onChange={(event) => setLevel(event.target.value)}>
          {["Semua Jenjang", "SMP", "SMA", "SMK"].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select aria-label="Filter jenis materi" value={type} onChange={(event) => setType(event.target.value)}>
          {["Semua Media", "Modul", "LKPD Interaktif", "Slide Presentasi", "Kuis", "Poster Edukasi"].map(
            (item) => (
              <option key={item}>{item}</option>
            ),
          )}
        </select>
        <select aria-label="Urutan katalog" value={sort} onChange={(event) => setSort(event.target.value)}>
          {["Terbaru", "Terpopuler", "Harga Terendah"].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>
      <div className="result-line">
        <b>{filtered.length} materi ditemukan</b>
        {(query || level !== "Semua Jenjang" || type !== "Semua Media") && (
          <span>Filter aktif</span>
        )}
      </div>
      {filtered.length ? (
        <div className="market-grid">
          {filtered.map((product) => (
            <MarketCard
              key={product.id}
              product={product}
              open={() => openProduct(product)}
              favorite={favorites.includes(product.id)}
              toggleFavorite={toggleFavorite ? () => toggleFavorite(product.id) : undefined}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon="search"
          title="Materi belum ditemukan"
          text="Coba kata kunci atau kombinasi filter lain."
          action="Hapus pencarian"
          onAction={() => {
            setQuery("");
            setLevel("Semua Jenjang");
            setType("Semua Media");
          }}
        />
      )}
    </section>
  );
}

function FilePreview({ product, onAccess, obtained }: { product: Product; onAccess: () => void; obtained?: boolean }) {
  const [page, setPage] = useState(1);
  const [imageError, setImageError] = useState(false);
  const count = product.previewPageCount ?? 0;
  if (count < 1) {
    return <section id="material-reader" className="material-reader file-preview"><h2>Pratinjau materi</h2><p>Pratinjau belum dapat dimuat. Muat ulang halaman untuk mencoba lagi.</p></section>;
  }
  return (
    <section id="material-reader" className="material-reader file-preview">
      <div className="file-preview-heading"><div><h2>Pratinjau materi</h2><p>Halaman {page} dari {count} halaman pratinjau</p></div></div>
      <div className="file-preview-page">{imageError ? <p>Pratinjau belum dapat dimuat. Muat ulang halaman untuk mencoba lagi.</p> : <img src={`/products/${product.id}/preview/${page}`} alt={`Pratinjau ${product.title}, halaman ${page}`} onError={() => setImageError(true)} />}</div>
      <div className="file-preview-navigation"><button className="button secondary" disabled={page === 1} onClick={() => { setImageError(false); setPage(page - 1); }}>Sebelumnya</button><span>{page} / {count}</span><button className="button secondary" disabled={page === count} onClick={() => { setImageError(false); setPage(page + 1); }}>Berikutnya</button></div>
      {product.access !== "Gratis" && <div className="file-preview-locked"><Icon name="shield" size={20} /><div><strong>{obtained ? "Materi tersedia di perpustakaan" : product.format.toUpperCase() === "PNG" ? "Gambar tersedia untuk pratinjau" : "Halaman lainnya terkunci"}</strong><p>{obtained ? "Buka perpustakaan untuk mengunduh file lengkap." : product.format.toUpperCase() === "PNG" ? "File ini terdiri dari satu gambar yang ditampilkan utuh." : "Buka akses untuk mengunduh file lengkap."}</p></div><button className="button" onClick={onAccess}>{obtained ? "Buka perpustakaan" : "Beli sekarang"}</button></div>}
    </section>
  );
}

function MaterialPreview({ product, open }: { product: Product; open?: () => void }) {
  const hasFilePreview = Boolean(product.hasFilePreview && product.previewPageCount);
  const hasContent = Boolean(product.learningContent?.length);
  const [showContent, setShowContent] = useState(false);
  return (
    <div className="product-preview">
      <div className="preview-switch" aria-label={`Tampilan ${product.title}`}><button type="button" aria-pressed={!showContent} onClick={() => setShowContent(false)}>Sampul</button><button type="button" aria-pressed={showContent} onClick={() => setShowContent(true)}>Contoh isi</button></div>
      <div className={`product-preview-stage${showContent ? " shows-content" : ""}`}>
        {showContent ? (
          <div className="product-preview-scroll" tabIndex={0} aria-label={`Contoh isi ${product.title}`}>
            {hasFilePreview ? Array.from({ length: product.previewPageCount ?? 0 }, (_, index) => (
              <img key={index} src={`/products/${product.id}/preview/${index + 1}`} alt={`Pratinjau ${product.title}, halaman ${index + 1}`} loading="lazy" />
            )) : hasContent ? product.learningContent?.map((section, index) => (
              <LessonPage key={index} compact section={section} subject={product.subject} level={product.level} page={index + 1} total={product.learningContent?.length ?? 0} />
            )) : <p>Contoh isi belum tersedia untuk produk ini.</p>}
          </div>
        ) : <ProductCover product={product} />}
        {open && !showContent && <button type="button" className="market-cover-link" aria-label={`Lihat detail ${product.title}`} onClick={open} />}
      </div>
    </div>
  );
}

function MarketCard({
  product,
  open,
  favorite,
  toggleFavorite,
}: {
  product: Product;
  open: () => void;
  favorite?: boolean;
  toggleFavorite?: () => void;
}) {
  return (
    <article className="market-card">
      <div className="market-cover">
        <MaterialPreview key={product.id} product={product} open={open} />
        {toggleFavorite && (
          <button
            className={favorite ? "favorite active" : "favorite"}
            onClick={toggleFavorite}
            aria-label="Simpan favorit"
          >
            <Icon name="star" size={17} fill={favorite} />
          </button>
        )}
      </div>
      <div className="market-card-body">
        <div className="market-tags">
          <span>{product.level}</span>
          <span>{product.subject}</span>
          <span>{product.format.split(",")[0]}</span>
        </div>
        <h3>{product.title}</h3>
        <p>
          {product.creatorName ?? "Kreator EduKit"} • {product.type}
        </p>
        {!product.hasFilePreview && <div className="material-availability"><Icon name="book" size={15} /><span>{product.learningContent?.length ? product.sampleOnly ? `1 contoh isi dari ${product.totalSections} bagian` : `${product.learningContent.length} bagian isi bisa dibaca` : "Pratinjau isi belum tersedia"}</span></div>}
        <div className="market-card-foot">
          <strong>{rupiah(product.price)}</strong>
          <button onClick={open}>
            {product.learningContent?.length ? product.sampleOnly ? "Lihat contoh isi" : "Baca materi" : "Lihat detail"} <Icon name="arrow" size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}

function MarketplaceDetail({
  product,
  reviews,
  favorite,
  onFavorite,
  onAccess,
  back,
  obtained,
  premiumEligible,
  review,
}: {
  product: Product;
  reviews: Review[];
  favorite: boolean;
  onFavorite: () => void;
  onAccess: () => void;
  back: () => void;
  obtained?: boolean;
  premiumEligible?: boolean;
  review?: () => void;
}) {
  return (
    <section className="market-page detail-market">
      <button className="back-link" onClick={back}>
        <Icon name="back" size={16} /> Kembali ke katalog
      </button>
      <div className="detail-hero">
        <div className="detail-preview">
          <MaterialPreview key={product.id} product={product} />
          {product.hasFilePreview || product.learningContent?.length ? <button className="button secondary" onClick={() => document.getElementById("material-reader")?.scrollIntoView({ behavior: "smooth", block: "start" })}><Icon name="book" size={18} /> {product.hasFilePreview ? "Lihat pratinjau" : product.sampleOnly ? "Lihat contoh isi" : "Baca isi & latihan"}</button> : <p>Pratinjau isi belum tersedia untuk produk ini.</p>}
        </div>
        <div className="detail-copy">
          <div className="market-tags">
            <span>{product.level}</span>
            <span>{product.subject}</span>
            <span>{product.type}</span>
          </div>
          <h1>{product.title}</h1>
          <div className="creator-line">
            <span className="avatar">{initials(product.creatorName ?? "Kreator")}</span>
            <span>
              <small>Dibuat oleh</small>
              <b>{product.creatorName ?? "Kreator EduKit"}</b>
            </span>
            <span className="rating"><Icon name="star" size={14} fill /> {reviews.length ? `${reviews.length} ulasan` : "Belum ada ulasan"}</span>
          </div>
          <p>{product.description}</p>
          {product.fileTitle && <p className="file-title-note">Judul pada berkas: <strong>{product.fileTitle}</strong></p>}
          <div className="detail-meta-grid">
            <Meta label="Format file" value={product.format} />
            <Meta
              label="Dapat diedit"
              value={product.editable ? "Ya, editable" : "Tidak"}
              verified
            />
            <Meta label="Topik" value={product.topic} />
            <Meta label={product.learningContent?.length ? "Isi pembelajaran" : "Jumlah halaman"} value={product.learningContent?.length ? `${product.totalSections ?? product.learningContent.length} bagian` : `${product.pages} halaman`} />
          </div>
          <div className="license-note">
            <Icon name="shield" size={20} />
            <span>
              <b>Lisensi transparan</b>
              <small>{product.license}</small>
            </span>
          </div>
          <div className="access-box">
            <span>
              <small>{obtained ? "Akses Anda" : "Harga materi"}</small>
              <strong>{obtained ? "Sudah dimiliki" : rupiah(product.price)}</strong>
            </span>
            <button className="button" onClick={onAccess}>
              {obtained
                ? "Buka Perpustakaan"
                : product.access === "Gratis"
                  ? "Dapatkan Gratis"
                  : premiumEligible ? "Unduh Gratis dengan Premium" : "Beli Sekarang"}
            </button>
            <button
              className={favorite ? "detail-favorite active" : "detail-favorite"}
              onClick={onFavorite}
            >
              <Icon name="star" size={17} fill={favorite} /> {favorite ? "Tersimpan" : "Simpan"}
            </button>
          </div>
          {product.access !== "Gratis" && !obtained && <p className="purchase-disclaimer">{premiumEligible ? "Termasuk kuota modul Premium bulan ini, tanpa biaya per modul." : "Belum ada dana yang ditagihkan untuk pembelian ini."}</p>}
        </div>
      </div>
      {product.hasFilePreview ? <FilePreview key={product.id} product={product} onAccess={onAccess} obtained={obtained} /> : product.learningContent?.length ? <MaterialReader key={product.id} title={product.title} subject={product.subject} level={product.level} sections={product.learningContent} /> : null}
      <div className="detail-sections">
        <article>
          <span className="overline">TUJUAN PEMBELAJARAN</span>
          <h2>Dirancang untuk pembelajaran bermakna</h2>
          <p>{product.objective}</p>
          <h3>Penggunaan di kelas</h3>
          <p>{product.usage}</p>
        </article>
        <article>
          <span className="overline">KURIKULUM & TPACK</span>
          <h2>Relevansi yang telah diperiksa</h2>
          <p>{product.curriculum}</p>
          <p>{product.tpack}</p>
        </article>
      </div>
      {review && (
        <div className="review-summary">
          <div>
            <span className="overline">ULASAN PENGGUNA</span>
            <h2>Apa kata pendidik?</h2>
          </div>
          {obtained && (
            <button className="button secondary" onClick={review}>
              Tulis Ulasan
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function UserLibrary({
  products,
  demoPurchases,
  premiumSubscription,
  setPremiumSubscription,
  open,
  notify,
  go,
}: {
  products: Product[];
  demoPurchases: number[];
  premiumSubscription: PremiumSubscription | null;
  setPremiumSubscription: (value: PremiumSubscription) => void;
  open: (p: Product) => void;
  notify: (m: string) => void;
  go: (p: Page) => void;
}) {
  const [query, setQuery] = useState("");
  const visible = products.filter((product) =>
    product.title.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <WorkspaceHeading
        eyebrow="KOLEKSI PRIBADI"
        title="Perpustakaan Saya"
        text="Semua materi yang sudah Anda peroleh tersimpan di sini."
        action={
          <label className="small-search">
            <Icon name="search" size={15} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari koleksi..."
            />
          </label>
        }
      />
      {!visible.length ? (
        <EmptyState
          icon="book"
          title="Perpustakaan masih kosong"
          text="Materi yang berhasil diperoleh akan muncul di sini."
          action="Jelajahi Katalog"
          onAction={() => go("catalog")}
        />
      ) : (
        <div className="library-list">
          {visible.map((product) => (
            <article key={product.id}>
              <ProductCover product={product} />
              <div>
                <div className="market-tags">
                  <span>{product.access}</span>
                  <span>{product.format}</span>
                </div>
                <h3>{product.title}</h3>
                <p>{product.access === "Gratis" ? "Materi gratis • Tersedia di perpustakaan" : demoPurchases.includes(product.id) ? "Materi tersedia untuk diunduh" : product.type === "Modul" && premiumSubscription ? "Modul Premium • akses mengikuti masa langganan dan kuota" : "Akses unduhan belum tersedia"}</p>
              </div>
              <div className="library-actions">
                <button className="button secondary compact" onClick={() => open(product)}>
                  Detail
                </button>
                <button
                  className="button compact"
                  onClick={async () => {
                    if (!product.mainPath) return notify("Berkas produk belum tersedia untuk diunduh.");
                    if (product.access === "Gratis" || demoPurchases.includes(product.id)) {
                      window.location.href = `/products/${product.id}/download`;
                      return;
                    }
                    if (product.type !== "Modul" || !premiumSubscription || new Date(premiumSubscription.expiresAt).getTime() <= Date.now()) {
                      notify("Langganan Premium aktif diperlukan untuk mengunduh modul ini.");
                      return go("premium");
                    }
                    try {
                      const result = await api<{ subscription: PremiumSubscription }>(`/products/${product.id}/premium-access`, { method: "POST" });
                      setPremiumSubscription(result.subscription);
                      window.location.href = `/products/${product.id}/download`;
                    } catch (error) {
                      notify(error instanceof Error ? error.message : "Unduhan Premium belum tersedia.");
                    }
                  }}
                >
                  <Icon name="download" size={14} /> Unduh
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

function SimpleProductPage({
  title,
  text,
  products,
  open,
  emptyAction,
  remove,
}: {
  title: string;
  text: string;
  products: Product[];
  open: (p: Product) => void;
  emptyAction: () => void;
  remove: (id: number) => void;
}) {
  return (
    <>
      <WorkspaceHeading eyebrow="KOLEKSI TERSIMPAN" title={title} text={text} />
      {products.length ? (
        <div className="market-grid">
          {products.map((product) => (
            <MarketCard
              key={product.id}
              product={product}
              open={() => open(product)}
              favorite
              toggleFavorite={() => remove(product.id)}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon="star"
          title="Belum ada favorit"
          text="Simpan materi menarik dari katalog agar mudah ditemukan."
          action="Jelajahi Katalog"
          onAction={emptyAction}
        />
      )}
    </>
  );
}

function Checkout({
  product,
  go,
  complete,
}: {
  product: Product;
  go: (p: Page) => void;
  complete: (s: Transaction["status"], verified?: boolean) => Promise<void>;
}) {
  const [method, setMethod] = useState("QRIS");
  const [agreed, setAgreed] = useState(false);
  const [state, setState] = useState<"form" | "instructions" | "Berhasil" | "Menunggu" | "Gagal">("form");
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [sandboxPayment, setSandboxPayment] = useState<{ orderId: string; qrUrl: string } | null>(null);
  const [orderNumber] = useState(() => `EDU-${Date.now().toString().slice(-8)}`);
  const beginPayment = async () => {
    setError("");
    setSandboxPayment(null);
    if (method !== "QRIS") return setState("instructions");
    try {
      setProcessing(true);
      const result = await api<{ orderId: string; qrUrl: string }>(`/products/${product.id}/sandbox-payment`, { method: "POST" });
      setSandboxPayment(result);
      setState("instructions");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Kode QRIS belum dapat dibuat.");
    } finally {
      setProcessing(false);
    }
  };
  const finish = async (result: Transaction["status"]) => {
    try {
      setError("");
      setProcessing(true);
      await complete(result);
      setState(result);
    } catch {
      setError("Pembelian belum dapat diproses. Silakan coba lagi.");
    } finally {
      setProcessing(false);
    }
  };
  if (state === "Berhasil") {
    return (
      <div className="modal-backdrop">
        <div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="payment-success-title">
          <span className="modal-icon"><Icon name="check" size={28} /></span>
          <h2 id="payment-success-title">Pembayaran berhasil</h2>
          <p>Materi berhasil ditambahkan ke perpustakaan dan siap diunduh.</p>
          <div><button className="button" autoFocus onClick={() => go("library")}>Buka Perpustakaan</button></div>
        </div>
      </div>
    );
  }
  if (state !== "form" && state !== "instructions")
    return (
      <div className={`payment-state ${state.toLowerCase()}`}>
        <span>
          <Icon
            name={state === "Menunggu" ? "clock" : "alert"}
            size={34}
          />
        </span>
        <h1>Pembayaran {state}</h1>
        <p>
          {state === "Menunggu"
              ? "Pembayaran belum selesai dan materi belum ditambahkan ke perpustakaan."
              : "Pembayaran gagal dan materi belum ditambahkan ke perpustakaan."}
        </p>
        <button
          className="button"
          onClick={() => go("transactions")}
        >
          Lihat Transaksi
        </button>
      </div>
    );
  return (
    <>
      <WorkspaceHeading
        eyebrow="PEMBAYARAN"
        title="Selesaikan pembelian"
        text="Pilih metode pembayaran dan periksa rincian pesanan Anda."
      />
      <div className="checkout-grid">
        <section className="checkout-card">
          {state === "form" ? <>
          <h2>Metode pembayaran</h2>
          {["QRIS", "Transfer Bank", "Dompet Digital", "Kartu Debit"].map((item) => (
            <label className="payment-method" key={item}>
              <input type="radio" checked={method === item} onChange={() => setMethod(item)} />
              <span>
                <b>{item}</b>
                <small>{item === "QRIS" ? "Pindai melalui aplikasi pembayaran" : item === "Transfer Bank" ? "Bayar melalui rekening bank" : item === "Dompet Digital" ? "Bayar menggunakan dompet digital" : "Bayar menggunakan kartu debit"}</small>
              </span>
            </label>
          ))}
          <label className="agreement">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />{" "}
            Saya menyetujui lisensi penggunaan pribadi dan kebijakan pembelian digital.
          </label>
          <button className="button wide" disabled={!agreed || processing} onClick={beginPayment}>
            {processing ? "Menyiapkan pembayaran..." : "Lanjutkan Pembayaran"}
          </button>
          {error && <p role="alert">{error}</p>}
          </> : <>
          <button className="back-link" onClick={() => setState("form")}><Icon name="back" size={16} /> Ganti metode</button>
          <div className="payment-instructions">
            <span className="overline">MENUNGGU PEMBAYARAN</span>
            <h2>{method === "QRIS" ? "Bayar dengan QRIS" : `Pembayaran ${method}`}</h2>
            <p>Nomor pesanan <strong>{sandboxPayment?.orderId ?? orderNumber}</strong></p>
            <div className="payment-amount"><span>Total pembayaran</span><strong>{rupiah(product.price)}</strong></div>
            {method === "QRIS" && sandboxPayment ? <>
              <div className="qris-example"><span className="qris-example-label">EduKit <b>Banua</b></span><img className="qris-sandbox-image" src={sandboxPayment.qrUrl} alt="Kode QRIS untuk pengujian" /><small>QRIS untuk pengujian</small></div>
              <p>Periksa status untuk melanjutkan pembelian.</p>
            </> : <p>Periksa rincian pesanan sebelum melanjutkan.</p>}
            <button className="button wide" disabled={processing} onClick={() => finish("Berhasil")}>{processing ? "Memproses..." : method === "QRIS" ? "Periksa status pembayaran" : "Konfirmasi pembayaran"}</button>
          </div>
          {error && <p role="alert">{error}</p>}
          {method !== "QRIS" && <div className="simulation-actions" aria-label="Contoh status pembayaran simulasi">
            <button disabled={processing} onClick={() => finish("Menunggu")}>Pembayaran tertunda</button>
            <button disabled={processing} onClick={() => finish("Gagal")}>Pembayaran gagal</button>
          </div>}
          </>}
        </section>
        <aside className="order-summary">
          <span className="overline">RINGKASAN PESANAN</span>
          <ProductCover product={product} />
          <h3>{product.title}</h3>
          <p>{product.creatorName ?? "Kreator EduKit"} • {product.format}</p>
          <div>
            <span>Harga materi</span>
            <b>{rupiah(product.price)}</b>
          </div>
          <div>
            <span>Biaya layanan</span>
            <b>Rp0</b>
          </div>
          <div className="order-total">
            <span>Total</span>
            <strong>{rupiah(product.price)}</strong>
          </div>
          <p className="payment-note">Tidak ada dana yang ditagihkan.</p>
          <button onClick={() => go("public-detail")}>Batalkan dan kembali</button>
        </aside>
      </div>
    </>
  );
}

function TransactionHistory({ transactions }: { transactions: Transaction[] }) {
  return (
    <>
      <WorkspaceHeading
        eyebrow="AKTIVITAS PEMBAYARAN"
        title="Riwayat Transaksi"
        text="Lihat status dan rincian pesanan Anda. Tidak ada dana yang ditagihkan."
      />
      <div className="data-table">
        <div className="table-row table-head">
          <span>ID Transaksi</span>
          <span>Produk / Langganan</span>
          <span>Tanggal</span>
          <span>Jumlah</span>
          <span>Status</span>
        </div>
        {transactions.map((item) => (
          <div className="table-row" key={item.id}>
            <span>
              <small>ID Transaksi</small>
              <b>{item.id}</b>
            </span>
            <span>
              <small>Item</small>
              {item.item}
            </span>
            <span>
              <small>Tanggal</small>
              {item.date}
            </span>
            <span>
              <small>Jumlah</small>
              {rupiah(item.amount)}
            </span>
            <span>
              <small>Status</small>
              <StatusPill status={item.status} />
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

function PremiumPage({
  active,
  demoAvailable,
  subscription,
  activate,
}: {
  active: boolean;
  demoAvailable: boolean;
  subscription: PremiumSubscription | null;
  activate: (plan: "Bulanan" | "Tahunan") => Promise<void>;
}) {
  const [selected, setSelected] = useState<"Bulanan" | "Tahunan">("Tahunan");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const used = subscription?.month === new Date().toISOString().slice(0, 7) ? subscription.productIds.length : 0;
  return (
    <>
      <section className="premium-hero">
        <span className="overline">EDUKIT PREMIUM</span>
        <h1>Unduh modul berbayar tanpa biaya per modul.</h1>
        <p>
          Langganan Premium memberi akses unduh modul di katalog selama masa aktif. Kuota berlaku untuk modul baru setiap bulan kalender; modul yang sudah diambil dapat diunduh ulang tanpa mengurangi kuota.
        </p>
        {active && <StatusPill status="Aktif" />}
      </section>
      <div className="plan-grid">
        {(
          [
            { name: "Bulanan", price: 90000, note: "Aktif 1 bulan • cocok untuk kebutuhan sesekali", limit: 3 },
            { name: "Tahunan", price: 899000, note: "Sekitar Rp74.917/bulan • hemat Rp181.000 dibanding 12 paket bulanan", limit: 12 },
          ] as const
        ).map((plan) => (
          <button
            className={`plan-card ${selected === plan.name ? "selected" : ""}`}
            onClick={() => setSelected(plan.name)}
            key={plan.name}
          >
            <span>{plan.name}</span>
            <strong>{rupiah(plan.price)}</strong>
            <small>{plan.name === "Bulanan" ? "/ bulan" : "/ tahun"}</small>
            <p>{plan.note}</p>
            <ul>
              <li>Ambil {plan.limit} modul baru / bulan kalender tanpa biaya tambahan</li>
              <li>Unduh ulang modul yang sama selama masa aktif</li>
              <li>Akses ke semua modul berbayar yang sudah terbit</li>
            </ul>
          </button>
        ))}
      </div>
      <div className="premium-confirm">
        <div>
          <b>{active ? `Premium ${subscription?.plan} aktif` : `Paket ${selected} dipilih`}</b>
          <span>
            {active
              ? `Sisa ${Math.max(0, (subscription?.limit ?? 0) - used)} dari ${subscription?.limit} modul baru bulan ini. Berlaku sampai ${new Date(subscription!.expiresAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}.`
              : demoAvailable ? "Aktivasi saat ini merupakan simulasi lokal. Tidak ada pembayaran nyata atau perpanjangan otomatis." : "Aktivasi Premium belum tersedia di lingkungan ini karena pembayaran langganan nyata belum terhubung."}
          </span>
        </div>
        {!active && (
          <button
            className="button gold"
            disabled={processing || !demoAvailable}
            onClick={async () => {
              setError("");
              setProcessing(true);
              try { await activate(selected); }
              catch (failure) { setError(failure instanceof Error ? failure.message : "Aktivasi Premium gagal."); }
              finally { setProcessing(false); }
            }}
          >
            {processing ? "Mengaktifkan..." : "Aktifkan Simulasi Premium"}
          </button>
        )}
      </div>
      {error && <p className="premium-error" role="alert">{error}</p>}
    </>
  );
}

function ReviewPage({
  product,
  eligible,
  reviews,
  submit,
}: {
  product: Product;
  eligible: boolean;
  reviews: Review[];
  submit: (r: number, t: string) => void;
}) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <>
      <WorkspaceHeading
        eyebrow="PENGALAMAN PENGGUNA"
        title="Rating & Ulasan"
        text={product.title}
      />
      <div className="review-layout">
        <section className="review-form">
          <h2>Bagikan pengalaman Anda</h2>
          {eligible ? (
            <>
              {
                <div className="star-input">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button key={star} onClick={() => setRating(star)}>
                      <Icon name="star" size={27} fill={star <= rating} />
                    </button>
                  ))}
                </div>
              }
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Ceritakan bagaimana materi ini membantu pembelajaran..."
              />
              <button
                className="button"
                disabled={!rating || text.length < 10 || sent}
                onClick={() => {
                  submit(rating, text);
                  setSent(true);
                }}
              >
                {sent ? "Ulasan Terkirim" : "Kirim Ulasan"}
              </button>
            </>
          ) : (
            <div className="access-warning">
              <Icon name="lock" /> Hanya pengguna yang telah memperoleh materi ini yang dapat
              menulis ulasan.
            </div>
          )}
        </section>
        <section className="existing-reviews">
          <h2>Ulasan terbaru</h2>
          {reviews.map((item) => (
            <article key={item.id}>
              <div>
                <b>{item.author}</b>
                <span>
                  {Array.from({ length: item.rating }).map((_, i) => (
                    <Icon key={i} name="star" size={12} fill />
                  ))}
                </span>
              </div>
              <p>{item.text}</p>
              <small>{item.date} • Pembelian terverifikasi</small>
            </article>
          ))}
        </section>
      </div>
    </>
  );
}

const adminNav: [Page, string, string][] = [
  ["admin-dashboard", "grid", "Dashboard"],
  ["curation", "shield", "Antrean Kurasi"],
  ["catalog-management", "book", "Manajemen Katalog"],
  ["creators", "user", "Data Kreator"],
  ["admin-history", "history", "Riwayat Kurasi"],
  ["users", "lock", "Manajemen Pengguna"],
  ["admin-profile", "user", "Profil Admin"],
];

function AdminWorkspace({
  currentUser,
  updateProfile,
  creatorCount,
  setCreatorCount,
  page,
  go,
  products,
  setProducts,
  selected,
  setSelectedId,
  history,
  setHistory,
  notify,
  toast,
  logout,
}: {
  currentUser: CurrentUser | null;
  updateProfile: (details: { name: string; email: string; profession?: string; bio?: string }) => Promise<void>;
  creatorCount: number;
  setCreatorCount: (value: number) => void;
  page: Page;
  go: (p: Page) => void;
  products: Product[];
  setProducts: (p: Product[]) => void;
  selected: Product;
  setSelectedId: (id: number) => void;
  history: HistoryEntry[];
  setHistory: (h: HistoryEntry[]) => void;
  notify: (m: string) => void;
  toast: string;
  logout: () => void;
}) {
  const openReview = (product: Product) => {
    setSelectedId(product.id);
    go("curation-detail");
  };
  const decide = async (decision: HistoryEntry["decision"], note: string) => {
    let response: { product: Product; history: HistoryEntry };
    try {
      response = await api(`/admin/products/${selected.id}/review`, {
        method: "POST",
        body: JSON.stringify({ decision, note }),
      });
    } catch (error) {
      notify(error instanceof Error ? error.message : "Keputusan gagal disimpan.");
      return;
    }
    setProducts(products.map((product) => (product.id === selected.id ? response.product : product)));
    setHistory([response.history, ...history]);
    notify(
      decision === "Disetujui"
        ? "Produk disetujui dan siap masuk alur publikasi"
        : `Keputusan ${decision.toLowerCase()} dikirim ke Kreator`,
    );
    go("curation");
  };
  let content: ReactNode;
  if (page === "admin-dashboard")
    content = (
      <AdminDashboard name={currentUser?.name ?? "Admin"} creatorCount={creatorCount} products={products} history={history} openReview={openReview} go={go} />
    );
  else if (page === "curation")
    content = <CurationQueue products={products} openReview={openReview} />;
  else if (page === "curation-detail")
    content = <CurationDetail product={selected} decide={decide} back={() => go("curation")} />;
  else if (page === "catalog-management")
    content = <CatalogManagement products={products} setProducts={setProducts} notify={notify} />;
  else if (page === "creators") content = <CreatorData products={products} history={history} />;
  else if (page === "admin-history") content = <AdminHistory history={history} />;
  else if (page === "users") content = <UserManagement notify={notify} onDeleted={(userId, wasCreator) => {
    setProducts(products.filter((product) => product.creatorId !== userId));
    if (wasCreator) setCreatorCount(Math.max(0, creatorCount - 1));
  }} />;
  else
    content = (
      <ProfilePage
        role="Admin"
        name={currentUser?.name ?? "Admin"}
        email={currentUser?.email ?? ""}
        updateProfile={updateProfile}
        notify={notify}
        logout={logout}
      />
    );
  return (
    <RoleShell
      role="admin"
      page={page}
      go={go}
      items={adminNav}
      name={currentUser?.name ?? "Admin"}
      subtitle="Admin Kurasi"
      logout={logout}
    >
      {content}
      {toast && <Toast message={toast} />}
    </RoleShell>
  );
}

function AdminDashboard({
  name,
  creatorCount,
  products,
  history,
  openReview,
  go,
}: {
  name: string;
  creatorCount: number;
  products: Product[];
  history: HistoryEntry[];
  openReview: (p: Product) => void;
  go: (p: Page) => void;
}) {
  const queue = products.filter((p) => ["Menunggu Kurasi", "Sedang Diperiksa"].includes(p.status));
  const statusSummary = [
    ["Diterbitkan", products.filter((p) => p.published).length, "published"],
    ["Menunggu kurasi", queue.length, "pending"],
    ["Perlu revisi", products.filter((p) => p.status === "Memerlukan Revisi").length, "revision"],
    ["Draft / lainnya", products.filter((p) => !p.published && !["Menunggu Kurasi", "Sedang Diperiksa", "Memerlukan Revisi"].includes(p.status)).length, "other"],
  ] as const;
  const chartMax = Math.max(1, ...statusSummary.map((item) => item[1]));
  return (
    <>
      <WorkspaceHeading
        eyebrow="PUSAT KURASI"
        title={`Selamat datang, ${name.split(" ")[0]}.`}
        text="Pastikan setiap materi aman, relevan, dan siap digunakan pendidik Indonesia."
        action={
          <button className="button gold" onClick={() => go("curation")}>
            Periksa Antrean <Icon name="arrow" size={15} />
          </button>
        }
      />
      <div className="metric-grid">
        <StatCard
          icon="book"
          label="Produk diterbitkan"
          value={`${products.filter((p) => p.published).length}`}
          note="Katalog aktif"
        />
        <StatCard
          icon="clock"
          label="Menunggu kurasi"
          value={`${queue.length}`}
          note="Perlu diperiksa"
        />
        <StatCard
          icon="alert"
          label="Perlu revisi"
          value={`${products.filter((p) => p.status === "Memerlukan Revisi").length}`}
          note="Menunggu kreator"
        />
        <StatCard icon="user" label="Kreator terdaftar" value={`${creatorCount}`} note="Akun aktif" />
      </div>
      <section className="admin-overview-chart"><div><span className="overline">PETA KATALOG</span><h2>Status materi saat ini</h2><p>Ringkasan langsung dari seluruh produk dan antrean kurasi.</p></div><div className="status-bars">{statusSummary.map(([label, count, tone]) => <div key={label} className={`status-bar ${tone}`}><span>{label}</span><div><i style={{ width: `${Math.max(4, count / chartMax * 100)}%` }} /></div><strong>{count}</strong></div>)}</div></section>
      <div className="admin-dashboard-grid">
        <section className="admin-panel">
          <div className="panel-title">
            <div>
              <span className="overline">PRIORITAS HARI INI</span>
              <h2>Antrean kurasi</h2>
            </div>
            <button onClick={() => go("curation")}>Lihat semua</button>
          </div>
          {queue.slice(0, 4).map((product) => (
            <article className="queue-mini" key={product.id}>
              <ProductCover product={product} />
              <div>
                <h3>{product.title}</h3>
                <p>{product.creatorName ?? "Kreator"} • {product.submitted}</p>
              </div>
              <StatusPill status={product.status} />
              <button onClick={() => openReview(product)}>
                <Icon name="arrow" size={15} />
              </button>
            </article>
          ))}
        </section>
        <section className="admin-panel">
          <div className="panel-title">
            <div>
              <span className="overline">AKTIVITAS TERBARU</span>
              <h2>Keputusan kurasi</h2>
            </div>
          </div>
          {history.slice(0, 4).map((item) => (
            <article className="history-mini" key={item.id}>
              <span className={`history-dot ${statusClass(item.decision)}`}>
                <Icon name={item.decision === "Disetujui" ? "check" : "alert"} size={14} />
              </span>
              <div>
                <b>{item.product}</b>
                <p>
                  {item.decision} oleh {item.reviewer}
                </p>
                <small>{item.reviewed}</small>
              </div>
            </article>
          ))}
        </section>
      </div>
    </>
  );
}

function CurationQueue({
  products,
  openReview,
}: {
  products: Product[];
  openReview: (p: Product) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Aktif");
  const active = products.filter((p) =>
    ["Menunggu Kurasi", "Sedang Diperiksa", "Memerlukan Revisi"].includes(p.status),
  );
  const visible = (status === "Aktif" ? active : products).filter((p) =>
    `${p.title} ${p.creatorName ?? ""}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <WorkspaceHeading
        eyebrow="QUALITY CONTROL"
        title="Antrean Kurasi"
        text="Periksa metadata, pedagogi, format editable, dan hak cipta secara menyeluruh."
      />
      <div className="catalog-toolbar">
        <label className="market-search">
          <Icon name="search" size={17} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari produk atau kreator..."
          />
        </label>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option>Aktif</option>
          <option>Semua Status</option>
        </select>
        <select>
          <option>Semua Jenis</option>
          <option>LKPD Interaktif</option>
          <option>Slide Presentasi</option>
        </select>
        <select>
          <option>Terbaru</option>
          <option>Terlama</option>
        </select>
      </div>
      <div className="data-table curation-table">
        <div className="table-row table-head">
          <span>Produk</span>
          <span>Pengajuan</span>
          <span>Jenjang & Mapel</span>
          <span>Format</span>
          <span>Status</span>
          <span>Aksi</span>
        </div>
        {visible.map((product) => (
          <div className="table-row" key={product.id}>
            <span className="table-product">
              <ProductCover product={product} />
              <span>
                <small>Produk</small>
                <b>{product.title}</b>
                <em>{product.creatorName ?? "Kreator"}</em>
              </span>
            </span>
            <span>
              <small>Pengajuan</small>
              {product.submitted}
            </span>
            <span>
              <small>Jenjang & Mapel</small>
              {product.level} • {product.subject}
            </span>
            <span>
              <small>Format</small>
              {productFileFormat(product)}
            </span>
            <span>
              <small>Status</small>
              <StatusPill
                status={
                  product.status === "Menunggu Kurasi" ? "Menunggu Pemeriksaan" : product.status
                }
              />
            </span>
            <span>
              <button className="button compact" onClick={() => openReview(product)}>
                Periksa
              </button>
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

type CheckValue = "" | "Memenuhi" | "Tidak Memenuhi" | "Perlu Pemeriksaan Lanjutan";
function CurationDetail({
  product,
  decide,
  back,
}: {
  product: Product;
  decide: (d: HistoryEntry["decision"], n: string) => void;
  back: () => void;
}) {
  const groups = [
    [
      "Kelengkapan metadata",
      [
        "Judul jelas",
        "Deskripsi lengkap",
        "Jenjang, mata pelajaran, dan topik",
        "Jenis produk dan format file",
      ],
    ],
    [
      "TPACK dan kurikulum",
      [
        "Relevansi materi",
        "Tujuan pembelajaran jelas",
        "Konsistensi kurikulum",
        "Relevansi pedagogis",
      ],
    ],
    [
      "Format editable",
      [
        "Format file tepat",
        "Klaim editable jelas",
        "Informasi aplikasi kompatibel",
        "Preview mewakili produk",
      ],
    ],
    [
      "Hak cipta & lisensi",
      [
        "Klaim kepemilikan",
        "Informasi lisensi",
        "Atribusi kreator",
        "Tidak ada konten pihak ketiga tanpa izin",
      ],
    ],
  ] as const;
  const [checks, setChecks] = useState<Record<string, CheckValue>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [decision, setDecision] = useState<HistoryEntry["decision"] | null>(null);
  const [decisionNote, setDecisionNote] = useState("");
  const criteria = groups.flatMap(([, items]) => items);
  const complete = criteria.every((item) => checks[item]);
  const allPass = criteria.every((item) => checks[item] === "Memenuhi");
  const confirm = () => {
    if (!decision) return;
    if (decision !== "Disetujui" && decisionNote.trim().length < 12) return;
    decide(
      decision,
      decisionNote || "Seluruh kriteria wajib telah memenuhi standar kurasi EduKit Banua.",
    );
  };
  return (
    <>
      <button className="back-link" onClick={back}>
        <Icon name="back" size={16} /> Kembali ke antrean
      </button>
      <WorkspaceHeading
        eyebrow={`PENGAJUAN #EDU-${product.id.toString().padStart(4, "0")}`}
        title="Pemeriksaan Produk"
        text="Lengkapi seluruh kriteria sebelum menetapkan keputusan."
      />
      <div className="review-product-head">
        <ProductCover product={product} />
        <div>
          <div className="market-tags">
            <span>{product.level}</span>
            <span>{product.subject}</span>
            <span>{product.type}</span>
          </div>
          <h2>{product.title}</h2>
          <p>{product.creatorName ?? "Kreator"} • Diajukan {product.submitted}</p>
        </div>
        <StatusPill status="Sedang Diperiksa" />
      </div>
      <div className="curation-layout">
        <main>
          <section className="admin-panel product-inspection">
            <h2>Informasi produk</h2>
            <p>{product.description}</p>
            <div className="detail-meta-grid">
              <Meta label="Topik" value={product.topic} />
              <Meta label="Format" value={productFileFormat(product)} />
              <Meta label="Harga" value={rupiah(product.price)} />
              <Meta
                label="Editable"
                value={product.editable ? "Ya" : "Tidak"}
                verified={product.editable}
              />
            </div>
            <h3>Tujuan pembelajaran</h3>
            <p>{product.objective}</p>
            <h3>Lisensi</h3>
            <p>{product.license}</p>
          </section>
          <section className="admin-panel inspection-preview">
            <div>
              <span className="overline">PREVIEW PRODUK</span>
              <h2>Representasi file publik</h2>
            </div>
            <ProductCover product={product} />
            <p>
              <Icon name="file" size={15} /> {product.mainFile} • {product.mainSize} •{" "}
              {product.learningContent?.length ? `${product.learningContent.length} bagian materi` : `${product.pages} halaman`}
            </p>
          </section>
          {groups.map(([group, items], index) => (
            <section className="admin-panel checklist-group" key={group}>
              <div className="checklist-title">
                <span>{index + 1}</span>
                <div>
                  <h2>{group}</h2>
                  <p>
                    {index === 0
                      ? "Pastikan informasi mudah ditemukan pengguna."
                      : index === 1
                        ? "Nilai relevansi pendidikan dan penggunaan."
                        : index === 2
                          ? "Verifikasi file utama dan preview."
                          : "Periksa kepemilikan, atribusi, dan izin."}
                  </p>
                </div>
              </div>
              {items.map((item) => (
                <div className="criterion" key={item}>
                  <b>{item}</b>
                  <div>
                    {(
                      ["Memenuhi", "Tidak Memenuhi", "Perlu Pemeriksaan Lanjutan"] as CheckValue[]
                    ).map((value) => (
                      <button
                        className={
                          checks[item] === value
                            ? `selected ${value === "Memenuhi" ? "pass" : value === "Tidak Memenuhi" ? "fail" : "more"}`
                            : ""
                        }
                        onClick={() => setChecks({ ...checks, [item]: value })}
                        key={value}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <textarea
                value={notes[group] || ""}
                onChange={(e) => setNotes({ ...notes, [group]: e.target.value })}
                placeholder={`Catatan untuk ${group.toLowerCase()} (opsional)...`}
              />
            </section>
          ))}
        </main>
        <aside className="decision-panel">
          <span className="overline">PROGRES PEMERIKSAAN</span>
          <strong>
            {Object.values(checks).filter(Boolean).length}/{criteria.length}
          </strong>
          <p>kriteria telah diperiksa</p>
          <div className="progress-track">
            <i
              style={{
                width: `${(Object.values(checks).filter(Boolean).length / criteria.length) * 100}%`,
              }}
            />
          </div>
          <hr />
          <h3>Keputusan kurasi</h3>
          <button
            className="decision approve"
            disabled={!complete || !allPass}
            onClick={() => setDecision("Disetujui")}
          >
            <Icon name="check" /> Setujui & Terbitkan
          </button>
          <button
            className="decision revision"
            disabled={!complete}
            onClick={() => setDecision("Memerlukan Revisi")}
          >
            <Icon name="edit" /> Minta Revisi
          </button>
          <button
            className="decision reject"
            disabled={!complete}
            onClick={() => setDecision("Ditolak")}
          >
            <Icon name="close" /> Tolak Produk
          </button>
          {!complete && <small>Seluruh kriteria wajib diperiksa sebelum keputusan tersedia.</small>}
        </aside>
      </div>
      {decision && (
        <div className="modal-backdrop">
          <div className="decision-modal">
            <button className="modal-close" onClick={() => setDecision(null)}>
              <Icon name="close" />
            </button>
            <span className={`modal-icon ${decision === "Ditolak" ? "danger" : ""}`}>
              <Icon
                name={
                  decision === "Disetujui"
                    ? "check"
                    : decision === "Memerlukan Revisi"
                      ? "edit"
                      : "alert"
                }
              />
            </span>
            <h2>
              {decision === "Disetujui"
                ? "Setujui dan terbitkan produk?"
                : decision === "Memerlukan Revisi"
                  ? "Kirim permintaan revisi?"
                  : "Tolak produk ini?"}
            </h2>
            <p>Keputusan akan tersimpan di riwayat dan langsung terlihat oleh Kreator.</p>
            <textarea
              value={decisionNote}
              onChange={(e) => setDecisionNote(e.target.value)}
              placeholder={
                decision === "Disetujui"
                  ? "Catatan keputusan (opsional)"
                  : "Alasan spesifik wajib diisi (minimal 12 karakter)"
              }
            />
            <div>
              <button className="button secondary" onClick={() => setDecision(null)}>
                Batal
              </button>
              <button
                className={`button ${decision === "Ditolak" ? "danger-button" : ""}`}
                disabled={decision !== "Disetujui" && decisionNote.trim().length < 12}
                onClick={confirm}
              >
                Konfirmasi Keputusan
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function CatalogManagement({
  products,
  setProducts,
  notify,
}: {
  products: Product[];
  setProducts: (p: Product[]) => void;
  notify: (m: string) => void;
}) {
  const approved = products.filter((p) => p.status === "Disetujui");
  const toggle = async (id: number) => {
    const product = products.find((item) => item.id === id);
    if (!product) return;
    try {
      const response = await api<{ product: Product }>(`/admin/products/${id}/publication`, {
        method: "PUT",
        body: JSON.stringify({ published: !product.published }),
      });
      setProducts(products.map((item) => (item.id === id ? response.product : item)));
      notify("Status publikasi katalog diperbarui");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Publikasi gagal diperbarui.");
    }
  };
  return (
    <>
      <WorkspaceHeading
        eyebrow="KATALOG PUBLIK"
        title="Manajemen Katalog"
        text="Hanya produk yang telah disetujui yang dapat diterbitkan."
      />
      <div className="data-table catalog-admin-table">
        <div className="table-row table-head">
          <span>Produk</span>
          <span>Kreator</span>
          <span>Format</span>
          <span>Harga</span>
          <span>Publikasi</span>
          <span>Aksi</span>
        </div>
        {approved.map((p) => (
          <div className="table-row" key={p.id}>
            <span className="table-product">
              <ProductCover product={p} />
              <span>
                <small>Produk</small>
                <b>{p.title}</b>
                <em>
                  {p.level} • {p.subject}
                </em>
              </span>
            </span>
            <span>
              <small>Kreator</small>{p.creatorName ?? "Kreator"}
            </span>
            <span>
              <small>Format</small>
              {productFileFormat(p)}
            </span>
            <span>
              <small>Harga</small>
              {rupiah(p.price)}
            </span>
            <span>
              <small>Publikasi</small>
              <StatusPill status={p.published ? "Diterbitkan" : "Belum Diterbitkan"} />
            </span>
            <span>
              <button className="button secondary compact" onClick={() => toggle(p.id)}>
                {p.published ? "Unpublish" : "Terbitkan"}
              </button>
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

function CreatorData({ products, history }: { products: Product[]; history: HistoryEntry[] }) {
  const creators = Object.values(products.reduce<Record<string, { name: string; items: Product[] }>>((groups, product) => {
    const name = product.creatorName ?? "Kreator";
    const key = String(product.creatorId ?? name);
    if (!groups[key]) groups[key] = { name, items: [] };
    groups[key].items.push(product);
    return groups;
  }, {}));
  return (
    <>
      <WorkspaceHeading
        eyebrow="MITRA PENDIDIK"
        title="Data Kreator"
        text="Tinjau informasi dasar, pengajuan, dan rekam kurasi kreator."
      />
      <div className="creator-admin-list">
        {creators.map(({ name, items }) => (
          <div className="creator-admin-card" key={items[0].creatorId ?? name}>
            <div className="creator-admin-profile">
              <span className="avatar">{initials(name)}</span>
              <div><h2>{name}</h2><p>{items.length} produk di EduKit Banua</p></div>
              <StatusPill status="Aktif" />
            </div>
            <div className="creator-stats">
              <div><b>{items.length}</b><span>Produk diajukan</span></div>
              <div><b>{items.filter((item) => item.status === "Disetujui").length}</b><span>Disetujui</span></div>
              <div><b>{items.filter((item) => item.status === "Memerlukan Revisi").length}</b><span>Perlu revisi</span></div>
              <div><b>{history.filter((event) => items.some((item) => item.id === event.productId)).length}</b><span>Riwayat kurasi</span></div>
            </div>
          </div>
        ))}
        {!creators.length && <p>Belum ada produk kreator yang tercatat.</p>}
      </div>
    </>
  );
}

function AdminHistory({ history }: { history: HistoryEntry[] }) {
  const [decision, setDecision] = useState("Semua Keputusan");
  const visible = history.filter((h) => decision === "Semua Keputusan" || h.decision === decision);
  return (
    <>
      <WorkspaceHeading
        eyebrow="AUDIT KURASI"
        title="Riwayat Kurasi"
        text="Setiap keputusan tersimpan sebagai catatan permanen dan tidak ditimpa."
      />
      <div className="catalog-toolbar">
        <label className="market-search">
          <Icon name="search" size={17} />
          <input placeholder="Cari produk atau kreator..." />
        </label>
        <select value={decision} onChange={(e) => setDecision(e.target.value)}>
          <option>Semua Keputusan</option>
          <option>Disetujui</option>
          <option>Memerlukan Revisi</option>
          <option>Ditolak</option>
        </select>
        <select>
          <option>Semua Tanggal</option>
          <option>Mei 2025</option>
          <option>April 2025</option>
        </select>
      </div>
      <div className="history-cards">
        {visible.map((item) => (
          <article key={item.id}>
            <div>
              <StatusPill status={item.decision} />
              <span>{item.id}</span>
            </div>
            <h3>{item.product}</h3>
            <p>{item.note}</p>
            <footer>
              <span>Diajukan {item.submitted}</span>
              <span>Ditinjau {item.reviewed}</span>
              <b>{item.reviewer}</b>
            </footer>
          </article>
        ))}
      </div>
    </>
  );
}

function UserManagement({ notify, onDeleted }: { notify: (m: string) => void; onDeleted: (userId: number, wasCreator: boolean) => void }) {
  type ManagedUser = { id: number; name: string; email: string; role: "user" | "creator" | "admin"; date: string; status: string; productCount: number };
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [pending, setPending] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<number | null>(null);
  useEffect(() => {
    api<{ users: typeof users }>("/admin/users")
      .then((response) => setUsers(response.users))
      .catch((error) => notify(error instanceof Error ? error.message : "Data pengguna gagal dimuat."));
  }, []);
  return (
    <>
      <WorkspaceHeading
        eyebrow="AKSES PLATFORM"
        title="Manajemen Pengguna"
        text="Kelola peran dan status akun tanpa mengekspos informasi yang tidak diperlukan."
      />
      <div className="data-table user-admin-table">
        <div className="table-row table-head">
          <span>Nama</span>
          <span>Email</span>
          <span>Peran</span>
          <span>Terdaftar</span>
          <span>Status</span>
          <span>Aksi</span>
        </div>
        {users.map((user, index) => (
          <div className="table-row" key={user.email}>
            <span>
              <small>Nama</small>
              <b>{user.name}</b>
            </span>
            <span>
              <small>Email</small>
              {user.email}
            </span>
            <span>
              <small>Peran</small>
              <StatusPill status={user.role === "admin" ? "Admin" : user.role === "creator" ? "Kreator" : "Pengguna"} />
            </span>
            <span>
              <small>Terdaftar</small>
              {user.date}
            </span>
            <span>
              <small>Status</small>
              <StatusPill status={user.status} />
            </span>
            <span className="user-actions">
              <button
                className="button secondary compact"
                disabled={user.role === "admin"}
                onClick={() => setPending(index)}
              >
                Ubah Peran
              </button>
              {user.role !== "admin" && <button className="button secondary compact delete-account" onClick={() => setPendingDelete(user.id)} aria-label={`Hapus akun ${user.name}`}><Icon name="trash" size={15} /> Hapus</button>}
            </span>
          </div>
        ))}
      </div>
      {pending !== null && (
        <ConfirmModal
          icon="shield"
          title="Konfirmasi perubahan peran"
          text={`Ubah peran ${users[pending].name} menjadi ${users[pending].role === "user" ? "Kreator" : "Pengguna"}? Perubahan akses berlaku segera.`}
          confirmLabel={`Ubah Menjadi ${users[pending].role === "user" ? "Kreator" : "Pengguna"}`}
          onCancel={() => setPending(null)}
          onConfirm={async () => {
            const target = users[pending];
            const role = target.role === "user" ? "creator" : "user";
            try {
              await api(`/admin/users/${target.id}/role`, { method: "PUT", body: JSON.stringify({ role }) });
              setUsers(users.map((u, i) => (i === pending ? { ...u, role } : u)));
              notify("Peran pengguna berhasil diperbarui");
            } catch (error) {
              notify(error instanceof Error ? error.message : "Peran gagal diperbarui.");
            }
            setPending(null);
          }}
        />
      )}
      {pendingDelete !== null && (() => {
        const target = users.find((user) => user.id === pendingDelete);
        return target ? <ConfirmModal
          icon="trash"
          title={`Hapus akun ${target.name}?`}
          text={target.productCount > 0 ? `Akun ini dan ${target.productCount} produk miliknya akan dihapus permanen dari katalog, termasuk riwayat kurasinya.` : "Akun ini akan dihapus permanen. Koleksi dan riwayat yang tersimpan di akun akan hilang."}
          confirmLabel="Ya, Hapus Akun"
          danger
          onCancel={() => setPendingDelete(null)}
          onConfirm={async () => {
            try {
              await api(`/admin/users/${target.id}`, { method: "DELETE" });
              setUsers((current) => current.filter((user) => user.id !== target.id));
              onDeleted(target.id, target.role === "creator");
              notify(`Akun ${target.name} berhasil dihapus.`);
            } catch (error) {
              notify(error instanceof Error ? error.message : "Akun gagal dihapus.");
            }
            setPendingDelete(null);
          }}
        /> : null;
      })()}
    </>
  );
}

function ProfilePage({
  role,
  name,
  email,
  updateProfile,
  notify,
  logout,
}: {
  role: string;
  name: string;
  email: string;
  updateProfile: (details: { name: string; email: string }) => Promise<void>;
  notify: (m: string) => void;
  logout: () => void;
}) {
  const [fullName, setFullName] = useState(name);
  const [mail, setMail] = useState(email);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setFullName(name); setMail(email); }, [name, email]);
  const save = async () => {
    setBusy(true);
    try { await updateProfile({ name: fullName, email: mail }); }
    catch (error) { notify(error instanceof Error ? error.message : "Profil gagal disimpan."); }
    finally { setBusy(false); }
  };
  const changePassword = async () => {
    setBusy(true);
    try {
      await api("/account/password", { method: "PUT", body: JSON.stringify({ current_password: currentPassword, password: newPassword, password_confirmation: passwordConfirmation }) });
      setCurrentPassword(""); setNewPassword(""); setPasswordConfirmation("");
      notify("Kata sandi berhasil diperbarui");
    } catch (error) { notify(error instanceof Error ? error.message : "Kata sandi gagal diperbarui."); }
    finally { setBusy(false); }
  };
  return (
    <>
      <WorkspaceHeading
        eyebrow={`PROFIL ${role.toUpperCase()}`}
        title={`Kelola Profil ${role}`}
        text="Perbarui informasi akun dan keamanan Anda."
      />
      <div className="profile-unified">
        <section>
          <div className="profile-photo">
            <span className="avatar">{initials(fullName)}</span>
          </div>
          <label>
            Nama lengkap
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </label>
          <label>
            Email
            <input value={mail} onChange={(e) => setMail(e.target.value)} type="email" />
          </label>
          {role === "Admin" && (
            <label>
              Jabatan
              <input value="Admin Kurasi" readOnly />
            </label>
          )}
          <button className="button" onClick={save} disabled={busy}>
            {busy ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </section>
        <aside>
          <h2>Keamanan Akun</h2>
          <p>Gunakan kata sandi yang kuat dan unik untuk melindungi akun.</p>
          <label>Kata sandi saat ini<input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /></label>
          <label>Kata sandi baru<input type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></label>
          <label>Ulangi kata sandi baru<input type="password" autoComplete="new-password" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} /></label>
          <button
            className="button secondary"
            onClick={changePassword}
            disabled={busy}
          >
            Perbarui Kata Sandi
          </button>
          <hr />
          <h2>Keluar dari akun</h2>
          <p>Sesi pada perangkat ini akan diakhiri.</p>
          <button className="button danger-button" onClick={logout}>
            Keluar
          </button>
        </aside>
      </div>
    </>
  );
}

function Logo({ light = false }: { light?: boolean }) {
  return (
    <div className={`logo ${light ? "light" : ""}`}>
      <span className="logo-mark">
        <span>E</span>
      </span>
      <span>
        EduKit <b>Banua</b>
      </span>
    </div>
  );
}

function PublicNavigation({ page, go, onLogin, onRegister }: {
  page: Page;
  go: (page: Page) => void;
  onLogin: () => void;
  onRegister: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const links: [Page, string][] = [["home", "Beranda"], ["catalog", "Katalog"], ["about", "Tentang"], ["guide", "Cara Kerja"]];
  return (
    <header className="public-header">
      <button className="public-logo" onClick={() => go("home")} aria-label="EduKit Banua, kembali ke beranda"><Logo /></button>
      <nav className={menuOpen ? "open" : ""} aria-label="Navigasi utama">
        {links.map(([target, label]) => <button key={target} className={page === target || (page === "public-detail" && target === "catalog") ? "active" : ""} onClick={() => { go(target); setMenuOpen(false); }}>{label}</button>)}
        <button className="mobile-auth" onClick={() => { onLogin(); setMenuOpen(false); }}>Masuk</button>
        <button className="mobile-auth mobile-register" onClick={() => { onRegister(); setMenuOpen(false); }}>Daftar akun</button>
      </nav>
      <div className="public-actions">
        <button className="creator-login-link" onClick={onLogin}>Masuk</button>
        <button className="button" onClick={onRegister}>Daftar <Icon name="arrow" size={16} /></button>
        <button className="public-menu" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-label={menuOpen ? "Tutup navigasi" : "Buka navigasi"}><Icon name={menuOpen ? "close" : "menu"} /></button>
      </div>
    </header>
  );
}

function PublicInfoPage({ page, go, chooseLogin, chooseRegister }: {
  page: "about" | "guide";
  go: (page: Page) => void;
  chooseLogin: (role: LoginRole) => void;
  chooseRegister: () => void;
}) {
  const [activeGuide, setActiveGuide] = useState<LoginRole>("user");
  const guideContent: Record<LoginRole, { title: string; intro: string; steps: [string, string][] }> = {
    user: {
      title: "Untuk pengguna dan pembeli",
      intro: "Temukan bahan ajar, lihat isi, lalu simpan koleksi yang cocok dengan kelas Anda.",
      steps: [
        ["Buat akun pengguna", "Daftar sebagai pengguna, lalu masuk untuk membuka perpustakaan pribadi dan daftar favorit."],
        ["Jelajahi katalog", "Gunakan kata kunci, jenjang, jenis media, dan urutan untuk menyaring materi."],
        ["Periksa pratinjau", "Baca tujuan, ringkasan isi, format, lisensi, dan harga pada halaman detail produk."],
        ["Simpan dan gunakan", "Tambahkan materi gratis ke perpustakaan, unduh berkas yang tersedia, lalu beri ulasan setelah digunakan."],
      ],
    },
    creator: {
      title: "Untuk kreator pendidikan",
      intro: "Bagikan karya Anda melalui alur pengajuan yang jelas dan pantau setiap keputusan kurasi.",
      steps: [
        ["Daftar sebagai kreator", "Lengkapi akun dan masuk ke ruang kerja kreator."],
        ["Siapkan produk", "Isi judul, jenjang, mata pelajaran, tujuan, cara penggunaan, format, harga, dan lisensi."],
        ["Unggah berkas", "Sertakan materi utama yang dapat diedit dan berkas pratinjau sebelum mengirim pengajuan."],
        ["Pantau kurasi", "Lihat antrean, baca catatan admin, revisi bila diminta, dan periksa status publikasi."],
      ],
    },
    admin: {
      title: "Untuk admin kurasi",
      intro: "Jaga mutu katalog lewat pemeriksaan materi dan keputusan yang tercatat.",
      steps: [
        ["Masuk ke portal admin", "Gunakan akun admin yang telah disediakan pengelola. Pendaftaran publik tidak membuat akun admin."],
        ["Tinjau antrean", "Buka pengajuan baru dan periksa isi, kesesuaian jenjang, format, serta lisensi."],
        ["Berikan keputusan", "Setujui, minta revisi dengan catatan yang jelas, atau tolak materi yang belum layak."],
        ["Kelola katalog", "Terbitkan produk yang disetujui, pantau riwayat kurasi, dan kelola peran akun."],
      ],
    },
  };
  const teamMembers = [
    { name: "Muhammad Indra", role: "Product Lead & UX", description: "Merancang arah produk dan pengalaman belajar yang mudah digunakan oleh semua peran.", image: "/team-muhammad-indra.jpeg" },
    { name: "Noviyanti Agustina Putri", role: "Backend Developer & QA", description: "Menjaga alur akun, data, dan pengujian agar platform bekerja dengan andal.", image: "/team-noviyanti-agustina-putri.png" },
    { name: "Rizqa Aulia Faiha", role: "Content & Curation", description: "Menata informasi materi dan alur kurasi agar kualitas konten mudah dinilai.", image: "/team-rizqa-aulia-faiha.jpeg" },
    { name: "Alif'fa Nur Adya", role: "Frontend Developer", description: "Mewujudkan antarmuka katalog dan ruang kerja yang rapi, responsif, dan nyaman dibaca.", image: "/team-aliffa-nur-adya.png" },
  ];
  return (
    <main className="public-site info-page">
      <PublicNavigation page={page} go={go} onLogin={() => chooseLogin("user")} onRegister={chooseRegister} />
      <section className="info-hero">
        <div className="public-section info-hero-inner">
          <div>
            <span className="hero-kicker"><i /> {page === "about" ? "KENALI EDUKIT BANUA" : "PANDUAN PENGGUNAAN"}</span>
            <h1>{page === "about" ? "Dibuat bersama, untuk kelas yang terus bertumbuh." : "Mulai dari langkah pertama, dengan panduan yang jelas."}</h1>
            <p>{page === "about" ? "EduKit Banua adalah ruang karya dan koleksi media pembelajaran yang menghubungkan pendidik dengan bahan ajar terkurasi." : "Pilih peran Anda dan ikuti petunjuk singkat untuk menjelajah, berkarya, atau menjaga mutu katalog."}</p>
            <button className="button" onClick={() => go("catalog")}>Jelajahi katalog <Icon name="arrow" size={16} /></button>
          </div>
          <div className="info-hero-art" aria-hidden="true"><span className="info-sun" /><span className="info-book info-book-back" /><span className="info-book info-book-front"><Icon name="book" size={68} /><b>EduKit<br />Banua</b><small>Belajar • Berkarya • Berbagi</small></span><span className="info-pencil">✦</span></div>
        </div>
      </section>
      {page === "guide" ? (
        <section className="public-section guide-section">
          <PublicHeading eyebrow="Petunjuk EduKit" title="Panduan sesuai peran Anda" text="Setiap peran memiliki alur sederhana untuk menggunakan EduKit Banua." />
          <div className="guide-tabs" role="tablist" aria-label="Pilih panduan">
            {(["user", "creator", "admin"] as LoginRole[]).map((role) => <button key={role} role="tab" aria-selected={activeGuide === role} className={activeGuide === role ? "active" : ""} onClick={() => setActiveGuide(role)}><Icon name={role === "user" ? "user" : role === "creator" ? "edit" : "shield"} size={20} />{role === "user" ? "User / Buyer" : role === "creator" ? "Creator" : "Admin"}</button>)}
          </div>
          <div className="guide-content" role="tabpanel">
            <div className="guide-intro"><span className="overline">LANGKAH DEMI LANGKAH</span><h2>{guideContent[activeGuide].title}</h2><p>{guideContent[activeGuide].intro}</p><button className="button" onClick={() => chooseLogin(activeGuide)}>Masuk sebagai {activeGuide === "user" ? "pengguna" : activeGuide === "creator" ? "kreator" : "admin"} <Icon name="arrow" size={16} /></button></div>
            <ol className="guide-steps">{guideContent[activeGuide].steps.map(([title, description], index) => <li key={title}><span>{String(index + 1).padStart(2, "0")}</span><div><h3>{title}</h3><p>{description}</p></div></li>)}</ol>
          </div>
        </section>
      ) : (
        <>
          <section className="public-section about-story"><div><span className="overline">MISI KAMI</span><h2>Materi yang baik layak ditemukan dengan mudah.</h2></div><p>Kami ingin membantu guru menghemat waktu persiapan, memberi ruang bagi kreator untuk membagikan karya, dan membuat proses kurasi terlihat jelas. Setiap materi menampilkan konteks pembelajaran, format, serta lisensi agar pengguna dapat memilih dengan percaya diri.</p></section>
          <section className="public-section team-section"><PublicHeading eyebrow="Di balik EduKit Banua" title="Kenali tim pengembang kami" text="Empat orang dengan peran yang saling melengkapi untuk menghadirkan pengalaman belajar yang lebih baik." /><div className="team-grid">{teamMembers.map((member) => <article key={member.name} className="team-card"><div className="team-portrait"><img src={member.image} alt={`Foto ${member.name}`} loading="lazy" /></div><div><span className="overline">{member.role}</span><h3>{member.name}</h3><p>{member.description}</p></div></article>)}</div></section>
        </>
      )}
      <section className="public-section info-cta"><div><span className="overline">MULAI BERSAMA</span><h2>Temukan materi untuk kelas berikutnya.</h2><p>Katalog terkurasi dan petunjuk penggunaan siap membantu Anda memulai.</p></div><button className="button gold" onClick={() => go("catalog")}>Buka katalog <Icon name="arrow" size={16} /></button></section>
      <footer className="simple-public-footer"><div className="public-section"><Logo light /><span>© {new Date().getFullYear()} EduKit Banua • Dari Banua, untuk pendidikan Indonesia.</span><nav><button onClick={() => go("home")}>Beranda</button><button onClick={() => go("about")}>Tentang</button><button onClick={() => go("guide")}>Cara Kerja</button></nav></div></footer>
    </main>
  );
}

function Landing({
  products,
  go,
  openProduct,
  chooseLogin,
  chooseRegister,
  goCatalog,
}: {
  products: Product[];
  go: (page: Page) => void;
  openProduct: (product: Product) => void;
  chooseLogin: (role: LoginRole) => void;
  chooseRegister: (role: "user" | "creator") => void;
  goCatalog: () => void;
}) {
  const [loginChooserOpen, setLoginChooserOpen] = useState(false);
  const [registerChooserOpen, setRegisterChooserOpen] = useState(false);
  const [search, setSearch] = useState("");
  const published = products.filter((product) => product.published && product.status === "Disetujui");
  const searchCatalog = (query: string) => { location.hash = `catalog?q=${encodeURIComponent(query)}`; };
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };
  const categories = [
    ["01", "Modul", "Konsep, contoh soal, dan latihan bertahap."],
    ["02", "LKPD Interaktif", "Aktivitas terarah yang mudah disesuaikan."],
    ["03", "Slide Presentasi", "Visual pembelajaran siap digunakan di kelas."],
    ["04", "Kuis", "Evaluasi formatif yang lebih menyenangkan."],
    ["05", "Poster Edukasi", "Ringkasan konsep yang kuat dan berkesan."],
  ];
  return (
    <main className="public-site">
      <PublicNavigation page="home" go={go} onLogin={() => setLoginChooserOpen(true)} onRegister={() => setRegisterChooserOpen(true)} />

      <section className="public-hero" id="beranda">
        <div className="public-hero-inner">
          <div className="public-hero-copy">
            <span className="hero-kicker">
              <i /> DARI PENDIDIK, UNTUK PENDIDIK
            </span>
            <h1>
              Media pembelajaran berkualitas, <em>lahir dari pengalaman nyata</em> di kelas.
            </h1>
            <p>
              EduKit Banua mempertemukan pendidik dengan materi editable yang terkurasi, terjangkau,
              dan relevan untuk pembelajaran Indonesia.
            </p>
            <form className="hero-search" onSubmit={(event) => { event.preventDefault(); searchCatalog(search.trim()); }}>
              <Icon name="search" size={20} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari IPA, matematika, poster, atau topik..." aria-label="Cari materi pembelajaran" />
              <button type="submit">Cari Materi <Icon name="arrow" size={16} /></button>
            </form>
            <div className="public-hero-actions">
              <button className="button public-primary" onClick={goCatalog}>
                Jelajahi Media <Icon name="arrow" size={16} />
              </button>
              <button className="button secondary" onClick={() => chooseRegister("creator")}>
                Jadi Kreator EduKit
              </button>
            </div>
            <div className="public-trust">
              <span>
                <Icon name="check" size={13} /> File editable
              </span>
              <span>
                <Icon name="check" size={13} /> Dikurasi Admin
              </span>
              <span>
                <Icon name="check" size={13} /> Lisensi transparan
              </span>
            </div>
          </div>
          <div className="landing-art" aria-label="Ilustrasi media pembelajaran EduKit Banua">
            <div className="landing-orbit" />
            <div className="landing-sheet landing-back">
              <span>SLIDE PRESENTASI</span>
              <h3>
                Jelajah
                <br />
                Ekosistem
              </h3>
              <div className="landing-leaf" />
            </div>
            <div className="landing-sheet landing-main">
              <span>LKPD • IPA KELAS VIII</span>
              <h3>
                Sistem
                <br />
                Pencernaan
              </h3>
              <div className="landing-organ">
                <i />
                <i />
                <i />
              </div>
              <small>Konsep, aktivitas & refleksi</small>
            </div>
            <div className="landing-sheet landing-side">
              <span>KUIS INTERAKTIF</span>
              <strong>ABC</strong>
              <small>latihan & pembahasan</small>
            </div>
            <div className="landing-float float-editable">
              <Icon name="edit" size={16} />
              <span>
                <b>Mudah disesuaikan</b>
                <small>Format editable</small>
              </span>
            </div>
            <div className="landing-float float-curated">
              <Icon name="shield" size={16} />
              <span>
                <b>Terkurasi</b>
                <small>Standar EduKit</small>
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="public-proof public-section" aria-label="Jelajahi koleksi EduKit Banua">
        <div><strong>{published.length}+</strong><span>materi siap dijelajahi</span></div>
        <div><strong>3</strong><span>jenjang pendidikan</span></div>
        <div><strong>{new Set(published.map((product) => product.type)).size}</strong><span>jenis materi pembelajaran</span></div>
        <div><strong>1</strong><span>ruang berkarya bersama</span></div>
      </section>

      <section className="public-section category-section" id="kategori">
        <PublicHeading
          eyebrow="Jelajahi format"
          title="Yang dibutuhkan pendidik, siap untuk kelas"
          text="Materi praktis dengan format yang dapat disesuaikan."
        />
        <div className="landing-categories">
          {categories.map((category) => (
            <button key={category[0]} onClick={() => searchCatalog(category[1])}>
              <span>{category[0]}</span>
              <div>
                <h3>{category[1]}</h3>
                <p>{category[2]}</p>
              </div>
              <i>
                <Icon name="arrow" size={15} />
              </i>
            </button>
          ))}
        </div>
      </section>

      <section className="featured-public" id="materi">
        <div className="public-section">
          <PublicHeading
            eyebrow="Pilihan terkurasi"
            title="Materi unggulan untuk pembelajaran bermakna"
            text="Contoh karya pendidik yang telah melewati proses kurasi EduKit Banua."
          />
          <div className="market-grid home-material-grid">
            {[...published].sort((a, b) => Number(b.type === "Modul") - Number(a.type === "Modul")).slice(0, 4).map((product) => <MarketCard key={product.id} product={product} open={() => openProduct(product)} />)}
          </div>
        </div>
      </section>

      <section className="public-section latest-public">
        <PublicHeading eyebrow="Baru di EduKit" title="Materi terbaru, ide baru untuk kelas" text="Jelajahi pilihan terbaru dengan pratinjau isi sebelum Anda menyimpannya." />
        <div className="market-grid home-material-grid">
          {[...published].sort((a, b) => b.id - a.id).slice(0, 4).map((product) => <MarketCard key={product.id} product={product} open={() => openProduct(product)} />)}
        </div>
        <button className="button secondary latest-more" onClick={goCatalog}>Lihat seluruh katalog <Icon name="arrow" size={16} /></button>
      </section>

      <section className="public-section public-about" id="tentang">
        <div className="about-copy">
          <span className="overline">Mengapa EduKit Banua</span>
          <h2>
            Lebih sedikit menyiapkan.
            <br />
            Lebih banyak menginspirasi.
          </h2>
          <p>
            Kami membangun ruang yang menjaga kualitas karya pendidik sekaligus membantu guru
            menemukan materi yang dapat langsung digunakan dan disesuaikan.
          </p>
          <button className="button" onClick={() => go("guide")}>
            Lihat Cara Kerja <Icon name="arrow" size={15} />
          </button>
        </div>
        <div className="about-benefits">
          {[
            ["edit", "Editable sepenuhnya", "Sesuaikan isi dengan kebutuhan peserta didik."],
            ["shield", "Kurasi yang jelas", "Metadata, kualitas, format, dan lisensi diperiksa."],
            ["book", "Relevan untuk kelas", "Materi dirancang dari praktik pendidikan nyata."],
            [
              "star",
              "Karya tetap beratribusi",
              "Nama kreator hadir secara jelas pada setiap produk.",
            ],
          ].map((item, index) => (
            <article key={item[1]}>
              <span>0{index + 1}</span>
              <Icon name={item[0]} size={19} />
              <h3>{item[1]}</h3>
              <p>{item[2]}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="how-public" id="cara-kerja">
        <div className="public-section">
          <PublicHeading
            eyebrow="Cara kerja"
            title="Dari karya menjadi manfaat untuk banyak kelas"
            text="Proses sederhana dengan kualitas dan hak kreator yang tetap terjaga."
            centered
          />
          <div className="landing-steps">
            {[
              [
                "01",
                "Kreator Mengajukan",
                "Lengkapi metadata, file, preview, serta informasi lisensi.",
              ],
              [
                "02",
                "Admin Mengkurasi",
                "Kualitas, relevansi pembelajaran, format, dan hak cipta diperiksa.",
              ],
              [
                "03",
                "Materi Diterbitkan",
                "Karya yang disetujui dapat hadir di marketplace EduKit Banua.",
              ],
            ].map((item) => (
              <article key={item[0]}>
                <span>{item[0]}</span>
                <h3>{item[1]}</h3>
                <p>{item[2]}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="public-section creator-cta">
        <div>
          <span className="hero-kicker light">
            <i /> RUANG KARYA PENDIDIK
          </span>
          <h2>Punya media pembelajaran yang membantu kelas Anda?</h2>
          <p>
            Bagikan karya secara bertanggung jawab dan jangkau lebih banyak pendidik bersama EduKit
            Banua.
          </p>
        </div>
        <button className="button gold" onClick={() => chooseLogin("creator")}>
          Masuk ke Portal Kreator <Icon name="arrow" size={16} />
        </button>
      </section>

      <footer className="public-footer">
        <div className="public-section footer-grid">
          <div>
            <Logo light />
            <p>
              Marketplace dan perpustakaan digital materi pembelajaran Indonesia yang siap digunakan
              dan mudah disesuaikan.
            </p>
            <i>Dari Banua, untuk pendidikan Indonesia.</i>
          </div>
          <div>
            <b>Jelajahi</b>
            <button onClick={goCatalog}>Katalog</button>
            <button onClick={() => go("about")}>Tentang</button>
            <button onClick={() => go("guide")}>Cara Kerja</button>
          </div>
          <div>
            <b>Kreator</b>
            <button onClick={() => chooseLogin("creator")}>Masuk Kreator</button>
            <button onClick={() => chooseRegister("creator")}>Mulai Berkarya</button>
            <button onClick={() => go("guide")}>Proses Kurasi</button>
          </div>
          <div>
            <b>Dukungan</b>
            <button onClick={() => scrollTo("tentang")}>Lisensi</button>
            <button onClick={() => scrollTo("tentang")}>Pusat Bantuan</button>
            <button onClick={() => scrollTo("tentang")}>Kebijakan Privasi</button>
          </div>
        </div>
        <div className="public-section footer-bottom">
          <span>© 2025 EduKit Banua</span>
          <span>Materi baik untuk kelas yang bertumbuh.</span>
        </div>
      </footer>
      {loginChooserOpen && (
        <RoleChooser
          close={() => setLoginChooserOpen(false)}
          choose={(selectedRole) => {
            setLoginChooserOpen(false);
            chooseLogin(selectedRole);
          }}
        />
      )}
      {registerChooserOpen && (
        <RegisterChooser
          close={() => setRegisterChooserOpen(false)}
          choose={(selectedRole) => {
            setRegisterChooserOpen(false);
            chooseRegister(selectedRole);
          }}
        />
      )}
    </main>
  );
}

function RegisterChooser({
  close,
  choose,
}: {
  close: () => void;
  choose: (role: "user" | "creator") => void;
}) {
  const options = [
    {
      role: "user" as const,
      icon: "user",
      title: "Daftar sebagai Pengguna",
      text: "Jelajahi, peroleh, dan simpan media pembelajaran.",
    },
    {
      role: "creator" as const,
      icon: "edit",
      title: "Daftar sebagai Kreator",
      text: "Buat dan jual karya pendidikan melalui proses kurasi.",
    },
  ];
  return (
    <div className="modal-backdrop role-modal-backdrop">
      <section className="role-chooser register-chooser" role="dialog" aria-modal="true">
        <button className="modal-close" onClick={close} aria-label="Tutup pilihan pendaftaran">
          <Icon name="close" size={18} />
        </button>
        <span className="overline">BUAT AKUN BARU</span>
        <h2>Ingin daftar sebagai apa?</h2>
        <p>Pilih jenis akun sesuai cara Anda menggunakan EduKit Banua.</p>
        <div className="role-choice-grid register-choice-grid">
          {options.map((option) => (
            <button key={option.role} onClick={() => choose(option.role)}>
              <span className={`role-choice-icon ${option.role}`}>
                <Icon name={option.icon} size={24} />
              </span>
              <h3>{option.title}</h3>
              <p>{option.text}</p>
              <i>
                Buat akun <Icon name="arrow" size={17} />
              </i>
            </button>
          ))}
        </div>
        <small className="register-admin-note">
          Akun Admin tidak dapat didaftarkan secara mandiri.
        </small>
        <button className="role-cancel" onClick={close}>
          Kembali ke halaman utama
        </button>
      </section>
    </div>
  );
}

function RegisterPage({
  role,
  goHome,
  goLogin,
  onRegister,
}: {
  role: "user" | "creator";
  goHome: () => void;
  goLogin: () => void;
  onRegister: (name: string, email: string, password: string, role: "user" | "creator") => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [terms, setTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !email.includes("@") || password.length < 8) {
      setError("Lengkapi nama, email valid, dan kata sandi minimal 8 karakter.");
    } else if (password !== confirm) {
      setError("Konfirmasi kata sandi belum sama.");
    } else if (!terms) {
      setError("Setujui syarat layanan dan kebijakan privasi untuk melanjutkan.");
    } else {
      try {
        await onRegister(name.trim(), email.trim(), password, role);
      } catch (error) {
        setError(error instanceof Error ? error.message : "Pendaftaran gagal.");
      }
    }
  };
  return (
    <main className="register-page">
      <section className="register-form-side">
        <div className="register-brand-row">
          <button onClick={goHome} aria-label="Kembali ke Beranda EduKit Banua">
            <Logo />
          </button>
          <button className="back-to-site" onClick={goHome}>
            <Icon name="back" size={15} /> Website Utama
          </button>
        </div>
        <div className="register-form-wrap">
          <span className="overline">
            DAFTAR SEBAGAI {role === "creator" ? "KREATOR" : "PENGGUNA"}
          </span>
          <h1>Buat akun EduKit Banua</h1>
          <p>
            {role === "creator"
              ? "Mulai bagikan karya pendidikan berkualitas melalui proses kurasi yang transparan."
              : "Bangun perpustakaan personal dan temukan materi yang siap digunakan."}
          </p>
          <form onSubmit={submit}>
            <label>
              <span>Nama lengkap</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Masukkan nama lengkap"
              />
            </label>
            <label>
              <span>Email</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nama@email.com"
              />
            </label>
            <label>
              <span>Kata sandi</span>
              <div className="password-field">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Minimal 8 karakter"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Tampilkan kata sandi"
                >
                  <Icon name="eye" size={17} />
                </button>
              </div>
            </label>
            <label>
              <span>Konfirmasi kata sandi</span>
              <input
                type={showPassword ? "text" : "password"}
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                placeholder="Ulangi kata sandi"
              />
            </label>
            <label className="register-terms">
              <input
                type="checkbox"
                checked={terms}
                onChange={(event) => setTerms(event.target.checked)}
              />
              <span>Saya menyetujui Syarat Layanan dan Kebijakan Privasi EduKit Banua.</span>
            </label>
            {error && (
              <div className="login-error">
                <Icon name="alert" size={15} /> {error}
              </div>
            )}
            <button className="button wide" type="submit">
              Buat Akun {role === "creator" ? "Kreator" : "Pengguna"}{" "}
              <Icon name="arrow" size={16} />
            </button>
          </form>
          <div className="register-login-link">
            Sudah memiliki akun? <button onClick={goLogin}>Masuk di sini</button>
          </div>
        </div>
      </section>
      <aside className={`register-visual ${role}`}>
        <div>
          <Icon name={role === "creator" ? "edit" : "book"} size={38} />
          <span>{role === "creator" ? "RUANG KARYA PENDIDIK" : "PERPUSTAKAAN PERSONAL"}</span>
          <h2>
            {role === "creator"
              ? "Karya Anda, dampak untuk lebih banyak kelas."
              : "Satu tempat untuk materi pembelajaran pilihan Anda."}
          </h2>
          <ul>
            <li>
              <Icon name="check" size={15} /> File editable dan siap digunakan
            </li>
            <li>
              <Icon name="check" size={15} /> Materi melalui kurasi Admin
            </li>
            <li>
              <Icon name="check" size={15} /> Lisensi dan akses yang transparan
            </li>
          </ul>
        </div>
      </aside>
    </main>
  );
}

function RoleChooser({ close, choose }: { close: () => void; choose: (role: LoginRole) => void }) {
  const roles: {
    id: LoginRole;
    icon: string;
    label: string;
    title: string;
    text: string;
  }[] = [
    {
      id: "user",
      icon: "user",
      label: "PENGGUNA",
      title: "Masuk sebagai Pengguna",
      text: "Jelajahi, peroleh, dan simpan media pembelajaran di perpustakaan pribadi.",
    },
    {
      id: "creator",
      icon: "edit",
      label: "KREATOR",
      title: "Masuk sebagai Kreator",
      text: "Kelola karya, ajukan materi, dan pantau status kurasi serta penjualan.",
    },
    {
      id: "admin",
      icon: "shield",
      label: "ADMIN",
      title: "Masuk sebagai Admin",
      text: "Akses workspace terpisah untuk kurasi konten dan pengelolaan platform.",
    },
  ];
  return (
    <div className="modal-backdrop role-modal-backdrop">
      <section className="role-chooser" role="dialog" aria-modal="true">
        <button className="modal-close" onClick={close} aria-label="Tutup pilihan login">
          <Icon name="close" size={18} />
        </button>
        <span className="overline">Akses EduKit Banua</span>
        <h2>Anda ingin masuk sebagai apa?</h2>
        <p>Pilih portal sesuai dengan peran dan aktivitas Anda di EduKit Banua.</p>
        <div className="role-choice-grid">
          {roles.map((item) => (
            <button
              key={item.id}
              onClick={() => choose(item.id)}
            >
              <span className={`role-choice-icon ${item.id}`}>
                <Icon name={item.icon} size={22} />
              </span>
              <small>{item.label}</small>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
              <i>
                Lanjutkan <Icon name="arrow" size={14} />
              </i>
            </button>
          ))}
        </div>
        <button className="role-cancel" onClick={close}>
          Kembali ke halaman utama
        </button>
      </section>
    </div>
  );
}

function PublicHeading({
  eyebrow,
  title,
  text,
  centered,
}: {
  eyebrow: string;
  title: string;
  text: string;
  centered?: boolean;
}) {
  return (
    <div className={`public-heading ${centered ? "centered" : ""}`}>
      <span className="overline">{eyebrow}</span>
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}

function CreatorLogin({
  role,
  onLogin,
  goHome,
}: {
  role: LoginRole;
  onLogin: (email: string, password: string, role: LoginRole) => Promise<void>;
  goHome: () => void;
}) {
  const roleContent = {
    user: {
      eyebrow: "Akun pengguna",
      title: "Masuk ke ruang belajar Anda.",
      text: "Akses perpustakaan, favorit, dan materi pembelajaran yang telah diperoleh.",
      email: "user@edukitbanua.id",
      emailLabel: "Email Pengguna",
      button: "Masuk sebagai Pengguna",
    },
    creator: {
      eyebrow: "Portal kreator",
      title: "Bagikan karya yang menghidupkan kelas.",
      text: "Masuk untuk mengelola dan mengajukan media pembelajaran Anda.",
      email: "creator@edukitbanua.id",
      emailLabel: "Email Kreator",
      button: "Masuk ke Portal Kreator",
    },
    admin: {
      eyebrow: "Portal administrasi",
      title: "Jaga kualitas setiap karya EduKit.",
      text: "Masuk untuk mengelola kurasi dan akses administratif platform.",
      email: "admin@edukitbanua.test",
      emailLabel: "Email Admin",
      button: "Masuk sebagai Admin",
    },
  }[role];
  const [email, setEmail] = useState(roleContent.email);
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!email.includes("@") || password.length < 8) {
      setError("Masukkan email yang valid dan kata sandi minimal 8 karakter.");
      return;
    }
    try {
      await onLogin(email, password, role);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Gagal masuk.");
    }
  };
  return (
    <main className="creator-login">
      <section className="login-panel">
        <div className="login-brand-row">
          <button onClick={goHome} aria-label="Kembali ke Beranda EduKit Banua">
            <Logo />
          </button>
          <button className="back-to-site" onClick={goHome}>
            <Icon name="back" size={15} /> Website Utama
          </button>
        </div>
        <div className="login-box">
          <div className={`selected-login-role ${role}`}>
            <Icon
              name={role === "user" ? "user" : role === "creator" ? "edit" : "shield"}
              size={15}
            />
            Masuk sebagai {role === "user" ? "Pengguna" : role === "creator" ? "Kreator" : "Admin"}
          </div>
          <span className="overline">{roleContent.eyebrow}</span>
          <h1>{roleContent.title}</h1>
          <p>{roleContent.text}</p>
          <form onSubmit={submit}>
            <label className="field">
              <span>{roleContent.emailLabel}</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={roleContent.email}
              />
            </label>
            <label className="field password">
              <span>Kata sandi</span>
              <input
                type={show ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Minimal 8 karakter"
              />
              <button type="button" onClick={() => setShow(!show)}>
                <Icon name="eye" size={17} /> {show ? "Sembunyikan" : "Lihat"}
              </button>
            </label>
            <div className="login-options">
              <label>
                <input type="checkbox" defaultChecked /> Ingat perangkat ini
              </label>
              <button
                type="button"
                onClick={() =>
                  setError("Pemulihan akun memerlukan verifikasi melalui email terdaftar.")
                }
              >
                Lupa kata sandi?
              </button>
            </div>
            {error && (
              <div className="form-error">
                <Icon name="alert" size={15} />
                {error}
              </div>
            )}
            <button className="button wide" type="submit">
              {roleContent.button} <Icon name="arrow" size={17} />
            </button>
          </form>
          <div className="demo-note">
            <Icon name="shield" size={17} />
            <span>
              <b>Pemisahan peran aktif</b>
              Masukkan email dan kata sandi akun Anda untuk membuka ruang sesuai peran.
            </span>
          </div>
        </div>
        <small>© 2025 EduKit Banua • Ruang karya pendidik Indonesia</small>
      </section>
      <aside className="login-visual">
        <div className="visual-grid" />
        <div className="creator-art">
          <div className="art-sheet sheet-one">
            <span>LKPD</span>
            <h3>
              Sistem
              <br />
              Pencernaan
            </h3>
            <div className="art-graphic">
              <i />
              <i />
              <i />
            </div>
            <small>IPA • KELAS VIII</small>
          </div>
          <div className="art-sheet sheet-two">
            <span>SLIDE</span>
            <h3>Ekosistem</h3>
            <div className="art-bars">
              <i />
              <i />
              <i />
            </div>
          </div>
          <div className="art-status">
            <Icon name="check" size={17} />
            <span>
              <b>Siap dikurasi</b>
              <small>Metadata & file lengkap</small>
            </span>
          </div>
        </div>
        <div className="login-quote">
          <span>“</span>
          <blockquote>
            Karya Anda dapat membantu ribuan pendidik menyiapkan pembelajaran yang lebih bermakna.
          </blockquote>
          <p>Dari Banua, untuk pendidikan Indonesia</p>
        </div>
      </aside>
    </main>
  );
}

function Unauthorized({
  role,
  back,
  goHome,
}: {
  role: Role;
  back: () => void;
  goHome: () => void;
}) {
  return (
    <main className="unauthorized-page">
      <div className="unauthorized-card">
        <Logo />
        <span className="unauthorized-icon">
          <Icon name="lock" size={34} />
        </span>
        <span className="overline">Akses dibatasi</span>
        <h1>Anda tidak memiliki akses</h1>
        <p>
          Akun dengan peran{" "}
          <b>{role === "admin" ? "Admin" : role === "creator" ? "Kreator" : "Pengguna"}</b> tidak
          memiliki izin untuk membuka halaman dari workspace peran lain.
        </p>
        <div className="unauthorized-actions">
          <button className="button secondary" onClick={goHome}>
            <Icon name="back" size={17} /> Website Utama
          </button>
          <button className="button" onClick={back}>
            Kembali ke Workspace
          </button>
        </div>
        <small>Setiap role hanya menampilkan navigasi dan tindakan sesuai kewenangannya.</small>
      </div>
    </main>
  );
}

function Sidebar({
  name,
  page,
  go,
  startNew,
  open,
  close,
  logout,
  revisionCount,
}: {
  name: string;
  page: Page;
  go: (page: Page) => void;
  startNew: () => void;
  open: boolean;
  close: () => void;
  logout: () => void;
  revisionCount: number;
}) {
  const items: [Page, string, string][] = [
    ["dashboard", "grid", "Dashboard"],
    ["products", "book", "Produk Saya"],
    ["add", "plus", "Tambah Produk"],
    ["history", "history", "Riwayat Kurasi"],
    ["sales", "chart", "Penjualan & Pendapatan"],
    ["profile", "user", "Profil Creator"],
  ];
  const active = (target: Page) => {
    if (target === "products") return ["products", "detail", "revision"].includes(page);
    if (target === "add") return ["add", "preview"].includes(page);
    return page === target;
  };
  return (
    <>
      {open && <button className="sidebar-backdrop" onClick={close} aria-label="Tutup menu" />}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-brand">
          <Logo light />
          <button onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        <div className="role-badge">
          <Icon name="star" size={13} fill /> CREATOR WORKSPACE
        </div>
        <nav>
          <span>RUANG KARYA</span>
          {items.slice(0, 5).map(([target, icon, label]) => (
            <button
              key={target}
              className={active(target) ? "active" : ""}
              onClick={() => (target === "add" ? startNew() : go(target))}
            >
              <Icon name={icon} size={18} />
              {label}
              {target === "products" && revisionCount > 0 && <i>{revisionCount}</i>}
            </button>
          ))}
          <span className="nav-section">AKUN</span>
          <button className={active("profile") ? "active" : ""} onClick={() => go("profile")}>
            <Icon name="user" size={18} />
            Profil Creator
          </button>
        </nav>
        <div className="sidebar-tip">
          <Icon name="shield" size={19} />
          <div>
            <b>Semua karya dikurasi</b>
            <small>Admin memeriksa kualitas, format, dan lisensi sebelum terbit.</small>
          </div>
        </div>
        <button className="sidebar-user" onClick={() => go("profile")}>
          <span className="avatar">{initials(name)}</span>
          <span>
            <b>{name}</b>
            <small>Kreator EduKit</small>
          </span>
          <Icon name="dots" size={16} />
        </button>
        <button className="sidebar-logout" onClick={logout}>
          <Icon name="logout" size={17} /> Keluar
        </button>
      </aside>
    </>
  );
}

function Topbar({
  name,
  page,
  go,
  openMenu,
  notify,
}: {
  name: string;
  page: Page;
  go: (page: Page) => void;
  openMenu: () => void;
  notify: (message: string) => void;
}) {
  const parent = ["detail", "revision"].includes(page)
    ? "Produk Saya"
    : page === "preview"
      ? "Tambah Produk"
      : null;
  return (
    <header className="topbar">
      <div className="topbar-title">
        <button className="mobile-menu" onClick={openMenu}>
          <Icon name="menu" />
        </button>
        <div>
          <div className="breadcrumbs">
            <span>Kreator</span>
            <Icon name="chevron" size={12} />
            {parent && (
              <>
                <span>{parent}</span>
                <Icon name="chevron" size={12} />
              </>
            )}
            <b>{pageLabels[page]}</b>
          </div>
          <h1>{pageLabels[page]}</h1>
        </div>
      </div>
      <div className="topbar-actions">
        <button
          className="notification"
          onClick={() => notify("1 produk memerlukan revisi dari Admin")}
          aria-label="Notifikasi"
        >
          <Icon name="bell" size={19} />
          <i />
        </button>
        <button className="topbar-user" onClick={() => go("profile")}>
          <span className="avatar">{initials(name)}</span>
          <span>
            <b>{name}</b>
            <small>Kreator</small>
          </span>
          <Icon name="chevron" size={14} />
        </button>
      </div>
    </header>
  );
}

function PageHeader({
  eyebrow,
  title,
  text,
  action,
  back,
}: {
  eyebrow?: string;
  title: string;
  text: string;
  action?: ReactNode;
  back?: () => void;
}) {
  return (
    <div className="page-header">
      <div>
        {back && (
          <button className="back-link" onClick={back}>
            <Icon name="back" size={16} /> Kembali
          </button>
        )}
        {eyebrow && <span className="overline">{eyebrow}</span>}
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      {action}
    </div>
  );
}

function Dashboard({
  products,
  sales,
  go,
  startNew,
  openProduct,
}: {
  products: Product[];
  sales: Sale[];
  go: (page: Page) => void;
  startNew: () => void;
  openProduct: (product: Product) => void;
}) {
  const completed = sales.filter((sale) => sale.status === "Selesai");
  const gross = completed.reduce((total, sale) => total + sale.price, 0);
  const recent = products.slice(0, 4);
  return (
    <main>
      <section className="welcome-card">
        <div>
          <span className="eyebrow-light">RUANG KARYA • {new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()).toUpperCase()}</span>
          <h2>Selamat Datang, Kreator!</h2>
          <p>Kelola karya dan bagikan media pembelajaran berkualitas bersama EduKit Banua.</p>
        </div>
        <button className="button gold" onClick={startNew}>
          <Icon name="plus" size={17} /> Tambah Produk Baru
        </button>
        <div className="welcome-mark">
          <Icon name="edit" size={100} />
        </div>
      </section>

      <section className="stat-grid">
        <StatCard
          icon="book"
          value={products.length}
          label="Total Produk"
          note="Termasuk draft"
          tone="sage"
        />
        <StatCard
          icon="check"
          value={products.filter((item) => item.status === "Disetujui" && item.published).length}
          label="Produk Diterbitkan"
          note="Tampil di marketplace"
          tone="green"
        />
        <StatCard
          icon="clock"
          value={
            products.filter((item) => ["Menunggu Kurasi", "Sedang Diperiksa"].includes(item.status))
              .length
          }
          label="Menunggu Kurasi"
          note="Sedang diproses Admin"
          tone="gold"
        />
        <StatCard
          icon="alert"
          value={products.filter((item) => item.status === "Memerlukan Revisi").length}
          label="Memerlukan Revisi"
          note="Perlu tindakan Anda"
          tone="red"
        />
      </section>

      <div className="dashboard-grid">
        <aside className="panel revenue-panel">
          <PanelHeading eyebrow="Bagi hasil transparan" title="Ringkasan Pendapatan" />
          <div className="revenue-total">
            <small>Pendapatan kreator</small>
            <strong>{rupiah(gross * 0.8)}</strong>
            <span>dari {completed.length} penjualan selesai</span>
          </div>
          <div className="share-bar">
            <i style={{ width: "80%" }} />
            <span />
          </div>
          <div className="share-labels">
            <span>
              <i className="creator-dot" />
              <b>80%</b> Kreator
            </span>
            <span>
              <i className="platform-dot" />
              <b>20%</b> Platform
            </span>
          </div>
          <div className="revenue-example">
            <b>Contoh penjualan Rp50.000</b>
            <span>
              Kreator menerima <strong>Rp40.000</strong>
            </span>
            <span>
              Komisi platform <strong>Rp10.000</strong>
            </span>
          </div>
          <p>
            Angka penjualan akun contoh berasal dari data demonstrasi. Pembayaran nyata belum diaktifkan.
          </p>
          <button onClick={() => go("sales")}>
            Lihat Penjualan & Pendapatan <Icon name="arrow" size={14} />
          </button>
        </aside>
        <section className="panel recent-panel">
          <PanelHeading
            eyebrow="Karya Anda"
            title="Aktivitas Produk Terbaru"
            action={
              <button onClick={() => go("products")}>
                Lihat semua <Icon name="arrow" size={15} />
              </button>
            }
          />
          <div className="recent-products">
            {recent.map((product) => (
              <article key={product.id}>
                <ProductCover product={product} />
                <div>
                  <StatusPill status={product.status} />
                  <h3>{product.title}</h3>
                  <p>
                    {product.type} • {product.level} • {product.subject}
                  </p>
                  <small>
                    {product.submitted === "Belum diajukan"
                      ? "Tersimpan sebagai draft"
                      : `Diajukan ${product.submitted}`}
                  </small>
                </div>
                <button className="button secondary compact" onClick={() => openProduct(product)}>
                  Lihat Detail <Icon name="arrow" size={14} />
                </button>
              </article>
            ))}
          </div>
        </section>
      </div>

      <section className="quick-actions">
        <div>
          <span className="overline">Akses cepat</span>
          <h2>Lanjutkan pekerjaan Anda</h2>
        </div>
        <button onClick={startNew}>
          <span>
            <Icon name="plus" />
          </span>
          <div>
            <b>Tambah Produk</b>
            <small>Buat pengajuan baru</small>
          </div>
          <Icon name="arrow" size={15} />
        </button>
        <button onClick={() => go("products")}>
          <span>
            <Icon name="book" />
          </span>
          <div>
            <b>Produk Saya</b>
            <small>Kelola semua karya</small>
          </div>
          <Icon name="arrow" size={15} />
        </button>
        <button onClick={() => go("history")}>
          <span>
            <Icon name="history" />
          </span>
          <div>
            <b>Riwayat Kurasi</b>
            <small>Lihat catatan Admin</small>
          </div>
          <Icon name="arrow" size={15} />
        </button>
      </section>
    </main>
  );
}

function StatCard({
  icon,
  value,
  label,
  note,
  tone,
}: {
  icon: string;
  value: number | string;
  label: string;
  note: string;
  tone?: string;
}) {
  return (
    <article className="stat-card">
      <span className={`stat-icon ${tone}`}>
        <Icon name={icon} size={20} />
      </span>
      <div>
        <strong>{value}</strong>
        <p>{label}</p>
      </div>
      <small>{note}</small>
    </article>
  );
}

function PanelHeading({
  eyebrow,
  title,
  action,
}: {
  eyebrow: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="panel-heading">
      <div>
        <span className="overline">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {action}
    </div>
  );
}

function Products({
  products,
  openProduct,
  editProduct,
  notify,
  startNew,
}: {
  products: Product[];
  openProduct: (product: Product) => void;
  editProduct: (product: Product) => void;
  notify: (message: string) => void;
  startNew: () => void;
}) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("Semua Jenis");
  const [status, setStatus] = useState("Semua Status");
  const [sort, setSort] = useState("Terbaru");
  const filtered = useMemo(
    () =>
      [...products]
        .filter(
          (product) =>
            [product.title, product.subject, product.topic]
              .join(" ")
              .toLowerCase()
              .includes(query.toLowerCase()) &&
            (type === "Semua Jenis" || product.type === type) &&
            (status === "Semua Status" || product.status === status),
        )
        .sort((a, b) => (sort === "Judul A–Z" ? a.title.localeCompare(b.title) : b.id - a.id)),
    [products, query, type, status, sort],
  );
  const action = (product: Product) => {
    if (product.status === "Draft" || product.status === "Memerlukan Revisi") {
      editProduct(product);
    } else {
      openProduct(product);
    }
  };
  return (
    <main>
      <PageHeader
        eyebrow="Portofolio kreator"
        title="Produk Saya"
        text="Kelola draft, pengajuan, dan produk yang telah diterbitkan."
        action={
          <button className="button" onClick={startNew}>
            <Icon name="plus" size={16} /> Tambah Produk
          </button>
        }
      />
      <section className="toolbar-panel">
        <label className="search-box">
          <Icon name="search" size={18} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari judul, mata pelajaran, atau topik..."
          />
        </label>
        <Select
          value={type}
          setValue={setType}
          options={[
            "Semua Jenis",
            "Modul",
            "LKPD Interaktif",
            "Slide Presentasi",
            "Kuis",
            "Poster Edukasi",
            "Lainnya",
          ]}
        />
        <Select
          value={status}
          setValue={setStatus}
          options={[
            "Semua Status",
            "Draft",
            "Menunggu Kurasi",
            "Sedang Diperiksa",
            "Memerlukan Revisi",
            "Disetujui",
            "Ditolak",
          ]}
        />
      </section>
      <div className="list-meta">
        <p>
          <b>{filtered.length}</b> produk ditemukan
        </p>
        <label>
          Urutkan <Select value={sort} setValue={setSort} options={["Terbaru", "Judul A–Z"]} />
        </label>
      </div>
      {filtered.length ? (
        <section className="data-panel products-table">
          <div className="table-head">
            <span>Produk</span>
            <span>Informasi</span>
            <span>Harga</span>
            <span>Status</span>
            <span>Aksi</span>
          </div>
          {filtered.map((product) => (
            <article className="product-row" key={product.id}>
              <div className="product-cell">
                <ProductCover product={product} />
                <div>
                  <b>{product.title}</b>
                  <small>
                    {product.type} • {product.format}
                  </small>
                </div>
              </div>
              <div className="meta-cell">
                <span>
                  {product.level} • {product.subject}
                </span>
                <small>
                  {product.topic} • {product.submitted}
                </small>
              </div>
              <b className="product-price">{rupiah(product.price)}</b>
              <StatusPill status={product.status} />
              <div className="product-actions">
                <button className="button secondary compact" onClick={() => action(product)}>
                  {product.status === "Draft"
                    ? "Edit Draft"
                    : product.status === "Memerlukan Revisi"
                      ? "Perbaiki Produk"
                      : "Lihat Detail"}
                  <Icon name="arrow" size={13} />
                </button>
                <button
                  className="icon-action"
                  onClick={() =>
                    product.status === "Disetujui"
                      ? notify("Produk telah terbit dan tersedia di katalog pengguna.")
                      : product.adminNote
                        ? notify(product.adminNote)
                        : notify("Belum ada catatan baru dari Admin")
                  }
                  aria-label="Aksi tambahan"
                >
                  <Icon name={product.status === "Disetujui" ? "external" : "dots"} size={15} />
                </button>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <EmptyState
          icon="book"
          title="Produk tidak ditemukan"
          text="Coba gunakan kata kunci atau filter lain."
          action="Hapus Filter"
          onAction={() => {
            setQuery("");
            setType("Semua Jenis");
            setStatus("Semua Status");
          }}
        />
      )}
    </main>
  );
}

function AddProduct({
  form,
  setForm,
  step,
  setStep,
  go,
  saveForm,
  success,
  startNew,
}: {
  form: FormData;
  setForm: (form: FormData) => void;
  step: number;
  setStep: (step: number) => void;
  go: (page: Page) => void;
  saveForm: (status: "Draft" | "Menunggu Kurasi") => Promise<string>;
  success: boolean;
  startNew: () => void;
}) {
  const [error, setError] = useState("");
  const steps = [
    ["01", "Informasi Produk"],
    ["02", "Pembelajaran"],
    ["03", "File & Preview"],
    ["04", "Harga & Akses"],
    ["05", "Lisensi"],
  ];
  if (success) {
    return (
      <main className="submission-success">
        <div className="success-card">
          <span>
            <Icon name="check" size={34} />
          </span>
          <span className="overline">Pengajuan berhasil</span>
          <h2>Produk masuk ke antrean kurasi</h2>
          <p>
            Admin EduKit Banua akan memeriksa metadata, kualitas pembelajaran, format editable,
            serta lisensi sebelum produk dapat diterbitkan.
          </p>
          <div className="success-product">
            <ProductCover product={productFromForm(form)} />
            <div>
              <b>{form.title}</b>
              <small>Status: Menunggu Kurasi</small>
            </div>
            <StatusPill status="Menunggu Kurasi" />
          </div>
          <div className="success-actions">
            <button className="button secondary" onClick={() => go("products")}>
              Lihat Produk Saya
            </button>
            <button className="button" onClick={startNew}>
              <Icon name="plus" size={15} /> Tambah Produk Lain
            </button>
          </div>
        </div>
      </main>
    );
  }
  const next = () => {
    const stepError = validateStep(step, form);
    if (stepError) {
      setError(stepError);
      return;
    }
    setError("");
    setStep(Math.min(5, step + 1));
  };
  const submit = async () => {
    const result = await saveForm("Menunggu Kurasi");
    setError(result);
  };
  return (
    <main className="add-product">
      <PageHeader
        eyebrow={form.id ? "Lanjutkan produk" : "Pengajuan baru"}
        title={form.id ? "Edit Informasi Produk" : "Tambah Produk"}
        text="Lengkapi informasi dan berkas agar materi siap diperiksa oleh Admin."
        action={
          <button className="button secondary" onClick={async () => setError(await saveForm("Draft"))}>
            <Icon name="file" size={15} /> Simpan Draft
          </button>
        }
      />
      <section className="form-progress">
        {steps.map((item, index) => (
          <button
            key={item[0]}
            className={step === index + 1 ? "active" : step > index + 1 ? "done" : ""}
            onClick={() => setStep(index + 1)}
          >
            <span>{step > index + 1 ? <Icon name="check" size={13} /> : item[0]}</span>
            <b>{item[1]}</b>
          </button>
        ))}
      </section>
      <div className="form-layout">
        <section className="form-card">
          {step === 1 && <ProductInfo form={form} setForm={setForm} />}
          {step === 2 && <LearningInfo form={form} setForm={setForm} />}
          {step === 3 && <FileInfo form={form} setForm={setForm} />}
          {step === 4 && <PriceInfo form={form} setForm={setForm} />}
          {step === 5 && <LicenseInfo form={form} setForm={setForm} />}
          {error && (
            <div className="form-error form-error-wide">
              <Icon name="alert" size={16} />
              {error}
            </div>
          )}
          <div className="form-navigation">
            <button
              className="button secondary"
              disabled={step === 1}
              onClick={() => setStep(step - 1)}
            >
              <Icon name="back" size={15} /> Sebelumnya
            </button>
            <span>Langkah {step} dari 5</span>
            {step < 5 ? (
              <button className="button" onClick={next}>
                Selanjutnya <Icon name="arrow" size={15} />
              </button>
            ) : (
              <button className="button" onClick={submit}>
                Kirim untuk Kurasi <Icon name="arrow" size={15} />
              </button>
            )}
          </div>
        </section>
        <aside className="form-aside">
          <section className="completion-card">
            <span className="overline">Kelengkapan pengajuan</span>
            <strong>{completion(form)}%</strong>
            <div>
              <i style={{ width: `${completion(form)}%` }} />
            </div>
            <p>Lengkapi setiap bagian sebelum mengirim produk untuk kurasi.</p>
          </section>
          <section className="form-help">
            <Icon name="shield" size={19} />
            <div>
              <b>Produk tidak langsung terbit</b>
              <p>
                Admin akan memeriksa kualitas, kurikulum, format, dan lisensi setelah pengajuan.
              </p>
            </div>
          </section>
          <button className="preview-shortcut" onClick={() => go("preview")}>
            <Icon name="eye" size={18} />
            <span>
              <b>Preview Produk</b>
              <small>Lihat tampilan untuk pengunjung</small>
            </span>
            <Icon name="arrow" size={15} />
          </button>
        </aside>
      </div>
    </main>
  );
}

function ProductInfo({ form, setForm }: { form: FormData; setForm: (form: FormData) => void }) {
  return (
    <>
      <FormHeading
        number="01"
        title="Informasi Produk"
        text="Berikan identitas yang jelas dan mudah ditemukan."
      />
      <div className="form-section">
        <label className="field full">
          <span>
            Judul Produk <b>*</b>
          </span>
          <input
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            placeholder="Contoh: LKPD Interaktif Sistem Pencernaan"
          />
          <small>{form.title.length}/100 karakter</small>
        </label>
        <label className="field full">
          <span>
            Deskripsi Produk <b>*</b>
          </span>
          <textarea
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
            placeholder="Jelaskan isi, manfaat, dan keunggulan materi..."
          />
          <small>{form.description.length}/500 karakter</small>
        </label>
        <label className="field">
          <span>
            Jenjang Pendidikan <b>*</b>
          </span>
          <select
            value={form.level}
            onChange={(event) =>
              setForm({ ...form, level: event.target.value as FormData["level"] })
            }
          >
            <option value="">Pilih jenjang</option>
            <option>SMP</option>
            <option>SMA</option>
            <option>SMK</option>
          </select>
        </label>
        <label className="field">
          <span>
            Mata Pelajaran <b>*</b>
          </span>
          <input
            value={form.subject}
            onChange={(event) => setForm({ ...form, subject: event.target.value })}
            placeholder="Contoh: IPA"
          />
        </label>
        <label className="field">
          <span>
            Topik <b>*</b>
          </span>
          <input
            value={form.topic}
            onChange={(event) => setForm({ ...form, topic: event.target.value })}
            placeholder="Contoh: Sistem Pencernaan"
          />
        </label>
        <label className="field">
          <span>
            Jenis Media <b>*</b>
          </span>
          <select
            value={form.type}
            onChange={(event) => {
              const type = event.target.value as MediaType;
              setForm(type === "Modul" && form.access === "Gratis"
                ? { ...form, type, access: "Pay-per-download", price: 25000 }
                : { ...form, type });
            }}
          >
            <option value="">Pilih jenis media</option>
            <option>Modul</option>
            <option>LKPD Interaktif</option>
            <option>Slide Presentasi</option>
            <option>Kuis</option>
            <option>Poster Edukasi</option>
            <option>Lainnya</option>
          </select>
        </label>
      </div>
    </>
  );
}

function LearningInfo({ form, setForm }: { form: FormData; setForm: (form: FormData) => void }) {
  const fields: [keyof FormData, string, string][] = [
    [
      "objective",
      "Tujuan Pembelajaran",
      "Tuliskan kemampuan yang diharapkan setelah menggunakan materi...",
    ],
    [
      "usage",
      "Deskripsi Penggunaan Materi",
      "Jelaskan skenario penggunaan di kelas atau pembelajaran mandiri...",
    ],
    [
      "curriculum",
      "Kesesuaian Kurikulum",
      "Sebutkan kurikulum, fase, atau capaian pembelajaran yang relevan...",
    ],
    [
      "tpack",
      "Pendekatan atau Relevansi TPACK",
      "Jelaskan hubungan konten, pedagogi, dan teknologi dalam materi...",
    ],
  ];
  return (
    <>
      <FormHeading
        number="02"
        title="Informasi Pembelajaran"
        text="Bantu Admin memahami tujuan dan relevansi pedagogis materi."
      />
      <div className="form-section learning-fields">
        {fields.map(([key, label, placeholder]) => (
          <label className="field full" key={key}>
            <span>
              {label} <b>*</b>
            </span>
            <textarea
              value={String(form[key])}
              onChange={(event) => setForm({ ...form, [key]: event.target.value })}
              placeholder={placeholder}
            />
          </label>
        ))}
      </div>
      <div className="info-callout">
        <Icon name="book" size={18} />
        <div>
          <b>Tips pengajuan yang baik</b>
          <p>
            Gunakan tujuan yang terukur dan jelaskan bagaimana materi membantu aktivitas belajar,
            bukan hanya menyebutkan topik.
          </p>
        </div>
      </div>
    </>
  );
}

function FileInfo({ form, setForm }: { form: FormData; setForm: (form: FormData) => void }) {
  return (
    <>
      <FormHeading
        number="03"
        title="File Produk & Preview"
        text="Pisahkan file lengkap dari materi pratinjau publik."
      />
      <div className="upload-grid">
        <FileUpload
          title="File Produk Lengkap"
          text="File utama yang diperoleh pengguna setelah akses sah."
          file={form.mainFile}
          size={form.mainSize}
          accept=".ppt,.pptx,.pdf,.doc,.docx,.zip"
          kind="main"
          onFile={(name, size, path) => setForm({ ...form, mainFile: name, mainSize: size, mainPath: path })}
          onRemove={() => setForm({ ...form, mainFile: "", mainSize: "", mainPath: "" })}
        />
        <FileUpload
          title="File Preview Publik"
          text="Beberapa halaman atau gambar yang aman ditampilkan."
          file={form.previewFile}
          size={form.previewSize}
          accept=".pdf,.png,.jpg,.jpeg"
          kind="preview"
          onFile={(name, size, path) => setForm({ ...form, previewFile: name, previewSize: size, previewPath: path })}
          onRemove={() => setForm({ ...form, previewFile: "", previewSize: "", previewPath: "" })}
        />
      </div>
      <div className="format-row">
        <label className="field">
          <span>
            Format File Utama <b>*</b>
          </span>
          <select
            value={form.format}
            onChange={(event) => setForm({ ...form, format: event.target.value })}
          >
            <option>PPTX</option>
            <option>PDF</option>
            <option>DOCX</option>
            <option>PNG / JPG</option>
            <option>ZIP</option>
            <option>Lainnya</option>
          </select>
        </label>
        <label className="editable-confirm">
          <input
            type="checkbox"
            checked={form.editable}
            onChange={(event) => setForm({ ...form, editable: event.target.checked })}
          />
          <span>
            <b>File utama dapat diedit</b>
            <small>Saya telah memeriksa file pada aplikasi yang kompatibel.</small>
          </span>
        </label>
      </div>
      <div className="file-security">
        <Icon name="lock" size={18} />
        <div>
          <b>File lengkap tetap terlindungi</b>
          <p>
            Pengunjung hanya melihat preview. File utama baru tersedia setelah produk disetujui,
            diterbitkan, dan diperoleh melalui akses yang sah.
          </p>
        </div>
      </div>
    </>
  );
}

function FileUpload({
  title,
  text,
  file,
  size,
  accept,
  kind,
  onFile,
  onRemove,
}: {
  title: string;
  text: string;
  file: string;
  size: string;
  accept: string;
  kind: "main" | "preview";
  onFile: (name: string, size: string, path: string) => void;
  onRemove: () => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const process = async (fileValue?: File) => {
    if (fileValue) {
      setUploading(true);
      setUploadError("");
      try {
        const body = new FormData();
        body.append("kind", kind);
        body.append("file", fileValue);
        const uploaded = await api<{ name: string; size: string; path: string }>("/creator/uploads", {
          method: "POST",
          body,
        });
        onFile(uploaded.name, uploaded.size, uploaded.path);
      } catch (error) {
        setUploadError(error instanceof Error ? error.message : "Berkas gagal diunggah.");
      } finally {
        setUploading(false);
      }
    }
  };
  return (
    <article className="upload-card">
      <div className="upload-title">
        <span>
          <Icon name={title.includes("Preview") ? "eye" : "file"} size={18} />
        </span>
        <div>
          <h3>
            {title} <b>*</b>
          </h3>
          <p>{text}</p>
        </div>
      </div>
      {uploading && <p className="upload-message">Mengunggah berkas...</p>}
      {uploadError && <p className="upload-message error">{uploadError}</p>}
      {file ? (
        <div className="uploaded-file">
          <span>
            <Icon name="file" size={20} />
          </span>
          <div>
            <b>{file}</b>
            <small>{size} • Siap digunakan</small>
          </div>
          <label title="Ganti file">
            <Icon name="upload" size={15} />
            <input
              type="file"
              accept={accept}
              onChange={(event) => process(event.target.files?.[0])}
            />
          </label>
          <button onClick={onRemove} title="Hapus file">
            <Icon name="trash" size={15} />
          </button>
        </div>
      ) : (
        <label className="dropzone">
          <span>
            <Icon name="upload" size={24} />
          </span>
          <b>Klik untuk pilih file</b>
          <p>atau tarik file ke area ini</p>
          <small>
            {title.includes("Preview")
              ? "PDF, PNG, JPG • maks. 25 MB"
              : "PPTX, PDF, DOCX, ZIP • maks. 25 MB"}
          </small>
          <input
            type="file"
            accept={accept}
            onChange={(event) => process(event.target.files?.[0])}
          />
        </label>
      )}
    </article>
  );
}

function PriceInfo({ form, setForm }: { form: FormData; setForm: (form: FormData) => void }) {
  const creatorShare = form.access === "Gratis" ? 0 : form.price * 0.8;
  return (
    <>
      <FormHeading
        number="04"
        title="Harga & Akses"
        text="Pilih koleksi gratis atau harga satuan yang transparan."
      />
      <div className="access-options">
        <button
          className={form.access === "Gratis" ? "selected" : ""}
          disabled={form.type === "Modul"}
          onClick={() => setForm({ ...form, access: "Gratis", price: 0 })}
        >
          <span>
            <Icon name="book" size={21} />
          </span>
          <div>
            <h3>Gratis</h3>
            <p>{form.type === "Modul" ? "Modul menggunakan harga berbayar." : "Tersedia tanpa biaya setelah produk disetujui."}</p>
          </div>
          <i>{form.access === "Gratis" && <Icon name="check" size={13} />}</i>
        </button>
        <button
          className={form.access === "Pay-per-download" ? "selected" : ""}
          onClick={() =>
            setForm({ ...form, access: "Pay-per-download", price: form.price >= 25000 && form.price <= 70000 ? form.price : 25000 })
          }
        >
          <span>
            <Icon name="money" size={21} />
          </span>
          <div>
            <h3>Pay-per-download</h3>
            <p>Harga satuan Rp25.000–Rp70.000 per unduhan.</p>
          </div>
          <i>{form.access === "Pay-per-download" && <Icon name="check" size={13} />}</i>
        </button>
      </div>
      {form.access === "Gratis" ? (
        <div className="free-access-note">
          <span>
            <Icon name="check" size={18} />
          </span>
          <div>
            <b>Harga produk Rp0</b>
            <p>Produk akan masuk koleksi gratis setelah lolos kurasi Admin.</p>
          </div>
        </div>
      ) : (
        <div className="price-builder">
          <label>
            <span>
              Harga jual produk <b>*</b>
            </span>
            <div>
              <small>Rp</small>
              <input
                type="number"
                min={25000}
                max={70000}
                step={1000}
                value={form.price}
                onChange={(event) => setForm({ ...form, price: Number(event.target.value) })}
              />
            </div>
            <em>Rentang yang diizinkan Rp25.000–Rp70.000</em>
          </label>
          <div className="revenue-calc">
            <span className="overline">Estimasi per penjualan</span>
            <div>
              <span>
                Harga jual<b>{rupiah(form.price)}</b>
              </span>
              <span className="creator-share">
                Kreator • 80%<b>{rupiah(creatorShare)}</b>
              </span>
              <span>
                Platform • 20%<b>{rupiah(form.price * 0.2)}</b>
              </span>
            </div>
            <div className="share-visual">
              <i style={{ width: "80%" }} />
              <span />
            </div>
          </div>
        </div>
      )}
      <div className="premium-note">
        <Icon name="star" size={18} fill />
        <div>
          <b>Modul berbayar termasuk akses Premium</b>
          <p>
            Setelah disetujui dan diterbitkan, modul dapat diunduh pengguna Premium sesuai kuota paketnya. Kreator tetap menetapkan harga satuan untuk pembelian biasa.
          </p>
        </div>
      </div>
    </>
  );
}

function LicenseInfo({ form, setForm }: { form: FormData; setForm: (form: FormData) => void }) {
  const confirmations: [keyof FormData, string][] = [
    ["ownership", "Saya memiliki hak atau izin untuk mendistribusikan materi ini."],
    ["attribution", "Saya bersedia mencantumkan atribusi yang tepat untuk seluruh sumber."],
    ["copyright", "Materi ini tidak dengan sengaja melanggar hak cipta pihak ketiga."],
    ["terms", "Saya menyetujui ketentuan lisensi kreator dan platform EduKit Banua."],
  ];
  return (
    <>
      <FormHeading
        number="05"
        title="Hak Cipta & Lisensi"
        text="Pastikan kepemilikan, izin, dan atribusi dapat diverifikasi."
      />
      <div className="license-explanation">
        <Icon name="shield" size={21} />
        <div>
          <b>Diperiksa dalam proses kurasi</b>
          <p>
            Admin akan memverifikasi klaim kepemilikan, informasi lisensi, dan atribusi kreator
            sebelum produk diterbitkan.
          </p>
        </div>
      </div>
      <label className="field license-text">
        <span>
          Informasi Lisensi <b>*</b>
        </span>
        <textarea
          value={form.license}
          onChange={(event) => setForm({ ...form, license: event.target.value })}
          placeholder="Jelaskan izin penggunaan, pengeditan, distribusi, serta sumber aset pihak ketiga bila ada..."
        />
      </label>
      <div className="confirmation-list">
        {confirmations.map(([key, label]) => (
          <label key={key}>
            <input
              type="checkbox"
              checked={Boolean(form[key])}
              onChange={(event) => setForm({ ...form, [key]: event.target.checked })}
            />
            <span>
              <b>{label}</b>
              <small>Konfirmasi ini wajib sebelum pengajuan dapat dikirim.</small>
            </span>
          </label>
        ))}
      </div>
    </>
  );
}

function FormHeading({ number, title, text }: { number: string; title: string; text: string }) {
  return (
    <div className="form-heading">
      <span>{number}</span>
      <div>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
    </div>
  );
}

function ProductPreview({
  form,
  go,
  saveForm,
  notify,
}: {
  form: FormData;
  go: (page: Page) => void;
  saveForm: (status: "Draft" | "Menunggu Kurasi") => Promise<string>;
  notify: (message: string) => void;
}) {
  const [page, setPage] = useState(0);
  const product = productFromForm(form);
  const submit = async () => {
    const error = await saveForm("Menunggu Kurasi");
    if (error) notify(error);
  };
  return (
    <main>
      <PageHeader
        back={() => go("add")}
        eyebrow="Tampilan sebelum diajukan"
        title="Preview Produk"
        text="Periksa bagaimana informasi dan pratinjau akan terlihat oleh pengunjung."
        action={
          <span className="preview-mode">
            <Icon name="eye" size={15} /> MODE PREVIEW KREATOR
          </span>
        }
      />
      <div className="preview-layout">
        <section className="preview-gallery">
          <div className="large-preview">
            <span className="preview-watermark">PREVIEW • BUKAN FILE LENGKAP</span>
            <ProductCover product={product} large />
            <button
              className="preview-nav prev"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
            >
              <Icon name="back" />
            </button>
            <button
              className="preview-nav next"
              disabled={page === 3}
              onClick={() => setPage(page + 1)}
            >
              <Icon name="arrow" />
            </button>
            <small>Halaman {page + 1} dari 4 preview</small>
          </div>
          <div className="preview-thumbs">
            {[0, 1, 2, 3].map((item) => (
              <button
                key={item}
                className={page === item ? "active" : ""}
                onClick={() => setPage(item)}
              >
                <span>{item + 1}</span>
                <i />
                <i />
              </button>
            ))}
          </div>
          <p className="preview-protection">
            <Icon name="lock" size={15} /> Hanya file preview yang tampil. File produk lengkap tetap
            terlindungi.
          </p>
        </section>
        <section className="preview-summary">
          <div className="preview-tags">
            <span>{product.type}</span>
            <span>{product.level}</span>
          </div>
          <h1>{product.title || "Judul Produk Anda"}</h1>
          <div className="creator-byline">
            <span className="avatar">NR</span>
            <span>
              <small>Dibuat oleh</small>
              <b>Nadia Rahma, S.Pd.</b>
            </span>
          </div>
          <p className="preview-description">
            {product.description || "Deskripsi produk akan tampil di area ini."}
          </p>
          <div className="preview-meta">
            <Meta label="Mata Pelajaran" value={product.subject} />
            <Meta label="Topik" value={product.topic} />
            <Meta label="Format File" value={product.format} />
            <Meta
              label="Editabilitas"
              value={product.editable ? "Editable" : "Belum dikonfirmasi"}
              verified={product.editable}
            />
          </div>
          <div className="preview-price">
            <small>{product.access === "Gratis" ? "Akses materi" : "Harga satuan"}</small>
            <strong>{rupiah(product.price)}</strong>
            <p>{product.license || "Informasi lisensi belum dilengkapi."}</p>
          </div>
          <div className="preview-learning">
            <h3>Tujuan Pembelajaran</h3>
            <p>{product.objective || "Belum dilengkapi."}</p>
            <h3>Relevansi Kurikulum & TPACK</h3>
            <p>
              {product.curriculum || "Belum dilengkapi."} {product.tpack}
            </p>
          </div>
        </section>
      </div>
      <section className="preview-actions">
        <div>
          <Icon name="alert" size={17} />
          <p>
            Preview ini belum dipublikasikan dan hanya digunakan untuk memeriksa kelengkapan
            presentasi produk.
          </p>
        </div>
        <button className="button secondary" onClick={() => go("add")}>
          <Icon name="edit" size={15} /> Edit Produk
        </button>
        <button className="button secondary" onClick={async () => { const error = await saveForm("Draft"); if (error) notify(error); }}>
          Simpan Draft
        </button>
        <button className="button" onClick={submit}>
          Kirim untuk Kurasi <Icon name="arrow" size={15} />
        </button>
      </section>
    </main>
  );
}

function ProductDetail({
  product,
  history,
  go,
  editProduct,
  notify,
}: {
  product: Product;
  history: HistoryEntry[];
  go: (page: Page) => void;
  editProduct: (product: Product) => void;
  notify: (message: string) => void;
}) {
  const timeline = timelineFor(product);
  const primaryAction = () => {
    if (product.status === "Draft" || product.status === "Memerlukan Revisi") {
      editProduct(product);
    } else if (product.status === "Disetujui") {
      notify("Produk telah terbit dan tersedia di katalog pengguna.");
    } else {
      notify("Pengajuan sedang diproses. Informasi akan diperbarui setelah review Admin.");
    }
  };
  return (
    <main>
      <PageHeader
        back={() => go("products")}
        eyebrow={`Produk #EDK-${String(product.id).padStart(4, "0")}`}
        title="Detail Produk Creator"
        text="Pantau informasi dan perjalanan kurasi produk Anda."
        action={<StatusPill status={product.status} />}
      />
      {product.adminNote && (
        <section className={`admin-feedback ${product.status === "Ditolak" ? "rejected" : ""}`}>
          <span>
            <Icon name={product.status === "Ditolak" ? "close" : "alert"} size={19} />
          </span>
          <div>
            <b>
              {product.status === "Ditolak"
                ? "Alasan Penolakan Admin"
                : "Catatan Revisi dari Admin"}
            </b>
            <p>{product.adminNote}</p>
            <small>Keputusan terakhir • {history[0]?.reviewed || "18 Mei 2025"}</small>
          </div>
          {product.status === "Memerlukan Revisi" && (
            <button className="button" onClick={() => editProduct(product)}>
              Perbaiki Produk <Icon name="arrow" size={14} />
            </button>
          )}
        </section>
      )}
      <div className="detail-layout">
        <section className="detail-main">
          <article className="detail-card product-overview">
            <div className="detail-product-top">
              <ProductCover product={product} />
              <div>
                <TypePill type={product.type} />
                <h2>{product.title}</h2>
                <p>{product.description}</p>
                <div className="detail-meta-grid">
                  <Meta label="Jenjang" value={product.level} />
                  <Meta label="Mata Pelajaran" value={product.subject} />
                  <Meta label="Topik" value={product.topic} />
                  <Meta label="Format" value={product.format} />
                  <Meta label="Harga" value={rupiah(product.price)} />
                  <Meta
                    label="Editable"
                    value={product.editable ? "Ya" : "Tidak"}
                    verified={product.editable}
                  />
                </div>
              </div>
            </div>
          </article>
          <article className="detail-card file-card">
            <CardHeading
              icon="file"
              title="Berkas Produk"
              text="File lengkap dan preview yang tersimpan"
            />
            <div className="file-list">
              <div>
                <span>
                  <Icon name="file" size={20} />
                </span>
                <div>
                  <b>{product.mainFile || "Belum ada file"}</b>
                  <small>File produk lengkap • {product.mainSize || "—"} • Akses terlindungi</small>
                </div>
                <StatusPill status={product.mainFile ? "Siap" : "Belum Lengkap"} />
              </div>
              <div>
                <span>
                  <Icon name="eye" size={20} />
                </span>
                <div>
                  <b>{product.hasFilePreview ? "Pratinjau katalog tersedia" : product.previewPath ? product.previewFile : "Belum ada pratinjau"}</b>
                  <small>{product.hasFilePreview ? `${product.previewPageCount} halaman pratinjau` : product.previewPath ? `Berkas pratinjau • ${product.previewSize || "—"}` : "Tambahkan berkas pratinjau"}</small>
                </div>
                <StatusPill status={product.hasFilePreview || product.previewPath ? "Siap" : "Belum Lengkap"} />
              </div>
            </div>
          </article>
          <article className="detail-card learning-card">
            <CardHeading
              icon="book"
              title="Informasi Pembelajaran & Lisensi"
              text="Konteks pedagogis dan izin penggunaan"
            />
            <div>
              <h3>Tujuan Pembelajaran</h3>
              <p>{product.objective}</p>
              <h3>Penggunaan Materi</h3>
              <p>{product.usage}</p>
              <h3>Kurikulum & TPACK</h3>
              <p>
                {product.curriculum} {product.tpack}
              </p>
              <h3>Lisensi</h3>
              <p>{product.license}</p>
            </div>
          </article>
        </section>
        <aside className="detail-aside">
          <section className="status-card">
            <span className="overline">Status pengajuan</span>
            <StatusPill status={product.status} />
            <div className="timeline">
              {timeline.map((item, index) => (
                <article className={item.state} key={item.label}>
                  <span>
                    {item.state === "done" ? (
                      <Icon name="check" size={12} />
                    ) : item.state === "active" ? (
                      <i />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <div>
                    <b>{item.label}</b>
                    <small>{item.text}</small>
                  </div>
                </article>
              ))}
            </div>
            <button className="button wide" onClick={primaryAction}>
              {product.status === "Draft"
                ? "Edit & Ajukan"
                : product.status === "Memerlukan Revisi"
                  ? "Buka Form Revisi"
                  : product.status === "Disetujui"
                    ? "Lihat Produk Terbit"
                    : product.status === "Ditolak"
                      ? "Lihat Alasan"
                      : "Lihat Status Review"}
              <Icon name="arrow" size={14} />
            </button>
          </section>
          <section className="submission-info">
            <h3>Informasi Pengajuan</h3>
            <Meta label="Tanggal diajukan" value={product.submitted} />
            <Meta
              label="Status publikasi"
              value={product.published ? "Diterbitkan" : "Belum diterbitkan"}
            />
            <Meta label="Atribusi" value="Nadia Rahma, S.Pd." />
          </section>
        </aside>
      </div>
    </main>
  );
}

function Revision({
  product,
  products,
  setProducts,
  go,
  notify,
}: {
  product: Product;
  products: Product[];
  setProducts: (products: Product[]) => void;
  go: (page: Page) => void;
  notify: (message: string) => void;
}) {
  const [description, setDescription] = useState(product.description);
  const [objective, setObjective] = useState(product.objective);
  const [license, setLicense] = useState(product.license);
  const [mainFile, setMainFile] = useState(product.mainFile);
  const [mainPath, setMainPath] = useState(product.mainPath ?? "");
  const [previewFile, setPreviewFile] = useState(product.previewFile);
  const [previewPath, setPreviewPath] = useState(product.previewPath ?? "");
  const [checks, setChecks] = useState([false, false, false]);
  const [error, setError] = useState("");
  const save = async (submit: boolean) => {
    if (submit && (!checks.every(Boolean) || !description || !objective || !previewFile)) {
      setError("Selesaikan seluruh perbaikan dan konfirmasi checklist sebelum mengirim ulang.");
      return;
    }
    const updated: Product = {
      ...product,
      description,
      objective,
      license,
      mainFile,
      mainPath,
      previewFile,
      previewPath,
      status: submit ? "Menunggu Kurasi" : "Memerlukan Revisi",
      submitted: submit ? "Hari ini" : product.submitted,
    };
    let saved: Product;
    try {
      const response = await api<{ product: Product }>(`/creator/products/${product.id}`, {
        method: "PUT",
        body: JSON.stringify(updated),
      });
      saved = response.product;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Revisi gagal disimpan.");
      return;
    }
    setProducts(products.map((item) => (item.id === product.id ? saved : item)));
    if (submit) {
      notify("Revisi berhasil dikirim ulang ke antrean kurasi Admin");
      go("products");
    } else {
      notify("Perubahan revisi berhasil disimpan");
    }
  };
  return (
    <main>
      <PageHeader
        back={() => go("detail")}
        eyebrow="Tindak lanjut kurasi"
        title="Revisi Produk"
        text="Perbaiki materi berdasarkan catatan Admin tanpa menghapus riwayat sebelumnya."
        action={<StatusPill status="Memerlukan Revisi" />}
      />
      <section className="admin-feedback">
        <span>
          <Icon name="alert" size={19} />
        </span>
        <div>
          <b>Catatan Admin</b>
          <p>{product.adminNote}</p>
          <small>Catatan ini tidak dapat diubah oleh Kreator.</small>
        </div>
      </section>
      <div className="revision-layout">
        <section className="revision-form">
          <div className="revision-section">
            <FormHeading
              number="01"
              title="Perbaikan Informasi"
              text="Perbarui deskripsi dan tujuan sesuai catatan pemeriksaan."
            />
            <label className="field">
              <span>Deskripsi Produk</span>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </label>
            <label className="field">
              <span>Tujuan Pembelajaran</span>
              <textarea value={objective} onChange={(event) => setObjective(event.target.value)} />
            </label>
            <label className="field">
              <span>Informasi Lisensi</span>
              <textarea value={license} onChange={(event) => setLicense(event.target.value)} />
            </label>
          </div>
          <div className="revision-section">
            <FormHeading
              number="02"
              title="Perbarui Berkas"
              text="Ganti file yang berubah dan pastikan preview mewakili versi terbaru."
            />
            <div className="revision-files">
              <RevisionFile title="File Produk Lengkap" file={mainFile} kind="main" onChange={(name, path) => { setMainFile(name); setMainPath(path); }} />
              <RevisionFile
                title="File Preview Publik"
                file={previewFile}
                kind="preview"
                onChange={(name, path) => { setPreviewFile(name); setPreviewPath(path); }}
              />
            </div>
          </div>
          <div className="revision-section">
            <FormHeading
              number="03"
              title="Checklist Perbaikan"
              text="Pastikan setiap catatan sudah ditangani."
            />
            <div className="revision-checks">
              {[
                "Tujuan pembelajaran telah dibuat lebih terukur.",
                "Petunjuk pada soal 8–10 telah diperjelas.",
                "Preview telah diperbarui sesuai file utama terbaru.",
              ].map((item, index) => (
                <label key={item}>
                  <input
                    type="checkbox"
                    checked={checks[index]}
                    onChange={(event) =>
                      setChecks(
                        checks.map((value, i) => (i === index ? event.target.checked : value)),
                      )
                    }
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>
          </div>
          {error && (
            <div className="form-error form-error-wide">
              <Icon name="alert" size={16} />
              {error}
            </div>
          )}
          <div className="revision-actions">
            <button className="button secondary" onClick={() => save(false)}>
              Simpan Perubahan
            </button>
            <button
              className="button secondary"
              onClick={() => notify("Preview revisi diperbarui dari data terbaru")}
            >
              <Icon name="eye" size={15} /> Preview Revisi
            </button>
            <button className="button" onClick={() => save(true)}>
              Kirim Ulang untuk Kurasi <Icon name="arrow" size={15} />
            </button>
          </div>
        </section>
        <aside className="revision-aside">
          <div>
            <span className="overline">Riwayat tetap tersedia</span>
            <h3>Keputusan sebelumnya</h3>
            <StatusPill status="Memerlukan Revisi" />
            <p>{product.adminNote}</p>
            <small>Riwayat ini tidak akan dihapus saat Anda mengirim versi baru.</small>
          </div>
          <div className="revision-progress">
            <b>{checks.filter(Boolean).length}/3 perbaikan</b>
            <div>
              <i style={{ width: `${(checks.filter(Boolean).length / 3) * 100}%` }} />
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}

function RevisionFile({
  title,
  file,
  kind,
  onChange,
}: {
  title: string;
  file: string;
  kind: "main" | "preview";
  onChange: (name: string, path: string) => void;
}) {
  const [error, setError] = useState("");
  const upload = async (selected?: File) => {
    if (!selected) return;
    const body = new FormData();
    body.append("kind", kind);
    body.append("file", selected);
    try {
      const result = await api<{ name: string; path: string }>("/creator/uploads", { method: "POST", body });
      onChange(result.name, result.path);
      setError("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Gagal mengunggah berkas.");
    }
  };
  return (
    <article>
      <span>
        <Icon name="file" size={20} />
      </span>
      <div>
        <b>{title}</b>
        <small>{file || "Belum ada file"}</small>
        {error && <small className="upload-message error">{error}</small>}
      </div>
      <label>
        <Icon name="upload" size={14} /> Ganti
        <input
          type="file"
          onChange={(event) => upload(event.target.files?.[0])}
        />
      </label>
    </article>
  );
}

function History({
  history,
  products,
  openProduct,
}: {
  history: HistoryEntry[];
  products: Product[];
  openProduct: (product: Product) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Semua Status");
  const [date, setDate] = useState("Semua Tanggal");
  const [expanded, setExpanded] = useState<string | null>(null);
  const filtered = history.filter(
    (entry) =>
      entry.product.toLowerCase().includes(query.toLowerCase()) &&
      (status === "Semua Status" || entry.decision === status) &&
      (date === "Semua Tanggal" ||
        (date === "Mei 2025" && entry.reviewed.includes("Mei")) ||
        (date === "April 2025" && entry.reviewed.includes("Apr"))),
  );
  return (
    <main>
      <PageHeader
        eyebrow="Catatan pemeriksaan"
        title="Riwayat Kurasi"
        text="Pahami keputusan dan masukan Admin untuk setiap pengajuan Anda."
      />
      <section className="toolbar-panel history-toolbar">
        <label className="search-box">
          <Icon name="search" size={18} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari judul produk..."
          />
        </label>
        <Select
          value={status}
          setValue={setStatus}
          options={["Semua Status", "Disetujui", "Memerlukan Revisi", "Ditolak"]}
        />
        <Select
          value={date}
          setValue={setDate}
          options={["Semua Tanggal", "Mei 2025", "April 2025"]}
        />
      </section>
      {filtered.length ? (
        <section className="history-list">
          {filtered.map((entry) => {
            const product = products.find((item) => item.id === entry.productId);
            return (
              <article
                className={`history-card ${expanded === entry.id ? "expanded" : ""}`}
                key={entry.id}
              >
                {product && <ProductCover product={product} />}
                <div className="history-product">
                  <StatusPill status={entry.decision} />
                  <h3>{entry.product}</h3>
                  <small>{entry.id}</small>
                </div>
                <div className="history-dates">
                  <span>
                    <small>Diajukan</small>
                    <b>{entry.submitted}</b>
                  </span>
                  <span>
                    <small>Ditinjau</small>
                    <b>{entry.reviewed}</b>
                  </span>
                </div>
                <div className="history-reviewer">
                  <span className="avatar">{initials(entry.reviewer)}</span>
                  <span>
                    <small>Reviewer</small>
                    <b>{entry.reviewer}</b>
                  </span>
                </div>
                <button onClick={() => setExpanded(expanded === entry.id ? null : entry.id)}>
                  Lihat Detail <Icon name="chevron" size={14} />
                </button>
                {expanded === entry.id && (
                  <div className="history-detail">
                    <div>
                      <span>Catatan keputusan Admin</span>
                      <p>{entry.note}</p>
                    </div>
                    {product && (
                      <button
                        className="button secondary compact"
                        onClick={() => openProduct(product)}
                      >
                        <Icon name="eye" size={14} /> Buka Detail Produk
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      ) : (
        <EmptyState
          icon="history"
          title="Riwayat tidak ditemukan"
          text="Tidak ada keputusan yang sesuai dengan pencarian dan filter."
          action="Reset Filter"
          onAction={() => {
            setQuery("");
            setStatus("Semua Status");
            setDate("Semua Tanggal");
          }}
        />
      )}
    </main>
  );
}

function Sales({ sales: items, products }: { sales: Sale[]; products: Product[] }) {
  const [product, setProduct] = useState("Semua Produk");
  const [date, setDate] = useState("Semua Tanggal");
  const [status, setStatus] = useState("Semua Status");
  const filtered = items.filter(
    (sale) =>
      (product === "Semua Produk" || sale.product === product) &&
      (date === "Semua Tanggal" || sale.dateGroup === date) &&
      (status === "Semua Status" || sale.status === status),
  );
  const completed = filtered.filter((sale) => sale.status === "Selesai");
  const gross = completed.reduce((total, sale) => total + sale.price, 0);
  return (
    <main>
      <PageHeader
        eyebrow="Bagi hasil transparan"
        title="Penjualan & Pendapatan"
        text="Pantau contoh transaksi Pay-per-download. Pembayaran nyata belum diaktifkan."
      />
      <section className="sales-stats">
        <SalesStat
          icon="chart"
          value={String(completed.length)}
          label="Total Penjualan Selesai"
          tone="green"
        />
        <SalesStat icon="money" value={rupiah(gross)} label="Nilai Penjualan Bruto" tone="sage" />
        <SalesStat
          icon="user"
          value={rupiah(gross * 0.8)}
          label="Bagian Kreator • 80%"
          tone="gold"
        />
        <SalesStat
          icon="shield"
          value={rupiah(gross * 0.2)}
          label="Komisi Platform • 20%"
          tone="plain"
        />
      </section>
      <section className="revenue-model">
        <div>
          <span>
            <Icon name="money" size={20} />
          </span>
          <div>
            <span className="overline">Contoh perhitungan</span>
            <h3>Harga Produk Rp50.000</h3>
          </div>
        </div>
        <div className="model-share">
          <span>
            <small>Kreator • 80%</small>
            <b>Rp40.000</b>
          </span>
          <span>
            <small>Platform • 20%</small>
            <b>Rp10.000</b>
          </span>
        </div>
        <p>
          Angka pada akun contoh adalah data demonstrasi. Unduhan gratis tidak termasuk penjualan.
        </p>
      </section>
      <section className="toolbar-panel sales-toolbar">
        <Select
          value={product}
          setValue={setProduct}
          options={[
            "Semua Produk",
            ...products
              .filter((item) => item.access === "Pay-per-download")
              .map((item) => item.title),
          ]}
        />
        <Select
          value={date}
          setValue={setDate}
          options={["Semua Tanggal", "Mei 2025", "April 2025"]}
        />
        <Select
          value={status}
          setValue={setStatus}
          options={["Semua Status", "Selesai", "Diproses", "Dibatalkan"]}
        />
      </section>
      <section className="data-panel sales-table">
        <div className="table-head">
          <span>Transaksi</span>
          <span>Tanggal</span>
          <span>Harga</span>
          <span>Komisi Platform</span>
          <span>Bagian Kreator</span>
          <span>Status</span>
        </div>
        {filtered.map((sale) => (
          <article className="sale-row" key={sale.id}>
            <div>
              <b>{sale.product}</b>
              <small>{sale.id}</small>
            </div>
            <span>{sale.date}</span>
            <b>{rupiah(sale.price)}</b>
            <span>{sale.status === "Selesai" ? rupiah(sale.price * 0.2) : "—"}</span>
            <strong>{sale.status === "Selesai" ? rupiah(sale.price * 0.8) : "—"}</strong>
            <StatusPill status={sale.status} />
          </article>
        ))}
      </section>
      <p className="sales-note">
        <Icon name="alert" size={14} /> Ringkasan ini tidak menyatakan dana dapat langsung ditarik.
        Portal tidak menyediakan fitur payout atau penarikan otomatis.
      </p>
    </main>
  );
}

function SalesStat({
  icon,
  value,
  label,
  tone,
}: {
  icon: string;
  value: string;
  label: string;
  tone: string;
}) {
  return (
    <article>
      <span className={tone}>
        <Icon name={icon} size={20} />
      </span>
      <div>
        <strong>{value}</strong>
        <small>{label}</small>
      </div>
    </article>
  );
}

function Profile({ currentUser, details, updateProfile, products, notify, logout }: { currentUser: CurrentUser | null; details: { profession: string; bio: string }; updateProfile: (details: { name: string; email: string; profession?: string; bio?: string }) => Promise<void>; products: Product[]; notify: (message: string) => void; logout: () => void }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(currentUser?.name ?? "");
  const [email, setEmail] = useState(currentUser?.email ?? "");
  const [bio, setBio] = useState(details.bio);
  const [profession, setProfession] = useState(details.profession);
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setName(currentUser?.name ?? ""); setEmail(currentUser?.email ?? ""); }, [currentUser?.name, currentUser?.email]);
  const save = async () => {
    setBusy(true);
    try { await updateProfile({ name, email, profession, bio }); setEditing(false); setError(""); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Profil gagal disimpan."); }
    finally { setBusy(false); }
  };
  const changePassword = async () => {
    setBusy(true);
    try {
      await api("/account/password", { method: "PUT", body: JSON.stringify({ current_password: currentPassword, password, password_confirmation: confirmPassword }) });
      setCurrentPassword(""); setPassword(""); setConfirmPassword(""); setError(""); notify("Kata sandi berhasil diperbarui");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Kata sandi gagal diperbarui."); }
    finally { setBusy(false); }
  };
  return (
    <main>
      <PageHeader
        eyebrow="Akun kreator"
        title="Profil Creator"
        text="Kelola informasi publik minimal dan keamanan akun Anda."
      />
      <div className="profile-layout">
        <aside className="creator-profile-aside">
          <div className="profile-photo">
            <span>{initials(currentUser?.name ?? "Kreator")}</span>
          </div>
          <h3>{currentUser?.name ?? "Kreator"}</h3>
          <p>{currentUser?.email ?? ""}</p>
          <span className="creator-role-label">
            <Icon name="star" size={13} fill /> KREATOR TERVERIFIKASI
          </span>
          <div className="profile-summary">
            <span>
              <b>{products.length}</b>
              <small>Produk</small>
            </span>
            <span>
              <b>{products.filter((product) => product.published).length}</b>
              <small>Diterbitkan</small>
            </span>
          </div>
          <button className="logout-profile" onClick={logout}>
            <Icon name="logout" size={17} /> Keluar dari akun
          </button>
        </aside>
        <section className="profile-settings">
          <div className="settings-section">
            <div className="settings-heading">
              <div>
                <h2>Informasi Profil</h2>
                <p>Informasi ini digunakan sebagai atribusi pada karya Anda.</p>
              </div>
              <button className="button secondary compact" onClick={() => setEditing(!editing)}>
                <Icon name="edit" size={14} /> {editing ? "Batal" : "Edit Profil"}
              </button>
            </div>
            <div className="settings-fields">
              <label className="field">
                <span>Nama lengkap</span>
                <input
                  disabled={!editing}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
              <label className="field">
                <span>Email</span>
                <input
                  disabled={!editing}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>
              <label className="field full">
                <span>Pendidikan / Profesi</span>
                <input
                  disabled={!editing}
                  value={profession}
                  onChange={(event) => setProfession(event.target.value)}
                />
              </label>
              <label className="field full">
                <span>Biografi singkat</span>
                <textarea
                  disabled={!editing}
                  value={bio}
                  onChange={(event) => setBio(event.target.value)}
                />
              </label>
            </div>
            {editing && (
              <button
                className="button"
                onClick={save}
                disabled={busy}
              >
                Simpan Perubahan
              </button>
            )}
          </div>
          <div className="settings-section">
            <div className="settings-heading">
              <div>
                <h2>Ubah Kata Sandi</h2>
                <p>Gunakan minimal 8 karakter untuk menjaga keamanan akun.</p>
              </div>
            </div>
            <div className="settings-fields">
              <label className="field full"><span>Kata sandi saat ini</span><input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /></label>
              <label className="field">
                <span>Kata sandi baru</span>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Minimal 8 karakter"
                />
              </label>
              <label className="field">
                <span>Konfirmasi kata sandi</span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Ulangi kata sandi"
                />
              </label>
            </div>
            {error && (
              <div className="form-error">
                <Icon name="alert" size={15} />
                {error}
              </div>
            )}
            <button
              className="button secondary"
              onClick={changePassword}
              disabled={busy}
            >
              Perbarui Kata Sandi
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}

function ProductCover({
  product,
  tiny = false,
  small = false,
  large = false,
}: {
  product: Product;
  tiny?: boolean;
  small?: boolean;
  large?: boolean;
}) {
  return (
    <div
      className={`product-cover ${product.palette} ${tiny ? "tiny" : ""} ${small ? "small" : ""} ${large ? "large" : ""}`}
    >
      <div className="cover-brand"><span className="cover-brand-mark">E</span><span>EDUKIT BANUA <b>•</b> KOLEKSI BELAJAR</span></div>
      <span>{(small || tiny ? product.type.split(" ")[0] : product.type).toUpperCase()}</span>
      <strong>{product.topic || "Topik Materi"}</strong>
      <div className="cover-art"><CoverArtwork title={product.title} topic={product.topic} /></div>
      <small>
        {product.subject || "Mata Pelajaran"} <span>•</span> {product.level || "Jenjang"}
      </small>
      <em>Materi siap belajar</em>
    </div>
  );
}

function CardHeading({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <div className="card-heading">
      <span>
        <Icon name={icon} size={18} />
      </span>
      <div>
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  return (
    <span className={`status-pill ${statusClass(status)}`}>
      <i />
      {status}
    </span>
  );
}

function TypePill({ type }: { type: string }) {
  return <span className="type-pill">{type}</span>;
}

function Meta({ label, value, verified }: { label: string; value: string; verified?: boolean }) {
  return (
    <div className="meta">
      <small>{label}</small>
      <b className={verified ? "verified" : ""}>
        {verified && <Icon name="check" size={13} />}
        {value || "Belum dilengkapi"}
      </b>
    </div>
  );
}

function Select({
  value,
  setValue,
  options,
}: {
  value: string;
  setValue: (value: string) => void;
  options: string[];
}) {
  return (
    <select value={value} onChange={(event) => setValue(event.target.value)}>
      {options.map((option) => (
        <option key={option}>{option}</option>
      ))}
    </select>
  );
}

function EmptyState({
  icon,
  title,
  text,
  action,
  onAction,
}: {
  icon: string;
  title: string;
  text: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <div className="empty-state">
      <span>
        <Icon name={icon} size={30} />
      </span>
      <h2>{title}</h2>
      <p>{text}</p>
      <button className="button secondary" onClick={onAction}>
        {action}
      </button>
    </div>
  );
}

function ConfirmModal({
  icon,
  title,
  text,
  confirmLabel,
  danger,
  onCancel,
  onConfirm,
}: {
  icon: string;
  title: string;
  text: string;
  confirmLabel: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="modal-backdrop">
      <div className="confirm-modal" role="dialog" aria-modal="true">
        <button className="modal-close" onClick={onCancel}>
          <Icon name="close" size={18} />
        </button>
        <span className={`modal-icon ${danger ? "danger" : ""}`}>
          <Icon name={icon} size={28} />
        </span>
        <h2>{title}</h2>
        <p>{text}</p>
        <div>
          <button className="button secondary" onClick={onCancel}>
            Batal
          </button>
          <button className={`button ${danger ? "danger-button" : ""}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function Toast({ message }: { message: string }) {
  return (
    <div className="toast">
      <span>
        <Icon name="check" size={15} />
      </span>
      {message}
    </div>
  );
}

function validateStep(step: number, form: FormData) {
  if (
    step === 1 &&
    (!form.title || !form.description || !form.level || !form.subject || !form.topic || !form.type)
  ) {
    return "Lengkapi semua informasi dasar produk sebelum melanjutkan.";
  }
  if (step === 2 && (!form.objective || !form.usage || !form.curriculum || !form.tpack)) {
    return "Lengkapi tujuan, penggunaan, kurikulum, dan relevansi TPACK.";
  }
  if (step === 3 && (!form.mainFile || !form.previewFile || !form.editable)) {
    return "Unggah file utama dan preview, lalu konfirmasi format editable.";
  }
  if (
    step === 4 &&
    form.access === "Pay-per-download" &&
    (form.price < 25000 || form.price > 70000)
  ) {
    return "Harga Pay-per-download harus antara Rp25.000 dan Rp70.000.";
  }
  return "";
}

function completion(form: FormData) {
  const values = [
    form.title,
    form.description,
    form.level,
    form.subject,
    form.topic,
    form.type,
    form.objective,
    form.usage,
    form.curriculum,
    form.tpack,
    form.mainFile,
    form.previewFile,
    form.editable,
    form.license,
    form.ownership,
    form.attribution,
    form.copyright,
    form.terms,
  ];
  return Math.round((values.filter(Boolean).length / values.length) * 100);
}

function productFromForm(form: FormData): Product {
  return {
    id: form.id || 999,
    title: form.title,
    description: form.description,
    level: form.level || "SMP",
    subject: form.subject,
    topic: form.topic,
    type: form.type || "Lainnya",
    format: form.format,
    access: form.access,
    price: form.access === "Gratis" ? 0 : form.price,
    status: "Draft",
    submitted: "Belum diajukan",
    published: false,
    palette: "mint",
    pages: 24,
    mainFile: form.mainFile,
    mainSize: form.mainSize,
    previewFile: form.previewFile,
    previewSize: form.previewSize,
    editable: form.editable,
    objective: form.objective,
    usage: form.usage,
    curriculum: form.curriculum,
    tpack: form.tpack,
    license: form.license,
  };
}

function timelineFor(product: Product) {
  const base = [
    { label: "Draft", text: "Produk dibuat dan disimpan", state: "done" },
    {
      label: "Submitted",
      text: product.status === "Draft" ? "Belum dikirim" : `Diajukan ${product.submitted}`,
      state: product.status === "Draft" ? "waiting" : "done",
    },
    {
      label: "Under Review",
      text:
        product.status === "Sedang Diperiksa"
          ? "Sedang ditinjau Admin"
          : product.status === "Menunggu Kurasi"
            ? "Menunggu giliran"
            : "Pemeriksaan selesai",
      state:
        product.status === "Sedang Diperiksa"
          ? "active"
          : ["Memerlukan Revisi", "Disetujui", "Ditolak"].includes(product.status)
            ? "done"
            : "waiting",
    },
    {
      label:
        product.status === "Memerlukan Revisi"
          ? "Revision Required"
          : product.status === "Ditolak"
            ? "Rejected"
            : "Approved",
      text:
        product.status === "Memerlukan Revisi"
          ? "Perbaikan diperlukan"
          : product.status === "Ditolak"
            ? "Tidak lolos kurasi"
            : product.status === "Disetujui"
              ? "Lolos kurasi Admin"
              : "Menunggu keputusan",
      state: ["Memerlukan Revisi", "Disetujui", "Ditolak"].includes(product.status)
        ? "active"
        : "waiting",
    },
    {
      label: "Published",
      text: product.published ? "Tayang di marketplace" : "Belum diterbitkan",
      state: product.published ? "done" : "waiting",
    },
  ];
  return base;
}

function initials(name: string) {
  return name
    .split(" ")
    .filter((word) => !word.includes("."))
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function statusClass(status: string) {
  if (["Disetujui", "Selesai", "Siap", "Berhasil", "Diterbitkan", "Aktif"].includes(status))
    return "approved";
  if (["Ditolak", "Dibatalkan", "Gagal"].includes(status)) return "rejected";
  if (status === "Memerlukan Revisi") return "revision";
  if (["Sedang Diperiksa", "Diproses"].includes(status)) return "reviewing";
  if (status === "Draft") return "draft";
  if (status === "Belum Lengkap") return "inactive";
  return "pending";
}

export default App;
