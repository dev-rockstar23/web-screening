import { Navbar } from "@/components/Navbar";

export default function LibraryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Navbar />
      {/* pt-14 for mobile top bar, pt-16 for desktop top nav, pb for mobile bottom nav */}
      <main className="pt-14 md:pt-16 pb-bottom-nav md:pb-0 min-h-screen bg-[#0a0a0a]">
        {children}
      </main>
    </>
  );
}
