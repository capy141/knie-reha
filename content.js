// Inhalte der Patienten-App. Allgemeine Hinweise der Praxis, keine individuelle Therapieentscheidung.
// Texte hier anpassen; die Reihenfolge entspricht den 6 Reha-Stufen. Level 0 (vor der OP) steht in PREHAB.

window.PREHAB = {
  n: 0,
  title: "Wird schon wieder",
  goal: "Dein Knie zur Ruhe bringen, den Muskel wecken und alles für die Zeit nach der OP vorbereiten.",
  quote: "Wird schon wieder. Und du musst da nicht allein durch.",
  teaser: "Die Zeit vor deiner OP: Knie vorbereiten, Kopf frei machen.",
  intro: "Eine Knie-OP ist kein schöner Termin. Aber sie ist der Anfang vom Besserwerden, und ab heute hast du einen Plan dafür.",
  company: [
    "Diese App begleitet dich die ganze Zeit: jetzt vor der OP, in den ersten Tagen danach und weiter bis zurück in deinen Sport. In jedem Level siehst du, was gerade dran ist. Mehr musst du dir nicht merken.",
    "Und hinter der App stehen wir. Wir üben mit dir, testen dein Knie und schalten gemeinsam mit dir das nächste Level frei. Du wirst zu keiner Zeit allein gelassen."
  ],
  path: [
    { t: "Jetzt", d: "Knie beruhigen, üben, Checkliste abhaken" },
    { t: "Deine OP", d: "Das übernimmt dein Operationsteam" },
    { t: "Level 1 bis 6", d: "Mit uns Schritt für Schritt zurück in deinen Sport" }
  ],
  why: "Je ruhiger dein Knie in die OP geht, desto leichter kommt es wieder heraus. Ruhig heißt: wenig geschwollen, ganz gerade zu strecken und mit einem Oberschenkel, der gut anspannt.",
  exercises: [
    { name: "Oberschenkel anspannen", how: "Bein lang ausstrecken und die Kniekehle in die Unterlage drücken, bis der Oberschenkel fest wird. 5 Sekunden halten. So springt der Muskel nach der OP schneller wieder an.", dose: "10×, mehrmals täglich" },
    { name: "Gestrecktes Bein heben", how: "Rückenlage, das andere Bein aufgestellt. Erst anspannen, dann das ganz gerade Bein etwa 30 cm anheben und langsam ablegen.", dose: "2–3 × 10" },
    { name: "Knie ganz gerade machen", how: "Ferse auf ein Kissen legen und das Knie locker durchhängen lassen. Nur so weit, wie es ohne Schmerz geht. Bleibt es hängen, nicht nachdrücken.", dose: "5 Minuten, nach Absprache" },
    { name: "Locker Rad fahren", how: "Ergometer mit wenig Widerstand und hohem Sattel. Nur wenn es schmerzfrei rund läuft.", dose: "10–15 Minuten, nach Absprache" },
    { name: "Kleine Kniebeuge", how: "Hüftbreit stehen und nur leicht in die Knie gehen. Das Knie zeigt nach vorn. Nur schmerzfrei.", dose: "2–3 × 10, nach Absprache" }
  ],
  tooMuch: "Wird dein Knie nach dem Üben dicker, wärmer oder tut mehr weh, war es zu viel. Dann einen Tag ruhiger machen, hochlegen und kühlen.",
  stairs: {
    text: "Übe das Gehen mit Stützen und die Treppe schon jetzt, nicht erst müde nach der Narkose. Beim ersten Mal am besten mit uns, danach immer mit Geländer und jemandem dabei.",
    up: "Das gesunde Bein geht zuerst nach oben. Dann kommen das operierte Bein und die Stützen nach.",
    down: "Die Stützen und das operierte Bein gehen zuerst nach unten. Dann kommt das gesunde Bein nach."
  },
  checklist: [
    { title: "Zu Hause", items: [
      { id: "stolper", t: "Stolperfallen wegräumen", d: "Lose Teppiche, Kabel und alles, was im Weg liegt." },
      { id: "griff", t: "Wichtiges auf Griffhöhe stellen", d: "Damit du dich nicht bücken und nichts von oben holen musst." },
      { id: "essen", t: "Essen für die ersten Tage vorbereiten", d: "Vorkochen, einfrieren oder jemanden bitten." },
      { id: "dusche", t: "Hocker für die Dusche besorgen", d: "Klein, standfest und rutschsicher." },
      { id: "kuehl", t: "Kühlpacks ins Gefrierfach legen", d: "Später immer ein Tuch dazwischen, nie direkt auf die Haut." },
      { id: "lagern", t: "Platz zum Hochlegen einrichten", d: "Das Kissen kommt unter Ferse und Unterschenkel. Nicht dauerhaft unter die Kniekehle, sonst lässt sich das Knie später schlechter strecken." }
    ] },
    { title: "Kliniktag", items: [
      { id: "hose", t: "Weite Hose einpacken", d: "Sie muss locker über Verband oder Orthese passen." },
      { id: "abholen", t: "Abholung klären", d: "Nach der Narkose darfst du nicht selbst fahren. Frag auch, ob in der ersten Nacht jemand bei dir sein soll." },
      { id: "treppe", t: "Mit Stützen gehen und Treppe üben", d: "Die Anleitung steht unter „Üben“." }
    ] },
    { title: "Mit Arzt oder Klinik klären", items: [
      { id: "medis", t: "Medikamente besprechen", d: "Vor allem Blutverdünner und Schmerzmittel. Bitte nichts auf eigene Faust absetzen." },
      { id: "thrombo", t: "Schutz vor Thrombose", d: "Brauchst du einen Kompressionsstrumpf oder Spritzen? Wie lange?" },
      { id: "rezept", t: "Rezepte besorgen", d: "Krankengymnastik und Lymphdrainage. Die ersten Termine nach der OP machst du am besten jetzt schon mit uns aus." },
      { id: "plan", t: "Nachbehandlungsplan geben lassen", d: "Wie viel darfst du belasten, wie weit beugen, brauchst du eine Orthese? Bring den Plan zu uns mit." }
    ] }
  ],
  faq: [
    { q: "Ist es normal, dass ich Angst habe?", a: [
      "Ja. Vor einer OP sind die meisten Menschen nervös. Das heißt nicht, dass etwas nicht stimmt.",
      "Oft hilft es, Fragen aufzuschreiben und im Gespräch mit Operateur und Narkosearzt eine nach der anderen zu stellen. Dafür ist dieses Gespräch da.",
      "Wird die Sorge sehr groß oder raubt sie dir den Schlaf, sag es uns oder deinem Arzt. Damit bist du nicht allein."
    ] },
    { q: "Meniskus: Warum kann sich der Plan während der OP ändern?", a: [
      "Oft sieht man erst im Gelenk genau, was dein Meniskus braucht.",
      "Wird er genäht, muss die Naht heilen. Dann darfst du meist einige Wochen nur teilweise belasten und das Knie nicht so weit beugen. Dafür bleibt dir mehr von deinem Meniskus erhalten.",
      "Wird ein kleines Stück entfernt, darfst du in der Regel deutlich schneller wieder belasten.",
      "Ein längerer Plan ist also kein schlechtes Zeichen. Wir passen deine App nach der OP daran an."
    ] },
    { q: "Was erwartet mich in den ersten 3 bis 7 Tagen?", a: [
      "Vor allem Ruhe. Das Knie darf abschwellen, du legst es hoch, kühlst und spannst den Oberschenkel immer wieder an.",
      "Schwellung, Druckgefühl und ein müder Oberschenkel sind am Anfang normal. Plane dir in dieser Woche nichts vor.",
      "Fortschritt heißt jetzt: ein gerades Knie und ein Muskel, der wieder anspringt. Alles andere kommt danach."
    ] },
    { q: "Was kann ich mit Essen, Schlaf und Rauchen tun?", a: [
      "Iss ausgewogen und mit genug Eiweiß, zum Beispiel Quark, Eier, Fisch, Linsen oder Bohnen. Daraus baut dein Körper neues Gewebe. Bei einer Nierenerkrankung frag vorher deinen Arzt.",
      "Rauchen bremst Durchblutung und Wundheilung. Am besten gehst du rauchfrei in die OP. Dein Hausarzt hilft dir beim Aufhören.",
      "Lass Alkohol rund um die OP weg. Trinkst du täglich, sprich das beim Vorgespräch offen an.",
      "Schlaf ist Reparaturzeit. Gönn dir in den Tagen davor genug davon.",
      "Ab wann du nüchtern sein musst, sagt dir die Klinik."
    ] }
  ],
  alarm: [
    { t: "Fieber, Infekt oder eine Wunde am Bein", d: "Ruf vor dem OP-Tag in der Klinik an." },
    { t: "Dein Knie blockiert oder wird plötzlich dick", d: "Nicht dagegen drücken. Melde dich bei uns oder deinem Arzt." },
    { t: "Wade schmerzt, ist dick oder warm", d: "Noch am selben Tag ärztlich abklären lassen." },
    { t: "Plötzliche Atemnot oder Brustschmerz", d: "Sofort 112 anrufen." }
  ]
};

