import { notFound } from "next/navigation";
const routes = [
  "employees",
  "schedule",
  "tasks",
  "checklists",
  "inventory",
  "purchasing",
  "reports",
  "settings",
];
export const dynamicParams = false;
export function generateStaticParams() {
  return [{ route: [] }, ...routes.map((route) => ({ route: [route] }))];
}
export default async function Page({
  params,
}: {
  params: Promise<{ route?: string[] }>;
}) {
  const { route } = await params;
  if (route?.length && (route.length !== 1 || !routes.includes(route[0])))
    notFound();
  return null;
}
