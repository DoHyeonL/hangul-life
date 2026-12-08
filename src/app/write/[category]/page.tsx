import { TopicPlay } from "@/components/TopicPlay";
import { categoryParams, resolveCategory } from "@/lib/routes";

export const generateStaticParams = categoryParams;

export default async function Page({ params }: PageProps<"/write/[category]">) {
  return <TopicPlay mode="write" id={await resolveCategory(params)} />;
}
