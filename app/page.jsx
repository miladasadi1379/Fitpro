/** صفحه اصلی سایت: هیرو سه‌بعدی + بخش‌های معرفی (SecTwo…SecFive) + مطالب. */
import { Suspense } from "react";
import Link from "next/link";
import { IconBook2 } from "@tabler/icons-react";

import HeroThreeD from "@/src/components/main/HeroThreeD";
import SecTwo from "@/src/components/main/SectionTwo";
import SecThree from "@/src/components/main/SectionThree";
import SecFour from "@/src/components/main/SectionFour";
import SecFive from "@/src/components/main/SectionFive";
import { HomePosts, PostsSkeleton } from "@/src/components/main/home-posts";

export default function Home() {
  return (
    <main>
      <HeroThreeD />
      <SecTwo />
      <SecThree />
      <SectionPosts />
      <SecFour />
      <SecFive />
    </main>
  );
}

/** مطالب منتشرشده؛ برای کاربر واردشده و مهمان یکسان نمایش داده می‌شود. */
function SectionPosts() {
  return (
    <section
      aria-labelledby="home-posts-heading"
      className="w-full px-4 pb-16 sm:px-6 lg:px-10"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="hero-badge inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold">
              <IconBook2 className="h-3.5 w-3.5" stroke={2} />
              کتابخانه فیت پرو
            </span>
            <h2
              id="home-posts-heading"
              className="fp-heading mt-3 text-2xl font-extrabold sm:text-3xl"
            >
              تازه‌ترین مطالب
            </h2>
          </div>
          <Link
            href="/fitness"
            className="fp-meta text-[12px] font-bold underline decoration-[var(--sage)] underline-offset-4"
          >
            همه‌ی مطالب
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Suspense fallback={<PostsSkeleton />}>
            <HomePosts />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
