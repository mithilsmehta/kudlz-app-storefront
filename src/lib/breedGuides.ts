/**
 * Long-form breed guides and FAQs for /shop-by-need/[slug], keyed by breed slug.
 *
 * Copy supplied by the Kudlz content team (one PDF per breed). This is the
 * fallback: a Strapi Category SEO entry for the same slug replaces the guide
 * (seoContent) and/or the FAQs whenever it has them.
 *
 * `content` is Markdown, rendered by components/seo/SeoContent; FAQ answers
 * are inline Markdown, rendered by components/seo/FaqSection.
 */

export interface BreedGuideFaq {
  question: string
  answer: string
}

export interface BreedGuide {
  content: string
  faqs: BreedGuideFaq[]
}

const GOLDEN_RETRIEVER: BreedGuide = {
  content: `
## Golden Retriever Dog Breed in India

The Golden Retriever is one of the most loved family dogs in India. Known for their friendly nature, intelligence, and loyalty, Golden Retrievers are perfect companions for families, kids, and even first-time dog owners. If you are planning to adopt a Golden Retriever, this guide will help you understand everything from price to care and training.

### Golden Retriever breed overview

- **Origin:** Scotland
- **Size:** Large breed
- **Lifespan:** 10–12 years
- **Temperament:** Friendly, intelligent, loyal
- **Best for:** Families, kids, first-time pet parents

Golden Retrievers are famous for their gentle personality and beautiful golden coats. They are social dogs that love being around people.

### Why the Golden Retriever is popular in India

Golden Retrievers are extremely popular in Indian homes because they adapt well to family life. They are playful, loving, and easy to train.

Reasons Indians love Golden Retrievers:

- Excellent family dog
- Safe and gentle with kids
- Highly intelligent and trainable
- Friendly with other pets
- Great emotional support dogs

They thrive in homes where they receive love, attention, and daily exercise.

### Golden Retriever price in India

The price of a Golden Retriever in India depends on breeder quality, city, and bloodline.

### Temperament and personality

Golden Retrievers are famous for their loving nature. These dogs are extremely social and hate being left alone for long hours.

- Friendly with strangers
- Very affectionate with family
- Playful and energetic
- Easy to train
- Loyal and protective

They are not aggressive guard dogs, but they will alert you if something is wrong.

### Caring for a Golden Retriever in the Indian climate

Golden Retrievers have a thick double coat, so Indian summers can be challenging. Proper care is very important.

Tips for hot weather:

- Always provide fresh water
- Keep them indoors during peak heat
- Use cooling mats or an AC room
- Avoid afternoon walks
- Groom regularly to remove loose fur

Golden Retrievers adjust well if properly cared for.

### Food and diet

A healthy diet keeps your dog active and disease-free. A daily diet should include:

- High-protein dog food
- Eggs and chicken (boiled)
- Rice and vegetables
- Fish oil for coat health
- Calcium supplements (on vet advice)

Avoid chocolate, fried food, onions, and sugary snacks.

### Grooming needs

Golden Retrievers shed a lot. Regular grooming keeps them healthy and clean.

- Brush 3–4 times a week
- Bathe once every 4–6 weeks
- Trim nails monthly
- Clean ears weekly
- Brush teeth regularly

Proper grooming prevents skin infections and reduces shedding.

### Training tips

Golden Retrievers are among the easiest dogs to train because they love learning and pleasing their owners.

- Start training at 2–3 months
- Use reward-based training
- Teach basic commands early
- Daily exercise is a must
- Socialise with people and pets

30–60 minutes of exercise a day keeps them happy.

### Health problems

Like all breeds, Golden Retrievers may face some health issues:

- Hip dysplasia
- Skin allergies
- Ear infections
- Obesity
- Heart problems (in older dogs)

Regular vet checkups help prevent serious issues.

### Is a Golden Retriever right for you?

A Golden Retriever is perfect if you want:

- A loving family dog
- A friendly and social pet
- A playful companion for kids
- An easy-to-train dog
- A loyal lifelong friend

They are not ideal for people who stay away from home for long hours.

### Conclusion

The Golden Retriever is one of the best pets you can bring home. Their loving personality, intelligence, and friendly nature make them ideal for Indian families. With proper care, training, and love, a Golden Retriever will become your most loyal companion for life.
`,
  faqs: [],
}

const LABRADOR: BreedGuide = {
  content: `
## Labrador Retriever Dog Breed in India

The Labrador Retriever has become one of the most loved and trusted dog breeds among Indian families. Friendly, intelligent, affectionate, and extremely loyal, Labradors fit beautifully into modern Indian households, whether in apartments, villas, or farmhouses.

In recent years, the demand for Labradors in India has grown rapidly because they are:

- Easy to train
- Excellent family dogs
- Safe around children
- Adaptable to Indian weather
- Perfect for first-time dog owners

Before bringing one home, it helps to understand everything about the Labrador Retriever in India, including care, diet, grooming, training, health issues, and suitability for the Indian climate.

### Origin and history

Despite the name, Labradors did not originate in Labrador. They actually come from Newfoundland, Canada.

Labradors were originally bred as fishing and hunting dogs. Fishermen used them to:

- Retrieve fishing nets
- Catch fish that escaped hooks
- Swim in icy waters
- Help hunters retrieve birds

Later, British nobles brought Labradors to England and refined the breed into the friendly family dog we know today. Their strong work ethic and friendly nature made them one of the most loved dogs worldwide.

### Why Labradors are so popular in India

From metro cities to small towns, Labradors are everywhere. Their friendly nature, intelligence, and adaptability make them perfect for Indian homes.

Families love this breed because it is gentle with children, easy to train, and highly social. Whether you live in an apartment or a large house, a Labrador can adjust beautifully with proper care and exercise.

### Physical details

Labradors are medium-large dogs with a strong, athletic body.

| Feature | Details |
| --- | --- |
| Height | 21–24 inches |
| Weight | 25–36 kg |
| Lifespan | 10–14 years |
| Coat type | Short, dense, water-resistant |

### Labrador coat colours

There are three official Labrador colours:

- **Black Labrador:** the most common and classic
- **Yellow Labrador:** cream to golden shades
- **Chocolate Labrador:** rare and premium

### Temperament and personality

This is the main reason Labradors are India's favorite dog. Labradors are loving, friendly, intelligent, loyal, playful, and child-friendly.

They are not aggressive dogs and usually get along with kids, elderly people, other dogs, and cats. This makes them ideal for first-time dog owners.

### Are Labradors good for Indian families?

Absolutely. They are perfect for families with kids, couples, first-time pet owners, and as companions for the elderly.

They love:

- Being around people
- Playing with children
- Outdoor activities
- Attention and affection

They hate:

- Being left alone for long hours
- Isolation
- Lack of exercise

Labradors are emotionally attached dogs.

### Can Labradors handle Indian weather?

Yes, Labradors can live in India, but they need proper care. Labradors have a double coat, which means they can feel hot in summer. Indian summers can be harsh, so you must provide:

- A cool indoor space
- Proper hydration, with water always available
- No afternoon walks

Summer care tips:

- Walk only in the early morning or evening
- Provide cooling mats
- Avoid terrace heat exposure
- Keep them indoors during heat waves

### Diet plan

Food plays a huge role in Labrador health. Labradors love food and can become overweight easily.

A daily diet plan:

- **Morning:** boiled eggs or paneer, rice or roti, vegetables
- **Afternoon:** chicken and rice, curd
- **Evening:** dog food or a home-food mix

Foods Labradors love: chicken, eggs, paneer, rice, vegetables, and fruits (apple, banana).

Foods to avoid: chocolate, grapes, onions, junk food, and fried food.

### Grooming guide

Good news: Labradors are low-grooming dogs.

| Activity | Frequency |
| --- | --- |
| Brushing | 2–3 times a week |
| Bathing | Once a month |
| Nail trimming | Monthly |
| Ear cleaning | Weekly |

They shed heavily when the seasons change, so brushing is important.

### Exercise needs

Labradors are very energetic dogs and need daily exercise to stay happy and healthy: a minimum of 45–60 minutes a day.

Activities Labradors love: walking, running, fetch games, swimming, and playing with kids. Without exercise, Labradors may become overweight, destructive, or lazy.

### Training guide

Labradors are among the easiest dogs to train. They are intelligent, obedient, food-motivated, and eager to please.

Teach these basic commands early: Sit, Stay, Come, No, and Down. Start training from 2–3 months of age.

### Common health problems

Like all breeds, Labradors have some health risks:

- Obesity
- Hip dysplasia
- Ear infections
- Joint problems
- Skin allergies

Regular vet visits help prevent major issues.

### Pros and cons

**Pros**

- Friendly and loving
- Easy to train
- Great with kids
- Perfect family dog
- Loyal companion

**Cons**

- Heavy shedding
- Needs daily exercise
- Eats a lot
- Cannot stay alone for long

### Are Labradors good for apartments?

Yes, if you provide daily walks, enough playtime, and mental stimulation. They are indoor dogs and love staying close to family.

### Male vs female Labrador: which is better?

| Male Labrador | Female Labrador |
| --- | --- |
| Bigger and playful | Slightly calmer |
| More attention-seeking | More independent |
| More energetic | Easier to manage |

Both make wonderful pets.

### Labrador puppy checklist

Before bringing a Labrador home, buy:

- Dog bed
- Food and water bowls
- Puppy food
- Leash and collar
- Toys
- Shampoo
- Grooming brush

### Tips before buying a Labrador

- Buy from ethical breeders
- Check vaccination records
- Meet the puppy's parents
- Avoid puppy mills

### Should you get a Labrador?

If you want a loving, loyal, playful family dog, a Labrador is perfect. They bring happiness, love, fun, and companionship. A Labrador is not just a pet; they become a family member.

### Conclusion

The Labrador Retriever is truly one of the best dog breeds for Indian families. With proper care, diet, and love, they become lifelong companions who fill your home with joy. If you're ready for an energetic, affectionate, and loyal friend, a Labrador Retriever might be the perfect choice for you.
`,
  faqs: [],
}

