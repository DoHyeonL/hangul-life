import { CategoryView } from "@/components/CategoryView";
import { categoryParams, resolveCategory } from "@/lib/routes";

export const generateStaticParams = categoryParams;
// 카테고리 8개는 모두 미리 만들어 두니까, 주소를 읽는 동안 기다려도 괜찮아요
export const instant = false;

export default async function Page({ params }: PageProps<"/topics/[category]">) {
  return <CategoryView id={await resolveCategory(params)} />;
}
