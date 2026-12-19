import { notFound } from "next/navigation";
import { moduleOn } from "@/lib/site";
// A piactér a 6. szakaszban készül el. Kikapcsolt modulnál az URL sem érhető el.
export default async function Products() {
  if (!(await moduleOn("marketplace"))) notFound();
  notFound();
}
