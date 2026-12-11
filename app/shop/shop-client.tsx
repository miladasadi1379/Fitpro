"use client";

/** کلاینت فروشگاه: تب دوره/رژیم، جست‌وجو، افزودن به سبد و خرید. */

import {
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  IconBarbell,
  IconChevronLeft,
  IconChevronRight,
  IconCheck,
  IconGift,
  IconShoppingBag,
  IconSortAscending,
  IconSortDescending,
  IconSparkles,
  IconToolsKitchen2,
  IconTrash,
  IconCash,
} from "@tabler/icons-react";

import {
  addToCart,
  removeFromCart,
  useCart,
  type CartItem,
} from "@/src/lib/cart";
import { createOrder } from "@/src/lib/dashboard/actions";
import { faNum, formatToman } from "@/src/lib/dashboard/date";
import { TomanPrice } from "@/src/components/ui/toman-price";
import Breadcrumb from "@/src/components/ui/breadcrumb";
import type { ShopData, UserPurchases } from "@/src/lib/dashboard/queries";
import type { DietPlanRow, ProgramRow } from "@/src/lib/dashboard/types";

const goalLabels: Record<string, string> = {
  lose: "کاهش وزن",
  muscle: "عضله‌سازی",
  fit: "تناسب اندام",
  health: "سلامت روزانه",
};

const levelLabels: Record<string, string> = {
  beginner: "مبتدی",
  intermediate: "متوسط",
  advanced: "پیشرفته",
};

const kindLabels: Record<string, string> = {
  cut: "رژیم کات",
  bulk: "رژیم حجم",
  maintain: "رژیم تثبیت",
};

type Filter = "all" | "program" | "diet";
type Sort = "featured" | "price-asc" | "price-desc" | "title";

const PER_PAGE = 12;

const filters: { key: Filter; label: string }[] = [
  { key: "all", label: "همه" },
  { key: "program", label: "برنامه‌های تمرینی" },
  { key: "diet", label: "رژیم‌های غذایی" },
];

const sorts: { key: Sort; label: string }[] = [
  { key: "featured", label: "پیشنهاد ما" },
  { key: "price-asc", label: "ارزان‌ترین" },
  { key: "price-desc", label: "گران‌ترین" },
  { key: "title", label: "حروف الفبا" },
];

type ShopItem =
  | {
      key: string;
      type: "program";
      id: string;
      title: string;
      description: string;
      price: number;
      chips: string[];
      coverUrl: string | null;
      program: ProgramRow;
    }
  | {
      key: string;
      type: "diet";
      id: string;
      title: string;
      description: string;
      price: number;
      chips: string[];
      coverUrl: null;
      diet: DietPlanRow;
    };

function pageList(current: number, total: number) {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  return [...pages]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);
}