const GERMAN_SHEPHERD: BreedGuide = {
  content: `
## German Shepherd: A Popular Dog Breed in India

The German Shepherd is one of the most popular and trusted dogs across the world, and its demand is growing rapidly in India. Known for intelligence, loyalty, and versatility, this powerful breed is widely used as a guard dog, a family companion, and even in police and military services.

If you are planning to adopt or buy a dog, this guide will help you understand everything from temperament and care to health and suitability in Indian conditions, along with the best practices for training so they thrive as both a pet and a protector.

### German Shepherd overview

| Feature | Details |
| --- | --- |
| Origin | Germany |
| Lifespan | 9–13 years |
| Size | Large |
| Weight | 22–40 kg |
| Height | 55–65 cm |
| Energy level | High |
| Temperament | Loyal, intelligent, protective |
| Climate suitability in India | Moderate (needs care in extreme heat) |

### Why the German Shepherd is popular in India

As a German Shepherd owner, you will enjoy their loyalty and intelligence, making them one of the best companions you can have. The breed has gained immense popularity in India due to its adaptability and multi-purpose nature. It is widely preferred in Indian households because it is:

- An excellent guard dog with natural protective instincts
- Highly intelligent and easy to train
- Strongly bonded with family members
- At home on both homes and farms
- Suitable for security, police, and personal protection

In Indian homes, the German Shepherd offers the perfect combination of security and companionship.

### Physical appearance

German Shepherds are strong, muscular, and athletic dogs. They have:

- A double coat (dense outer coat and soft undercoat)
- Common colours: black and tan, sable, all black
- Pointed ears and a long, bushy tail
- An alert expression and confident posture

Their powerful build makes them ideal for both working roles and home protection.

### Temperament and behavior

The German Shepherd's agility and trainability make them suitable for many tasks, including search and rescue. They are known for a balanced temperament:

- Highly loyal and protective
- Intelligent and quick learners
- Alert and confident
- Can be reserved with strangers

They need proper training and socialisation from an early age to avoid aggression or anxiety.

### Training and intelligence

German Shepherds rank among the most intelligent dog breeds in the world.

- Easy to train with consistency
- Respond well to positive reinforcement
- Can learn advanced commands quickly
- Ideal for obedience, agility, and guard training

Early training is essential to manage their energy and strength.

### Diet and nutrition plan

A balanced diet is crucial for maintaining their health and energy.

| Age | Food type |
| --- | --- |
| Puppy (2–6 months) | High-protein puppy food, milk, eggs |
| Adult | Chicken, rice, vegetables, dog food |
| Senior | Low-fat, joint-support diet |

Key nutritional needs:

- Protein for muscle growth
- Calcium for bones
- Omega fatty acids for coat health

### Exercise and activity

German Shepherds are high-energy dogs. Daily needs:

- 60–90 minutes of exercise
- Walking, running, or playing
- Mental stimulation (training, games)

Without proper exercise, they may develop destructive behavior.

### Grooming and maintenance

Their double coat needs regular care:

- Brush 2–3 times a week
- Brush daily during shedding season
- Bathe once every 4–6 weeks
- Clean ears and trim nails regularly

### Health issues

German Shepherds are generally healthy but prone to certain genetic and lifestyle-related conditions:

- Hip dysplasia
- Elbow dysplasia
- Degenerative myelopathy
- Bloat (gastric dilatation)

Organizations such as the American Kennel Club (AKC), the World Small Animal Veterinary Association (WSAVA) and the Orthopedic Foundation for Animals (OFA) note that German Shepherds have a higher risk of joint-related issues due to their body structure.

Recommended care:

- Regular vet checkups
- Joint supplements if needed
- Avoid overfeeding and obesity

### Climate suitability in India

German Shepherds can live in India but need proper care in hot climates:

- Provide shade and a cool environment
- Avoid outdoor exposure in peak summer
- Ensure proper hydration
- Use cooling mats or fans

With proper care, they adapt well in cities like Delhi, Mumbai, and Varanasi.

### Pros and cons

**Advantages**

- Excellent guard dog
- Highly intelligent
- Loyal and family-friendly
- Easy to train

**Disadvantages**

- Needs regular exercise
- Heavy shedding
- Can become aggressive without training
- Not ideal for small apartments without activity

### Is a German Shepherd right for you?

Consider a German Shepherd if:

- You need a guard dog and a companion
- You can provide daily exercise
- You are ready for a training commitment
- You have enough space

Avoid if:

- You live a very busy lifestyle
- You cannot handle a high-energy dog

### Final thoughts

The German Shepherd is one of the most reliable and versatile dogs you can own. Whether for protection, companionship, or working purposes, this breed excels in every role. Trained and cared for properly, it becomes a lifelong loyal companion and a strong protector of your family. For anyone looking for a powerful yet loving dog breed in India, the German Shepherd stands out as a top choice.
`,
  faqs: [
    {
      question: "Is the German Shepherd a good family dog in India?",
      answer: "Yes. German Shepherds are loyal, protective, and affectionate with family members. With proper training and socialisation, they are excellent family companions.",
    },
    {
      question: "What is the price of a German Shepherd puppy in India?",
      answer: "The price usually ranges between ₹12,000 and ₹70,000, depending on breeder quality, location, and bloodline.",
    },
    {
      question: "Can a German Shepherd live in an apartment in India?",
      answer: "Yes, but only if they get daily exercise, long walks, and mental stimulation. Without activity, they may become destructive or aggressive.",
    },
    {
      question: "How much exercise does a German Shepherd need daily?",
      answer: "They need 60–120 minutes of exercise every day, including walking, running, play, and training.",
    },
    {
      question: "Can a German Shepherd handle the Indian summer?",
      answer: "Yes, they can adapt well if given shade, fresh water, proper ventilation, and no afternoon walks during extreme heat.",
    },
    {
      question: "Do German Shepherds shed a lot?",
      answer: "Yes. They are heavy shedders and need brushing 3–4 times a week (daily during shedding season).",
    },
    {
      question: "What is the lifespan of a German Shepherd in India?",
      answer: "The average lifespan is 9–13 years, and with proper care many live up to 12–14 years.",
    },
    {
      question: "Are German Shepherds aggressive by nature?",
      answer: "No. They are protective, not aggressive. Poor training and a lack of socialisation cause aggression.",
    },
    {
      question: "What food is best for a German Shepherd in India?",
      answer: "A high-protein diet including chicken, eggs, fish, vegetables, rice, and quality dog food is ideal.",
    },
    {
      question: "Are German Shepherds easy to train?",
      answer: "Yes. They are among the top 3 smartest dog breeds and learn commands quickly.",
    },
    {
      question: "Can a German Shepherd stay alone at home?",
      answer: "They can stay alone for 4–6 hours, but long isolation may cause anxiety and destructive behavior.",
    },
    {
      question: "Is the German Shepherd good as a guard dog?",
      answer: "Yes. German Shepherds are considered one of the best guard dogs thanks to their intelligence, alertness, and strong protective instincts.",
    },
  ],
}

