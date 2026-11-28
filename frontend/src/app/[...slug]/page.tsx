import Portal from "@/components/Portal";

export default async function RoutedPage({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  return <Portal route={"/" + slug.join("/")} />;
}
