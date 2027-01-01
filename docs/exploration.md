# Жизнь, технологии и глубина · Life, technology and depth

[Русский README](../README.ru.md) · [English README](../README.md) · [English](#english)

## Древо жизни

В **Земля → Жизнь** задайте ветви A и B. Цветные пути сходятся в ближайшей общей группе из [выборки](../src/data/trees.ts). Нажатие на узел раскрывает его потомков. Кнопки над рисунком возвращают к более крупным группам. Пунктир отмечает вымершие линии, бледный цвет — те, которые ещё не появились на выбранном срезе. Дата над ползунком открывает тот же момент на шкале Земли.

Время движется по опорным датам. Расстояния между узлами показывают порядок ветвления. Даты округлены, часть привязана к древнейшим находкам или характерным представителям. Например, для линии бегемотов указано расхождение с китами около [54 млн лет назад](https://www.nature.com/articles/s41598-022-05087-0). Даты отдельных видов, включая современного бегемота, могут быть значительно моложе. Для сравнения оценок расхождения групп можно использовать [TimeTree](https://timetree.igem.temple.edu/).

Число ветвей относится к учебной схеме. В нём учитываются и родительские группы. Пять кнопок вымираний показывают примеры исчезнувших линий. Позднедевонский кризис имел несколько волн. Для него взят конец девона около 359 млн лет назад, а связанная карточка начинается 372 млн лет назад. Переход к «Клетке» ведёт к схеме соответствующего типа или к теме о протоклетках для LUCA.

Для шести животных даны примеры длины и районов обитания или находок. Размеры взяты из описаний [синего кита](https://www.fisheries.noaa.gov/national/outreach-and-education/fun-facts-about-wonderful-whales), [бегемота](https://animals.sandiegozoo.org/animals/hippo), [белой акулы](https://www.fisheries.noaa.gov/species/white-shark), [тираннозавра](https://www.nhm.ac.uk/discover/dino-directory/tyrannosaurus.html), [трицератопса](https://www.nhm.ac.uk/discover/dino-directory/triceratops.html) и [стегозавра](https://www.nhm.ac.uk/discover/dino-directory/Stegosaurus.html). На карте [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) указаны примерные районы на современных материках и в океанах. По точкам нельзя определить границы ареала или точное место находки.

## Технологии

В **Человек → Технологии** начните с одной из шести тем. Выберите предшествующую идею или более позднее применение. Переход может вести в другую область техники. Примеры объединены по назначению и принципу действия. Сходство двух решений само по себе не доказывает прямое заимствование. Год относится к выбранному событию.

Для 29 узлов доступны карточки «Человека». У [абака](https://www.computerhistory.org/revolution/calculators/1/1) нет единой даты изобретения. Для [Intel 4004](https://www.computerhistory.org/tdih/november/15/), [AlphaGo](https://deepmind.google/research/alphago/) и [эксперимента NIF](https://annual.llnl.gov/fy-2022/national-ignition-facility-2022) открывается соответствующий год. В обеих схемах под рисунком можно сохранить вид или скопировать ссылку с текущим выбором.

## Глубина

В [пятом разделе](http://127.0.0.1:4173/?lang=ru#depth) перетащите вертикальную шкалу, используйте колесо, стрелки ↑ и ↓ либо нажмите на число для ввода метров со знаком. Home и End перемещают к верхней и нижней границе. Между [ориентирами](../src/data/depth.ts) одинаковые промежутки на экране. Размеры слоёв на срезе пропорциональны радиусу, высоты орбит сжаты. Центр сферы расположен на глубине 6 371 км.

В сводном разрезе ориентиры взяты из разных мест. Ноль соответствует уровню моря. Для сравнения с ним совмещены устья скважин, входы в подземные сооружения и пещеры, основание небоскрёба. Для океанических отметок взят профиль глубиной до [10 935 м](https://oceanservice.noaa.gov/facts/oceandepth.html). Нажатие на именованную отметку возвращает сводный разрез.

Для местного разреза нажмите **Выбрать точку на глобусе**, поверните Землю и коснитесь поверхности. С клавиатуры используйте стрелки и Enter на глобусе. В этом режиме двигайте ползунок, чтобы сохранить точку. Координаты и выбранная отметка входят в сохраняемый вид. Выбор точки не требует геолокации устройства.

[Сетка](../src/data/relief.bin) получена из [SRTM15+ V2.7](https://doi.org/10.1029/2019EA000658) в обработке [GMT](https://www.generic-mapping-tools.org/remote-datasets/earth-relief.html). Взята переменная z из [earth_relief_15m_p.grd](https://oceania.generic-mapping-tools.org/server/earth/earth_relief/earth_relief_15m_p.grd), умножена на scale_factor 0,5 и округлена до метров. Формат — знаковые 16-битные числа little-endian, 720 строк с юга на север и 1 440 столбцов с запада на восток. Центр первой ячейки расположен на 89,875° ю. ш. и 179,875° з. д. Шаг 0,25° и предварительное сглаживание скрывают локальные экстремумы. Отрицательные отметки трактуются как океан, включая отдельные впадины суши.

[Расчёт условий](../src/depthModel.ts) использует дневное освещение и три среды.

- Для воздуха до 50 км применены [формулы NASA Glenn](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/earth-atmosphere-equation-metric/). Высоты [атмосферных слоёв](https://science.nasa.gov/earth/earth-atmosphere/earths-atmosphere-a-multi-layered-cake/) усреднены.
- Для воды приняты постоянная плотность 1 025 кг/м³ и ускорение 9,81 м/с². Давление включает атмосферное. Приведены [зоны освещённости](https://oceanexplorer.noaa.gov/ocean-fact/light-distributed/) и [средняя температура глубокого океана](https://oceanexplorer.noaa.gov/ocean-fact/deep-ocean/).
- Для пород [земной коры](https://science.nasa.gov/earth/facts/) приняты 2 700 кг/м³ и толщина 30 км на суше или 6 км под дном. Давление в породе отличается от давления воздуха в шахте. Глубже давление приближено линейно между [опорными значениями PREM](https://www.sas.rochester.edu/ees/urseismo/download/2582/?tmstv=1755654340#page=40). Прочерк означает, что для этой среды и отметки нет оценки.

## English

**Earth → Life** lets you choose two branches, follow their nearest shared lineage in the [sample](../src/data/trees.ts), zoom into a fork and select a time or one of five extinctions. The time slider steps through representative dates, including fossil evidence. Branch lengths are schematic. Counts include parent groups. The final Devonian pulse is shown at 359 Ma and its event card covers an earlier pulse at 372 Ma. Six animal examples include approximate lengths and selected regions on a modern map. Circles indicate representative areas only. Select the event or cell type for further reading.

**Humanity → Technology** connects 33 examples across six themes. Links indicate earlier ideas, applications and similar solutions. They do not establish direct historical transmission. Follow the event card or the year where available. The abacus has no single invention date. The two diagrams support saved views and links.

### Depth

Open [Depth](http://127.0.0.1:4173/?lang=en#depth). Drag the ruler, use ↑ and ↓ or enter signed metres. Home and End go to the extremes. The ruler spaces [landmarks](../src/data/depth.ts) evenly. The cutaway uses proportional interior radii and compresses orbital heights. In the composite profile, entrances, wellheads and building bases align with sea level for comparison.

Use **Choose a point on the globe** to rotate Earth and select a surface location. Arrow keys and Enter also work on the globe. Use the slider to keep the location, or select a named landmark to return to the composite. Saved views include location and height.

[GMT](https://www.generic-mapping-tools.org/remote-datasets/earth-relief.html) filtered [SRTM15+](https://doi.org/10.1029/2019EA000658) v2.7 relief is rounded to metres on a 0.25° grid. Terrain is smoothed and negative heights are treated as sea. Coastlines, mountains, trenches and inland depressions can differ considerably from local observations. The [model](../src/depthModel.ts) uses standard air through 50 km, daylight, constant water and crust densities, average crust thicknesses and interpolated interior pressures. Rock pressure describes the overburden. Dashes indicate missing estimates. The source links above and the grid are included with the atlas. External reading requires connectivity.