/** نمایش دوره/رژیم با جست‌وجو، سبد و خرید. */
export function ShopClient({
  data,
  userPurchases,
}: {
  data: ShopData;
  userPurchases: UserPurchases | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("featured");
  const [page, setPage] = useState(1);
  const listRef = useRef<HTMLDivElement>(null);
  const cart = useCart();
  // مهمان می‌تواند کالا را به سبد اضافه کند؛ فقط برای تکمیل خرید باید وارد شود.
  const loggedIn = userPurchases !== null;

  function requireLogin() {
    if (loggedIn) return false;
    toast.info("برای تکمیل خرید وارد حساب کاربری شوید.");
    router.push(`/login?next=${encodeURIComponent("/shop")}`);
    return true;
  }

  const cartKeys = useMemo(() => new Set(cart.map((item) => item.key)), [cart]);
  const cartTotal = cart.reduce((sum, item) => sum + item.price, 0);

  const purchasedProgramIds = useMemo(
    () => new Set(userPurchases?.activeProgramIds ?? []),
    [userPurchases?.activeProgramIds],
  );
  const purchasedDietIds = useMemo(
    () => new Set(userPurchases?.activeDietIds ?? []),
    [userPurchases?.activeDietIds],
  );

  function isPurchased(item: ShopItem) {
    if (item.type === "program") return purchasedProgramIds.has(item.id);
    return purchasedDietIds.has(item.id);
  }

  function add(item: ShopItem) {
    if (isPurchased(item)) {
      toast.info("این محصول قبلاً خریداری شده است.");
      return;
    }
    const added = addToCart({
      key: item.key,
      type: item.type,
      id: item.id,
      title: item.title,
      price: item.price,
      coverUrl: item.coverUrl,
    });
    if (added) {
      toast.success("به سبد خرید اضافه شد.");
    } else {
      toast.info("این محصول از قبل در سبد خرید است.");
    }
  }

  function checkout(item: CartItem) {
    if (requireLogin()) return;
    setBusyId(item.key);
    startTransition(async () => {
      const result = await createOrder(
        item.type === "program"
          ? {
              kind: "course",
              title: item.title,
              priceToman: item.price,
              programId: item.id,
            }
          : {
              kind: "service",
              title: item.title,
              priceToman: 0,
              dietId: item.id,
            },
      );
      if (result.ok) {
        removeFromCart(item.key);
        toast.success("سفارش ثبت شد.");
        router.push("/dashboard/mycart");
      } else {
        toast.error(result.error);
        setBusyId(null);
        // شاید محصول در جای دیگری خریده شده؛ وضعیت «خریداری شده» را به‌روز کن
        router.refresh();
      }
    });
  }

  async function checkoutAll() {
    if (cart.length === 0) return;
    if (requireLogin()) return;
    setBusyId("all");
    startTransition(async () => {
      let failed = false;
      for (const item of cart) {
        const result = await createOrder(
          item.type === "program"
            ? {
                kind: "course",
                title: item.title,
                priceToman: item.price,
                programId: item.id,
              }
            : {
                kind: "service",
                title: item.title,
                priceToman: 0,
                dietId: item.id,
              },
        );
        if (!result.ok) {
          failed = true;
          toast.error(`${item.title}: ${result.error}`);
        }
        removeFromCart(item.key);
      }
      if (!failed) {
        toast.success("همه‌ی سفارش‌ها ثبت شدند.");
        router.push("/dashboard/mycart");
      } else {
        router.refresh();
      }
      setBusyId(null);
    });
  }

  const items = useMemo<ShopItem[]>(() => {
    const programItems: ShopItem[] = data.programs.map((program) => ({
      key: `program-${program.id}`,
      type: "program",
      id: program.id,
      title: program.title,
      description: program.description ?? "",
      price: program.price_toman,
      coverUrl: program.cover_url,
      chips: [
        ...(program.goal ? [goalLabels[program.goal] ?? program.goal] : []),
        ...(program.level ? [levelLabels[program.level] ?? program.level] : []),
        ...(program.duration_weeks
          ? [`${faNum(program.duration_weeks)} هفته`]
          : []),
        ...(program.sessions_count
          ? [`${faNum(program.sessions_count)} جلسه`]
          : []),
        ...(program.coach_name ? [`مربی: ${program.coach_name}`] : []),
      ],
      program,
    }));

    const dietItems: ShopItem[] = data.diets.map((diet) => ({
      key: `diet-${diet.id}`,
      type: "diet",
      id: diet.id,
      title: diet.title,
      description: diet.description ?? "",
      price: 0,
      coverUrl: null,
      chips: [
        ...(diet.kind ? [kindLabels[diet.kind] ?? diet.kind] : []),
        ...(diet.target_calories
          ? [`${faNum(diet.target_calories)} کالری`]
          : []),
        ...(diet.nutritionist_name ? [diet.nutritionist_name] : []),
      ],
      diet,
    }));

    return [...programItems, ...dietItems];
  }, [data]);

  const visible = useMemo(() => {
    const filtered = items.filter(
      (item) => filter === "all" || item.type === filter,
    );
    const sorted = [...filtered];
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    if (sort === "title")
      sorted.sort((a, b) => a.title.localeCompare(b.title, "fa"));
    return sorted;
  }, [items, filter, sort]);

  const totalPages = Math.max(1, Math.ceil(visible.length / PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PER_PAGE;
  const pageItems = visible.slice(start, start + PER_PAGE);
  const paidCount = items.filter((item) => item.price > 0).length;
  const freeCount = items.length - paidCount;

  function changeFilter(next: Filter) {
    setFilter(next);
    setPage(1);
  }

  function changeSort(next: Sort) {
    setSort(next);
    setPage(1);
  }

  function goTo(next: number) {
    setPage(next);
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <main className="BYekan min-h-screen px-4 pb-28 pt-28 md:px-8 md:pb-10 md:pt-32 md:mt-6 max-sm:mt-0 max-sm:mb-10 fp-glow">
      <div className="mx-auto max-w-6xl space-y-6">
        <Breadcrumb items={[{ label: "فروشگاه" }]} />

        {/* هدر */}
        <section className="dash-card fp-glow relative overflow-hidden rounded-3xl p-6 md:p-9">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-xl">
              <span className="dash-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold">
                <IconSparkles size={13} stroke={2} />
                فروشگاه FitPro
              </span>
              <h1 className="dash-heading mt-4 text-2xl font-extrabold leading-tight md:text-3xl">
                برنامه‌های تمرینی و رژیم‌های غذایی
              </h1>
              <p className="dash-muted mt-2 text-xs leading-relaxed md:text-sm">
                برنامه‌های منتشرشده‌ی مربی‌ها و رژیم‌های غذایی متخصصان تغذیه.
                سفارش ثبت می‌شود و وضعیتش را در «خریدهای من» دنبال می‌کنید.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Link
                  href="/dashboard/mycart"
                  className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
                >
                  خریدهای من
                  <IconChevronLeft size={15} />
                </Link>
                <a
                  href="#shop-list"
                  className="dash-control inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
                >
                  مشاهده‌ی محصولات
                </a>
              </div>
            </div>

            <div className="grid w-full max-w-xs grid-cols-2 gap-2.5">
              <Stat
                label="برنامه‌های تمرینی"
                value={faNum(data.programs.length)}
                icon={<IconBarbell size={18} stroke={1.8} />}
              />
              <Stat
                label="رژیم‌های غذایی"
                value={faNum(data.diets.length)}
                icon={<IconToolsKitchen2 size={18} stroke={1.8} />}
              />
              <Stat
                label="رایگان"
                value={faNum(freeCount)}
                icon={<IconGift size={18} stroke={1.8} />}
              />
              <Stat
                label="پولی"
                value={faNum(paidCount)}
                icon={<IconCash size={18} stroke={1.8} />}
              />
            </div>
          </div>
        </section>

        {/* فیلتر و مرتب‌سازی */}
        <div
          id="shop-list"
          className="dash-card flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {filters.map((option) => {
              const active = filter === option.key;
              return (
                <button
                  key={option.key}
                  onClick={() => changeFilter(option.key)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[11px] font-bold transition ${
                    active
                      ? "bg-[var(--hero-accent)] text-[var(--hero-accent-ink)] shadow-[var(--btn-glow)]"
                      : "dash-muted hover:bg-[var(--dash-chip-bg)]"
                  }`}
                >
                  {option.key === "program" && (
                    <IconBarbell size={14} stroke={1.9} />
                  )}
                  {option.key === "diet" && (
                    <IconToolsKitchen2 size={14} stroke={1.9} />
                  )}
                  {option.label}
                  <span
                    className={`text-[10px] ${active ? "opacity-70" : "opacity-60"}`}
                  >
                    {faNum(
                      option.key === "all"
                        ? items.length
                        : items.filter((item) => item.type === option.key)
                            .length,
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="dash-muted flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="hidden sm:inline">مرتب‌سازی:</span>
            {sorts.map((option) => {
              const active = sort === option.key;
              return (
                <button
                  key={option.key}
                  onClick={() => changeSort(option.key)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold transition ${
                    active
                      ? "bg-[var(--dash-chip-bg)] text-[var(--dash-chip-ink)] ring-1 ring-[var(--dash-line)]"
                      : "hover:bg-[var(--dash-chip-bg)]"
                  }`}
                >
                  {option.key === "price-asc" && (
                    <IconSortAscending size={13} stroke={2} />
                  )}
                  {option.key === "price-desc" && (
                    <IconSortDescending size={13} stroke={2} />
                  )}
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* لیست محصولات */}
        {pageItems.length === 0 ? (
          <div className="dash-card rounded-2xl p-10 text-center">
            <p className="dash-muted text-sm">
              هنوز محصول منتشرشده‌ای در این دسته نیست.
            </p>
          </div>
        ) : (
          <div
            ref={listRef}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {pageItems.map((item) => {
              const isProgram = item.type === "program";
              const inCart = cartKeys.has(item.key);
              return (
                <article
                  key={item.key}
                  className="dash-card group relative flex flex-col overflow-hidden rounded-3xl transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_26px_50px_-30px_rgba(28,58,39,0.45)]"
                >
                  {/* کاور */}

                  <div
                    className="relative h-28 overflow-hidden"
                    style={
                      item.coverUrl
                        ? {
                            backgroundImage: `linear-gradient(180deg, rgba(5,15,10,0.15), rgba(5,15,10,0.6)), url(${item.coverUrl})`,
                            backgroundSize: "cover",
                            backgroundPosition: "center",
                          }
                        : {
                            backgroundImage: isProgram
                              ? "radial-gradient(120% 120% at 15% 0%, rgba(183,238,204,0.95) 0%, rgba(22,163,74,0.85) 45%, rgba(19,41,28,0.98) 100%)"
                              : "radial-gradient(120% 120% at 85% 0%, rgba(255,248,226,0.95) 0%, rgba(22,163,74,0.55) 45%, rgba(19,41,28,0.98) 100%)",
                          }
                    }
                  >
                    <div
                      className="absolute inset-0 opacity-40"
                      style={{
                        backgroundImage:
                          "radial-gradient(rgba(255,255,255,0.55) 1px, transparent 1px)",
                        backgroundSize: "14px 14px",
                      }}
                    />
                    <div className="absolute inset-0 flex items-center justify-between p-4">
                      <span className="inline-flex size-10 items-center justify-center mb-3 rounded-2xl bg-white/20 text-white backdrop-blur-sm ring-1 ring-white/30">
                        {isProgram ? (
                          <IconBarbell size={25} stroke={1.3} />
                        ) : (
                          <IconToolsKitchen2 size={20} stroke={1.8} />
                        )}
                      </span>
                      <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-sm ring-1 ring-white/30 ">
                        {isProgram ? "برنامه‌ی تمرینی" : "رژیم غذایی"}
                      </span>
                    </div>
                    <div className="absolute inset-x-4 bottom-3 mt-2">
                      <h3
                        className={`line-clamp-1 text-sm font-extrabold text-white drop-shadow-sm transition group-hover:underline ${
                          isProgram ? "mt-5 md:mt-5" : "mt-2"
                        }`}
                      >
                        {item.title}
                      </h3>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col gap-3 p-4">
                    <p className="dash-muted line-clamp-2 min-h-[2.5rem] text-[11px] leading-relaxed">
                      {item.description ||
                        "توضیحی برای این محصول ثبت نشده است."}
                    </p>

                    {item.chips.length > 0 && (
                      <div className="dash-muted flex flex-wrap gap-1.5 text-[10px]">
                        {item.chips.map((chip) => (
                          <span
                            key={chip}
                            className="dash-chip rounded-md px-2 py-0.5"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="relative z-10 mt-auto flex items-center justify-between gap-2 border-t border-[var(--dash-line)] pt-3">
                      <TomanPrice value={item.price} className="dash-heading" />
                      {isPurchased(item) ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--hero-accent)] px-2.5 py-2 text-[11px] font-bold text-[var(--hero-accent-ink)] ring-1 ring-[var(--hero-accent)]">
                          <IconCheck size={13} stroke={2.4} />
                          خریداری شده
                        </span>
                      ) : inCart ? (
                        <div className="flex items-center gap-1">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--dash-chip-bg)] px-2.5 py-2 text-[11px] font-bold text-[var(--dash-chip-ink)] ring-1 ring-[var(--dash-line)]">
                            <IconCheck size={13} stroke={2.4} />
                            در سبد
                          </span>
                          <button
                            onClick={() => removeFromCart(item.key)}
                            aria-label="حذف از سبد خرید"
                            className="dash-muted inline-flex size-8 items-center justify-center rounded-lg transition hover:bg-[var(--dash-chip-bg)] hover:text-red-500"
                          >
                            <IconTrash size={14} stroke={1.9} />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => add(item)}
                          className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[11px] font-bold"
                        >
                          <IconShoppingBag size={14} stroke={2} />
                          افزودن به سبد
                        </button>
                      )}
                    </div>
                  </div>

                  {/* کل کارت قابل کلیک است: برنامه → صفحه‌ی دوره، رژیم → صفحه‌ی رژیم */}
                  <Link
                    href={
                      isProgram
                        ? `/shop/program/${item.id}`
                        : `/shop/diet/${item.id}`
                    }
                    aria-label={`مشاهده‌ی ${item.title}`}
                    className="absolute inset-0 z-0 rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hero-accent)]"
                  />
                </article>
              );
            })}
          </div>
        )}

        {/* صفحه‌بندی */}
        {visible.length > PER_PAGE && (
          <nav
            aria-label="صفحه‌بندی محصولات"
            className="flex flex-col items-center justify-between gap-3 sm:flex-row"
          >
            <p className="dash-muted text-[11px]">
              نمایش {faNum(start + 1)} تا{" "}
              {faNum(Math.min(start + PER_PAGE, visible.length))} از{" "}
              {faNum(visible.length)} محصول
            </p>
            <div className="flex items-center gap-1.5">
              <PageButton
                disabled={currentPage === 1}
                onClick={() => goTo(currentPage - 1)}
                label="قبلی"
              >
                <IconChevronRight size={15} stroke={2} />
              </PageButton>

              {pageList(currentPage, totalPages).map((number, index, all) => (
                <span key={number} className="flex items-center gap-1.5">
                  {index > 0 && all[index - 1] !== number - 1 && (
                    <span className="dash-muted px-0.5 text-[11px]">…</span>
                  )}
                  <button
                    onClick={() => goTo(number)}
                    aria-current={number === currentPage ? "page" : undefined}
                    className={`size-8 rounded-lg text-[11px] font-bold transition ${
                      number === currentPage
                        ? "bg-[var(--hero-accent)] text-[var(--hero-accent-ink)] shadow-[var(--btn-glow)]"
                        : "dash-control hover:bg-[var(--dash-chip-bg)]"
                    }`}
                  >
                    {faNum(number)}
                  </button>
                </span>
              ))}

              <PageButton
                disabled={currentPage === totalPages}
                onClick={() => goTo(currentPage + 1)}
                label="بعدی"
              >
                <IconChevronLeft size={15} stroke={2} />
              </PageButton>
            </div>
          </nav>
        )}

        {/* سبد خرید */}
        <section
          id="shop-cart"
          className="dash-card scroll-mt-32 rounded-3xl p-4 md:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="dash-heading flex items-center gap-2 text-sm font-extrabold">
              <IconShoppingBag size={17} stroke={1.9} />
              سبد خرید
              <span className="dash-chip rounded-full px-2 py-0.5 text-[10px] font-bold">
                {faNum(cart.length)} محصول
              </span>
            </h2>
            {cart.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="dash-muted text-[11px] font-bold">
                  جمع: {formatToman(cartTotal)}
                </span>
                <button
                  onClick={checkoutAll}
                  disabled={busyId === "all" || pending}
                  className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-bold disabled:opacity-60"
                >
                  {busyId === "all" ? "در حال ثبت…" : "ثبت همه سفارش‌ها"}
                </button>
              </div>
            )}
          </div>

          {cart.length === 0 ? (
            <p className="dash-muted mt-3 text-[11px] leading-relaxed">
              هنوز محصولی انتخاب نکرده‌اید. با دکمه‌ی «افزودن به سبد» محصول‌ها
              را اینجا جمع کنید و بعد ثبت سفارش بزنید.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--dash-line)]">
              {cart.map((item) => {
                const isBusy = busyId === item.key;
                return (
                  <li
                    key={item.key}
                    className="flex flex-wrap items-center gap-3 py-3"
                  >
                    <span className="dash-control inline-flex size-9 shrink-0 items-center justify-center rounded-xl">
                      {item.type === "program" ? (
                        <IconBarbell size={16} stroke={1.9} />
                      ) : (
                        <IconToolsKitchen2 size={16} stroke={1.9} />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="dash-heading truncate text-[12px] font-bold">
                        {item.title}
                      </p>
                      <p className="dash-muted text-[10px]">
                        {item.type === "program"
                          ? "برنامه‌ی تمرینی"
                          : "رژیم غذایی"}
                      </p>
                    </div>
                    <span className="dash-heading text-[12px] font-extrabold">
                      {item.price > 0 ? formatToman(item.price) : "رایگان"}
                    </span>
                    <button
                      onClick={() => checkout(item)}
                      disabled={pending || isBusy}
                      className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-bold disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isBusy ? "در حال ثبت…" : "ثبت سفارش"}
                    </button>
                    <button
                      onClick={() => removeFromCart(item.key)}
                      aria-label="حذف از سبد خرید"
                      className="dash-muted inline-flex size-8 items-center justify-center rounded-lg transition hover:bg-[var(--dash-chip-bg)] hover:text-red-500"
                    >
                      <IconTrash size={14} stroke={1.9} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

function Stat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: ReactNode;
}) {
  return (
    <div className="dash-control rounded-2xl p-3">
      <span className="dash-muted flex items-center gap-1.5 text-[10px] font-bold">
        {icon}
        {label}
      </span>
      <span className="dash-heading mt-1 block text-lg font-extrabold">
        {value}
      </span>
    </div>
  );
}

function PageButton({
  children,
  label,
  disabled,
  onClick,
}: {
  children: ReactNode;
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="dash-control inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition hover:bg-[var(--dash-chip-bg)] disabled:cursor-not-allowed disabled:opacity-40"
    >
      {label}
      {children}
    </button>
  );
}
