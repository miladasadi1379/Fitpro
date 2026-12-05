import { createClient } from '@/src/utils/supabase/server';
import SecOne from '@/src/components/main/SectionOne';
import SecTwo from '@/src/components/main/SectionTwo';
import SecThree from '@/src/components/main/SectionThree';
import SecFour from '@/src/components/main/SectionFour';
import SecFive from '@/src/components/main/SectionFive';

export default function Home() {
  return (
    <main>
      <SecOne />
      <SecTwo />
      <SecThree />
      <SecFour />
      <SecFive />
    </main>
  );
}


