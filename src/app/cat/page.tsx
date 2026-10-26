import PetDepartmentRoute, { petDepartmentMetadata } from "@/components/pet-department/PetDepartmentRoute"

/**
 * ============================================================
 * CATS DEPARTMENT
 * ============================================================
 *
 * The shared ZIP store design, using the existing cat life-stage images — see
 * app/dog/page.tsx and PetDepartmentRoute.
 *
 * The cat store will read lighter than the dog one, and that is the catalogue
 * being described honestly rather than a fault: far fewer cat products across
 * fewer departments, so the aisles, the shortlist tabs and the need finder all
 * offer less. Every one of those is derived from what is in stock, so they
 * grow on their own as the cat range does.
 */
export const generateMetadata = () => petDepartmentMetadata("cats")

export default function CatCategoryPage() {
  return <PetDepartmentRoute pet="cats" />
}
