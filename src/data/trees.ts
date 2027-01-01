type Names = [string,string]
export type Lineage = {
  id:string; parent:string; ma:number; name:Names; event:string; end?:number; cell?:string; source?:string
}

// Representative appearances and fossil anchors (Ma), not calibrated divergence times.
// A branch can stand for a much wider group than the animal used in a size comparison.
const lifeRows:[string,string,number,string,string,string,number?,string?,string?][]=[
  ['luca','',4330,'LUCA','LUCA','luca',0,'protocell'],
  ['bacteria','luca',3480,'Бактерии','Bacteria','life',0,'bacteria'],
  ['cyano','bacteria',3000,'Цианобактерии','Cyanobacteria','oxygen-photosynthesis'],
  ['archaea','luca',3500,'Архейная линия','Archaeal lineage','methane',0,'archaea'],
  ['methanogens','archaea',3500,'Метаногены','Methanogens','methane'],
  ['eukaryotes','archaea',1780,'Эукариоты','Eukaryotes','eukaryotes',0,'eukaryote'],
  ['plants','eukaryotes',1250,'Растения и родичи','Plants and relatives','plastids',0,'plant'],
  ['red','plants',1047,'Красные водоросли','Red algae','red-algae'],
  ['land','plants',470,'Наземные растения','Land plants','land-plants'],
  ['vascular','land',425,'Сосудистые','Vascular plants','vascular'],
  ['seed','vascular',360,'Семенные','Seed plants','seeds'],
  ['flowers','seed',135,'Цветковые','Flowering plants','flowers'],
  ['opistho','eukaryotes',1000,'Заднежгутиковые','Opisthokonts','multicellular'],
  ['fungi','opistho',460,'Грибы','Fungi','fungi'],
  ['animals','opistho',575,'Животные','Animals','ediacaran',0,'cell'],
  ['arthropods','animals',521,'Членистоногие','Arthropods','trilobites'],
  ['trilobites','arthropods',521,'Трилобиты','Trilobites','trilobites',251.9],
  ['centipedes','arthropods',300,'Артроплевры','Arthropleura','arthropleura',290],
  ['insects','arthropods',325,'Крылатые насекомые','Winged insects','insect-flight'],
  ['deuterostomes','animals',520,'Вторичноротые','Deuterostomes','cambrian'],
  ['graptolites','deuterostomes',470,'Часть граптолитов','Some graptolites','ordovician-extinction',444,undefined,
    'https://publications.gc.ca/collections/collection_2017/rncan-nrcan/M44-90-9-eng.pdf#page=149'],
  ['vertebrates','deuterostomes',518,'Позвоночные','Vertebrates','vertebrates'],
  ['jaws','vertebrates',439,'Челюстноротые','Jawed vertebrates','jaws'],
  ['placoderms','jaws',380,'Дунклеостей','Dunkleosteus','devonian-extinction',359,undefined,
    'https://ohiodnr.gov/discover-and-learn/safety-conservation/about-ODNR/geologic-survey/educational-resources/dunkleosteus-fossil'],
  ['sharks','jaws',400,'Акулы','Sharks','jaws'],
  ['tetrapods','jaws',365,'Четвероногие','Tetrapods','early-tetrapods'],
  ['amniotes','tetrapods',356,'Амниоты','Amniotes','amniotes'],
  ['reptiles','amniotes',315,'Завропсиды','Sauropsids','amniotes'],
  ['turtles','reptiles',220,'Черепахи','Turtles','turtles'],
  ['mosasaurs','reptiles',80,'Мозазавры','Mosasaurs','mosasaurs',66],
  ['archosaurs','reptiles',245,'Линия архозавров','Archosaur lineage','dinosaurs'],
  ['phytosaurs','archosaurs',230,'Фитозавры','Phytosaurs','triassic-extinction',201.4,undefined,
    'https://www.nhm.ac.uk/discover/the-triassic-period-the-rise-of-the-dinosaurs.html'],
  ['crocs','archosaurs',230,'Линия крокодилов','Crocodile lineage','triassic-extinction'],
  ['pterosaurs','archosaurs',220,'Птерозавры','Pterosaurs','pterosaurs',66],
  ['dinosaurs','archosaurs',230,'Динозавры','Dinosaurs','dinosaurs'],
  ['sauropods','dinosaurs',210,'Завроподы','Sauropods','sauropods',66],
  ['ornithischia','dinosaurs',200,'Птицетазовые','Ornithischians','stegosaur',66],
  ['stego','ornithischia',152,'Стегозавр','Stegosaurus','stegosaur',145],
  ['trike','ornithischia',68,'Трицератопс','Triceratops','cretaceous-extinction',66],
  ['theropods','dinosaurs',230,'Тероподы','Theropods','feathered'],
  ['rex','theropods',68,'Тираннозавр','Tyrannosaurus','tyrannosaurus',66],
  ['birds','theropods',150,'Птицы','Birds','archaeopteryx'],
  ['synapsids','amniotes',315,'Синапсиды','Synapsids','dimetrodon'],
  ['dimetrodon','synapsids',295,'Диметродон','Dimetrodon','dimetrodon',272],
  ['mammals','synapsids',205,'Линия млекопитающих','Mammal lineage','mammaliaforms'],
  ['placentals','mammals',90,'Плацентарные','Placentals','mammals'],
  ['mammoth','placentals',0.7,'Шерстистый мамонт','Woolly mammoth','wrangel',0.004],
  ['primates','placentals',55,'Приматы','Primates','early-primates'],
  ['apes','primates',25.2,'Человекообразные','Apes','apes'],
  ['homo','apes',2.8,'Род Homo','Genus Homo','homo'],
  ['neanderthals','homo',0.4,'Неандертальцы','Neanderthals','neanderthals',0.04],
  ['sapiens','homo',0.3,'Человек разумный','Homo sapiens','sapiens'],
  ['whippomorpha','placentals',54,'Киты и бегемоты','Whales and hippos','whales',0,undefined,
    'https://www.nature.com/articles/s41598-022-05087-0'],
  ['hippos','whippomorpha',54,'Линия бегемотов','Hippo lineage','whales'],
  ['whales','whippomorpha',50,'Китообразные','Cetaceans','whales'],
  ['basilosaurus','whales',40,'Базилозавр','Basilosaurus','basilosaurus',34],
  ['baleen','whales',34,'Усатые киты','Baleen whales','whales'],
]
export const life:Lineage[]=lifeRows.map(([id,parent,ma,ru,en,event,end,cell,source])=>({id,parent,ma,name:[ru,en],event,end,cell,source}))
export const lifeById=new Map(life.map(n=>[n.id,n]))
export const crises=[
  ['ordovician-extinction',444],['devonian-extinction',359],['permian-extinction',251.9],
  ['triassic-extinction',201.4],['cretaceous-extinction',66],
] as const

