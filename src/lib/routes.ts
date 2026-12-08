import { notFound } from "next/navigation";
import { CATEGORIES, getCategory } from "@/data/words";

export const categoryParams = () => CATEGORIES.map((c) => ({ category: c.id }));

export async function resolveCategory(params: Promise<{ category: string }>) {
  const { category } = await params;
  if (!getCategory(category)) notFound();
  return category;
}