const SHIH_TZU: BreedGuide = {
  content: `
## Shih Tzu Dog Breed in India

The Shih Tzu is one of the most loved companion breeds in the world, known for its affectionate nature, charming personality, and royal history. If you're thinking about bringing a Shih Tzu into your home, or already have one, understanding their needs is essential to giving them a happy and healthy life.

This guide covers everything from grooming and feeding to training and health, to help you become a responsible and informed dog owner.

### Origin and history

The Shih Tzu has a rich and fascinating history that dates back over a thousand years. Originating in Tibet and later refined in China, the breed was highly valued by Chinese royalty.

These dogs were often seen in royal courts and palaces, living luxurious lives as companions to emperors. Their name "Shih Tzu" translates to "Lion Dog", inspired by their resemblance to traditional Chinese lion statues.

### Physical appearance

The Shih Tzu is small in size but big in personality:

- **Height:** 9–10.5 inches
- **Weight:** 4–7.5 kg
- **Coat:** long, silky, and dense
- **Colours:** gold, white, black, brown, brindle, or combinations
- **Face:** flat face with large, expressive eyes

Their luxurious coat is one of their most defining features, but it also needs regular maintenance.

### Temperament and personality

One of the biggest reasons people love the Shih Tzu is its friendly and affectionate personality:

- Loyal and loving
- Friendly with children and other pets
- Adaptable to apartment living
- Enjoys human companionship

They are not aggressive and are generally good with strangers, which makes them poor guard dogs but excellent family companions.

### Why choose a Shih Tzu as a pet?

A Shih Tzu can be a great choice if you are looking for:

- A low-exercise companion
- A dog suited to small homes or apartments
- A pet that thrives on human interaction
- A gentle and friendly temperament

However, they do need grooming and attention, so they are best suited to owners who can give them time every day.

### Shih Tzu care guide

#### 1. Grooming needs

The Shih Tzu has high grooming needs because of its long coat:

- Brush daily to prevent tangles
- Bathe every 3–4 weeks
- Trim hair regularly
- Clean eyes and ears weekly

Many owners choose a "puppy cut" to make maintenance easier.

#### 2. Feeding and nutrition

A balanced diet is crucial for your Shih Tzu's health:

- High-quality dry or wet dog food
- Protein-rich meals
- Controlled portion sizes to prevent obesity

Avoid chocolate, onions, and excess fatty foods.

#### 3. Exercise requirements

The Shih Tzu does not need intense exercise:

- Daily short walks (15–20 minutes)
- Indoor playtime
- Mental stimulation through toys

Over-exercising can lead to breathing issues because of their flat face.

### Training a Shih Tzu

Training a Shih Tzu can be slightly challenging because of their independent nature:

- Use positive reinforcement
- Keep sessions short and fun
- Be consistent with commands
- Start socialisation early

They respond well to rewards like treats and praise.

### Common health issues

Like all breeds, the Shih Tzu is prone to certain health conditions:

- Breathing issues (brachycephalic syndrome)
- Eye infections
- Dental problems
- Skin allergies

Regular vet check-ups help detect and prevent these issues early.

### Lifespan

The average lifespan of a Shih Tzu is around 10–16 years. With proper care, nutrition, and regular vet visits, they can live a long and happy life.

### Grooming styles

Popular grooming styles for the Shih Tzu include the Puppy Cut, the Teddy Bear Cut, and the Show Cut. Each style affects maintenance needs, so choose one that suits your lifestyle.

### Is a Shih Tzu right for you?

A Shih Tzu is perfect for families, apartment dwellers, and first-time dog owners. It is not ideal for people who:

- Have very busy schedules
- Cannot commit to grooming
- Prefer highly active dogs

### Tips for first-time owners

- Start grooming early to build the habit
- Train patiently, without harsh methods
- Keep them cool in hot climates
- Give them emotional attention; they hate being alone

### Conclusion

The Shih Tzu is more than just a cute face. It's a loyal, loving companion that brings warmth and joy into any home. While they need grooming and attention, the bond you build with them makes every effort worthwhile. If you're ready for a small dog with a big heart, the Shih Tzu could be the perfect addition to your life.
`,
  faqs: [
    {
      question: "Is the Shih Tzu suitable for Indian weather?",
      answer: "Yes, but they are sensitive to heat. Keep them in a cool environment, avoid long exposure to sunlight, and make sure they stay hydrated during summer.",
    },
    {
      question: "How much does a Shih Tzu puppy cost in India?",
      answer: "The price usually ranges between ₹20,000 and ₹60,000, depending on breeder quality, location, and lineage.",
    },
    {
      question: "Is the Shih Tzu a good choice for first-time dog owners?",
      answer: "Yes. They are friendly, adaptable, and relatively easy to manage, which makes them a great option for beginners.",
    },
    {
      question: "Do Shih Tzus need daily exercise?",
      answer: "They need only light activity, like short walks and indoor playtime. Heavy exercise is not necessary.",
    },
    {
      question: "Are Shih Tzus good with children and families?",
      answer: "Yes. They are affectionate and gentle, which makes them suitable for families with kids.",
    },
    {
      question: "How often should a Shih Tzu be groomed?",
      answer: "Brushing is needed daily, and professional grooming is recommended every 3–4 weeks.",
    },
    {
      question: "Do Shih Tzus shed a lot?",
      answer: "Shedding is minimal compared with many other breeds, but regular grooming is still needed to maintain the coat.",
    },
    {
      question: "Can a Shih Tzu live in an apartment?",
      answer: "Yes. They adapt very well to apartment living thanks to their small size and low activity needs.",
    },
    {
      question: "What should a Shih Tzu be fed?",
      answer: "A balanced diet of high-quality dog food, proteins, and essential nutrients is ideal. Avoid harmful foods like chocolate and onions.",
    },
    {
      question: "How long do Shih Tzus live?",
      answer: "Their average lifespan is around 10 to 16 years with proper care and regular vet check-ups.",
    },
    {
      question: "Are Shih Tzus easy to train?",
      answer: "Training can take patience, as they may be a bit stubborn. Positive reinforcement works best.",
    },
    {
      question: "Do Shih Tzus bark a lot?",
      answer: "They are generally not excessive barkers, but they may alert you when someone approaches.",
    },
  ],
}

