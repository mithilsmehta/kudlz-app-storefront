"use client"

import Image from "next/image"
import Link from "next/link"
import { ArrowRight } from "@/components/icons"
import { useHomeCopy, useHomepage, useHomepageField } from "@/lib/useSiteContent"
import ReferenceAnimation from "./ReferenceAnimation"

export default function ShopByPet() {
  const t = useHomeCopy()
  const heading = useHomepageField("shopByPetTitle", "Shop by pet")
  // Pictures from Strapi replace the animations only when animations are switched off.
  const stillPictures = useHomepage()?.playHomeAnimations === false
  const dogPicture = useHomepageField("dogCardImageUrl", "")
  const catPicture = useHomepageField("catCardImageUrl", "")
  const dogImage = stillPictures ? dogPicture : ""
  const catImage = stillPictures ? catPicture : ""
  const dogEyebrow = useHomepageField("dogCardEyebrow", "For dogs")
  const dogTitle = useHomepageField("dogCardTitle", "For good dogs and their humans")
  const dogLink = useHomepageField("dogCardLinkLabel", "Explore dogs")
  const catEyebrow = useHomepageField("catCardEyebrow", "For cats")
  const catTitle = useHomepageField("catCardTitle", "For curious cats and their staff")
  const catLink = useHomepageField("catCardLinkLabel", "Explore cats")
  return <section id="pets" className="chapter"><div className="pets wrap">
    <div className="row-head"><h2 className="h-md">{heading}</h2></div>
    <div className="pets-grid">
      <Link prefetch={false} href="/dog" className="pet-card sq">{dogImage ? <Image className="pc-pet" src={dogImage} alt="" width={640} height={640} style={{ objectFit: "contain" }} /> : <ReferenceAnimation name="dog-tug" directory="/images/pets/dog-tug" layers="dog_" className="pc-pet dog-tug" label={t("pets.dog-tug-label", "A happy hound playing tug-of-war with a rope toy")} />}<span className="pc-copy"><small>{dogEyebrow}</small><b>{dogTitle}</b><span className="link">{dogLink}<ArrowRight className="ico" aria-hidden="true" /></span></span></Link>
      <Link prefetch={false} href="/cat" className="pet-card sq cat">{catImage ? <Image className="pc-pet" src={catImage} alt="" width={640} height={640} style={{ objectFit: "contain" }} /> : <ReferenceAnimation name="cat-yarn" directory="/images/pets/cat-yarn" layers="yarn_,cat_" className="pc-pet cat-yarn" label={t("pets.cat-yarn-label", "An orange tabby cat playing with a dangling ball of yarn")} />}<span className="pc-copy"><small>{catEyebrow}</small><b>{catTitle}</b><span className="link">{catLink}<ArrowRight className="ico" aria-hidden="true" /></span></span></Link>
    </div>
  </div></section>
}
