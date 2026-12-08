import { TopicPlay } from "@/components/TopicPlay";
import { categoryParams, resolveCategory } from "@/lib/routes";

export const generateStaticParams = categoryParams;

export default async function Page({ params }: PageProps<"/shoot/[category]">) {
  return <TopicPlay mode="shoot" id={await resolveCategory(params)} />;
}