const PERSIAN: BreedGuide = {
  content: `
## Persian Cat Breed in India

Walk into any modern Indian apartment today and you'll notice a shift in pet culture. A decade ago, dogs dominated Indian households. Today, more urban pet parents are choosing cats, and one breed sits comfortably at the top of that list: the Persian Cat.

Soft, fluffy, calm, and incredibly affectionate, Persian Cats have quietly become the ideal indoor pet for Indian lifestyles. They don't demand large spaces, they don't bark, and they don't create chaos; instead, they bring a quiet, comforting presence into the home.

But here's what many first-time owners don't realise: owning a Persian Cat is not just about cuddles and Instagram photos. It's a commitment to grooming, climate care, and proper nutrition. This guide will help you understand everything before you decide to bring one home.

### Breed overview

| Trait | Details |
| --- | --- |
| Origin | Persia (modern Iran) |
| Lifespan | 12–17 years |
| Weight | 3–5.5 kg |
| Size | Medium |
| Coat type | Long, thick, double coat |
| Temperament | Calm, affectionate, gentle |
| Activity level | Low |
| Grooming needs | Very high |
| Ideal for Indian homes | Yes (indoor lifestyle) |

If you're looking for a playful, hyperactive pet, a Persian may not be the right match. But if you want a relaxed companion who enjoys peaceful living, this breed is almost perfect.

### Why Persian Cats are becoming so popular in India

India's urban lifestyle has changed dramatically in the past decade. Smaller homes, busy work schedules, and more apartment living have changed the type of pets people prefer. This is exactly where Persian Cats fit.

**Perfect for apartment living.** Persian Cats don't need large yards or outdoor access. Unlike active cat breeds, they are content living indoors and enjoy lounging near their owners.

**A calm personality for busy lifestyles.** Persian Cats are independent enough to stay alone for a few hours, yet affectionate enough to bond deeply with their family.

**Low noise, high affection.** They rarely vocalise loudly. Instead, they communicate through gentle purring and soft meows, which makes a big difference for families living in apartments.

### The first thing people notice

The signature feature of the Persian is its long, dense, flowing coat. It gives them a royal, elegant appearance unlike any other cat breed, but that beauty comes with responsibility.

Their coat is double-layered, which means it traps loose hair easily. Without daily brushing, it quickly develops tangles and painful mats. That is why grooming is not optional; it is a daily routine. A well-groomed Persian looks stunning. A poorly groomed Persian becomes uncomfortable and unhealthy.

### Physical appearance

Persian Cats are famous for their distinctive "doll-like" face and luxurious fur.

**Face and head**

- Round face
- Short nose (flat face in show Persians)
- Large round eyes
- Small ears

There are two main types: the **Doll Face Persian** (healthier breathing) and the **Flat Face Persian** (show quality). In India, Doll Face Persians are strongly recommended because they have fewer respiratory issues.

**Coat and fur.** Their coat is long, dense, silky, and double-layered, and it needs daily grooming, the biggest commitment of owning this breed.

**Eye colours.** Blue, green, copper, golden, and odd-eyed (rare and expensive).

**Popular colours in India.** White, grey, golden, Himalayan, black, and cream. White and Himalayan Persians are the most in demand in India.

### Persian Cat personality

Persian Cats are often described as "living plush toys", but their personality goes far beyond their appearance. They are deeply affectionate and enjoy human companionship. Unlike highly energetic breeds, they prefer calm environments and gentle interaction.

They will:

- Sit beside you while you work
- Sleep next to you at night
- Follow you quietly from room to room
- Enjoy being petted and brushed

They won't:

- Jump aggressively on furniture
- Climb curtains
- Run wildly around the house

This makes them one of the most peaceful cat breeds for Indian homes.

### Are Persian Cats good for first-time pet owners?

Yes, but only if you understand their grooming needs. Persian Cats are emotionally easy pets: gentle, friendly, and well suited to indoor living. Grooming is the biggest responsibility. If you can commit to daily brushing and regular bathing, a Persian becomes one of the most rewarding pets you can own.

### Persian Cat price in India

The price of a Persian kitten depends on:

- Coat quality
- Eye colour
- Pedigree
- Breeder reputation
- City demand

Monthly maintenance costs matter more than the buying price.

### Monthly cost of owning a Persian Cat

Many first-time pet parents assume the main expense is buying the kitten. In reality, the monthly maintenance cost is what defines the long-term commitment. Persian Cats are a premium breed with premium needs, especially food, grooming, and hygiene. That doesn't make them "expensive pets"; it simply means they need consistent care and quality nutrition.

### The daily grooming routine

If one thing defines Persian Cat ownership, it is grooming. Their long double coat can become uncomfortable and unhealthy without regular care, and matting can happen surprisingly fast, sometimes in just a few days.

A proper routine takes only 10–15 minutes a day, but skipping it leads to hours of detangling later. A daily routine should include:

- Gentle brushing with a slicker brush
- Combing with a wide-tooth comb to remove loose hair
- Checking for knots around the armpits and belly
- Cleaning tear stains around the eyes

Consistency matters more than perfection.

### Eye cleaning

Because of their short nose and flat face, Persian Cats naturally produce more tears, which often leave brown stains near the eyes. This is normal, but it needs daily cleaning. Use a soft cotton pad dipped in lukewarm water and gently wipe the eye area. This simple habit prevents infections and keeps the face clean.

### Bathing Persian Cats

Unlike most cats, Persians need regular baths, every 3–4 weeks. Bathing helps:

- Remove loose hair
- Reduce shedding
- Prevent matting
- Keep the coat bright and silky

Use only cat-specific shampoo and always dry the coat completely; damp fur can lead to skin issues. Professional grooming every 2–3 months is also recommended.

### Feeding Persian Cats in India

A Persian's luxurious coat is directly linked to nutrition. A poor diet quickly shows as dull fur, hair fall, and digestive issues. Persian Cats need:

- High animal protein
- Healthy fats (omega 3 and 6)
- Taurine (essential for cats)
- Adequate hydration

A balanced routine usually includes both dry and wet food:

- **Morning:** a dry food portion
- **Evening:** wet food or boiled chicken or fish
- **Fresh water:** available at all times

Avoid milk, spicy foods, leftover human meals, and excess treats. The right diet greatly reduces hairballs and improves coat shine.

### Persian Cats and the Indian climate

India's climate can be challenging for long-haired breeds. Persian Cats are not naturally heat-tolerant, which makes indoor living essential. During peak summer:

- Keep the cat indoors at all times
- Use fans or air conditioning
- Provide cool resting spots
- Ensure constant access to fresh water

Heat stress is one of the biggest risks for Persian Cats in India, and prevention is far easier than treatment.

### Health issues to know about

- **Breathing sensitivity:** flat-faced Persians may have mild breathing difficulties, especially in hot or humid weather.
- **Eye infections:** because of tear production, eye hygiene is essential.
- **Hairballs:** long fur means frequent self-grooming and swallowed hair. A fibre-rich diet helps prevent this.
- **Kidney health (PKD):** a genetic condition that responsible breeders test for. Always ask for health records when adopting.

Regular vet checkups ensure early detection and a long, healthy life.

### Living with a Persian Cat

A typical day with a Persian Cat looks like this:

- **Morning:** quietly greets you and waits for breakfast
- **Daytime:** naps in cosy corners or near windows
- **Evening:** enjoys gentle play and cuddles
- **Night:** sleeps close to family members

They are not demanding pets; they are comfort companions. This calm presence is the biggest reason apartment families love Persian Cats.

### Pros and cons

**Pros**

- Extremely affectionate and gentle
- Perfect indoor companion
- Quiet and apartment-friendly
- Low activity and low chaos
- Beautiful and photogenic

**Cons**

- Daily grooming required
- Sensitive to heat
- Moderate monthly maintenance cost
- Needs regular eye cleaning

### Persian Cats vs other cat breeds

| Trait | Persian | Indian Billi | Siamese |
| --- | --- | --- | --- |
| Grooming | High | Low | Low |
| Activity | Low | High | High |
| Vocal | Low | Medium | High |
| Apartment-friendly | Excellent | Good | Good |

Persian Cats are best for a calm indoor lifestyle.

### How to choose a healthy Persian kitten

Always check for:

- Clear eyes (no discharge)
- Clean ears
- Active behavior
- No breathing noise
- A vaccination record

Avoid kitten mills and unethical breeders.

### Should you adopt a Persian Cat?

Persian Cats are perfect if you want a calm indoor pet, a loving emotional companion, a low-noise apartment pet, or a relaxed lifestyle pet. They may not be ideal if you want a highly playful or outdoor-friendly cat. But in the right home, Persian Cats become deeply bonded family members.

### Is the Persian Cat right for your home?

Persian Cats are not just pets. They are quiet companions who bring warmth, calm, and emotional comfort into a home. They suit Indian apartment living because they thrive indoors, love peaceful environments, bond deeply with their families, and need less space than many pets.

They do ask for something in return: time, grooming, and consistent care. If you are ready to brush their coat, clean their eyes, keep them cool in summer, and provide proper nutrition, a Persian Cat will reward you with years of affection and companionship. For many Indian pet parents, that trade-off is more than worth it.
`,
  faqs: [
    {
      question: "Are Persian Cats good for beginners?",
      answer: "Yes. Persian Cats are gentle, calm, and easy to live with. The only requirement is a commitment to daily grooming and regular hygiene care.",
    },
    {
      question: "Do Persian Cats shed a lot?",
      answer: "Yes. They are long-haired cats and shed regularly. Daily brushing helps control shedding and prevents matting.",
    },
    {
      question: "Can Persian Cats live without AC in India?",
      answer: "In mild weather, fans may be enough. During peak summer, cooling (AC or a cooler) is strongly recommended to prevent heat stress.",
    },
    {
      question: "Are Persian Cats aggressive?",
      answer: "No. They are one of the most gentle and affectionate cat breeds. They prefer calm environments and soft interaction.",
    },
    {
      question: "How often should Persian Cats be bathed?",
      answer: "Every 3–4 weeks, using cat-specific shampoo. Regular bathing keeps their coat healthy and reduces shedding.",
    },
    {
      question: "What do Persian Cats eat in India?",
      answer: "A high-protein diet of premium dry food, wet food, and occasional boiled chicken or fish is ideal.",
    },
    {
      question: "Can Persian Cats stay alone at home?",
      answer: "Yes, for short periods. They are independent but still enjoy companionship when their owners return.",
    },
    {
      question: "Are Persian Cats good with children?",
      answer: "Yes, as long as children are gentle. Persian Cats dislike rough handling.",
    },
    {
      question: "How long do Persian Cats live?",
      answer: "With proper care, they typically live 12–17 years.",
    },
    {
      question: "Are Persian Cats expensive to maintain?",
      answer: "They need moderate monthly spending, mainly on grooming, food, and hygiene.",
    },
  ],
}

