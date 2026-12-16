// Number of dumbbells moved per counted repetition. For unilateral exercises
// one recorded repetition means one repetition on each side.
const definitions = [
  ['push','Pompki klasyczne','Klatka · triceps',0,'Utrzymuj tułów i nogi w jednej linii. Opuszczaj klatkę i wypychaj podłoże.'],
  ['plank','Plank','Brzuch · stabilizacja',0,'Oprzyj przedramiona pod barkami. Utrzymuj biodra w linii tułowia i swobodnie oddychaj.'],
  ['row','Wiosłowanie oburącz hantlami','Plecy · biceps',2,'Cofnij biodra. W opadzie prowadź łokcie ku biodrom, bez kołysania tułowiem.'],
  ['squat','Przysiad z hantlami','Uda · pośladki',2,'Trzymaj hantle przy bokach. Uginaj kolana w kierunku palców i utrzymuj całe stopy na podłożu.'],
  ['dead','Martwy ciąg z hantlami','Pośladki · tył uda',2,'Ugnij biodra i kolana. Prowadź hantle blisko nóg, bez zaokrąglania pleców.'],
  ['raise','Wznosy boczne hantli','Barki',2,'Lekko ugnij łokcie. Unieś ramiona na boki do wysokości barków bez zamachu.'],
  ['hammer','Uginanie młotkowe','Biceps · przedramiona',2,'Dłonie skieruj ku sobie. Uginaj łokcie blisko boków, stabilizując nadgarstki.'],
  ['curl','Uginanie ramion na biceps','Biceps',2,'Skieruj dłonie do przodu. Uginaj łokcie bez odchylania tułowia.'],
  ['press','Wyciskanie na ławce płaskiej','Klatka · triceps',2,'Oprzyj stopy o podłoże. Prowadź hantle nad klatkę i kontroluj opuszczanie.'],
  ['fly','Rozpiętki na ławce płaskiej','Klatka piersiowa',2,'Zachowaj lekkie ugięcie łokci. Prowadź ramiona po łuku w komfortowym zakresie.'],
  ['overhead','Wyciskanie hantli nad głowę','Barki · triceps',2,'Zacznij na wysokości barków. Wyciskaj w górę bez pogłębiania wygięcia lędźwi.'],
  ['goblet','Przysiad goblet','Uda · pośladki',1,'Trzymaj jedną hantlę przy mostku. Uginaj biodra i kolana, utrzymując pięty na podłodze.'],
  ['romanian','Rumuński martwy ciąg','Tył uda · pośladki',2,'Przy lekko ugiętych kolanach cofaj biodra. Zatrzymaj ruch zanim plecy zaczną się zaokrąglać.'],
  ['calf','Wspięcia na palce','Łydki',2,'Stań stabilnie. Unieś pięty i powoli je opuść bez odbijania się.'],
  ['shrug','Szrugsy z hantlami','Górna część pleców',2,'Trzymając proste ramiona, unieś barki i opuść je bez krążenia.'],
  ['single','Wiosłowanie jednorącz','Plecy · biceps',1,'Podeprzyj wolną rękę o ławkę. Przyciągaj hantlę do biodra, nie obracając tułowia.'],
  ['reverse','Odwrotne rozpiętki w opadzie','Tył barków · plecy',2,'Utrzymuj opad tułowia i prowadź lekko ugięte ramiona na boki.'],
  ['kick','Prostowanie ramion w opadzie','Triceps',2,'Trzymaj ramiona wzdłuż tułowia. Prostuj łokcie bez poruszania barkami.'],
  ['front','Wznosy hantli w przód','Przód barków',2,'Unoś hantle przed siebie do wysokości barków. Nie odchylaj pleców.'],
  ['floor','Wyciskanie hantli na podłodze','Klatka · triceps',2,'Leżąc na plecach, wyciskaj nad klatkę. Łagodnie oprzyj ramiona o podłogę przy opuszczaniu.'],
  ['seated','Wyciskanie siedząc','Barki · triceps',2,'Usiądź stabilnie na ławce. Prowadź hantle od barków ku górze.'],
  ['seatedCurl','Uginanie ramion siedząc','Biceps',2,'Oprzyj stopy. Uginaj ramiona bez przesuwania łokci do przodu.'],
  ['neutral','Wyciskanie chwytem neutralnym','Klatka · triceps',2,'Na ławce skieruj dłonie do siebie. Utrzymuj nadgarstki nad łokciami.'],
  ['triceps','Wyciskanie francuskie leżąc','Triceps',2,'Trzymaj ramiona skierowane ku górze. Uginaj łokcie, prowadząc hantle po bokach głowy.'],
  ['sumo','Przysiad sumo','Uda · pośladki',1,'Ustaw stopy szerzej. Opuszczaj jedną hantlę między nogi, prowadząc kolana zgodnie z kierunkiem stóp.'],
  ['lunge','Zakroki z hantlami','Pośladki · uda',2,'Zrób krok w tył i obniż biodra. Wróć do stania i zmień stronę.'],
  ['split','Przysiad wykroczny','Uda · pośladki',2,'W pozycji wykrocznej uginaj obie nogi, trzymając ciężar stabilnie po bokach.'],
  ['bridge','Most biodrowy z hantlą','Pośladki',1,'Leżąc na plecach, stabilizuj hantlę na biodrach. Unieś biodra do linii ud i tułowia.'],
  ['narrow','Pompki wąskie','Triceps · klatka',0,'Dłonie ustaw nieco węziej niż barki. Prowadź łokcie blisko tułowia.'],
  ['incline','Pompki z dłońmi na ławce','Klatka · triceps',0,'Oprzyj dłonie na stabilnej ławce. Opuszczaj tułów jako całość.']
];

export const catalog = definitions.map(([id,name,muscle,weights,tip]) => ({
  id,name,muscle,weights,tip,
  timed:id==='plank',
  sides:['single','lunge','split'].includes(id)
}));

const polish = new Intl.Collator('pl', {sensitivity:'base', numeric:true});
const aliases = new Map([
  ['przód barków','barki'], ['tył barków','barki'],
  ['klatka','klatka piersiowa'], ['górna część pleców','plecy'],
  ['tył uda','uda']
]);

// The first muscle is the primary one. Keep secondary muscles searchable.
export function muscleGroups(exercises, search='') {
  const groups = new Map();
  const query = search.trim().toLowerCase();
  for (const item of exercises) {
    const primary = item.muscle.split(/[·,;/+]/,1)[0].trim().toLowerCase();
    const key = aliases.get(primary) || primary || 'inne';
    const name = key[0].toUpperCase()+key.slice(1);
    const text = item.name+' '+item.muscle+' '+name;
    if (!text.toLowerCase().includes(query)) continue;
    if (!groups.has(name)) groups.set(name,[]);
    groups.get(name).push(item);
  }
  for (const items of groups.values()) items.sort((a,b)=>polish.compare(a.name,b.name));
  return [...groups].sort(([a],[b])=>polish.compare(a,b));
}
