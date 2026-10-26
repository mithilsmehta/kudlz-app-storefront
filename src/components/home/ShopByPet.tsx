"use client"

import Link from "next/link"
import { ArrowRight } from "@/components/icons"
import { useHomepageField } from "@/lib/useSiteContent"
import ReferenceAnimation from "./ReferenceAnimation"

export default function ShopByPet() {
  const heading = useHomepageField("shopByPetTitle", "Shop by pet")
  return <section id="pets" className="chapter"><div className="pets wrap">
    <div className="row-head"><h2 className="h-md">{heading}</h2></div>
    <div className="pets-grid">
      <Link href="/dog" className="pet-card sq"><ReferenceAnimation directory="/images/pets/dog-tug" layers="dog_" className="pc-pet dog-tug" label="A happy hound playing tug-of-war with a rope toy" /><span className="pc-copy"><small>For dogs</small><b>For good dogs and their humans</b><span className="link">Explore dogs<ArrowRight className="ico" aria-hidden="true" /></span></span></Link>
      <Link href="/cat" className="pet-card sq cat"><ReferenceAnimation directory="/images/pets/cat-yarn" layers="yarn_,cat_" className="pc-pet cat-yarn" label="An orange tabby cat playing with a dangling ball of yarn" /><span className="pc-copy"><small>For cats</small><b>For curious cats and their staff</b><span className="link">Explore cats<ArrowRight className="ico" aria-hidden="true" /></span></span></Link>
    </div>
  </div></section>
}