const BRITISH_SHORTHAIR: BreedGuide = {
  content: `
## British Shorthair Cat Breed in India

British Shorthair Cats are among the most adorable cat breeds in the world. Famous for their round faces, plush teddy-bear coats, and calm personality, these cats are perfect for apartment living and busy families.

In recent years, British Shorthairs have become extremely popular among Indian pet lovers because they are low-maintenance, quiet, and easy to care for. This guide will help you understand everything about the breed: price, care, feeding, grooming, health, and whether this cat is right for you.

British Shorthairs are known as the "teddy bears of the cat world". Their calm, independent nature makes them perfect for modern households.

Why people love this breed:

- Quiet and gentle temperament
- Low grooming needs
- Long lifespan
- Adaptable to apartments
- Friendly with kids and the elderly

They are perfect for first-time pet parents.

### History of the British Shorthair

The British Shorthair is one of the oldest natural cat breeds. Its history dates back over 2,000 years, to when Roman soldiers brought domestic cats to Britain. Over the centuries, the breed developed a thick coat to survive cold weather. Today, it is recognized as one of the most beautiful pedigree cats in the world.

### Appearance and physical features

British Shorthairs have a very distinctive appearance.

**Body structure**

- Medium to large size
- Muscular, heavy build
- Broad chest and strong legs

**Face and eyes**

- Round face and cheeks
- Short nose
- Big, round copper or golden eyes

**Coat and colours.** Their coat is short but extremely dense and plush. Popular colours include blue (the most famous), lilac, cream, black, white, and tabby patterns. Their thick coat makes them look like soft toys.

### Personality and temperament

British Shorthairs are known for their calm, relaxed personality:

- Quiet and gentle
- Independent but loving
- Not clingy or needy
- Friendly with children
- Gets along with other pets

They enjoy sitting beside their owners rather than on their laps, which makes them ideal for people who want companionship without heavy demands on their attention.

They are perfect for working professionals, small apartments, families with children, and senior citizens.

### British Shorthair price in India

British Shorthairs are considered a premium breed. The price depends on:

- Coat colour (blue is the most expensive)
- Pedigree certification
- Vaccination status
- Breeder reputation

### Monthly cost of owning a British Shorthair

Owning a British Shorthair is affordable compared with owning a dog.

### Diet and feeding guide

British Shorthairs love food and can gain weight easily, so a balanced diet is essential.

An ideal daily diet:

- **Morning:** wet food
- **Afternoon:** dry kibble
- **Evening:** boiled chicken or fish

Healthy foods: chicken, fish, eggs, high-quality cat kibble, and wet cat food.

Foods to avoid: chocolate, onions, spicy food, sugary foods, and excess milk.

A proper diet supports a long and healthy life.

### Grooming and maintenance

British Shorthairs are low-maintenance pets. A grooming routine:

- **Brushing:** twice a week
- **Nail trimming:** once a month
- **Bathing:** every 2–3 months
- **Ear cleaning:** monthly

Their short coat rarely tangles, which makes grooming simple.

### Health problems and lifespan

British Shorthairs are generally healthy and strong, with an average lifespan of 12–18 years. Common health issues include:

- Obesity
- Heart disease (HCM)
- Dental problems

Regular vet checkups help prevent major health problems.

### Adapting to the Indian climate

British Shorthairs adapt well to Indian weather. Summer care tips:

- Keep rooms cool and ventilated
- Always provide fresh water
- Avoid direct sunlight
- Use cooling mats if needed

They handle the Indian climate better than long-haired breeds.

### British Shorthair vs Persian

| Feature | British Shorthair | Persian |
| --- | --- | --- |
| Grooming | Low | High |
| Maintenance | Easy | Difficult |
| Climate suitability | Good | Poor |
| Temperament | Independent | Lazy |

British Shorthairs are easier for beginners.

### Pros and cons

**Pros**

- Calm and quiet
- Perfect indoor cat
- Low grooming needs
- Friendly and gentle
- Long lifespan

**Cons**

- Expensive breed
- Can become overweight
- Adults are not very playful

### How to buy a British Shorthair in India

Tips for choosing a good breeder:

- Ask for vaccination records
- Check the kitten's health
- Meet the parent cats
- Ask for a pedigree certificate
- Avoid pet shops

Warning signs:

- Extremely cheap kittens
- No medical records
- No breeder transparency

Always choose ethical breeders.

### Is this breed right for you?

British Shorthairs are perfect if you want a calm companion, a low-maintenance pet, a quiet indoor cat, or a family-friendly pet. They are not ideal if you want a very active or highly playful cat.

### Final thoughts

British Shorthairs are one of the best cat breeds for modern homes. Their adorable looks, calm personality, and easy care needs make them perfect companions. If you want a loyal, peaceful, and loving pet, a British Shorthair could be your perfect match.
`,
  faqs: [
    {
      question: "What makes the British Shorthair so popular?",
      answer: "They're loved for their teddy-bear looks, round cheeks, plush coat, and calm personality. Their relaxed nature makes them perfect indoor companions.",
    },
    {
      question: "Can I easily find a British Shorthair in India?",
      answer: "They are available through trusted breeders in major cities, but they're still considered rare and premium compared with common domestic cats.",
    },
    {
      question: "How much does a British Shorthair kitten cost in India?",
      answer: "Prices typically range from ₹40,000 to ₹90,000, depending on pedigree, coat colour, breeder reputation, and whether the kitten is pet or show quality.",
    },
    {
      question: "Can British Shorthairs handle hot weather?",
      answer: "Yes, as long as they live indoors. Good ventilation, cool rooms, and access to fresh water help them stay comfortable during Indian summers.",
    },
    {
      question: "Do British Shorthairs need air conditioning?",
      answer: "Not always, but they are more comfortable in cool indoor temperatures. Fans, cooling mats, or AC during extreme heat are helpful.",
    },
    {
      question: "Are British Shorthairs good for first-time cat owners?",
      answer: "Absolutely. Their calm temperament and low maintenance needs make them one of the easiest pedigree cats for beginners.",
    },
    {
      question: "How do British Shorthairs behave with kids and other pets?",
      answer: "They are gentle and patient. With proper introductions, they usually get along well with children and even dogs.",
    },
    {
      question: "Do British Shorthairs shed a lot?",
      answer: "Shedding is moderate. Brushing once a week keeps the coat healthy and reduces loose hair around the home.",
    },
    {
      question: "What is a British Shorthair's typical lifespan?",
      answer: "With proper care, diet, and regular vet visits, they commonly live 12–18 years.",
    },
    {
      question: "What should a British Shorthair eat?",
      answer: "A high-protein diet works best: quality dry and wet cat food, occasional boiled chicken or fish, and plenty of fresh water. Avoid spicy or oily human food.",
    },
    {
      question: "Are British Shorthairs playful or lazy?",
      answer: "They enjoy short play sessions but are generally relaxed and quiet. They prefer lounging near their owners to constant activity.",
    },
    {
      question: "Are British Shorthairs high-maintenance pets?",
      answer: "Not at all. Basic grooming, vaccinations, a balanced diet, and indoor living are enough to keep them happy and healthy.",
    },
  ],
}

const BEAGLE: BreedGuide = {
  content: `
## Beagle Dog Breed in India

The Beagle is a compact, cheerful scent hound with a famously good nose and an even better appetite. Friendly with people and other dogs, they suit active families, but they are driven by smell and food, and that shapes how you feed, train and exercise them.

### Breed overview

| Trait | Details |
|---|---|
| Size | Medium |
| Weight | About 9–11 kg |
| Coat | Short, easy to maintain |
| Energy | High |
| Temperament | Friendly, curious, food-motivated |

### Personality

Beagles are sociable and playful and rarely shy with strangers, which makes them better family pets than guard dogs. They were bred to follow a scent trail for hours, so a Beagle that catches an interesting smell may ignore your call. Reliable recall takes patient, reward-based training, and a secure garden or lead is essential.

### Feeding a Beagle

Beagles are among the breeds most prone to weight gain because they will rarely refuse food. Measure every meal, choose a complete and balanced food for their age and activity level, and count training treats as part of the daily ration instead of an extra. Keep bins and food storage out of reach.

### Exercise and enrichment

Plan for at least an hour of activity a day, split into walks and play. Mental work matters as much as miles: snuffle mats, scatter feeding and scent games tire a Beagle faster than a walk does. A bored Beagle tends to bay, dig and escape.

### Grooming and care

The short coat needs only a weekly brush, with a bath when they are dirty. Long drop ears hold moisture and warmth, so check and clean them regularly, and brush their teeth often. Ask your vet about vaccinations, deworming and tick and flea prevention.

### Health to watch

Obesity, ear infections and joint strain from extra weight are the most common concerns. Keep an eye on their weight every month, and see a vet if you notice head shaking, scratching at the ears or a change in appetite or energy.
`,
  faqs: [
    {
      question: "Are Beagles good family dogs?",
      answer: "Yes. Beagles are friendly, playful and good with children, provided they get enough exercise and stimulation.",
    },
    {
      question: "Do Beagles bark a lot?",
      answer: "Beagles are vocal and tend to bay when bored or excited. Regular exercise and enrichment reduce it.",
    },
    {
      question: "How much exercise does a Beagle need?",
      answer: "About an hour a day, split across walks and play, plus scent games and puzzle feeders for mental work.",
    },
    {
      question: "How do I stop my Beagle from gaining weight?",
      answer: "Measure meals, count treats towards the daily ration, avoid free-feeding and keep up daily exercise. Your vet can confirm a healthy target weight.",
    },
    {
      question: "How often should a Beagle be groomed?",
      answer: "A weekly brush is usually enough. Check and clean the ears regularly, and bathe only when needed.",
    },
  ],
}

