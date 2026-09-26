


<!-- ========== DESIGN_BRIEF.md ========== -->

# RaagaSudhaRasa — Design brief for the raga map

*Paste everything below the line into Claude Design (or any design tool). Attach your own sketch or the crowded screenshot as reference if you have one. Ask for 3–4 distinct prototypes, not variations of one.*

---

## Prompt

I'm building **RaagaSudhaRasa**, a personal study app for Carnatic ragas. It is a web app (Vite + TypeScript, Cytoscape.js graph, hand-drawn visual style). I need **3–4 genuinely different interaction/layout prototypes** for the main screen: the raga map. Please give each as an annotated mockup plus a short paragraph on how it behaves when the user clicks/zooms/searches. Make them look hand-drawn, warm, paper-like — never "computer-perfect" (no straight rulers, no perfect circles, wobble and tilt everywhere; fonts like Caveat / Patrick Hand; palette cream `#FBEBD6`, peach `#EE9B66`, ink `#5B4636`, greens `#8FBF8F` for "learnt", amber `#E8B86D` for "familiar").

### The domain in 6 lines
- Carnatic music has **72 parent scales (melakartas / janaka ragas)**, numbered 1–72.
- They group into **12 chakras** of 6 each. A chakra is defined by which Ri/Ga/Ma variants its members share — it's a *category*, not a raga you can sing.
- Each melakarta has **child ragas (janya ragas)** derived from it. These are the ragas people actually learn and sing. **The janyas are the point of the app; the melakartas are the scaffold; the chakras are just the shelf labels.**
- Data I have: 72 melakartas + **907 janyas** (from Wikipedia). Distribution is extremely uneven: Harikambhoji (#28) has **108** janyas, Kharaharapriya (#22) 108, Sankarabharanam (#29) 71, Mayamalavagowla (#15) 58, Natabhairavi (#20) 47… and about 30 melakartas have **fewer than 5**.
- Each raga has: name, arohanam/avarohanam (ascending/descending scale as swara chips like `S R₂ G₃ M₁ P D₂ N₂ Ṡ`), classification tags (Audava = 5 notes / Shadava = 6 / Sampurna = 7; Vakra = zig-zag; Upanga/Bhashanga = uses only parent's notes / borrows a foreign note), songs, a link to Raga Surabhi.
- The user has a **personal progress state per raga**: gray (unknown, faded), amber (familiar), green (learnt). **Green ragas must always be visible on the map**, even when their parent is collapsed. Positions the user drags to are remembered.

### The whole product I'm building (the map is the centre of this, design with it in mind)
This is a *personal study companion*, not a reference site. Everything hangs off the map:
- **Progress map** — the thing this brief is about. Gray → amber → green as I learn ragas; green ones stay visible forever; the map should slowly "grow" as I study (I want a **plant-growth / bloom animation** on gray→green).
- **Sound** — click a swara chip and hear it; play a raga's arohanam; shruti (pitch) picker so it matches my class tambura.
- **Songs** — each raga carries songs I know (kritis, film songs). Paste a **YouTube or Spotify link** → embedded player in the app. Ragamalika songs link to several ragas. An **add-song form** (paste link, title auto-fills, pick raga).
- **Library** — my YouTube/Spotify playlists and Google Drive class recordings, attached to a raga or standing alone in a sidebar.
- **Search** — by song, raga name/alias, swara combination (`g2 n2`), chakra. A result pans/zooms the map to that raga.
- **Bird companion** — a small hand-drawn bird that sits on the selected raga node, flies along an edge when I pick a related raga, and *sings* (animates) while audio plays. Chirp sample on landing.
- **Rasa scenes** — each raga has a mood (rasa) and a `scene_theme`: rain for Amritavarshini and karuna (pathos) ragas, petals/bloom for shringara (love) ragas, later storm / breeze / river / lovebirds. The scene is a light particle/weather layer over the map, tied to the selected raga. A **calm-mode toggle** turns it off.
- **Phone** — installable PWA on Android (later a Capacitor app): touch-first, long-press to mark progress, pinch zoom, works offline from a bundled snapshot.
- **ML raga suggester** — paste an unlabeled recording, get top-3 raga guesses with confidence, confirm to attach. Today a CLI; later a button in the add-song form.
- **Sync later** — a small backend so laptop and phone share progress; YAML export as the source of truth.

So the map needs room for: a bird, weather overlays, a player, song chips, search, and a right-hand detail panel — without fighting them. If the map is calmer (fewer things visible at once), the bird and the scenes have space to be delightful instead of adding to the noise.

### What exists today (keep, don't redesign)
- A **side panel** (slides in from the right, 440px) showing the selected raga: title, classification tags, arohanam/avarohanam as colour-coded swara chips (each of the 16 swaras has a fixed colour), "Play arohanam" button, songs, external link. This works well.
- Swara tone playback with a shruti (pitch) picker.
- Right-click / long-press on a raga cycles gray → amber → green.
- Dashed "similar raga" edges to ragas one swara apart, shown only for the selected raga.

### What we tried and why it failed
1. **v1: chakra nodes → click → 6 melakarta nodes → click → janya nodes.** Fine with 4 test janyas. Chakras as nodes felt wrong (they aren't ragas) and it was 3 clicks to reach anything.
2. **v2 (current): hand-drawn 12-wedge wheel** as a background (chakras are wedges with their shared swaras written inside), 72 melakartas sitting on a ring inside their wedge, click a melakarta → its janyas **fan outward in concentric arcs**. Problems, see screenshot:
   - 108 children fanned at once = an unreadable spray of same-looking dots and labels; the labels collide with each other and with the wedge labels.
   - Everything looks identical — no hierarchy of importance. A raga I've never heard of gets the same weight as Kambhoji or Mohanam.
   - The melakarta ring is too dense (72 labels, 45px apart) so the parent names are illegible too.
   - Nothing tells you *where* you are or how to get to a specific raga except panning.

### Hard requirements for any prototype
- Must scale from **1 to 108 children** under one parent without the screen becoming unreadable. Progressive disclosure is fine; "show all 108 as equal dots" is not.
- Must still express the 3-level structure (chakra → melakarta → janya) *somehow*, but chakra and melakarta should feel like context, janya like content.
- Greens always visible; gray de-emphasised; amber in between.
- Hand-drawn aesthetic throughout.
- Works on a laptop and (later) on an Android phone as a PWA — so touch-friendly and no hover-only affordances.
- Search will exist (by name, by swaras like "G2 N2", by chakra). Prototypes may lean on search as the primary entry point.
- Keep the right-hand detail panel.

### Ideas already on the table (use, combine, or beat them)
- **Two-tier janyas**: a "well-known" tier (~10–15 per big parent: Kambhoji, Mohanam, Kedaragowla, Surutti, Sahana, Nattakurinji, Bilahari, Sriranjani…) shown by default; a "show all 108" affordance for the rest. Could be driven by the user's own green/amber marks plus a curated list.
- **Group children by classification** instead of one fan: clusters or shelves for Audava / Shadava / Sampurna, Vakra, Bhashanga. Gives 108 dots structure and teaches theory at the same time.
- **Focus + list hybrid**: the map shows chakras and melakartas only; clicking a melakarta opens its janyas as a *scrollable hand-written list/index card* (alphabetical or grouped) rather than as nodes; picking one pins it onto the map near its parent as a node. The map fills up only with ragas you've touched.
- **Zoom-level semantics**: far out = 12 wedges with a count and a progress ring each; mid = melakartas with a "janya count" badge; near = the janyas of the wedge you're in, laid out as a grid/cloud. Labels appear only at the level they belong to.
- **Corner navigator / mini-map**: a small 12-spoke wheel that shows where you are and doubles as a progress dial (spoke fill = % green).
- **Compound "blob" per chakra**: chakra as a sketched blob containing its 6 melakartas; blobs can be dragged as a unit.
- **Rim labels only**: chakra names lettered on the outer rim, no fills, very light.
- **"Bookshelf" / "constellation" metaphors**: melakartas as shelves, janyas as spines; or the 72 melakartas as a star map where greens glow and grays are faint.

### What I want back
For each of 3–4 prototypes:
1. An annotated mockup of the map at **three states**: (a) first open / zoomed out, (b) one big melakarta (108 children) opened, (c) a green-heavy state after months of study.
2. How selection, expand/collapse, search-result focus, and progress marking work.
3. Which of the 3 levels is a node, which is a region/label, which is a list.
4. Honest trade-offs: what it makes worse.

Feel free to say a graph is the wrong primary view, and propose what is.

---

## For the implementer (Claude Code), after a direction is chosen

- Geometry for the wheel lives in `web/src/wheelGeometry.ts`; the wheel layer in `web/src/chakraWheel.ts` (behind a small `ChakraRenderer` interface); node building in `web/src/graph.ts` (`buildElements`, `toggleMelakarta`); persisted state in `web/src/personalState.ts` (`raga-expanded`, `raga-progress`, `raga-graph-positions`).
- Data: `data/janyas.generated.yaml` (907, generated — do not hand-edit), `data/ragas.yaml` (curated overrides), `shared/ragaClassification.ts` (Audava/Shadava/Sampurna/Vakra/Upanga/Bhashanga — usable for grouping).
- Parked ideas with sketches: `RaagaSudhaRasa/IDEAS.md`. Decisions log: `RaagaSudhaRasa/DECISIONS.md` (1e-v2 entry to revise, not patch around).



<!-- ========== DATA_SNAPSHOT.md ========== -->

# Data snapshot (for designers)

72 melakartas, 907 janyas. Children per melakarta, grouped by chakra:

## Chakra 1 · Indu
- #1 Kanakangi — 12 janyas: Kanakāmbari, Kanakatodi, Mādhavapriyā, Karnātaka Shuddha Sāveri, Latantapriya, Lavangi, Megha, Rishabhavilāsa, Sarvashree, Suddha Mukhāri, Tatillatika, Vāgeeshwari
- #2 Ratnangi — 7 janyas: Phenadhyuti, Ganamukhāri, Ratnavarāli, Revati, Shreemani, Shreemati, Svadhya
- #3 Ganamurti — 5 janyas: Gānasāmavarāli, Bhinnapanchamam, Nādharanjani, Poorvavarāli, Sāmavarāli
- #4 Vanaspati — 4 janyas: Bhānumati, Rasāli, Vanāvali, Vittalapriya
- #5 Manavati — 3 janyas: Manoranjani, Ghanashyāmalā, Kunjari
- #6 Tanarupi — 1 janyas: Tanukeerti

## Chakra 2 · Netra
- #7 Senavati — 5 janyas: Senāgrani, Bhogi, Chitthakarshani, Navarasa Mālā, Sindhu Gowri
- #8 Hanumatodi — 25 janyas: Janatodi, Āhiri, Amrita Dhanyāsi, Asāveri, Bhānuchandrika, Bhadratodi, Bhoopālam, Chandrikatodi, Deshikatodi, Dhanyāsi, Divyamālati, Ghanta, …
- #9 Dhenuka — 5 janyas: Dhunibhinnashadjam, Bhinnashadjam, Mohananāta, Udayaravichandrika, Vasanthatodi
- #10 Natakapriya — 12 janyas: Natābharanam, Alankārapriya, Bhāgyashabari, Deeparamu, Gunāvati, Hindoladeshikam, Kanakadri, Mātangakāmini, Nātyadhārana, Niranjana, Shānthabhāshini, Shivashakti
- #11 Kokilapriya — 10 janyas: Kokilāravam, Bhimsen, Bhakthirasa, Chitramani, Jnānachintāmani, Kowmāri, Shuddha Lalitha, Vardhani, Vasantamalli, Vasantanārāyani
- #12 Rupavati — 2 janyas: Rowpyanaka, Shyāmakalyāni

## Chakra 3 · Agni
- #13 Gayakapriya — 5 janyas: Geya Hejjajji, Hejjajji, Kalākānti, Kalkada, Kalpanadhārini
- #14 Vakulabharanam — 14 janyas: Āhiri, Vātee Vasantabhairavi, Amudhasurabhi, Devipriya, Kalindaja, Kuvalayabharanam, Mukthipradayini, Sallapa, Soma, Sūryā, Shuddha Kāmbhoji, Vasantabhairavi, …
- #15 Mayamalavagowla — 58 janyas: Ardhradesi, Bhāvini, Bibhās, Bowli, Bowli Rāmakriya, Chāruvardhani, Chāyagowla, Chandrachooda, Deshyagowla, Devaranji, Ekakshari, Ghanasindhu, …
- #16 Chakravakam — 25 janyas: Toyavegavāhini, Āhir Bhairavi, Bhakthapriya, Bhujāngini, Bindhumālini, Chakranārāyani, Ghoshini, Guhapriya, Kalāvati, Kokilā, Malayamārutam, Mukthāngi, …
- #17 Suryakantam — 13 janyas: Chāyāvathi, Bhairavam, Haridarpa, Jayasamvardhani, Jeevantikā, Kusumamāruta, Nāgachooḍāmani, Rohini, Sāmakannada, Sowrāshtram, Suddha Gowla, Supradeepam, …
- #18 Hatakambari — 4 janyas: Jayashuddhamālavi, Hamsanantini, Kallola, Simhala

## Chakra 4 · Veda
- #19 Jhankaradhvani — 6 janyas: Jhankārabhramari, Bhārati, Chittaranjani, Jalmika, Lalitabhairavi, Poornalalita
- #20 Natabhairavi — 47 janyas: Nārērētigowla, Abheri, Anandabhairavi, Amrithavāhini, Bhairavi, Bhuvanagāndhāri, Chapagantarva, Darbāri Kānada, Devakriya, Dhanashree, Dharmaprakāshini, Dilipika Vasantha, …
- #21 Kiravani — 19 janyas: Keeranāvali, Aymmukhan, Bhānupriya, Beethovanapriya, Chandrika, Gaganabhoopālam, Hamsapancama, Hamsavāhini, Jayashree, Kadaram, Kalyāna Vasantam, Kusumāvali, …
- #22 Kharaharapriya — 108 janyas: Shree, Andolikā, Abheri, Abhogi, Ādi Kāpi, Āryamati, Agnikopa, Bālachandrika, Basant Bahār, Bageshri, Bhagavatapriya, Bhagavathpriya, …
- #23 Gourimanohari — 10 janyas: Gowrivelāvali, Gowrishankar, Hamsadeepika, Hrudkamali, Lavanthika, Sundaramanohari, Patdīp, Thyagaraja Mangalam, Vasantashree, Velāvali
- #24 Varunapriya — 1 janyas: Veeravasantham

## Chakra 5 · Bana
- #25 Mararanjani — 5 janyas: Sharāvathi, Devasalaga, Kesari, Gayakamandini, Rājathilaka
- #26 Charukesi — 7 janyas: Tarangini, Chirswaroopi, Māravi, Poorvadhanyāsi, Shiva Manohari, Shukrajyothi, Ushābharanam
- #27 Sarasangi — 14 janyas: Sowrasenā, Haripriya, Srirangapriya, Kamalā Manohari, Madhulika, Nalinakānthi, Neelamani, Salavi, Sarasānana, Saraseeruha, Simhavāhini, Surasena, …
- #28 Harikambhoji — 108 janyas: Harikedāragowla, Ambhojini, Andhali, Aparoopam, Bālahamsa, Bahudāri, Chāyalagakhamās, Chāyatārangini, Chandrahasitham, Dasharatipriya, Dayaranjani, Desh, …
- #29 Dheerasankarabharanam — 71 janyas: Ānandharoopa, Ārabhi, Atāna, Bangāla, Begada, Behāg, Behāg Deshikam, Bihag, Bilahari, Buddhamanohari, Buddharanjani, Chāyā, …
- #30 Naganandini — 4 janyas: Nāgabharanam, Gambheeravani, Lalithagāndharva, Sāmanta

## Chakra 6 · Rutu
- #31 Yagapriya — 7 janyas: Kalāvathi, Damarugapriya, Desharanjani, Deshyathodi, Kalāhamsa, Niranjani, Prathāpahamsi
- #32 Ragavardhini — 6 janyas: Rāgachoodāmani, Amudagāndhāri, Dhowmya, Hindoladarbār, Ramyā, Sāmantajingala
- #33 Gangeyabhushani — 1 janyas: Gangātarangini
- #34 Vagadheeswari — 10 janyas: Amarasindhu, Bhogachāyā Nāttai, Bhānumanjari, Chāyanāttai, Maghathi, Drāvida Kalāvati, Mohanāngi, Murali, Sharadabharana, Vikhavathi
- #35 Sulini — 5 janyas: Shailadeshākshhi, Suryavasantham, Dheerahindolam, Ganavaridhi, Shokavarāli
- #36 Chalanata — 4 janyas: Devanāttai, Gambheeranāṭṭai, Ganaranjani, Nāṭṭai

## Chakra 7 · Rishi
- #37 Salagam — 2 janyas: Sowgandhini, Bhogasāveri
- #38 Jalarnavam — 2 janyas: Jaganmohinam, Jaganmohana
- #39 Jhalavarali — 8 janyas: Dhālivarāli, Bhoopālapanchamam, Godari, Jālasugandhi, Janāvali, Karunāmritavarshini, Kokilapanchamam, Varāli
- #40 Navaneetam — 1 janyas: Nabhomani
- #41 Pavani — 5 janyas: Kumbhini, Chandrajyothi, Prabhāvali, Poornalalitha, Poornapanchamam
- #42 Raghupriya — 4 janyas: Ravi Kriyā, Gāndharva, Gomathi, Raghuleela

## Chakra 8 · Vasu
- #43 Gavambhodi — 6 janyas: Geervāni, Kanchanabowli, Mahathi, Mechagāndhāri, Suvarnadeepakam, Vijayabhooshāvali
- #44 Bhavapriya — 3 janyas: Bhavāni, Bhavāni, Kanchanāvathi
- #45 Shubhapantuvarali — 14 janyas: Shivapanthuvarāli, Arunāngi, Bandhuvarāli, Bhānudhanyāsi, Bhānukeeravāni, Chāyaranjani, Dhowreyani, Hindusthāni Todi, Jālakesari, Kumudhachandrikā, Mahānandhini, Multani, …
- #46 Shadvidamargini — 6 janyas: Sthavarājam, Ganahemāvati, Indhudhanyāsi, Shreekānti, Teevravāhini, Vaishalini
- #47 Suvarnangi — 4 janyas: Sowveeram, Abhiru, Rathikā, Vijayashree
- #48 Divyamani — 5 janyas: Jeevanthikā, Deshamukhāri, Dundubi, Jeevanthini, Suddha Gāndhāri

## Chakra 9 · Brahma
- #49 Dhavalambari — 5 janyas: Dhavalāngam, Abhirāmam, Bhinnapauarali, Dharmini, Sudharmini
- #50 Namanarayani — 4 janyas: Nāmadeshi, Narmada, Neelanjana, Swaramanjari
- #51 Kamavardhini — 18 janyas: Kāshirāmakriyā, Mandāri, ādhi Panchama, Basant, Basant Bahār, Bhogavasantha, Deepakam, Gamakapriyā, Gamanapriyā, Hamsanārāyani, Indumathi, Kamalāptapriyā, …
- #52 Ramapriya — 13 janyas: Ramāmanohari, Chintaramani, Hamsagamini, Lokaranjani, Meghashyāmala, Namoveenapaani, Patalāmbari, Raktimārgini, Rasavinodini, Reethi Chandrikā, Seemantinipriyā, Sukhakari, …
- #53 Gamanasrama — 11 janyas: Gamakakriyā, Alankāri, Bhatiyār, Dvigāndhārabhooshani, Hamsānandi, Mechakāngi, Padmakalyāni, Poorvi Kalyāni, Sharabadhvāja, Sohini, Vaishaka
- #54 Vishwambhari — 7 janyas: Vamshavathi, Hemāngi, Pooshakalyāni, Sharadhyuthi, Suddhakriyā, Sundarāngi, Vijayavasantham

## Chakra 10 · Disi
- #55 Shamalangi — 3 janyas: Shyāmalam, Deshāvali, Vijayamālavi
- #56 Shanmukhapriya — 12 janyas: Chāmaram, Bhāshini, Chintāmani, Dhanakari, Garigadya, Gopikathilakam, Kokilanandhi, Rājeshwari, Samudrapriyā, Shanmukhi, Sumanasaranjani, Vasukari
- #57 Simhendramadhyamam — 10 janyas: Ānandavalli, Ghantana, Jayachoodāmani, Pranavapriyā, Sarvāngi, Seshanādam, Suddha, Sunādapriyā, Urmikā, Vijayasaraswathi
- #58 Hemavati — 12 janyas: Deshisimhāravam, Chandrarekhā, Hamsabhramari, Hemāmbari, Hemapriya, Kshemakari, Madhukowns, Shakthiroopini, Simhārava, Vijayasāranga, Vijayashrāngi, Yāgini
- #59 Dharmavati — 13 janyas: Dhāmavathi, Sri Tyagaraja, Gowrikriya, Karmukhāvati, Karpoora Bharani, Lalitasimharavam, Madhumālti, Madhuvanthi, Moharanjani, Ranjani, Varada, Vijayanāgari, …
- #60 Nitimati — 7 janyas: Nisshadham, Amarasenapriyā, Deshyagānavaridhi, Hamsanādam, Kaikavashi, Nuthanachandrikā, Rathnasāranga

## Chakra 11 · Rudra
- #61 Kantamani — 3 janyas: Kunthalam, Kanakakusumāvali, Shruthiranjani
- #62 Rishabhapriya — 5 janyas: Rathipriyā, Gopriya, Poornasāveri, Rathnabhānu, Suddha Sāranga
- #63 Latangi — 11 janyas: Geethapriyā, Chitrachandrika, Hamsalatha, Kananapriyā, Karunākari, Lalithāngi, Ramani, Rathnakānthi, Raviswaroopini, Sajjananandhi, Skandamanorama
- #64 Vachaspati — 16 janyas: Bhooshāvathi, Bhagavataranjana, Bhogeeshwari, Bhooshāvali, Dwigāndhārabhooshani, Gaganamohini, Gurupriya, Hrdhini, Mangalakari, Mukthidāyini, Nādhabrahma, Pranavākāri, …
- #65 Mechakalyani — 31 janyas: Shānthakalyāni, Amritha Kalyani, Amritha Behāg, Aprameya, Bhoopkalyāni, Bhoopāli, Chandrakāntha, Hameer, Hameer Kalyāni, Hamsakalyāni, Kalyānadāyini, Kannadamaruva, …
- #66 Chitrambari — 5 janyas: Chaturāngini, Amritavarshini, Chitrasindhu, Churnikavinodhini, Vijayakoshalam

## Chakra 12 · Aditya
- #67 Sucharitra — 1 janyas: Santhāna Manjari
- #68 Jyotiswarupini — 4 janyas: Jyothi, Deepavarāli, Jyothishmathi, Rāmagiri
- #69 Dhatuvardhani — 4 janyas: Dhowtha Panchamam, Dhwithiyapanchamam, Sumukham, Tavapriyā
- #70 Nasikabhushani — 3 janyas: Nāsāmani, Marakathagowla, Thilakamandāri
- #71 Kosalam — 2 janyas: Kusumākaram, Ayodhya
- #72 Rasikapriya — 4 janyas: Rasamanjari, Hamsagiri, Ishtārangini, Nāgagiri




<!-- ========== IDEAS.md ========== -->

# Ideas parked for later

Not scheduled. Each is a real option that lost (or wasn't tried) when the block was decided; they're here so they aren't re-derived from scratch.

## Chakra representations (block 1e-v2 chose the wedge wheel)

The chakra is a grouping of 6 melakartas by shared R/G/M, not a raga — so it shouldn't be a node. The wheel (`web/src/chakraWheel.ts`) won. Alternatives, any of which can replace it behind the `ChakraRenderer` interface:

### Rim arcs — hand-lettered labels only
```
        ~ I n d u ~      ~ N e t r a ~
     ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·        one arc label + a sketched
   A                                          tick pair per chakra at
   d    (72 melakartas on ring)      A        the rim; no fills.
   i                                 g        Lightest; reads like a
   t                                 n        compass rose / clock face.
   y  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  i
```
Same SVG layer as the wheel, `<textPath>` on 12 arcs + rough.js tick marks. No click target. Good if the wedge washes ever feel heavy.

### Compound parent nodes — one hand-drawn blob per chakra
```
   ╭~~~~~~~~~~~~~~~~~~~╮
   ( Rishi  ·#37 ·#38  )     Cytoscape compound node as the blob
   (  ·#39 ·#40 ·#41  )      (rough.js SVG background-image, padding 24),
   (      ·#42        )       label top-left, children = melakartas.
   ╰~~~~~~~~~~~~~~~~~~~╯
```
`data.parent = chakra-n` on melakartas; style `node:parent`. Tap parent toggles its melakartas' janyas; dragging the blob moves the whole chakra (nice). Caveats: compound bounds auto-grow when janyas expand and blobs start overlapping; it's still technically a node.

### Corner navigator — a small 12-spoke wheel as mini-map
```
  ┌──────────────┐          140px sketched wheel bottom-left.
  │   ╲  │  ╱    │          hover spoke = chakra name;
  │  ── ● ──     │          tap = cy.animate fit to that chakra;
  │   ╱  │  ╲    │          spoke fill = % of greens in the chakra,
  └──────────────┘          so it doubles as a progress dial.
```
Plain SVG in a `<div>`, no viewport sync needed. Combines well *with* the wheel rather than replacing it — worth adding once the 900-janya graph makes finding your place harder (see Block 2e search).

## Surfaced by the janya dataset (block 1d-v2)
- Janya-only similarity edges — `findSimilar` is already generic; a "same swara set, different parent" view would be interesting (e.g. Sahana appears under #22 and #28).
- Per-melakarta janya count badge on the node label (`#28 Harikambhoji · 108`).
- Raga Surabhi URL guessed from slug behind a flag — must be verified per raga before shipping links.
- Wikipedia's "Other janyas" section (names only, no scales) — ~60 more names; could be listed as "known but unscaled" entries once the schema allows a missing arohanam.



<!-- ========== PLAN.md ========== -->

# RaagaSudhaRasa — Full Build in 3 Days

**Mode:** AI-assisted sprint. Claude drafts the code, you run, verify, and understand each block; deep learning of the internals comes later, on a working product.

**What "entire idea" means in 3 days (the honest contract):**
- ✅ Interactive raga graph (chakras → melakartas → janyas), green/amber/gray progress, remembered positions, swara tones, Raga Surabhi links
- ✅ Songs, YT playback, playlists + Drive library, full search (song/raga/swara/chakra)
- ✅ Bird companion + 2–3 rasa scene themes (a taste of Phase 6, not all of it)
- ✅ Spotify alongside YouTube: paste either link, embedded playback for both
- ✅ Installable PWA (works on your Android phone from the browser today)
- ✅ ML v0: local Python pipeline → pitch → tonic → histogram → k-NN raga suggestion (CLI, top-3)
- ❌ Cut for now: native Android app (Capacitor wrap later — PWA covers the phone meanwhile), hosted backend/sync (localStorage + export files instead), sequence-model ML, full scene catalogue. All additive later; nothing gets rewritten.

**Spotify realities (so nothing surprises you mid-sprint):** the embed widget needs no API key or OAuth — full tracks play if the listener is logged into Spotify in that browser, otherwise a 30-second preview. Title/metadata comes free via Spotify's oEmbed endpoint. What Spotify will never give you is raw audio — so the ML pipeline stays YouTube-fed (yt-dlp); a Spotify-only song can still get a suggestion by pasting a YT version of it.

**Prerequisites (do before Day 1):** Node 20+, Python 3.11+, GitHub account, ~10 GB free disk.

---

## The Block Protocol (applies to EVERY block below)

No block starts with code. Every block runs this loop — in Claude Code, paste the block's checklist and say "run the protocol on this block":

1. **PLAN** — Restate the block's goal in one sentence and list what "done" looks like (the checkpoint).
2. **CLARIFY** — Surface open questions and assumptions *before* building (e.g., "should collapsed chakras hide green janyas? No — greens always visible"). Answer them; don't let them get decided silently by code.
3. **OPTIONS** — Present 2–3 real ways to build it, each with: the logic/approach, tradeoffs (complexity, performance, migration cost, learn-later readability), and which is *cleaner* vs which is *faster*. One paragraph each, no essays.
4. **DECIDE** — Pick one, state why in 1–2 lines. Record the decision in `DECISIONS.md` (one line per decision: block id, choice, reason). This file becomes your learn-later syllabus.
5. **BUILD** — Write the code with brief comments explaining *why*, not *what*. Small commits.
6. **VERIFY** — Run the checkpoint. If it fails, fix before moving on. Then a 3–5 line "what you just built and why it works" explanation — read it, that's your understanding pass.

**Protocol rules:**
- Steps 1–4 should take minutes, not hours — if OPTIONS has no meaningful tradeoff (e.g., "hardcode 72 names"), say so and skip to BUILD.
- If a decision later proves wrong, don't patch around it — revisit the DECISIONS.md entry and change it deliberately.
- Time-box: if OPTIONS debate exceeds 10 minutes, take the *cleaner* one and move.

**Claude Code handoff:**
- Put this file in the repo root as `PLAN.md`; create `DECISIONS.md` empty.
- Put the protocol (steps 1–6 + rules) in `CLAUDE.md` at the repo root so Claude Code applies it automatically to every block without being reminded.
- Work one block per session/conversation where possible; start each with "PLAN.md block <id> — run the protocol."

---

## Day 1 — The living graph

**Block 1 (morning): skeleton + theory engine**
- [ ] 1a. Repo: Vite + TS + Cytoscape.js; `web/ data/ shared/ ml/`. GitHub Pages deploy live (empty page) within the first hour.
- [ ] 1b. `shared/swaras.ts` — 16 swarasthanas (id, name, semitone, JI ratio, enharmonic overlaps).
- [ ] 1c. Melakarta generator → 72 ragas with chakra/number/names. Tests: #15, #29, #65.
- [ ] 1d. `data/ragas.yaml` — 10–15 janyas you know. Zod validation.

**Block 2 (afternoon): the map**
- [ ] 1e. Chakra ring → expand melakartas → expand janyas; collapse; green nodes always visible.
- [ ] 1f. Progress states (green/amber/gray-40%) in localStorage; long-press/right-click to cycle.
- [ ] 1g. Remembered drag positions; new nodes spawn near parent.

**Block 3 (evening): sound + panel**
- [ ] 1h. Detail panel: arohanam/avarohanam, 12-semitone strip, melakarta info, Raga Surabhi link.
- [ ] 1i. Web Audio swara tones + shruti picker + play-arohanam.
- [ ] 1j. Similarity edges for selected node.
- [ ] 1k. **Kick off overnight:** download Saraga dataset subset + `pip install librosa yt-dlp scikit-learn` in `ml/`.

✅ **Ship Day 1:** live URL — explorable, audible, progress-tracked map.

---

## Day 2 — Content, search, delight, Android

**Block 1 (morning): songs + library**
- [ ] 2a. `data/songs.yaml` + song chips in panel (ragamalika = multi-raga).
- [ ] 2b. `MediaProvider` adapter with two implementations: YouTube (IFrame API) and Spotify (embed widget). One `<Player>` component; URL detection routes to the right provider.
- [ ] 2c. Add-song form: paste YT *or* Spotify link → oEmbed title fetch (both services support it) → raga autocomplete → localStorage + YAML snippet output. Song schema stores `links: {youtube?, spotify?}` so one song can carry both.
- [ ] 2d. Library: YT playlists + Drive links, attached or standalone sidebar.
- [ ] 2e. Search: Fuse.js + swara query (`g2 n2`) + chakra facet; result pans to node. Export/import progress JSON.

**Block 2 (afternoon): scenes-lite**
- [ ] 2f. Canvas overlay synced to Cytoscape viewport (plain canvas or Pixi — keep it thin).
- [ ] 2g. Bird: idle-on-node / fly-along-edge / singing-while-audio state machine; chirp sample; simple sprite (emoji/SVG placeholder art is fine — art is swappable).
- [ ] 2h. Two rasa themes as particle presets: rain (Amritavarshini & karuna ragas), petals/bloom (shringara). `scene_theme` field drives it; calm-mode toggle.

**Block 3 (evening): Spotify depth + phone-ready**
- [ ] 2i. Spotify playlists in the Library (embed widget plays playlists too, same as YT playlists).
- [ ] 2j. Bird `singing` state hooked to both providers (YT IFrame API emits play events; Spotify embed's iframe API emits playback updates — wire both to the same `onPlay` signal).
- [ ] 2k. PWA manifest + service worker with offline data snapshot — installable from the browser on your Android phone. Touch pass: long-press status cycle, pinch zoom.

✅ **Ship Day 2:** the app installed on your phone (PWA), playing from both YT and Spotify, with a bird that sings along.

---

## Day 3 — ML + integration + v1.0

**Block 1 (morning): pipeline**
- [ ] 3a. `ml/ingest.py`: yt-dlp URL → wav.
- [ ] 3b. `ml/features.py`: librosa pyin pitch contour → tonic estimate (histogram-peak heuristic) → tonic-normalized cents histogram (120 bins). *Note: proper Carnatic tonic ID (Essentia) is a later upgrade; heuristic is fine for v0.*
- [ ] 3c. Eyeball check: plot histograms for 3 ragas you know; peaks should sit on their swarasthanas. Do not skip this.

**Block 2 (afternoon): classifier**
- [ ] 3d. Build training set from Saraga subset (pick 15–25 ragas with ≥3 recordings each).
- [ ] 3e. k-NN on histograms; hold-out evaluation; log accuracy honestly (expect rough on film songs, decent on kutcheri recordings).
- [ ] 3f. `ml/suggest.py <youtube-url>` → top-3 ragas + confidence. CLI is the integration for now.

**Block 3 (evening): close the loop + ship**
- [ ] 3g. Add-song form gains a "paste ML suggestion" affordance (JSON from CLI) → prefills raga with confidence shown; you confirm. (True one-click needs the future backend — the CLI hop is the honest v1 seam.)
- [ ] 3h. Seed 15+ songs (mix of YT and Spotify links), your playlists, Drive class-recording links. Mark all your greens.
- [ ] 3i. Final deploy + reinstall PWA. Tag `v1.0`. Write a 10-line README with the 2-line description.

✅ **Ship Day 3:** RaagaSudhaRasa v1.0 — graph, songs, search, bird, rain, Android, and a working raga-suggester you built.

---

## Triage rules (when a block overruns — some will)
1. Cut *inside* the block, never the shipping step. (e.g., 2h drops to one theme; 3e drops to 10 ragas.)
2. Sacrifice order if forced: scenes (2f–2h) → Spotify depth (2i–2j; core Spotify playback in 2b stays) → ML breadth (fewer ragas). Never sacrifice: graph, tones, songs, search.
3. Placeholder art/audio everywhere; assets are swappable, architecture isn't.
4. Deploy every evening. The live URL is the progress bar.

## After the sprint (updated roadmap)
Hosted backend + sync → Essentia tonic ID + sequence models → full rasa scene catalogue + plant growth → native Android via Capacitor (near-zero code thanks to the web-first build) → Play Store if you ever want to share it.



<!-- ========== ROADMAP.md ========== -->

# Carnatic Raga Graph — Step-wise Build Plan

Static-first. Every step is small, ends with something you can run and see, and commits cleanly. Steps within a phase are ordered by dependency; don't skip checkpoints.

---

## Phase 0 — Foundations (½ day)

**0.1 — Repo + tooling.**
Init repo with `web/` (Vite + TypeScript), `data/`, `shared/`. Add ESLint/Prettier. CI later; keep it light.
✅ *Checkpoint: `npm run dev` serves a blank page.*

**0.2 — Swara table.**
`shared/swaras.ts`: the 16 swarasthanas with id, name, semitone (0–11), just-intonation ratio. Encode the enharmonic overlaps (R2≡G1, R3≡G2, D2≡N1, D3≡N2) as separate labels sharing a semitone.
✅ *Checkpoint: unit test asserts 16 entries, 12 distinct semitones.*

**0.3 — Schemas.**
JSON Schema (or Zod) for `Raga`, `Song`, `LibraryItem`, `PersonalState`, with optional `rasa`/`scene_theme` on Raga reserved for Phase 6.
✅ *Checkpoint: sample YAML validates; a deliberately broken one fails.*

**0.4 — Melakarta generator.**
Pure function → all 72 melakartas: swara combos, chakra, number, name (hardcode the 72 names; verify numbering against the Katapayadi scheme).
✅ *Checkpoint: test — #29 is Dheerasankarabharanam (R2 G3 M1 D2 N3), #65 Mechakalyani, #15 Mayamalavagowla.*

**0.5 — Seed janyas + your ragas.**
`data/ragas.yaml`: 15–25 janyas you actually know (arohanam/avarohanam, parent, Raga Surabhi URL). `data/my-progress.json`: mark your greens.
✅ *Checkpoint: loader merges generated melakartas + YAML janyas into one validated raga list.*

---

## Phase 1 — Core graph (1–2 weeks of evenings)

**1.1 — Render chakra ring.**
Cytoscape.js: 12 chakra nodes in a circle. No expansion yet.
✅ *Checkpoint: 12 nodes render, pan/zoom works.*

**1.2 — Expand/collapse.**
Click chakra → its 6 melakartas appear around it; click melakarta → its janyas. Collapse on re-click. Green ragas always visible regardless of collapse state.
✅ *Checkpoint: expand Chakra 5, see Mayamalavagowla's chakra-mates; collapse cleanly.*

**1.3 — Progress colors.**
Style from `my-progress.json`: learnt = green, familiar = amber, unknown = gray @40% opacity. Right-click / long-press cycles the status.
✅ *Checkpoint: toggle a node gray→green; refresh; it persisted (localStorage).*

**1.4 — Remembered positions.**
Drag saves `{x,y}` to personal state; saved positions override layout on load. New nodes auto-place near parent.
✅ *Checkpoint: drag three nodes, refresh, they stay put.*

**1.5 — Detail panel.**
Click raga → side panel: name, melakarta #/parent, arohanam/avarohanam, swara set on a 12-semitone strip, Raga Surabhi link.
✅ *Checkpoint: panel correct for one melakarta and one janya.*

**1.6 — Swara tones.**
Web Audio oscillator; Sa configurable (shruti picker, default C or your class pitch). Click swara in panel or the S/R1/G2 chips → plays tone. Play-arohanam button (sequenced).
✅ *Checkpoint: Mayamalavagowla arohanam plays and sounds right against your tambura.*

**1.7 — Similarity edges.**
Compute raga↔raga edges by swara-set distance; render only for the selected node (toggle) to avoid hairball.
✅ *Checkpoint: select Kalyani → Shankarabharanam appears as a 1-swara neighbor.*

🎯 **Phase 1 exit: a static site (GitHub Pages) that is already a usable study map.** Deploy it now.

---

## Phase 2 — Content & search (1–2 weeks)

**2.1 — Songs data + rendering.** `data/songs.yaml`; song chips in raga panel; ragamalika = multiple raga links.
**2.2 — MediaProvider adapter + embeds.** `resolve(url)` via oEmbed (no keys needed); YT IFrame + Spotify embed behind one `<Player>` component.
**2.3 — Add-song form.** Paste link → title auto-fills → raga autocomplete (with aliases) → writes to local store, exports YAML snippet to copy into `data/`.
**2.4 — Library.** Playlists + Drive links; sidebar for unattached, panel section for attached. YT playlists playable in-app.
**2.5 — Search.** Fuse.js over songs/ragas/aliases + swara query parser (`g2 n2 !m2`) + chakra/family facets. Search result focuses & pans graph to the node.
✅ *Phase exit: add a real song end-to-end and find it three ways (name, raga, swara combo).*

---

## Phase 3 — Backend & sync (1 week)

**3.1** FastAPI + Postgres + docker-compose; models mirror the schemas.
**3.2** CRUD for songs/library/personal-state; SPA switches from localStorage to API when reachable, degrades to bundled snapshot offline.
**3.3** Nightly YAML export job → private Git repo (the real source of truth).
**3.4** Deploy: one small VPS/free-tier instance, Caddy for HTTPS, billing alarm on day one.
✅ *Phase exit: edit progress on laptop, see it on phone browser.*

---

## Phase 4 — ML (open-ended, the learning arc)

**4.1** `ml/` env: Python, Essentia, yt-dlp. Download Saraga dataset.
**4.2** Pipeline v0: audio → pitch contour → tonic ID → tonic-normalized cents histogram. Visualize histograms for 3 ragas you know — sanity-check by eye.
**4.3** Baseline classifier: k-NN / logistic regression on histograms, evaluated on Saraga splits. Log accuracy; this is your benchmark.
**4.4** Sequence model: pitch-contour windows → CNN or LSTM. Beat the baseline.
**4.5** `AudioAnalysis` adapter + API endpoint; "Suggest raga" in add-song flow → top-3 with confidence, confirm-to-commit, never auto.
✅ *Phase exit: paste an unlabeled YT kriti; correct raga appears in top-3.*

---

## Phase 5 — Android (2–3 days)

**5.1** Capacitor init + Android shell; verify Web Audio, embeds, localStorage/filesystem behavior in WebView.
**5.2** Touch polish: long-press = status cycle, pinch zoom tuning, safe-area insets.
✅ *Phase exit: APK on your phone, study on the train (offline snapshot works).*

---

## Phase 6 — Scenes (delight layer)

**6.1** Pixi overlay synced to Cytoscape viewport transform.
**6.2** Bird companion: idle / fly-along-edge / singing state machine + chirp samples.
**6.3** Rasa weather themes from `scene_theme` (rain, storm, breeze, river, bloom, lovebirds). Amritavarshini → rain, obviously.
**6.4** Plant-growth animation on gray→green. Calm-mode toggle (battery, focus).

---

## Working rules

1. One step per sitting; commit at every checkpoint.
2. Nothing hand-entered that can be generated (melakartas, edges, derived classifications).
3. Personal state never mixes with canonical data.
4. Every external service behind an adapter; frontend talks only to your interfaces.
5. Deploy early (end of Phase 1) — a live URL you actually use daily beats a perfect local build.



<!-- ========== DECISIONS.md ========== -->


1a | vite-vanilla-ts + Cytoscape.js, no framework | graph lib owns rendering; avoid premature framework cost
1b | vitest in web/ reaching into shared/; ratio field deferred | one toolchain; Saraga paper has no canonical ratio table, Carnatic intonation isn't fixed-interval — ratio needs a real source before it's written as fact
1c | swara-combo/chakra structure generated by formula, 72 names + 12 chakra names hardcoded from Wikipedia's Melakarta article | combinatorics are derivable, proper-noun names aren't without a full Katapayadi encoder — not worth building this sprint
1d | zod + js-yaml, melakarta arohanam/avarohanam derived not stored, 4 verified placeholder janyas, root node_modules symlink -> web/node_modules | keeps one Raga shape for the graph; placeholders are sourced+cited, ready to swap for your real list; symlink needed because tsc resolves bare imports by walking up from shared/, which is a sibling of web/ not a descendant
1e | circle/arc initial layout with localStorage-saved positions overriding it, personalState.ts as the localStorage seam, peach/cream/yellow light palette, isGreen stub seam for Block 1f, hidden-class+stylesheet instead of style bypass for visibility | pulls ROADMAP 1.4 forward since "circular start + freely customizable + remembered" is one coherent behavior; no layout algorithm needed since positions are set directly per node; style bypass getter is unreliable in headless Cytoscape, Cytoscape's own warning recommends the stylesheet route
1k | mirdata for the Saraga download (maintained loader, real Zenodo checksums) rather than a hand-fetched URL, venv gitignored | avoids guessing a dataset URL; 13.4GB download kicked off in background per go-ahead, runs alongside 1f-1j
1f | progress in localStorage (separate key from positions), gray/amber/green via opacity+color classes, cxttap (built-in right-click/long-press) to cycle | reuses Cytoscape's own gesture event instead of a custom long-press timer; verified live in browser that green survives chakra collapse
1h | buildPanelContent (pure, shared/) separate from renderPanel (DOM, web/src/) | keeps the computation testable without DOM; panel.ts verified visually only, same pattern as graph.ts. Verified live: panel renders correct title/subtitle/semitone-strip/chips for a real melakarta
1i | AudioSource adapter (recorded-file primary, oscillator synth fallback), equal-tempered frequency until real JI ratios exist, empty audio-manifest.yaml for you to populate | matches MediaProvider's existing adapter-seam pattern; no audio scraped from Raga Surabhi into the repo. Verified live: swara-chip click and Play arohanam both create real oscillators with zero errors on a clean page load
1j | swaraDistance counts differing swara families (R/G/M/D/N), not raw semitone-set difference; similarity edges are dynamically added/removed dashed edges, not part of buildElements | matches how a musician describes "1 swara apart" (M1 vs M2 = 1, not 2); verified live in browser that selecting a raga draws/replaces dashed edges to its distance-1 neighbors
2a | Song.ragaIds is always an array (length 1 = single raga, 2+ = ragamalika), no separate single/multi field; songs.yaml seeded with placeholder titles and empty links objects | one shape covers both cases with no branching; real YouTube/Spotify links intentionally left blank rather than fabricated — user must paste their own
restyle | Full hand-drawn tier: Google Fonts (Caveat/Patrick Hand) + warmer palette + asymmetric/rotated shapes + 3 static ink-doodle SVGs per node tier (web/src/assets/) via Cytoscape background-image + SVG feTurbulence ink-wobble filter on a separate panel-frame layer (not the text layer) + roughjs sketch-border on the Play-arohanam button only | static SVGs chosen over rough.js for graph nodes since Cytoscape's canvas can't be skinned by rough.js live; wobble filter kept off the text-bearing #panel div (only on #panel-frame) so feTurbulence/feDisplacementMap doesn't distort readable text; rough.js scoped to one button as the cheapest place to prove the "hand-sketched, cuttable-first" tier without new redraw-sync complexity elsewhere
freestyle | all "perfect" geometry replaced with seeded per-element jitter (web/src/handmade.ts): ring radius/angle, node size, icon rotation, edge bend (unbundled-bezier) + stroke, chip tilt/corner radii, title tilt; paper-grain body bg; faint star doodles layer; panel frame gets clip-path torn edge + rough.js sketched border; node labels switched to Patrick Hand (graph waits on document.fonts.ready) | user feedback: first pass still looked "computer made, sharp and straight"; jitter is hashed from element id so the sketch is stable across reloads and doesn't fight saved drag positions. Gotchas hit: rough.js treats fill:'none' as a colour (hachure) — omit fill; Cytoscape rejects quoted font-family strings — use unquoted 'Patrick Hand, cursive'
panel-v2 | side panel collapsed by default, slides in on node select, × / empty-canvas click closes; width 440 so an 8-swara arohanam stays on one line (nowrap); 12-semitone strip removed; one fixed colour per swarasthana (R reds, G greens, M blues, D purples, N teals, S ink, P brown) in panel.ts SWARA_COLORS; classification tags from shared/ragaClassification.ts — Audava/Shadava/Sampurna per direction, Vakra when the interior line doubles back, Upanga/Bhashanga vs parent melakarta swara set | user asks: "collapsible, not always on", "different colors for R1 R2 R3 G1 G2 G3 so my brain remembers", "1,2,3... there's no use for it, remove", add audava/shadava/sampurna/vakra info. Gotcha: both bounding S's are octave anchors — compare only interior swaras for vakra or every avarohanam looks vakra
1k-redo | Saraga fetched by ml/download_saraga.sh (curl -C - resume loop + md5 check) then handed to mirdata only for extract/validate | mirdata's downloader has no resume; the 13.4GB zip died 3× mid-transfer (28min/1.86GB, 9MB, TimeoutError at 2.69GB) and each restart wiped progress
1d-v2 | janyas generated from Wikipedia "List of Janya ragas" by scripts/fetch-janyas.ts into data/janyas.generated.yaml (907 janyas, provenance revid in each entry); data/ragas.yaml becomes hand-curated overrides, loadRagas(...sources) merges by id with later sources winning; unparseable rows + duplicate names logged to data/janyas.rejects.txt; swara ids stay ASCII (R2) with displaySwara/displayScale rendering R₂/Ṡ in the UI | user wants a janya-complete graph (janyas are the point, melakartas are context) and hand-typing 900 scales is not viable; generated-first/curated-last keeps the "correct a scraped raga" path one YAML edit away; subscripts are the notation musicians read, ASCII is what code and YAML should carry
1e-v2 | chakras are no longer nodes: hand-drawn 12-wedge wheel (web/src/chakraWheel.ts, rough.js SVG in model coords, one CSS transform synced to cy pan/zoom, fades past zoom 1.3); 72 melakartas always visible on a ring inside their wedges (web/src/wheelGeometry.ts is the single source of angles for both layers); janyas fan outward in capacity-based concentric arcs; expanded melakartas remembered in localStorage (raga-expanded), first visit = all collapsed; wedge tap = collapse its open melakartas, else centre at zoom 1.4 (not "expand all 6" — 6×~50 janyas is a flood); similarity edges skip hidden nodes and parent↔child pairs; rim/compound/navigator ideas parked in IDEAS.md | user: "janaka ragas are not the main thing", chakra is a grouping not a raga; SVG-under-canvas costs nothing per frame and is the overlay seam Block 2f (scenes) needs; melakarta labels alternate above/below since ring neighbours are 45px apart



<!-- ========== CLAUDE.md ========== -->

# RaagaSudhaRasa — Claude Code Instructions

Interactive knowledge graph of Carnatic ragas built on the 16-swarasthana melakarta system. The sprint plan lives in `PLAN.md`; architectural decisions accumulate in `DECISIONS.md`.

## Block Protocol — apply to every block in PLAN.md

Never start a block with code. Run this loop:

1. **PLAN** — Restate the block's goal in one sentence + what "done" looks like (the checkpoint from PLAN.md).
2. **CLARIFY** — List open questions and assumptions before building. Ask; do not decide silently in code.
3. **OPTIONS** — Present 2–3 real implementation approaches. For each: logic, tradeoffs (complexity, performance, migration cost, readability for later learning), and label which is cleaner vs faster. One paragraph each.
4. **DECIDE** — Pick one, justify in 1–2 lines, append a one-line entry to `DECISIONS.md` (`block-id | choice | reason`).
5. **BUILD** — Write the code. Comments explain *why*, not *what*. Small commits, conventional messages.
6. **VERIFY** — Run the block's checkpoint. Fix before moving on. End with a 3–5 line "what was built and why it works" summary for the user to read.

Rules: steps 1–4 take minutes, not hours — skip OPTIONS when there's no meaningful tradeoff and say so. If a past decision proves wrong, revise its DECISIONS.md entry deliberately rather than patching around it. If OPTIONS debate exceeds ~10 minutes, take the cleaner option and move on.

## Project conventions

- **Stack:** Vite + TypeScript + Cytoscape.js SPA in `web/`; canonical data as YAML in `data/`; shared theory tables in `shared/`; Python ML in `ml/` (librosa, scikit-learn, yt-dlp). Static-first: no backend this sprint; personal state in localStorage with JSON export/import.
- **Generated > hand-typed:** melakartas, similarity edges, and derived classifications come from code, never hand-entered. Janyas and songs are curated YAML validated with Zod.
- **Two data layers, never mixed:** canonical (ragas/songs/theory, git-versioned) vs personal (`my-progress`: green/amber/gray status, node positions, notes — localStorage).
- **Adapter seams:** all external services behind interfaces the project owns — `MediaProvider` (YouTube, Spotify implementations), storage links (Drive as plain URLs), future `AudioAnalysis`. The UI never calls provider APIs directly except inside adapters and the single `<Player>` component.
- **Schema stability:** `Raga` keeps optional `rasa` / `scene_theme` fields even while unused (reserved for the scene layer). Song `links` is `{youtube?, spotify?}`.
- **Never sacrifice** (per PLAN.md triage): graph, swara tones, songs, search. Sacrifice order when a block overruns: scenes → Spotify depth → ML breadth.
- **Deploy every evening** to GitHub Pages; the live URL is the progress bar.

## Domain guardrails

- The 16 swarasthanas map to 12 semitones with enharmonic overlaps (R2≡G1, R3≡G2, D2≡N1, D3≡N2) — model label and semitone separately.
- Melakarta validity constraint: within the scale, R-variant ≤ G-variant and D-variant ≤ N-variant in pitch; 72 = 2(M) × 6(R/G) × 6(D/N).
- Verify generator output against known anchors: #15 Mayamalavagowla, #29 Dheerasankarabharanam, #65 Mechakalyani.
- Swara tones use just-intonation ratios from a user-selectable Sa (shruti picker), not equal temperament by default.
