# Клетка · Cell

[Русский](../README.ru.md) · [English](../README.md) · [Темы и источники / Topics and sources](../src/data/micro.ts) · [Иллюстрации / Artwork](../public/micro)

## Как читать рисунки

Маршрут начинается с типичной животной клетки. От одной структуры можно перейти к её составляющим, функции или связанному явлению. Числа рядом с заголовками относятся к указанным объектам. Один микрометр равен тысяче нанометров, нанометр — тысяче пикометров, пикометр — тысяче фемтометров.

В последних главах вместо размера часто приводятся заряд и спин. Цвета, светящиеся точки и волны помогают различать объекты. Они не передают буквальный вид частиц, их размер или траектории. Для формул и чисел используйте текст и научные источники. Схемы молекул упрощены.

В режиме **От клетки до протона** ползунок меняет ширину поля по логарифмической шкале. Увеличение дано относительно начального поля 44 мкм. [Векторные схемы](../src/MicroZoom.tsx) показывают девять примеров, включая хроматиду во время деления и отдельную молекулу воды. Объекты иллюстрируют разные масштабы и состояния вещества. Рамка на предыдущем рисунке показывает относительный охват с минимальной видимой шириной два процента. Условные цвета кварков и пунктирные линии передают идею взаимодействия. Для этого уровня числовая линейка скрыта.

## Reading the pictures

The route starts with a typical animal cell and follows its components, their functions and related phenomena. Each measurement applies to the object named beside it. One micrometre equals a thousand nanometres, a nanometre equals a thousand picometres and a picometre equals a thousand femtometres.

The final chapters often give charge and spin in place of size. Colours, lights and waves help distinguish objects. They do not show what particles look like, how big they are or the paths they travel. Molecular structures are simplified. Refer to the text and linked sources for formulas and measurements.

In **Cell to proton**, a logarithmic slider changes the field width. Magnification is relative to the initial 44 µm field. The [vector diagrams](../src/MicroZoom.tsx) show nine examples at different scales and stages, including a condensed chromatid and an individual water molecule. The inset indicates relative coverage with a minimum visible frame width of two percent. Quark colours and lines of interaction are symbolic and the scale bar is hidden at that level.

## Источники · Sources