const ROTTWEILER: BreedGuide = {
  content: `
## Rottweiler Dog Breed in India

The Rottweiler is a powerful, loyal and intelligent working breed. Calm and devoted with its family when well raised, it needs confident, consistent handling, early socialisation and plenty of exercise. It is a rewarding dog for an experienced and committed owner.

### Breed overview

| Trait | Details |
|---|---|
| Size | Large |
| Weight | About 35–60 kg |
| Coat | Short, dense double coat |
| Energy | Moderate to high |
| Temperament | Loyal, confident, protective |

### Personality

A well-socialised Rottweiler is steady, affectionate and eager to work. They bond closely with their family and are naturally protective, so early exposure to people, dogs and new places is important. Training should be firm, fair and reward-based, and it should start in puppyhood.

### Feeding a Rottweiler

Large-breed puppies should eat a food formulated for large-breed growth, since growing too fast puts strain on their joints. Adults do well on a complete and balanced large-breed food. Rottweilers gain weight easily, so measure portions, and split the daily amount into two meals.

### Exercise

Expect at least an hour of daily activity, with a mix of walks, structured play and training. Avoid hard running and repeated jumping while a puppy's joints are still developing.

### Grooming and care

The short coat sheds year-round, and more in changing seasons. A weekly brush keeps it in good condition. Trim nails, check ears, brush teeth and keep up with vaccinations and parasite prevention. In hot Indian summers, give them shade, water and walks in the cooler hours.

### Health to watch

Hip and elbow problems, obesity and heat sensitivity are the main concerns. Joint-friendly nutrition, a healthy weight and regular vet check-ups help, and a vet can advise on screening.
`,
  faqs: [
    {
      question: "Is a Rottweiler a good family dog?",
      answer: "With early socialisation, consistent training and enough exercise, a Rottweiler can be a loyal and gentle family dog. Supervise interactions with young children.",
    },
    {
      question: "Are Rottweilers hard to train?",
      answer: "They are intelligent and eager to please, which makes them quick learners. They need confident, consistent, reward-based training from an early age.",
    },
    {
      question: "How much exercise does a Rottweiler need?",
      answer: "At least an hour a day, mixing walks, play and training. Go easy on hard exercise for puppies.",
    },
    {
      question: "Can a Rottweiler cope with the Indian summer?",
      answer: "They can, with care. Provide shade, cool surroundings and fresh water, and walk them early morning or late evening.",
    },
    {
      question: "What should I feed a Rottweiler puppy?",
      answer: "A complete and balanced large-breed puppy food, fed in measured portions through the day. Your vet can tailor the amount.",
    },
  ],
}

const BOXER: BreedGuide = {
  content: `
## Boxer Dog Breed in India

The Boxer is a playful, energetic and devoted breed with a goofy streak that stays with it well into adulthood. Boxers love people and thrive on company, activity and games. They suit families who can offer plenty of time and exercise.

### Breed overview

| Trait | Details |
|---|---|
| Size | Medium to large |
| Weight | About 25–32 kg |
| Coat | Short and smooth |
| Energy | High |
| Temperament | Playful, loyal, affectionate |

### Personality

Boxers are exuberant, affectionate and often good with children, though their enthusiasm can be a lot for toddlers. They dislike being left alone for long stretches and can become destructive when bored. Early training and socialisation help channel their energy.

### Feeding a Boxer

Choose a complete and balanced food suited to their age and activity level, and feed measured portions. Boxers can be prone to sensitive stomachs, so introduce any new food gradually over 7 to 10 days. Avoid vigorous exercise right after meals.

### Exercise

Boxers need at least an hour of daily activity, including play and training. Their short muzzle makes them sensitive to heat, so exercise early in the morning or late in the evening during hot weather, and never leave them in a parked vehicle.

### Grooming and care

The short coat needs only a weekly brush. Wipe facial folds, check ears, brush teeth and keep nails trimmed. Keep vaccinations, deworming and tick and flea prevention up to date.

### Health to watch

Heat intolerance, skin sensitivities and heart and joint conditions are seen in the breed. Regular check-ups help catch problems early, and a vet can advise on screening for your dog.
`,
  faqs: [
    {
      question: "Are Boxers good with children?",
      answer: "Generally yes. They are playful and affectionate, but they are boisterous, so supervise play with small children.",
    },
    {
      question: "Can Boxers live in an apartment?",
      answer: "They can, if they get enough daily exercise and company. Without it, Boxers may become restless and destructive.",
    },
    {
      question: "Do Boxers suffer in hot weather?",
      answer: "Yes, their short muzzles make them prone to overheating. Exercise in the cooler hours and provide shade, ventilation and water.",
    },
    {
      question: "How much does a Boxer shed?",
      answer: "Boxers shed lightly. A weekly brush keeps the coat in good condition.",
    },
    {
      question: "How much exercise does a Boxer need?",
      answer: "At least an hour a day, with a mix of walks, play and training.",
    },
  ],
}

const INDIE: BreedGuide = {
  content: `
## Indie Dog in India

The Indian pariah dog, often called the Indie, is a native breed that has lived alongside people on the subcontinent for thousands of years. Indies are alert, intelligent and adaptable, and they are generally robust and well suited to Indian conditions. Many people adopt one from a shelter or rescue.

### Breed overview

| Trait | Details |
|---|---|
| Size | Medium |
| Weight | About 15–25 kg |
| Coat | Short, low maintenance |
| Energy | Moderate to high |
| Temperament | Alert, loyal, intelligent |

### Personality

Indies are quick learners and bond strongly with their families. They are watchful by nature and often wary of strangers at first, so gentle socialisation helps. Each dog is an individual, and early training and patience bring out their best.

### Feeding an Indie

Feed a complete and balanced food suited to their age, size and activity level. Indies are usually hardy eaters, but they still need measured portions to stay at a healthy weight. Keep fresh water available at all times. Rescued dogs may need a gradual diet transition and a vet check first.

### Exercise

Expect at least an hour of daily activity. Indies enjoy walks, fetch and problem-solving games, and they do well with a secure space to run.

### Grooming and care

The short coat needs minimal grooming: a weekly brush and an occasional bath. Regular tick and flea prevention is important, particularly in the monsoon. Keep vaccinations and deworming up to date, and have any rescued dog checked by a vet.

### Health to watch

Indies are generally healthy, but skin allergies and tick-borne infections are common in India. Routine parasite prevention and check-ups go a long way.
`,
  faqs: [
    {
      question: "Are Indie dogs good pets?",
      answer: "Yes. Indies are intelligent, loyal and adaptable, and they make affectionate companions with patient training.",
    },
    {
      question: "Are Indie dogs healthy?",
      answer: "They are generally hardy, but tick and flea control, vaccinations and routine vet visits remain important.",
    },
    {
      question: "Do Indie dogs need a lot of grooming?",
      answer: "No. A weekly brush and an occasional bath are usually enough.",
    },
    {
      question: "What should I feed an Indie dog?",
      answer: "A complete and balanced food for their age and size, in measured portions, with fresh water always available.",
    },
    {
      question: "How should I welcome a rescued Indie?",
      answer: "Give them a quiet space, introduce food gradually and book a vet check for vaccinations and parasites. Be patient while they settle in.",
    },
  ],
}

