// The same outline serves related controls, including variants and composite components.
const panel = 'M8 6H92V54H8ZM8 18H92'
const outlines: [RegExp, string][] = [
  [/Checkbox|CheckList/, 'M28 8H72V52H28ZM37 30L46 39L64 21'],
  [/Switch|Toggle/, 'M31 11H69A19 19 0 1 1 69 49H31A19 19 0 1 1 31 11ZM69 19A11 11 0 1 1 69 41A11 11 0 1 1 69 19Z'],
  [
    /Button|Action|Badge|Chip/,
    'M20 10H80Q92 10 92 22V38Q92 50 80 50H20Q8 50 8 38V22Q8 10 20 10ZM25 30H54M65 30H77M71 24L77 30L71 36'
  ],
  [/Avatar|User|Profile/, 'M50 6A12 12 0 1 1 50 30A12 12 0 1 1 50 6ZM26 54Q29 35 50 35Q71 35 74 54Z'],
  [/Menu|Select|Combo|List|Accordion/, 'M14 7H86V53H14ZM14 23H86M24 15H52M68 12L73 17L78 12M24 33H64M24 43H56'],
  [/Slider|Range|Progress/, 'M7 30H52M72 30H93M62 20A10 10 0 1 1 62 40A10 10 0 1 1 62 20Z'],
  [/Radio|Spinner|Loader|Ring/, 'M50 6A24 24 0 1 1 26 30M50 19A11 11 0 1 1 39 30'],
  [/Calendar|Date|Table|Grid/, `${panel}M8 36H92M36 18V54M64 18V54`],
  [/Chart|Graph|Spark|Plot|Stat/, 'M6 52H94M15 44V34H29V44M42 44V25H56V44M69 44V9H83V44'],
  [/Field|Input|Text|Forms|Search/, 'M7 14H93V46H7ZM18 22V38M28 30H57'],
  [/Dialog|Modal|Card|Alert|Toast|Feedback/, `${panel}M18 28H56M18 37H75M78 11H83M64 46H82`],
  [/Image|Photo|Media|Video/, 'M8 6H92V54H8ZM8 50L35 23L54 42L68 29L92 52M57 13A5 5 0 1 1 57 23A5 5 0 1 1 57 13Z'],
  [/Dot|Motion/, 'M6 30Q28 -12 50 30T94 30M6 30Q28 72 50 30T94 30'],
  [/Nav|Tab|Link|Pagination/, 'M8 30H92M20 22H39M48 22H64M72 22H81M20 38H39']
]

export const componentOutline = (name: string, category: string) =>
  outlines.find(([pattern]) => pattern.test(name))?.[1] ??
  outlines.find(([pattern]) => pattern.test(category))?.[1] ??
  `${panel}M30 18V54M40 29H74M40 40H64`
