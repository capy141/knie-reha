// Inhalte der Patienten-App. Allgemeine Hinweise der Praxis, keine individuelle Therapieentscheidung.
// Texte hier anpassen; die Reihenfolge entspricht den 6 Reha-Stufen.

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