const MAINE_COON: BreedGuide = {
  content: `
## Maine Coon Cat Breed in India

The Maine Coon is one of the largest domestic cat breeds, known for its size, tufted ears, thick coat and gentle, sociable nature. Often called a gentle giant, it is playful and good with families, but its size and coat bring extra care needs.

### Breed overview

| Trait | Details |
|---|---|
| Size | Large |
| Weight | About 4.5–8 kg |
| Coat | Long, thick, semi-water-resistant |
| Energy | Moderate |
| Temperament | Gentle, social, playful |

### Personality

Maine Coons are friendly and curious, and they tend to follow their family around the house. They are usually good with children and other pets, and many enjoy water and games of fetch. They are chatty in a soft, chirping way.

### Feeding a Maine Coon

They grow slowly and keep developing for several years. Feed a complete and balanced food suited to their life stage, and measure portions to avoid excess weight, which strains joints. Wet food and fresh water support hydration and urinary health.

### Grooming and care

The long coat needs brushing a few times a week, and daily in shedding season, to prevent matting around the belly, tail and behind the ears. Trim nails, check ears and brush teeth regularly. Provide a large, sturdy scratching post and a roomy litter tray.

### Indian climate

The thick coat makes Maine Coons sensitive to heat. Keep them in a cool, ventilated room during summer, provide plenty of water, and avoid hot parts of the day.

### Health to watch

Heart disease, hip problems and obesity are seen in the breed. Regular vet check-ups, a healthy weight and a vet's advice on screening help catch issues early.
`,
  faqs: [
    {
      question: "Are Maine Coons good with children?",
      answer: "Yes. They are gentle and sociable, and they usually get along well with children and other pets.",
    },
    {
      question: "How often should a Maine Coon be brushed?",
      answer: "A few times a week, and daily during heavy shedding, to prevent mats.",
    },
    {
      question: "Can Maine Coons live in the Indian climate?",
      answer: "With care, yes. Keep them cool in summer, with ventilation or air conditioning and plenty of fresh water.",
    },
    {
      question: "How big do Maine Coons get?",
      answer: "Males commonly weigh about 5–8 kg and females somewhat less. They take several years to reach full size.",
    },
    {
      question: "What should I feed a Maine Coon?",
      answer: "A complete and balanced food for their life stage, in measured portions, with wet food to support hydration.",
    },
  ],
}

const BENGAL: BreedGuide = {
  content: `
## Bengal Cat Breed in India

The Bengal is an athletic, intelligent cat with a striking spotted coat. Bengals are energetic, curious and very people-focused. They are a great match for owners who enjoy active play, but they can become destructive if bored.

### Breed overview

| Trait | Details |
|---|---|
| Size | Medium to large |
| Weight | About 3.5–7 kg |
| Coat | Short, dense, spotted or marbled |
| Energy | Very high |
| Temperament | Playful, curious, intelligent |

### Personality

Bengals love to climb, chase and investigate, and many learn tricks or walk on a harness. They bond closely with their people and want to be involved in everything. They need daily interactive play and a stimulating home.

### Feeding a Bengal

Their high energy and lean build suit a high-quality, complete and balanced diet rich in animal protein. Measure portions to maintain a healthy weight. Wet food and fresh water help hydration, and puzzle feeders add mental stimulation at mealtimes.

### Enrichment

Provide tall cat trees, shelves, scratching posts and rotating toys. Aim for several play sessions a day with wand toys and chase games. An under-stimulated Bengal may scratch furniture or become noisy.

### Grooming and care

The short coat needs only a weekly brush. Trim nails, check ears and brush teeth regularly. Keep vaccinations, deworming and parasite prevention up to date, and keep windows and balconies secured, as Bengals are excellent climbers and jumpers.

### Health to watch

Heart and eye conditions are seen in the breed, and some Bengals have sensitive stomachs. Regular vet check-ups and a vet's advice on screening help catch issues early.
`,
  faqs: [
    {
      question: "Are Bengal cats good for first-time owners?",
      answer: "They can be, if you are ready for a lot of play and attention. Bengals are demanding of time and stimulation.",
    },
    {
      question: "Do Bengal cats need a lot of exercise?",
      answer: "Yes. Several play sessions a day and plenty of climbing space keep them happy and out of trouble.",
    },
    {
      question: "Do Bengals shed a lot?",
      answer: "No, the short coat sheds lightly. A weekly brush is usually enough.",
    },
    {
      question: "Can a Bengal live in an apartment?",
      answer: "Yes, if the home offers vertical space, toys and daily interactive play. Secure balconies and windows.",
    },
    {
      question: "What should I feed a Bengal?",
      answer: "A complete and balanced, protein-rich food for their life stage, in measured portions, with wet food to support hydration.",
    },
  ],
}