- [Ширина хроматиды / Chromatid width](https://opengenetics.pressbooks.tru.ca/chapter/cytogenetic-map/) · [Диаметр нуклеосомы / Nucleosome core diameter](https://pmc.ncbi.nlm.nih.gov/articles/PMC3899872/) · [Молекула воды / Water molecule](https://www.cmu.edu/biolphys/smsl/teaching/IntroBiolPhys/graphics/graphics%20ch%201-2.pdf#page=16)

- [Cell structure / NCBI Bookshelf](https://www.ncbi.nlm.nih.gov/books/NBK9841/) · [RNA / NHGRI](https://www.genome.gov/about-genomics/educational-resources/fact-sheets/ribonucleic-acid-fact-sheet)
- [Chemical bonds / OpenStax](https://openstax.org/books/chemistry-2e/pages/7-2-covalent-bonding) · [Periodic table / IUPAC](https://iupac.org/what-we-do/periodic-table-of-elements/) · [118 elements](../src/data/elements.ts)
- [Электронные конфигурации / Electron configurations · PubChem](https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON) · [Лоуренсий / Lawrencium · NIST](https://physics.nist.gov/cgi-bin/Elements/elInfo.pl?element=103)
- [Physical constants / NIST CODATA](https://physics.nist.gov/cuu/pdf/JPCRD2022CODATA.pdf) · [Quantum theory / OpenStax](https://openstax.org/books/chemistry-2e/pages/6-3-development-of-quantum-theory)
- [Standard Model / CERN](https://home.cern/science/physics/standard-model/) · [Quantum chromodynamics / DOE](https://www.energy.gov/science/doe-explainsquantum-chromodynamics)

## ImageGen

45 иллюстраций созданы встроенным ImageGen для «Шкалы мира». Клетка сгенерирована отдельно. Остальные 44 кадра собраны из 11 листов по четыре рисунка. Имена в заголовках идут слева направо, сначала верхний ряд. Для повторной генерации листа соедините общий промпт с его описанием. Проверьте границы кадров, отступите от шва на четыре пикселя, сохраните в WebP с качеством 89 и сверьте метки в [Micro.tsx](../src/Micro.tsx). Для 16 дополнительных тем использованы [файлы Викисклада](../src/data/illustrations.ts) с указанием авторов и лицензий.

45 illustrations were created with the built-in ImageGen tool for World Scale. The cell is a single image. The other 44 plates come from 11 sheets, four per sheet in reading order. To recreate a sheet, combine the common prompt with its description. Check seam positions, crop four pixels inside each edge, encode as WebP at quality 89 and verify the marker positions in [Micro.tsx](../src/Micro.tsx). Another 16 topics use [Wikimedia Commons files](../src/data/illustrations.ts) with credits and licences.

### cell

Use case: scientific-educational. Asset type: full-bleed illustration for an interactive microscopic atlas. A single gorgeous vivid animal cell cutaway suspended in midnight navy blue fluid. Landscape 3:2, extreme cinematic macro against deep near-black teal at the edges. One monumental rounded translucent cell, centered at x=50%, taking up 88% of height, complete silhouette. Delicate opal turquoise plasma membrane fading to glowing cyan at the rim, intricately textured watery cytoplasm, large purple indigo spherical nucleus slightly left of center with visible bright pink nucleolus inside, sweeping blue layered rough endoplasmic reticulum with dotted ribosomes around nucleus, a few very distinct orange mitochondria with real folded cristae, one golden stack of curved Golgi cisternae right side, small vesicles. Biological textbook clarity with photorealistic 3D textures, bold color separation and a sense of wonder, stunning rim lighting, depth of field, fine suspended luminous motes outside cell. Make organelles large and individually readable for interactive labeling. No writing, no symbols, no arrows or labels, no border, no UI.

### Общий промпт для листов · Common sheet prompt

Use case: scientific-educational. Create ONE landscape 3:2 contact sheet graphic for a microscopic atlas. EXACT grid 2 columns by 2 rows, four separate landscape 3:2 plates touching edge to edge, precisely straight seams through the center at 50% x and 50% y, zero gutter, zero border. No writing or symbols. In each plate compose one very clear large subject centered, near black midnight blue background fading to edges, vivid jewel colors, high contrast rim light, tactile sophisticated premium 3D scientific visualization, rich depth, detailed and completely different scenes. No panels overlap.

### nucleus · reticulum · golgi · mitochondrion

TOP LEFT: spherical violet cell nucleus cutaway with bright magenta nucleolus within and many fine coiled chromatin fibers, pierced outer envelope studded with circular nuclear pores. TOP RIGHT: blue endoplasmic reticulum, close up on an array of sweeping flattened parallel wavy blue membrane cisternae with many tiny pink ribosome dots on surfaces. BOTTOM LEFT: bright yellow golden Golgi apparatus in isolation, a curved stack of six flattened smooth golden pancake-like membrane sacs with small round gold vesicles budding off at tips. BOTTOM RIGHT: one magnificent isolated entire orange mitochondrion lengthwise cutaway, double membrane, spectacular complex folded inner cristae like looping ridges, on deep indigo.

### chromosome · nucleosome · ribosome · membrane

TOP LEFT: single condensed magenta X shaped duplicated chromosome, realistic rough granular coiling chromatin texture, dark indigo. TOP RIGHT: a single turquoise DNA double helix wound in two horizontal coils around a central squat core of several purple histone proteins forming a nucleosome, trailing off toward opposite edges. BOTTOM LEFT: large coral ribosome made of two lumpy molecular subunits with distinct amber and crimson space-filling clusters, a bright cyan single curving messenger RNA strand threads through a cleft in the center, green peptide thread emerging. BOTTOM RIGHT: clear side view closeup of a phospholipid bilayer, exactly two layers with round turquoise heads pointing outward and pairs of wavy amber tails pointing inward, a thick pink transmembrane ion channel protein spans both layers.

### dna · rna · protein · nucleotide

TOP LEFT: a vibrant blue DNA double helix twisting diagonally across frame, exactly two smooth cyan backbones, little parallel multicolor rung base pairs connecting, scientific clarity. TOP RIGHT: orange single strand of RNA curving in an S with short vivid pink, lime, cyan bases sticking out like the teeth of a zipper. One strand only. BOTTOM LEFT: spectacular folded protein ribbon diagram made of coiled magenta, teal and orange alpha helices and pleated yellow beta sheet arrows, connected by fine loops, extremely sharp. BOTTOM RIGHT: one illustrative molecular model of a single nucleotide as a warm gold cluster of phosphate joined to a teal pentagonal sugar and purple planar nitrogen base with highlighted distinct segments against navy. Avoid multiple chains.

### water · hydrogen-bond · covalent-bond · ionic-bond

TOP LEFT: one bent water molecule, exactly one big red oxygen sphere joined by two short bonds to exactly two smaller pearly white hydrogen spheres at an angle of 104 degrees, beautiful bokeh blue aquatic highlights. TOP RIGHT: two such water molecules with a single cyan dotted line for a hydrogen bond from a white hydrogen on one to the red oxygen on the other. BOTTOM LEFT: a diatomic hydrogen molecule, two luminous tiny gold nuclei embedded within one shared dense cyan glowing peanut-shaped electron probability cloud made of millions of specks. BOTTOM RIGHT: a sodium chloride crystal lattice in perspective, precisely cubic array of alternating lime green and smaller violet spheres, many regular rows, checkerboard in 3D.

### elements · atom · orbital · isotopes

TOP LEFT: luminous collection of real chemical elements in native form arranged together in a mineral display, gold nugget copper crystal sulfur and iridescent bismuth growing out of dark rock, rich tones. TOP RIGHT: a hydrogen atom as a dense diffuse spherical cyan probability cloud of millions of fine points with a single tiny golden light at the center, no orbits, navy. BOTTOM LEFT: one hydrogen p orbital as exactly two equal opposing volumetric teardrop lobes of dense fine points, one magenta one turquoise, tips just touch at the center, diagonally oriented. BOTTOM RIGHT: three illustrative hydrogen isotope nuclei side by side, isolated single glowing red proton on left, red and blue pair touching in middle, triangle with one red and two blue balls on right, evenly spaced on dark ground.

### atomic-nucleus · proton · neutron · beta-decay

TOP LEFT: a single big tight spherical cluster of about twelve red and blue spheres like a carbon nucleus suspended in diffuse violet haze. TOP RIGHT: a single conceptual proton composed of exactly THREE bright hot spots red green and blue in a triangular arrangement, swirling tangled filaments of gold between them within a diffuse amber-red cloud, extreme detail. BOTTOM LEFT: a single conceptual neutron, exactly THREE glowing spots red green blue at the tips of a triangle in a churning dense vibrant blue ocean of quantized filaments, cool blue outer cloud. BOTTOM RIGHT: dynamic decay of a particle resembling a particle detector display: one brilliant point of disintegration, a corkscrewing light track, a short orange curve and a ghostly straight pale teal streak emanating in different directions on inky navy.

### quantum · electron · photon · field

TOP LEFT: abstract quantum levels of an atom visualized as a cascade of five horizontal, clearly separated luminous sheets in cyan and purple suspended in darkness, glowing gold star-like radiating point between two levels. TOP RIGHT: a single luminous tiny blue-white point particle, source of a dense spray of delicate radial electric field lines against indigo, no orbits. BOTTOM LEFT: one glowing discrete packet of golden light as a beautiful isolated sinusoidal pulse fading towards both ends on dark navy. BOTTOM RIGHT: an undulating deep teal quantum field represented by a 3D wire mesh with a luminous pink local ripple peak, perspective, midnight sky.

### quarks · gluons · neutrino · weak

TOP LEFT: illustration of quark confinement as two vividly colored small pointlike red and cyan lights tugging apart from left and right linked by a concentrated long glowing orange tube of field lines, deep violet background. TOP RIGHT: an intricate vibrant coral spiral of light with fine intense interwoven red and green filaments darting between two flashes inside a proton, stylized gluon exchange. BOTTOM LEFT: ghostly minuscule cyan neutrino streaks flying clean through a detailed blue planet Earth seen from space and out the other side, sunlight on the limb. BOTTOM RIGHT: a beautiful bifurcating particle collision in a detector, one strand of white light turning into two opposite curving paths rendered in intense green and violet light, tiny motes.

### fermions · bosons · higgs · standard-model

TOP LEFT: stylized educational view of fermions occupying separate energy levels, several pairs of glowing teal points on distinct bright horizontal planes of light in deep violet. TOP RIGHT: a group of bright identical parallel golden luminous waveforms in perfect lockstep like laser light, fine firefly specks, deep red background. BOTTOM LEFT: visual metaphor for Higgs field, a continuous 3D mesh surface like a Mexican hat potential with bright golden central hill and surrounding circular lower trough rising again at edges, magenta and amber, oblique perspective. BOTTOM RIGHT: spectacular head-on view down a gigantic particle collider experiment with concentric layered copper and turquoise detector rings around a burst of clear multicolored particle trajectories coming from its center.

### lysosome · cytoskeleton · atp · amino-acid

TOP LEFT: one translucent green lysosome cutaway with a single turquoise round membrane and many gold and magenta enzymes floating and digesting smaller fragments within the vesicle, sapphire cytoplasm. TOP RIGHT: a striking perspective through cytoskeleton with rigid straight luminous teal hollow microtubules made of small globular subunits crossing at angles over a more delicate magenta network of thin actin filaments. BOTTOM LEFT: artist impression of ATP synthase embedded in the lipid bilayer of a mitochondrion, side view like a golden molecular turbine, narrow stalk with bright orange bulbous head below a crimson membrane, luminous particles. BOTTOM RIGHT: vivid macro detail of a growing chain of many amino acids depicted metaphorically as an undulating string of colorful small glistening spheres with one bright gold sphere joining the end on a deep purple background.

### metallic-bond · interference · uncertainty · antimatter

TOP LEFT: extreme macro scientific model of metallic bonding, geometric regular layers of amber copper atom cores suspended in one continuous sea of turquoise electron density, myriad tiny light flecks in the gaps. TOP RIGHT: interference from two point sources: precise sets of overlapping equally spaced circular ripple waves radiating from two foci in a dark blue pool with bright cyan caustics and dark bands of destructive interference, top view. BOTTOM LEFT: stylized image of a single very localized wave packet comprising 5 sinusoidal oscillations in a narrow gaussian envelope of hot magenta light on black, delicate fainter waves of different wavelengths in background. BOTTOM RIGHT: two equally bright twin streaks of matter and antimatter spiraling in from opposite sides, one cyan and one coral, meet at a golden burst of light emitting two brilliant rays in exactly opposite directions, black.
