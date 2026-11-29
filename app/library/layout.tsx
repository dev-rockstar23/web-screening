import { Navbar } from "@/components/Navbar";

export default function LibraryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Navbar />
      <main className="pt-16 min-h-screen bg-cinema-bg">{children}</main>
    </>
  );
}