const INDIE_CAT: BreedGuide = {
  content: `
## Indie Cat: The Complete Guide to India's Beloved Desi Cat

The Indie Cat, also known as the Indian Domestic Cat, Desi Billi, or Indian Street Cat, is one of the most familiar and loved feline companions in India. Known for its alert eyes, playful personality, beautiful coat patterns, and adaptable nature, the Indie Cat has been a part of Indian neighbourhoods and households for generations.

Unlike imported pedigree cats such as Persians, Siamese, or British Shorthairs, Indie Cats are naturally occurring domestic cats that come in a wide variety of colours, sizes, and appearances. They can be found across India, from busy city streets and residential colonies to farms and loving family homes.

What makes Indie Cats special is their individuality. Some are playful and adventurous, while others are calm, affectionate, and enjoy spending time with their favourite humans. Whether adopted as a tiny kitten or welcomed into a home as a rescued adult, an Indie Cat can become a wonderful lifelong companion.

### History and origin

Indie Cats are naturally occurring domestic cats that have lived alongside people in India for generations. They are not a formally standardised pedigree breed with fixed physical characteristics. Because they developed through natural reproduction rather than selective breeding, they display a wide variety of coat colours, patterns, body shapes, and personalities.

They are commonly known by different names, including:

- Indie Cat
- Indian Domestic Cat
- Desi Billi
- Indian Street Cat
- Indian Domestic Shorthair

Indie Cats are widely loved because they are familiar, adaptable companions. Many are rescued from streets, residential colonies, shelters, or community feeding areas and gradually become comfortable living with families.

### Physical appearance

No two Indie Cats necessarily look alike. Common coat colours and patterns include black, white, grey, brown, orange or ginger, cream, tabby patterns, calico and tortoiseshell, and bi-colour combinations. Their coats may be short or medium-length, depending on their individual genetics.

Indie Cats generally have expressive faces, alert ears, and bright eyes in green, yellow, amber, golden or copper, and occasionally blue. There is no official size or weight standard because they are not a standardised pedigree breed. Adult size depends on genetics, nutrition, age, and overall health.

### Temperament and personality

Indie Cats are often recognised for their independent nature, but independence does not mean they cannot form strong emotional bonds. Many enjoy sitting beside their owners, following familiar people around the house, and seeking affection when they feel comfortable.

They are naturally curious and intelligent, and often show interest in new objects and sounds, interactive toys, climbing, watching birds through windows, puzzle feeders, and playing with their favourite humans. With gentle handling and proper socialisation, many make wonderful family companions and can adjust to households with children and other pets. Introductions should always be gradual and supervised.

### Why Indie Cats suit Indian homes

- **Adaptable:** they can adjust to apartments and independent houses, provided they have a comfortable resting area, clean water, suitable food, a clean litter box, and daily play.
- **Easy grooming:** many have short coats that are easier to maintain than long-haired varieties.
- **Adoption:** welcoming a rescued or community cat gives it a safer environment, consistent nutrition, and preventive veterinary care.

### Price and adoption

Unlike pedigree cats, Indie Cats do not have a standard market price. Many are available for adoption through animal welfare organisations, independent rescuers, shelters, and community feeders. Some organisations charge an adoption fee to cover vaccination, sterilisation, deworming, or medical expenses.

Before adopting, consider the cat's age and health, vaccination and deworming history, sterilisation status, previous treatment, behaviour and socialisation, and your ability to provide long-term care. For a rescued kitten or adult with an unknown history, arrange an initial veterinary examination.

### Food and nutrition

Indie Cats need the same essential nutrients as other domestic cats. A healthy diet should include high-quality animal protein, essential amino acids such as taurine, healthy fats, vitamins and minerals, adequate moisture, and a nutritionally complete cat food formula. Choose food according to your cat's age, body condition, activity level, and health.

**Wet food** provides additional moisture, often has an appealing texture and aroma, and helps cats that drink less water. **Dry food** is convenient, easy to measure and store, and can be used in puzzle feeders. A combination can work well, provided the overall diet is complete and balanced.

Avoid feeding chocolate, onion and garlic, grapes and raisins, alcohol, caffeinated drinks, raw dough containing yeast, cooked bones, and excessively salty or spicy food. Cow's milk is not recommended as a regular drink because many adult cats find lactose hard to digest.

Kittens need several small meals through the day, adults usually two or more measured meals, and senior cats a routine adjusted to their health and appetite. Follow the feeding guidelines on the pack and ask your veterinarian about individual needs.

### Grooming

Most Indie Cats have short coats and are easy to groom. Brushing once or twice a week removes loose hair, reduces shedding, helps you check for fleas and skin problems, and strengthens your bond. Cats are naturally clean, so bathe only when necessary, using a cat-safe shampoo if recommended.

Also check nails, ears, eyes and teeth regularly. If you notice unusual odour, redness, excessive scratching, or discharge, seek veterinary advice.

### Training

Most cats learn to use a litter box with the right setup and consistency: place it in a quiet, accessible spot, scoop regularly, choose a litter your cat likes, keep food and water bowls away from it, and never punish accidents.

Indie Cats respond well to patience and positive reinforcement. Reward good behaviour with praise, play, or small treats, and gradually teach them to respond to their name, use scratching posts, enter a carrier, and join interactive games. Interactive toys, puzzle feeders, scratching posts, cat trees, safe climbing spaces and window perches prevent boredom.

### Exercise

Indoor cats need regular chances to play, chase, jump, and explore. Feather wands, interactive balls, tunnels, puzzle toys, climbing platforms and hide-and-seek games all work, and several short play sessions a day keep them active. To prevent obesity, measure portions, limit treats, encourage daily play, and monitor weight.

### Health and preventive care

Indie Cats are not immune to common feline problems, including dental disease, fleas and ticks, intestinal parasites, skin and respiratory infections, urinary tract problems, obesity, and kidney conditions. Not every cat will develop these, but regular monitoring matters.

Responsible care includes regular veterinary examinations, timely vaccinations, deworming as advised, flea and parasite control, sterilisation, dental care, and balanced nutrition.

### Vaccination

Core feline vaccines protect against feline panleukopenia, feline herpesvirus, and feline calicivirus. Rabies vaccination is also important in India and should follow veterinary advice and local requirements. A kitten programme typically begins around 6–8 weeks of age, with boosters at the intervals your veterinarian recommends. Adults need boosters according to their history, health and lifestyle. Never assume a rescued or community cat is vaccinated just because it looks healthy.

### Climate and seasons

Indie Cats are familiar sights across India's varied environments, but they are not immune to extreme temperatures.

- **Summer:** keep fresh water available, provide shaded and ventilated resting spaces, avoid prolonged direct sun, keep your cat indoors during extreme heat, and never leave it in a parked vehicle. Watch for excessive panting, weakness or drooling and seek urgent veterinary help if heatstroke is suspected.
- **Winter:** provide warm bedding away from cold drafts, keep kittens and seniors comfortable, and monitor appetite and activity.

### Apartment or independent house

Indie Cats can live happily in apartments when the home meets their needs: secure windows and balconies, a clean litter area, scratching surfaces, comfortable sleeping spaces, interactive toys, and safe climbing. Independent houses offer more space, but outdoor access should never be assumed safe. Supervised outdoor time, secure enclosures, or a cat-proofed balcony are safer than unrestricted roaming.

### Children, dogs and other cats

Many Indie Cats bond strongly with children. Teach children to handle cats gently, respect their resting time, and avoid pulling tails or ears. They can live with friendly dogs when introductions are gradual and supervised, and with other cats when each has separate food bowls, resting areas and enough litter boxes. Always give the cat a safe space to retreat to.

### Lifespan and long-term care

Lifespan varies with genetics, lifestyle, nutrition, healthcare and living conditions. Indoor living, preventive care, a balanced diet, and a safe environment support a longer, healthier life. Senior cats may need comfortable and accessible bedding, easy access to food and water, regular health checks, appropriate senior nutrition, closer monitoring of appetite and weight, and gentle play.

### Monthly cost

Costs depend on food quality, litter, city, health needs and lifestyle, and include food, litter, grooming essentials, treats, toys and accessories, and routine healthcare. Adoption may cost little or nothing upfront, but responsible ownership still means ongoing expenses and a provision for unexpected veterinary treatment.

### Common mistakes

- Assuming Indie Cats need less care: they still need proper food, vaccination and veterinary attention.
- Feeding only milk or home-cooked food: milk is not a complete diet, and home-cooked meals need professional guidance to be balanced.
- Ignoring indoor safety: open balconies, unsecured windows and traffic are serious risks.
- Skipping vaccinations and sterilisation.
- Ignoring changes in appetite, litter habits, grooming, activity or behaviour: see a veterinarian if they persist.

### Travel and leaving your cat at home

Introduce the carrier gradually, keep identification and vaccination records up to date, plan food and water, and ask your veterinarian if your cat gets travel anxiety. Carry a secure carrier, food and treats, water, portable bowls, litter and waste bags, medical records, and a familiar blanket. If you are away, arrange a responsible sitter to visit at least twice daily for food, water, litter, companionship and health checks. Do not leave a cat unattended for an extended period.

### Pros and things to consider

**Pros:** widely available for adoption, no breed-specific grooming, diverse personalities, adapts to apartments, easy to groom if short-haired, and a chance to give a rescued cat a loving home.

**Consider:** temperament varies, rescued cats need time to adjust, an unknown medical history may need extra veterinary attention, outdoor-origin cats may find indoor routines unfamiliar, and like all cats they need daily care and a long-term commitment.

### Every Indie Cat deserves a loving home

Indie Cats are intelligent, curious, affectionate companions who deserve the same love, nutrition, healthcare and protection as any other cat. Whether you adopt a tiny kitten or give a rescued adult a second chance, you make a real difference in an animal's life. From everyday cat food and treats to grooming essentials and accessories, the right products make your cat's days healthier and happier. Because every cat deserves love, care, and a happy home!
`,
  faqs: [
    {
      question: "Is an Indie Cat a recognised cat breed?",
      answer: "No. Indie Cat is a commonly used name for India's naturally occurring domestic cats. They do not have a single officially recognised pedigree breed standard.",
    },
    {
      question: "Are Indie Cats good pets for first-time cat owners?",
      answer: "Yes. Many make wonderful companions for first-time pet parents. They still need proper nutrition, vaccinations, grooming, and regular veterinary care.",
    },
    {
      question: "What is the average price of an Indie Cat in India?",
      answer: "There is no fixed market price. Many are available for adoption through shelters and rescuers, sometimes with an adoption fee covering medical care.",
    },
    {
      question: "What is the best food for an Indie Cat?",
      answer: "A complete and balanced cat food with adequate animal protein, taurine, fats, vitamins, and minerals. Choose a formula appropriate for your cat's age and health.",
    },
    {
      question: "Can Indie Cats live in apartments?",
      answer: "Yes, when they have enough playtime, climbing spaces, scratching posts, clean litter boxes, and a safe indoor environment.",
    },
    {
      question: "Do Indie Cats require regular grooming?",
      answer: "Most short-haired Indie Cats need relatively little grooming. Regular brushing, nail checks, ear checks, and dental care are still important.",
    },
    {
      question: "Are Indie Cats healthier than foreign cat breeds?",
      answer: "Not necessarily. Individual health depends on genetics, environment, nutrition, preventive care, and lifestyle, so it is not accurate to assume every Indie Cat is healthier than every pedigree cat.",
    },
    {
      question: "How often should an Indie Cat be vaccinated?",
      answer: "It depends on age, vaccination history, health, and exposure risk. A veterinarian should prepare the vaccination and booster schedule.",
    },
    {
      question: "Can Indie Cats be kept with dogs?",
      answer: "Yes. Many live with friendly dogs when introduced slowly and given separate safe spaces.",
    },
    {
      question: "Should Indie Cats be allowed to roam outside?",
      answer: "Unrestricted roaming exposes cats to traffic, injuries, infections, and fights. A secure indoor environment or supervised outdoor access is safer.",
    },
    {
      question: "Can Indie Cats be left alone at home?",
      answer: "Not for extended periods without care. Arrange a reliable caregiver to visit at least twice daily when you are away.",
    },
    {
      question: "How can I adopt an Indie Cat in India?",
      answer: "Contact local animal shelters, rescue organisations, community feeders, and independent rescuers. Check the cat's health, vaccination history, and sterilisation status before adopting.",
    },
  ],
}

export const BREED_GUIDES: Record<string, BreedGuide> = {
  "golden-retriever": GOLDEN_RETRIEVER,
  labrador: LABRADOR,
  "german-shepherd": GERMAN_SHEPHERD,
  "shih-tzu": SHIH_TZU,
  persian: PERSIAN,
  "british-shorthair": BRITISH_SHORTHAIR,
  beagle: BEAGLE,
  rottweiler: ROTTWEILER,
  boxer: BOXER,
  indie: INDIE,
  "maine-coon": MAINE_COON,
  bengal: BENGAL,
  "indie-cat": INDIE_CAT,
}
