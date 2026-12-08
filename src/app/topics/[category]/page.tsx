import { CategoryView } from "@/components/CategoryView";
import { categoryParams, resolveCategory } from "@/lib/routes";

export const generateStaticParams = categoryParams;

export default async function Page({ params }: PageProps<"/topics/[category]">) {
  return <CategoryView id={await resolveCategory(params)} />;
}
