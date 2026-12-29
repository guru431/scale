// Intervals are inclusive calendar years. A handover can put both rulers in one year.
export type Span = [start:number, end:number, ru:string, en:string]
type Country = {
  ru:string; en:string; color:string; source:string; stateSource?:string
  regimes:Span[]; rulers:Span[]
}

export const countries:Country[] = [
  {
    ru:'Россия', en:'Russia', color:'#83caff',
    source:'https://en.wikipedia.org/wiki/List_of_Russian_monarchs',
    regimes:[[1547,1721,'Русское царство','Tsardom of Russia'],[1721,1917,'Российская империя','Russian Empire']],
    rulers:[
      [1613,1645,'Михаил Фёдорович','Michael I'],[1645,1676,'Алексей Михайлович','Alexis'],
      [1676,1682,'Фёдор III','Feodor III'],[1682,1696,'Иван V','Ivan V'],[1682,1725,'Пётр I','Peter I'],
      [1725,1727,'Екатерина I','Catherine I'],[1727,1730,'Пётр II','Peter II'],[1730,1740,'Анна Иоанновна','Anna'],
      [1740,1741,'Иван VI','Ivan VI'],[1741,1762,'Елизавета Петровна','Elizabeth'],[1762,1762,'Пётр III','Peter III'],
      [1762,1796,'Екатерина II','Catherine II'],[1796,1801,'Павел I','Paul I'],[1801,1825,'Александр I','Alexander I'],
      [1825,1855,'Николай I','Nicholas I'],[1855,1881,'Александр II','Alexander II'],
      [1881,1894,'Александр III','Alexander III'],[1894,1917,'Николай II','Nicholas II'],
    ],
  },
  {
    ru:'Швеция', en:'Sweden', color:'#ffce77',
    source:'https://www.kungahuset.se/sveriges-monarki/monarkins-historia',
    regimes:[[1613,1917,'Королевство Швеция','Kingdom of Sweden']],
    rulers:[
      [1611,1632,'Густав II Адольф','Gustavus Adolphus'],[1632,1654,'Кристина','Christina'],
      [1654,1660,'Карл X Густав','Charles X Gustav'],[1660,1697,'Карл XI','Charles XI'],
      [1697,1718,'Карл XII','Charles XII'],[1719,1720,'Ульрика Элеонора','Ulrika Eleonora'],
      [1720,1751,'Фредрик I','Frederick I'],[1751,1771,'Адольф Фредрик','Adolf Frederick'],
      [1771,1792,'Густав III','Gustav III'],[1792,1809,'Густав IV Адольф','Gustav IV Adolf'],
      [1809,1818,'Карл XIII','Charles XIII'],[1818,1844,'Карл XIV Юхан','Charles XIV John'],
      [1844,1859,'Оскар I','Oscar I'],[1859,1872,'Карл XV','Charles XV'],
      [1872,1907,'Оскар II','Oscar II'],[1907,1950,'Густав V','Gustaf V'],
    ],
  },
  {
    ru:'Франция', en:'France', color:'#cea6ff',
    source:'https://en.wikipedia.org/wiki/List_of_French_monarchs',
    stateSource:'https://www.assemblee-nationale.fr/gouv_parl/regimes.asp',
    regimes:[
      [1613,1792,'Королевство Франция','Kingdom of France'],[1792,1799,'Первая республика','First Republic'],
      [1799,1804,'Консульство','Consulate'],[1804,1814,'Первая империя','First Empire'],
      [1814,1815,'Первая реставрация','First Restoration'],[1815,1815,'Сто дней','Hundred Days'],
      [1815,1830,'Вторая реставрация','Second Restoration'],[1830,1848,'Июльская монархия','July Monarchy'],
      [1848,1852,'Вторая республика','Second Republic'],[1852,1870,'Вторая империя','Second Empire'],
      [1870,1940,'Третья республика','Third Republic'],
    ],
    rulers:[
      [1610,1643,'Людовик XIII','Louis XIII'],[1643,1715,'Людовик XIV','Louis XIV'],[1715,1774,'Людовик XV','Louis XV'],
      [1774,1792,'Людовик XVI','Louis XVI'],[1804,1814,'Наполеон I','Napoleon I'],[1814,1815,'Людовик XVIII','Louis XVIII'],
      [1815,1815,'Наполеон I','Napoleon I'],[1815,1824,'Людовик XVIII','Louis XVIII'],[1824,1830,'Карл X','Charles X'],
      [1830,1848,'Луи-Филипп I','Louis Philippe I'],[1852,1870,'Наполеон III','Napoleon III'],
    ],
  },
  {
    ru:'Англия и Британия', en:'England and Britain', color:'#7ae3bc',
    source:'https://www.metmuseum.org/toah/hd/euru/hd_euru.htm',
    stateSource:'https://api.parliament.uk/regnal-years/kingdoms',
    regimes:[
      [1613,1649,'Королевство Англия','Kingdom of England'],[1649,1660,'Междуцарствие','Interregnum'],
      [1660,1707,'Королевство Англия','Kingdom of England'],[1707,1801,'Королевство Великобритания','Kingdom of Great Britain'],
      [1801,1917,'Соединённое Королевство','United Kingdom'],
    ],
    rulers:[
      [1603,1625,'Яков I','James I'],[1625,1649,'Карл I','Charles I'],[1660,1685,'Карл II','Charles II'],
      [1685,1688,'Яков II','James II'],[1689,1694,'Мария II','Mary II'],[1689,1702,'Вильгельм III','William III'],
      [1702,1714,'Анна','Anne'],[1714,1727,'Георг I','George I'],[1727,1760,'Георг II','George II'],
      [1760,1820,'Георг III','George III'],[1820,1830,'Георг IV','George IV'],[1830,1837,'Вильгельм IV','William IV'],
      [1837,1901,'Виктория','Victoria'],[1901,1910,'Эдуард VII','Edward VII'],[1910,1936,'Георг V','George V'],
    ],
  },
]

export const conflicts:Span[] = [
  [1618,1648,'Тридцатилетняя война',"Thirty Years' War"],
  [1688,1697,'Война Аугсбургской лиги',"Nine Years' War"],
  [1700,1721,'Северная война','Great Northern War'],
  [1701,1714,'Война за испанское наследство','War of the Spanish Succession'],
  [1740,1748,'Война за австрийское наследство','War of the Austrian Succession'],
  [1756,1763,'Семилетняя война',"Seven Years' War"],
  [1803,1815,'Наполеоновские войны','Napoleonic Wars'],
  [1853,1856,'Крымская война','Crimean War'],
  [1870,1871,'Франко-прусская война','Franco-Prussian War'],
  [1904,1905,'Русско-японская война','Russo-Japanese War'],
  [1914,1918,'Первая мировая война','World War I'],
]

export function within(span:Span, year:number) {
  return span[0] <= year && year <= span[1]
}

export function eventYear(e:{date?:string; year?:number; era?:string}) {
  return e.era === 'BCE' ? undefined : e.year ?? (e.date ? Number(e.date.slice(0,4)) : undefined)
}

export const reignStart = 1613
export const reignEnd = 1917