window.STAGES = [
  {
    n: 1,
    title: "Abschwellen & Strecken",
    icon: "❄️",
    goal: "Schwellung runter, Knie ganz gerade, Oberschenkel wieder wach.",
    quote: "Jede Heldengeschichte beginnt mit dem ersten Schritt. Deiner ist ein gerades Knie.",
    teaser: "Der Start deiner Reise: Kühlen, Strecken, Muskeln wecken.",
    dos: [
      "Bein mehrmals am Tag hochlegen und kühlen (Kühlpack nie direkt auf die Haut).",
      "Knie regelmäßig ganz durchstrecken.",
      "Oberschenkel oft anspannen – auch zwischendurch beim Fernsehen.",
      "Gehstützen und Belastung genau so nutzen, wie besprochen.",
      "Wunde sauber und trocken halten."
    ],
    donts: [
      "Keine Rolle oder kein Kissen unter das Knie legen – sonst geht die Streckung verloren.",
      "Belastung nicht auf eigene Faust steigern.",
      "Keine langen Spaziergänge „zum Testen“.",
      "Nicht gegen starke Schmerzen anüben."
    ],
    exercises: [
      { name: "Oberschenkel anspannen", how: "Rückenlage, Kniekehle fest in die Unterlage drücken, 5 Sekunden halten.", dose: "10×, mehrmals täglich" },
      { name: "Fersenrutschen", how: "Ferse langsam Richtung Po ziehen, nur so weit wie erlaubt, zurück strecken.", dose: "2–3 × 10" },
      { name: "Fußpumpe", how: "Füße zügig anziehen und strecken – hilft gegen Schwellung.", dose: "20×, jede Stunde" },
      { name: "Hängen lassen", how: "Ferse auf eine Rolle legen, Knie frei durchhängen lassen.", dose: "5–10 Minuten, nach Absprache" }
    ]
  },
  {
    n: 2,
    title: "Normal gehen",
    icon: "🚶",
    goal: "Ohne Hinken gehen, Treppen meistern, sicher auf einem Bein stehen.",
    quote: "Krücken sind Stützräder. Bald fährst du ohne.",
    teaser: "Tschüss Krücken: Du lernst wieder ganz normal zu gehen.",
    dos: [
      "Bewusst gehen: Ferse aufsetzen, über den Fuß abrollen, mit den Zehen abdrücken.",
      "Stützen erst weglassen, wenn wir es freigeben.",
      "Täglich auf einem Bein stehen üben.",
      "Radfahren auf dem Ergometer, sobald es erlaubt ist."
    ],
    donts: [
      "Kein Joggen, keine Sprünge.",
      "Nicht humpelnd ohne Stützen gehen.",
      "Keine tiefen Kniebeugen mit Gewicht.",
      "Keine Drehbewegungen auf dem operierten Bein."
    ],
    exercises: [
      { name: "Mini-Kniebeuge", how: "Hüftbreit stehen, nur leicht in die Knie gehen, Knie zeigen nach vorn.", dose: "3 × 10" },
      { name: "Zehenstand", how: "Beidbeinig auf die Zehenspitzen und langsam wieder runter.", dose: "3 × 15" },
      { name: "Einbeinstand", how: "Auf dem operierten Bein stehen, Knie leicht gebeugt, an der Wand absichern.", dose: "3 × 30 Sekunden" },
      { name: "Brücke", how: "Rückenlage, Füße aufgestellt, Becken anheben und kurz halten.", dose: "3 × 10" }
    ]
  },
  {
    n: 3,
    title: "Kraft aufbauen",
    icon: "💪",
    goal: "Die Muskulatur zurückholen – sie ist der beste Schutz für dein Knie.",
    quote: "Kraft ist dein Schutzschild. Jede Wiederholung zählt.",
    teaser: "Jetzt wird trainiert: Kraft für Oberschenkel, Po und Wade.",
    dos: [
      "Krafttraining 2–3× pro Woche nach deinem Plan.",
      "Langsam und kontrolliert üben – das Knie bleibt über dem Fuß.",
      "Ausdauer auf dem Rad oder Crosstrainer.",
      "Schwellung beobachten: Ist das Knie am nächsten Tag dicker, war es zu viel."
    ],
    donts: [
      "Noch kein Laufen.",
      "Keine Sprünge.",
      "Kein Ballsport.",
      "Knie nicht nach innen knicken lassen (kein X-Bein)."
    ],
    exercises: [
      { name: "Kniebeuge", how: "Po nach hinten, Rücken gerade, Knie über den Füßen.", dose: "3 × 10–12" },
      { name: "Split Squat", how: "Großer Ausfallschritt, hinteres Knie Richtung Boden senken.", dose: "3 × 8 pro Seite" },
      { name: "Step-up", how: "Mit dem operierten Bein auf eine Stufe steigen, oben stabil stehen.", dose: "3 × 10" },
      { name: "Wackelstand", how: "Einbeinstand auf einem Kissen.", dose: "3 × 30 Sekunden" }
    ]
  },
  {
    n: 4,
    title: "Laufen & Springen",
    icon: "🏃",
    goal: "Zurück in den Laufschritt und weich landen lernen.",
    quote: "Level 4 heißt: Es geht wieder vorwärts – im Laufschritt.",
    teaser: "Dein Lauf-Comeback: Joggen und erste Sprünge.",
    dos: [
      "Laufen in Intervallen nach Plan (gehen und laufen im Wechsel).",
      "Weich und leise landen.",
      "Nach dem Training das Knie checken – geschwollen am nächsten Tag heißt: Pause.",
      "Krafttraining weiterführen."
    ],
    donts: [
      "Keine schnellen Richtungswechsel.",
      "Kein Ballsport und kein Spieltraining.",
      "Nicht jeden Tag laufen – Pausentage gehören dazu.",
      "Anfangs keine langen Bergab-Läufe."
    ],
    exercises: [
      { name: "Seilspringen locker", how: "Kleine, federnde Sprünge auf beiden Beinen.", dose: "3 × 30 Sekunden" },
      { name: "Sprung & Stopp", how: "Beidbeinig nach vorn springen, Landung 2 Sekunden halten.", dose: "3 × 5" },
      { name: "Einbeinige Kniebeuge", how: "Auf einem Bein langsam in die Knie, Knie zeigt nach vorn.", dose: "3 × 8" },
      { name: "Kniehebelauf", how: "Lauf-ABC: Knie abwechselnd hochziehen, kurze Bodenkontakte.", dose: "3 × 20 m" }
    ]
  },
  {
    n: 5,
    title: "Richtungswechsel & Technik",
    icon: "⚡",
    goal: "Schnell, wendig und sicher – Training für deine Sportart.",
    quote: "Jetzt wird's sportlich. Du trainierst wieder für dein Spiel.",
    teaser: "Haken schlagen, Technik schleifen, sportspezifisch werden.",
    dos: [
      "Richtungswechsel erst langsam, dann schneller.",
      "Sporttechnik ohne Gegner üben.",
      "Auch bei Müdigkeit sauber landen.",
      "Krafttraining 2× pro Woche beibehalten."
    ],
    donts: [
      "Kein Wettkampf und kein Spiel.",
      "Kein Kontakt und keine Zweikämpfe.",
      "Neue schwere Übungen nicht im müden Zustand ausprobieren."
    ],
    exercises: [
      { name: "Seitsprünge", how: "Seitlich über eine Linie hin und her springen.", dose: "3 × 20 Sekunden" },
      { name: "Side Shuffle", how: "Schnelle Seitschritte, Knie leicht gebeugt.", dose: "3 × 10 m" },
      { name: "Einbeinig landen", how: "Vom anderen Bein abspringen, auf dem operierten Bein landen und halten.", dose: "3 × 5" },
      { name: "Richtungswechsel", how: "Anlaufen, im 45°-Winkel abbremsen und abdrehen.", dose: "3 × 5 pro Seite" }
    ]
  },
  {
    n: 6,
    title: "Zurück ins Training",
    icon: "🏆",
    goal: "Schritt für Schritt zurück ins Team – und dranbleiben.",
    quote: "Final Level: Du bist zurück. Bleib dran, damit es so bleibt.",
    teaser: "Das letzte Level: zurück ins Training mit deinem Team.",
    dos: [
      "Schrittweise einsteigen, so wie wir es besprochen haben.",
      "Vor jedem Training ein Präventions-Aufwärmprogramm (z. B. FIFA 11+ im Fußball).",
      "Kraft- und Sprungtraining 1–2× pro Woche weitermachen.",
      "Bei Schwellung oder Wegknicken sofort melden."
    ],
    donts: [
      "Nicht direkt voll in den Wettkampf.",
      "Das Aufwärmen nicht weglassen.",
      "Das Kraftprogramm nicht abbrechen."
    ],
    exercises: [
      { name: "Aufwärmprogramm", how: "15 Minuten Lauf-, Kraft- und Sprungübungen vor jedem Training.", dose: "vor jedem Training" },
      { name: "Nordic Hamstrings", how: "Knien, Füße festhalten lassen, langsam nach vorn sinken.", dose: "3 × 5" },
      { name: "Hop & Hold", how: "Einbeinig weit springen und die Landung halten.", dose: "3 × 5 pro Seite" },
      { name: "Kniebeuge mit Gewicht", how: "Sauber und kontrolliert, Gewicht nach Plan.", dose: "3 × 8" }
    ]
  }
];

