import PetDepartmentRoute, { petDepartmentMetadata } from "@/components/pet-department/PetDepartmentRoute"

/**
 * ============================================================
 * DOGS DEPARTMENT
 * ============================================================
 *
 * The Dog Store: components/pet-department/PetDepartmentPage with dogs content.
 * app/cat/page.tsx is the same page with cats content. The SEO, JSON-LD, FAQ
 * and content resolution both share live in PetDepartmentRoute.
 */
export const generateMetadata = () => petDepartmentMetadata("dogs")

export default function DogCategoryPage() {
  return <PetDepartmentRoute pet="dogs" />
}