export function ancestry(id:string) {
  const path:Lineage[]=[]
  for(let n=lifeById.get(id);n;n=lifeById.get(n.parent)) path.unshift(n)
  return path
}
export function commonAncestor(a:string,b:string) {
  const other=ancestry(b)
  return ancestry(a).filter((n,i)=>other[i]===n).at(-1)!
}
export function alive(node:Lineage,ma:number) {
  return ma<=node.ma && (!node.end || ma>node.end)
}

type Animal = { name:Names; length:number; range:Names; sites:[number,number][]; url:string }
export const animals:Record<string,Animal>={
  baleen:{name:['Синий кит','Blue whale'],length:31,range:['Океаны, кроме Северного Ледовитого','Oceans except the Arctic'],
    sites:[[-37,-150],[36,-124],[-42,74],[52,-35]],url:'https://www.fisheries.noaa.gov/national/outreach-and-education/fun-facts-about-wonderful-whales'},
  hippos:{name:['Обыкновенный бегемот','Common hippo'],length:5,range:['Реки и озёра Африки южнее Сахары','Sub-Saharan African rivers and lakes'],
    sites:[[-13,32],[0,32],[-18,23]],url:'https://animals.sandiegozoo.org/animals/hippo'},
  sharks:{name:['Белая акула','White shark'],length:6,range:['Умеренные и субтропические моря','Temperate and subtropical seas'],
    sites:[[-35,19],[-34,152],[36,-123],[40,-70]],url:'https://www.fisheries.noaa.gov/species/white-shark'},
  rex:{name:['Тираннозавр рекс','Tyrannosaurus rex'],length:12,range:['Запад Северной Америки','Western North America'],
    sites:[[46,-106],[51,-110]],url:'https://www.nhm.ac.uk/discover/dino-directory/tyrannosaurus.html'},
  trike:{name:['Трицератопс','Triceratops'],length:9,range:['Запад Северной Америки','Western North America'],
    sites:[[47,-105],[44,-107]],url:'https://www.nhm.ac.uk/discover/dino-directory/triceratops.html'},
  stego:{name:['Стегозавр','Stegosaurus'],length:9,range:['Запад США и Португалия','Western USA and Portugal'],
    sites:[[39,-108],[39,-9]],url:'https://www.nhm.ac.uk/discover/dino-directory/Stegosaurus.html'},
}