// Zusätzliche Hinweise je nach OP (aus den Angaben des Therapeuten), mit den Stufen, in denen sie gelten.
// Meniskus nach EU-US-Meniskus-Reha-Konsens 2024 (Pujol et al. 2025, Tabelle 1), Knorpel nach DGU 2020.
// Vorgaben des Operateurs gehen immer vor.
const repair = p => p.meniscus === "naht" || p.meniscus === "wurzel" || p.meniscus === "ersatz";
const tear = (p, t) => p.meniscus === "naht" && p.meniscus_tear === t;
window.MODIFIERS = [
  { when: p => tear(p, "stabil_vertikal"), stages: [1, 2],
    text: "Meniskusnaht: Du darfst voll belasten. Wie weit du das Knie beugen darfst, besprechen wir mit dir – oft ist das in den ersten 6 Wochen begrenzt." },
  { when: p => tear(p, "komplex_vertikal"), stages: [1, 2],
    text: "Meniskusnaht: Gehen mit Stützen und nur so viel Belastung, wie wir es vorgeben. Die Beugung ist am Anfang begrenzt." },
  { when: p => tear(p, "radiaer"), stages: [1, 2],
    text: "Meniskusnaht: In den ersten 4–6 Wochen das Bein nicht belasten und das Knie höchstens 90° beugen." },
  { when: p => tear(p, "horizontal"), stages: [1, 2],
    text: "Meniskusnaht: In den ersten 4 Wochen nur teilweise oder gar nicht belasten und das Knie höchstens 90° beugen." },
  { when: p => p.meniscus === "naht" && !p.meniscus_tear, stages: [1, 2],
    text: "Meniskusnaht: Belastung und Beugung genau so, wie wir es mit dir besprochen haben." },
  { when: p => p.meniscus === "wurzel", stages: [1, 2],
    text: "Meniskuswurzel: 6 Wochen das Bein nicht belasten. Das Knie in den ersten Wochen höchstens 90° beugen." },
  { when: p => p.meniscus === "ersatz", stages: [1, 2],
    text: "Meniskusersatz: 6 Wochen nicht belasten, Knie höchstens 90° beugen. Normales Gehen meist erst ab Woche 8." },
  { when: p => repair(p), stages: [1, 2, 3],
    text: "Meniskus: Bis Monat 4 keine tiefen Kniebeugen unter Last, keine Sprünge und keine Drehbewegungen auf dem Bein." },
  { when: p => repair(p), stages: [3],
    text: "Kniebeugen langsam tiefer: etwa bis 30° in Woche 4–8, bis 45° in Woche 8–12, bis 60–90° ab Woche 13 – immer nach unserer Freigabe." },
  { when: p => p.cartilage, stages: [1, 2, 3],
    text: "Knorpel-OP: Belastung nur so, wie wir es vorgeben. Übungen wie der Beinstrecker frühestens ab Woche 6 – bei großen Defekten erst ab Woche 12." },
  { when: p => p.graft === "ST" || p.graft === "STG", stages: [1, 2, 3],
    text: "Sehne aus dem Beinbeuger: Die Rückseite des Oberschenkels bis Woche 12 nur leicht trainieren." },
  { when: p => p.graft === "BTB", stages: [1, 2, 3],
    text: "Knien kann vorne am Knie noch unangenehm sein – ein Kniekissen hilft." },
  { when: p => p.mcl && p.mcl !== "nein", stages: [1, 2, 3, 4],
    text: "Innenband: Kein Druck nach innen (X-Bein) und keine seitlichen Belastungen ohne Freigabe." },
  { when: p => p.plc && p.plc !== "nein", stages: [1, 2, 3, 4],
    text: "Außenband: Kein Druck nach außen (O-Bein) und kein Drehen unter Last ohne Freigabe." }
];