export const themes = {
  tools:['Материалы','Materials'],transport:['Транспорт','Transport'],power:['Энергия','Energy'],
  print:['Письмо и связь','Writing and communication'],logic:['Вычисления','Computing'],space:['Космонавтика','Spaceflight'],
} satisfies Record<string,Names>
export type Technology = {
  id:string; theme:keyof typeof themes; name:Names; parents:string[]; note:Names; year?:number; source?:string
}
// Edges cover a technique, its application or a related idea, not claims of sole invention.
const techRows:[string,keyof typeof themes,string,string,string,string,string,number?,string?][]=[
  ['lomekwi','tools','Каменные орудия','Stone tools','','Скол оставляет острую кромку. Так можно резать и обрабатывать другие материалы.','A flake leaves a sharp edge that can cut and shape other materials.'],
  ['wonderwerk','power','Огонь','Fire','','Управление нагревом меняет свойства пищи и материалов.','Controlling heat changes the properties of food and materials.'],
  ['wheel','transport','Колесо и ось','Wheel and axle','lomekwi','Детали вращаются относительно друг друга. Колёсные пары позднее станут основой вагонов.','Parts rotate relative to one another. Wheelsets later carried railway cars.'],
  ['bronze','tools','Бронза','Bronze','wonderwerk','Нагрев позволяет смешивать металлы и отливать детали в форме.','Heat allows metals to be mixed and parts to be cast in moulds.'],
  ['writing','print','Письмо','Writing','','Знаки сохраняют сведения о товарах и сделках за пределами человеческой памяти.','Signs preserve information about goods and transactions beyond human memory.'],
  ['abacus','logic','Счёты и абак','Abacus','writing','Положение костяшек хранит числа. Движения заменяют часть вычислений в уме.','Bead positions store numbers. Moving the beads replaces some mental arithmetic.',undefined,'https://www.computerhistory.org/revolution/calculators/1/1'],
  ['paper','print','Бумага','Paper','writing','Тонкие листы из волокон стали удобным носителем письма и печати.','Thin sheets of fibres became a portable medium for writing and print.'],
  ['printing','print','Ксилография','Woodblock printing','paper','С одной резной доски можно получить множество одинаковых страниц.','A single carved block can produce many copies of a page.'],
  ['bi-sheng','print','Подвижный шрифт','Movable type','printing','Страницу собирают из отдельных знаков. После печати их используют заново.','Individual characters form a page and can be reused after printing.'],
  ['gutenberg','print','Типография Гутенберга','Gutenberg’s press','bi-sheng bronze','Европейский пример наборной печати сочетает отливку литер, краску и пресс.','This European example combines cast metal type, ink and a press.'],
  ['galileo','tools','Телескоп Галилея','Galileo’s telescope','','Система линз позволяет наблюдать небесные тела, недоступные глазу.','Lenses reveal celestial objects invisible to the naked eye.'],
  ['steam-engine','power','Паровая машина','Steam engine','wonderwerk bronze','Тепло превращается в механическое движение. Раздельный конденсатор Уатта сокращает потери.','Heat becomes mechanical motion. Watt’s separate condenser cuts losses.'],
  ['balloon','transport','Воздушный шар','Hot-air balloon','wonderwerk','Нагретый воздух легче окружающего. Так можно поднять над землёй корзину с пассажирами.','Hot air is less dense than its surroundings, lifting a basket of passengers.'],
  ['faraday','power','Электромагнитная индукция','Electromagnetic induction','','Изменение магнитного потока создаёт напряжение. На этом основаны генераторы.','Changing magnetic flux induces voltage. This is the principle behind generators.'],
  ['railway','transport','Паровая железная дорога','Steam railway','steam-engine wheel','Локомотив тянет состав по рельсам. В карточке показан пример из России.','A locomotive pulls cars along rails. The linked event is a Russian example.'],
  ['telegraph','print','Телеграф','Telegraph','writing','Электрические импульсы кодируют знаки. Сообщение опережает поезд или корабль.','Pulses encode symbols. Messages can outpace trains and ships.'],
  ['wright','transport','Управляемый самолёт','Powered flight','balloon','В отличие от аэростата, самолёт получает подъёмную силу от движения крыла в воздухе.','Moving wings generate lift as the aircraft travels through air. Balloons rely on buoyancy.'],
  ['transistor','logic','Транзистор','Transistor','','Полупроводниковый прибор усиливает сигнал или работает как управляемый ключ.','A semiconductor device amplifies signals or acts as a controlled switch.'],
  ['Q1739453','power','Обнинская АЭС','Obninsk nuclear plant','steam-engine faraday','Энергия деления нагревает теплоноситель. Пар вращает турбину, связанную с генератором.','Fission heats a coolant. Steam drives a turbine coupled to a generator.'],
  ['sputnik','space','Искусственный спутник','Artificial satellite','telegraph','Ракета выводит аппарат на орбиту. Радиосигнал позволяет следить за полётом.','A rocket places a spacecraft in orbit. A radio beacon allows tracking.'],
  ['integrated-circuit','logic','Интегральная схема','Integrated circuit','transistor','Элементы схемы размещают на общей подложке, сокращая число внешних соединений.','Circuit elements share one substrate, reducing external connections.'],
  ['gagarin','space','Человек на орбите','Human spaceflight','sputnik','Для полёта человека к системам аппарата добавляются жизнеобеспечение и возвращение.','Crewed missions add life support and safe return to spacecraft design.'],
  ['apollo11','space','Высадка на Луне','Moon landing','gagarin integrated-circuit','Бортовой компьютер помогает вести корабль и управлять спуском на Луну.','An onboard computer helps navigate and control the descent to the Moon.'],
  ['arpanet','print','ARPANET','ARPANET','telegraph','Компьютеры обмениваются пакетами. Общий канал может нести части разных сообщений.','Computers exchange packets so a shared link can carry parts of different messages.'],
  ['cpu','logic','Микропроцессор Intel 4004','Intel 4004 processor','abacus integrated-circuit','Операции процессора собраны на одном кристалле. Первым применением этого чипа были калькуляторы.','Processor operations fit on a single chip. Early applications included calculators.',1971,'https://www.computerhistory.org/tdih/november/15/'],
  ['voyager','space','Межпланетная станция','Interplanetary probe','sputnik','Космическая связь и автономные команды позволяют исследовать далёкие планеты.','Deep-space communication and autonomous commands enable distant planetary exploration.'],
  ['mir','space','Модульная станция','Modular station','gagarin','Стыковка модулей позволяет наращивать станцию уже на орбите.','Docking modules allow a station to grow in orbit.'],
  ['hubble','space','Орбитальный телескоп','Orbiting telescope','galileo sputnik','Телескоп над атмосферой избегает искажений от движения воздуха.','A telescope above the atmosphere avoids distortions from moving air.'],
  ['web','print','Всемирная паутина','World Wide Web','arpanet gutenberg','Гиперссылки связывают документы на разных серверах. Публикация стала доступна каждому узлу сети.','Hyperlinks connect documents on different servers. Any network host can publish.'],
  ['iss','space','МКС','ISS','mir','Модули разных стран образуют общую орбитальную лабораторию.','Modules from different countries form a shared orbital laboratory.'],
  ['new-horizons','space','Полёт к Плутону','Flight to Pluto','voyager cpu','Небольшой бортовой компьютер выполняет программу наблюдений вдали от Земли.','A compact onboard computer runs a distant observing sequence.'],
  ['ai','logic','Искусственный интеллект · AlphaGo','Artificial intelligence · AlphaGo','cpu','В 2016 году программа, сочетавшая нейронные сети с поиском ходов, выиграла матч у Ли Седоля.','In 2016 a program combining neural networks with move search won a match against Lee Sedol.',2016,'https://deepmind.google/research/alphago/'],
  ['fusion','power','Термоядерное зажигание','Fusion ignition','Q1739453','В эксперименте NIF энергия синтеза превысила энергию лазерного импульса на мишени. Энергозатраты всей установки значительно выше.','Fusion at NIF released more energy than the laser pulse delivered to the target. The entire facility used much more energy.',2022,'https://annual.llnl.gov/fy-2022/national-ignition-facility-2022'],
]
export const tech:Technology[]=techRows.map(([id,theme,ru,en,parents,a,b,year,source])=>({
  id,theme,name:[ru,en],parents:parents?parents.split(' '):[],note:[a,b],year,source,
}))
export const techById=new Map(tech.map(n=>[n.id,n]))
export function connectionsFor(id:string) {
  return {
    earlier:techById.get(id)!.parents.map(k=>techById.get(k)!),
    later:tech.filter(n=>n.parents.includes(id)),
  }
}
