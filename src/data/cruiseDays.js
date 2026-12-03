export const CRUISE_DAYS = [
  {
    id: 'dec10',
    tabLabel: 'Dec 10 · Rome',
    shortTabLabel: 'Dec 10',
    dateLabel: 'Thu, Dec 10, 2026',
    title: 'Civitavecchia (Rome), Italy · Embarkation',
    shortName: 'Civitavecchia',
    isPort: false,
    portHours: 'Departs 19:00',
    coords: [42.0938, 11.7969],
    pdfFile: 'Dec-10-Civitavecchia-Embarkation.pdf',
    mapImage: './images/maps/overview.png',
    summary: 'Embarkation day at Civitavecchia (Port of Rome). No city exploration time today—focus on smooth transit to the terminal, check-in, and the mandatory safety drill.',
    notes: [
      'From Rome Termini, regional trains to Civitavecchia take ~1h 10m (€5), followed by the Portlink shuttle bus (€6) to Largo della Pace and the free port shuttle to MSC Sinfonia.',
      'From Rome Fiumicino Airport (FCO), allow ~55–65 minutes by private transfer or shared shuttle.',
      'Keep your passport, printed MSC boarding pass, and a warm windproof layer in your carry-on for the chilly December sail-away.'
    ]
  },
  {
    id: 'dec11',
    tabLabel: 'Dec 11 · At Sea',
    shortTabLabel: 'Dec 11',
    dateLabel: 'Fri, Dec 11, 2026',
    title: 'At Sea · Balearic Sea Crossing',
    shortName: 'At Sea',
    isPort: false,
    portHours: 'Full Day at Sea',
    coords: [40.8, 5.5],
    pdfFile: 'Dec-11-At-Sea.pdf',
    mapImage: './images/maps/overview.png',
    summary: 'Relaxing full day sailing west across the Balearic Sea from Italy to Spain. No city exploration today.',
    notes: [
      'Download offline Google Maps for Valencia, Barcelona, Marseille, Genoa, and Livorno/Pisa/Florence while you have signal.',
      'Break €20 bills at guest services into €1 and €2 coins for European public restrooms and small café purchases.',
      'Lay out modest attire (shoulders and knees covered) for Sunday Catholic Mass and Sagrada Família in Barcelona (Dec 13).'
    ]
  },
  {
    id: 'dec12',
    tabLabel: 'Dec 12 · Valencia',
    shortTabLabel: 'Dec 12',
    dateLabel: 'Sat, Dec 12, 2026',
    title: 'Valencia, Spain',
    shortName: 'Valencia',
    isPort: true,
    dockTime: '08:00',
    departTime: '18:00',
    allAboard: '17:00',
    portHours: '08:00 – 18:00',
    terminalName: 'Port of Valencia Cruise Terminal',
    terminalAddress: 'Muelle de Poniente, s/n, 46024 Valencia, Spain',
    coords: [39.4455, -0.3208],
    pdfFile: 'Dec-12-Valencia.pdf',
    mapImage: './images/maps/dec12.png',
    portTransitNote: 'Free port shuttle to gate, then €15 taxi or €1.50 Bus 4/95',
    scorecard: { safety: 4.7, english: 3.9, transit: 4.1, price: '€€' },
    tips: [
      {
        title: 'Restrooms, Coins & Essentials',
        text: 'Inside {loc:39.4736,-0.3789,Mercado Central} there are clean, free restrooms—still carry pocket tissues. Contactless cards work on EMT city buses, but keep €15 in small bills for market snacks.'
      },
      {
        title: 'Smart Port-to-City Direction',
        text: 'Take the free port shuttle to the terminal gate, then a taxi (~€15) to {loc:39.4744,-0.3784,Old Town Valencia}. Save {loc:39.4549,-0.3504,City of Arts & Sciences} for the afternoon—it sits directly on your way back to the ship!'
      },
      {
        title: 'Solo Female Safety',
        text: 'Valencia is flat, sunny, and one of Spain’s safest cities for solo women. Just keep your crossbody bag zipped in the lively aisles of {loc:39.4736,-0.3789,Central Market}.'
      },
      {
        title: 'Authentic Paella & Horchata',
        text: 'Valencians eat paella at lunch (13:30–15:30), never dinner. Try chilled horchata with fartons near {loc:39.4756,-0.3752,Plaza de la Reina}.'
      },
      {
        title: 'December Weather',
        text: 'Mild (~15°C / 59°F) with sunset around 17:45. A light jacket and comfortable walking shoes are all you need.'
      }
    ],
    stops: [
      {
        id: 'val-market',
        name: 'Central Market (Mercado Central)',
        address: 'Plaça de la Ciutat de Bruges, s/n, Ciutat Vella, 46001 València, Spain',
        category: 'Food & Culture',
        lat: 39.4736, lng: -0.3789,
        durationMin: 90,
        priceEur: 12,
        bestTimeLabel: 'Best 09:00–12:00 (Closes 15:00)',
        preferredStartMin: 555,
        openWindow: [450, 900],
        dayOfWeekNote: 'Sat: Open 07:30–15:00 — Go in the morning!',
        overlapType: 'flexible',
        transitMode: 'taxi',
        soloRating: 4.8, englishRating: 3.9,
        summary: 'Iconic Art Nouveau food hall with fresh fruit, Iberian ham, and local horchata.',
        soloTip: 'Bright, bustling, and completely comfortable solo. Great place for a casual tapas breakfast/lunch.',
        wikiSearch: 'Mercat Central Valencia',
        localImg: './images/stops/val-market.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Mercado_Central_de_Valencia.jpg?width=800',
        links: [
          { label: 'Official Market Site', sourceType: 'Official', url: 'https://www.mercadocentralvalencia.es/' },
          { label: 'Rick Steves Valencia', sourceType: 'Guide', url: 'https://www.ricksteves.com/europe/spain' }
        ]
      },
      {
        id: 'val-lonja',
        name: 'Silk Exchange (La Lonja de la Seda)',
        address: 'Carrer de la Llotja, 2, Ciutat Vella, 46001 València, Spain',
        category: 'UNESCO Heritage',
        lat: 39.4744, lng: -0.3784,
        durationMin: 60,
        priceEur: 2,
        bestTimeLabel: 'Anytime 10:00–16:00',
        preferredStartMin: 660,
        openWindow: [600, 1140],
        dayOfWeekNote: 'Sat: Open 10:00–19:00',
        overlapType: 'flexible',
        transitMode: 'walk',
        soloRating: 4.9, englishRating: 4.2,
        summary: '15th-century Gothic UNESCO hall with soaring twisted stone columns & orange courtyard.',
        soloTip: 'Directly across the plaza from Central Market—1 minute walk, with an English audio guide.',
        wikiSearch: 'Lonja de la Seda Valencia',
        localImg: './images/stops/val-lonja.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Lonja_de_la_Seda,_Valencia.jpg?width=800',
        links: [
          { label: 'Visit Valencia Official', sourceType: 'Official', url: 'https://www.visitvalencia.com/en/what-to-do-valencia/valencian-culture/monuments-in-valencia/lonja-silk-exchange' }
        ]
      },
      {
        id: 'val-cathedral',
        name: 'Valencia Cathedral & Holy Chalice',
        address: 'Plaça de la Reina, s/n, Ciutat Vella, 46003 València, Spain',
        category: 'Faith & History',
        lat: 39.4756, lng: -0.3752,
        durationMin: 75,
        priceEur: 9,
        bestTimeLabel: 'Anytime 10:30–16:00',
        preferredStartMin: 735,
        openWindow: [630, 1050],
        dayOfWeekNote: 'Sat: Open 10:30–17:30',
        overlapType: 'flexible',
        transitMode: 'walk',
        soloRating: 4.9, englishRating: 4.3,
        summary: 'Home to the venerated Holy Chalice (Holy Grail) and El Miguelete bell tower.',
        soloTip: 'English audio guide included with entry; calm and welcoming for solo visitors.',
        wikiSearch: 'Valencia Cathedral',
        localImg: './images/stops/val-cathedral.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Catedral_de_Valencia,_Plaza_de_la_Reina.jpg?width=800',
        links: [
          { label: 'Official Cathedral Site', sourceType: 'Official', url: 'https://catedraldevalencia.es/en/' }
        ]
      },
      {
        id: 'val-arts',
        name: 'City of Arts & Sciences (Exterior & Oceanogràfic)',
        address: 'Av. del Professor López Piñero, 7, Quatre Carreres, 46013 València, Spain',
        category: 'Architecture',
        lat: 39.4549, lng: -0.3504,
        durationMin: 120,
        priceEur: 36,
        bestTimeLabel: 'Best 13:30–16:00 (On way back to ship)',
        preferredStartMin: 840,
        openWindow: [600, 1080],
        dayOfWeekNote: 'Sat: Open 10:00–18:00 (Exterior free; Oceanogràfic €36)',
        overlapType: 'flexible',
        transitMode: 'taxi',
        soloRating: 5.0, englishRating: 4.6,
        summary: 'Futuristic Calatrava architecture and Europe’s largest aquarium, 10 min from port.',
        soloTip: 'Wide open walkways, full English signage, and a quick €10 taxi straight back to MSC Sinfonia.',
        wikiSearch: 'Ciutat de les Arts i les Ciencies Valencia',
        localImg: './images/stops/val-arts.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ciudad_de_las_Artes_y_las_Ciencias_Valencia.jpg?width=800',
        links: [
          { label: 'Official CAC Site', sourceType: 'Official', url: 'https://www.cac.es/en/home.html' },
          { label: 'MSC Port Advice (Reddit)', sourceType: 'Reddit', url: 'https://www.reddit.com/r/MSCCruises/comments/1j0t3kx/msc_europa_cruise_port_distances_excursion_advice/' }
        ]
      },
      {
        id: 'val-viator',
        name: 'Guided Shore Excursion: Old Town, City of Arts & Rooftop Tapas',
        address: 'Plaça de la Mare de Déu, Ciutat Vella, 46001 València, Spain',
        category: 'Guided Shore Excursion',
        lat: 39.4740, lng: -0.3763,
        durationMin: 300,
        priceEur: 110,
        bestTimeLabel: 'Fixed 09:30–14:30 (5h Tour)',
        preferredStartMin: 570,
        openWindow: [570, 870],
        dayOfWeekNote: 'Sat: Fixed 09:30–14:30 w/ direct port pickup',
        overlapType: 'fixed',
        transitMode: 'shuttle',
        soloRating: 5.0, englishRating: 5.0,
        summary: 'All-in-one small-group shore excursion with rooftop wine & 10-course tapas tasting.',
        soloTip: 'Zero transit stress and a fun, social small-group atmosphere.',
        wikiSearch: 'Plaza de la Virgen Valencia',
        localImg: './images/stops/val-viator.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Plaza_de_la_Virgen,_Valencia.jpg?width=800',
        links: [
          { label: 'Book on Viator', sourceType: 'Viator', url: 'https://www.viator.com/tours/Valencia/Valencia-Shore-Excursion-City-of-the-Arts-and-Sciences-and-Central-Market-with-Rooftop-Wine-Tasting-and-Tapas/d811-37016P6?pid=P00320376&medium=mcp&mcid=42383&client=gemini' }
        ]
      }
    ]
  },
  {
    id: 'dec13',
    tabLabel: 'Dec 13 · Barcelona',
    shortTabLabel: 'Dec 13',
    dateLabel: 'Sun, Dec 13, 2026',
    title: 'Barcelona, Spain · Sunday Special',
    shortName: 'Barcelona',
    isPort: true,
    dockTime: '08:00',
    departTime: '18:00',
    allAboard: '17:00',
    portHours: '08:00 – 18:00',
    terminalName: 'Moll Adossat Cruise Terminal',
    terminalAddress: 'Moll Adossat, Sants-Montjuïc, 08039 Barcelona, Spain',
    coords: [41.3675, 2.1815],
    pdfFile: 'Dec-13-Barcelona.pdf',
    mapImage: './images/maps/dec13.png',
    portTransitNote: 'Blue Cruise Bus (€4.50 RT) or taxi (~€16–€20)',
    scorecard: { safety: 3.9, english: 4.5, transit: 4.6, price: '€€' },
    tips: [
      {
        title: 'Pickpocket Hotspots & Solo Safety',
        text: 'Barcelona is lively and safe, but pickpockets target {loc:41.3809,2.1734,La Rambla} and the Metro. Wear a zipped crossbody bag in front of you and never rest your phone on café tables.'
      },
      {
        title: 'Sunday Closures & Christmas Market',
        text: 'La Boqueria Market and major shops are CLOSED on Sundays—restaurants and attractions stay open! Don’t miss the festive Fira de Santa Llúcia Christmas Market outside {loc:41.3840,2.1762,Barcelona Cathedral}.'
      },
      {
        title: 'Port Transit to City',
        text: 'Take the Blue Cruise Bus (€4.50 RT) from Moll Adossat to {loc:41.3758,2.1778,Columbus Monument}, or grab an official black-and-yellow taxi directly to Sunday Mass to save time.'
      },
      {
        title: 'Modest Dress for Mass & Sagrada Família',
        text: 'Both {loc:41.3947,2.1674,Basílica de la Concepció} and {loc:41.4036,2.1744,Sagrada Família} require shoulders and knees covered. Carry pocket tissues for café restrooms.'
      },
      {
        title: 'Book Sagrada Família Weeks Ahead',
        text: 'Timed-entry tickets for {loc:41.4036,2.1744,Sagrada Família} sell out weeks in advance—book a 13:30–14:30 slot for glowing afternoon stained glass!'
      }
    ],
    stops: [
      {
        id: 'bcn-mass-eng',
        name: 'Sunday English Catholic Mass (Basílica de la Concepció)',
        address: 'Carrer d’Aragó, 299, Eixample, 08009 Barcelona, Spain',
        category: 'Sunday Mass',
        lat: 41.3947, lng: 2.1674,
        durationMin: 75,
        priceEur: 0,
        bestTimeLabel: 'FIXED 10:30–11:45 (English)',
        preferredStartMin: 630,
        openWindow: [630, 705],
        dayOfWeekNote: 'Sun: FIXED 10:30 AM English Catholic Mass in Eixample',
        overlapType: 'fixed',
        transitMode: 'taxi',
        soloRating: 5.0, englishRating: 5.0,
        summary: 'Dedicated Sunday English Catholic Mass in a stunning Gothic basilica with cloister.',
        soloTip: 'Central Eixample location (15 min walk from Sagrada Família). Calm, unhurried 08:45 disembarkation.',
        wikiSearch: 'Basilica de la Concepcio Barcelona',
        localImg: './images/stops/bcn-mass-eng.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Bas%C3%ADlica_de_la_Concepci%C3%B3,_Barcelona.jpg?width=800',
        links: [
          { label: 'English Mass Barcelona', sourceType: 'Official', url: 'https://www.englishmassbarcelona.com/' }
        ]
      },
      {
        id: 'bcn-tapas',
        name: 'Eixample Tapas & Coffee Lunch',
        address: 'Avinguda de Gaudí, 18, Eixample, 08025 Barcelona, Spain',
        category: 'Dining',
        lat: 41.3985, lng: 2.1710,
        durationMin: 60,
        priceEur: 22,
        bestTimeLabel: 'Flexible 12:00–13:30 (Between Mass & Basilica)',
        preferredStartMin: 725,
        openWindow: [660, 960],
        dayOfWeekNote: 'Sun: Open all day — Flexible/overlappable dining stop',
        overlapType: 'flexible',
        transitMode: 'walk',
        soloRating: 4.8, englishRating: 4.5,
        summary: 'Relaxed Catalan tapas and café con leche along Avenida Gaudí en route to Sagrada Família.',
        soloTip: 'Counter seating is super common and solo-friendly in Barcelona.',
        wikiSearch: 'Avinguda Gaudi Barcelona',
        localImg: './images/stops/bcn-tapas.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Avinguda_Gaud%C3%AD,_Barcelona.jpg?width=800',
        links: [
          { label: 'Barcelona Dining Guide', sourceType: 'Guide', url: 'https://www.ricksteves.com/europe/spain/barcelona' }
        ]
      },
      {
        id: 'bcn-sf-tour',
        name: 'Sagrada Família Guided Skip-the-Line English Tour',
        address: 'Carrer de Mallorca, 401, Eixample, 08013 Barcelona, Spain',
        category: 'Must-See',
        lat: 41.4036, lng: 2.1744,
        durationMin: 90,
        priceEur: 49,
        bestTimeLabel: 'FIXED Timed Entry 13:30–15:00 (Golden Light)',
        preferredStartMin: 810,
        openWindow: [630, 1080],
        dayOfWeekNote: 'Sun: Tourist entry opens 10:30; 13:30–15:00 has best light',
        overlapType: 'fixed',
        transitMode: 'walk',
        soloRating: 5.0, englishRating: 5.0,
        summary: 'Gaudí’s breathtaking basilica bathed in warm December afternoon stained-glass light.',
        soloTip: 'Includes radio headsets and skip-the-line entry. Book well in advance!',
        wikiSearch: 'Sagrada Familia Barcelona',
        localImg: './images/stops/bcn-sf-tour.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Sagrada_Familia_01.jpg?width=800',
        links: [
          { label: 'Official Sagrada Família', sourceType: 'Official', url: 'https://sagradafamilia.org/en/' },
          { label: 'Book on Viator', sourceType: 'Viator', url: 'https://www.viator.com/tours/Barcelona/Sagrada-Familia-Guided-express-english-tour/d562-190179P1?pid=P00320376&medium=mcp&mcid=42383&client=gemini' }
        ]
      },
      {
        id: 'bcn-gothic',
        name: 'Gothic Quarter, Cathedral & Christmas Market',
        address: 'Pla de la Seu, s/n, Ciutat Vella, 08002 Barcelona, Spain',
        category: 'Walk & Culture',
        lat: 41.3840, lng: 2.1762,
        durationMin: 90,
        priceEur: 0,
        bestTimeLabel: 'Flexible 15:00–16:30 (Near Cruise Bus)',
        preferredStartMin: 915,
        openWindow: [540, 1080],
        dayOfWeekNote: 'Sun: Christmas Market open all day; Cathedral tourist 14:00–17:00',
        overlapType: 'flexible',
        transitMode: 'metro',
        soloRating: 4.4, englishRating: 4.6,
        summary: 'Medieval lanes, Fira de Santa Llúcia Christmas stalls, and Gothic Cathedral.',
        soloTip: 'Easy 10-minute walk down to Columbus Monument to catch the Blue Cruise Bus back.',
        wikiSearch: 'Gothic Quarter Barcelona',
        localImg: './images/stops/bcn-gothic.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Pont_del_Bisbe,_Barcelona.jpg?width=800',
        links: [
          { label: 'Barcelona Cathedral Official', sourceType: 'Official', url: 'https://catedralbcn.org/en/' }
        ]
      },
      {
        id: 'bcn-parkguell',
        name: 'Park Güell Timed Entry',
        address: 'Carrer d’Olot, s/n, Gràcia, 08024 Barcelona, Spain',
        category: 'Architecture',
        lat: 41.4145, lng: 2.1527,
        durationMin: 90,
        priceEur: 18,
        bestTimeLabel: 'FIXED Timed Entry 10:30–12:00',
        preferredStartMin: 630,
        openWindow: [570, 1050],
        dayOfWeekNote: 'Sun: Timed entry required — Note: 10:30 conflicts with 10:30 Mass',
        overlapType: 'fixed',
        transitMode: 'taxi',
        soloRating: 4.9, englishRating: 4.7,
        summary: 'Gaudí’s whimsical mosaic hillside park overlooking the Barcelona skyline.',
        soloTip: 'Take a taxi up the hill to save your legs; walk downhill afterward.',
        wikiSearch: 'Park Guell Barcelona',
        localImg: './images/stops/bcn-parkguell.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Park_G%C3%BCell,_Barcelona.jpg?width=800',
        links: [
          { label: 'Official Park Güell Tickets', sourceType: 'Official', url: 'https://parkguell.barcelona/en' }
        ]
      }
    ]
  },
  {
    id: 'dec14',
    tabLabel: 'Dec 14 · Marseille',
    shortTabLabel: 'Dec 14',
    dateLabel: 'Mon, Dec 14, 2026',
    title: 'Marseille, France',
    shortName: 'Marseille',
    isPort: true,
    dockTime: '09:00',
    departTime: '18:00',
    allAboard: '17:00',
    portHours: '09:00 – 18:00',
    terminalName: 'MPCT Mole Leon Gourret',
    terminalAddress: 'Môle Léon Gourret, Porte 4, 13015 Marseille, France',
    coords: [43.3545, 5.3358],
    pdfFile: 'Dec-14-Marseille.pdf',
    mapImage: './images/maps/dec14.png',
    portTransitNote: 'MSC shuttle (~€16 RT), taxi (~€25), or free Port Shuttle',
    scorecard: { safety: 3.6, english: 3.6, transit: 3.4, price: '€€' },
    tips: [
      {
        title: 'Industrial Port Shuttle Rules',
        text: 'The cruise pier is 8 km from downtown. Take the MSC shuttle (~€16 RT) or a taxi (~€25) straight to {loc:43.2951,5.3744,Vieux-Port}, or walk 15 min along the green line to the free Port Shuttle to Joliette (runs Mon).'
      },
      {
        title: 'Solo Female Awareness',
        text: 'Stick to {loc:43.2951,5.3744,Vieux-Port}, {loc:43.2994,5.3694,Le Panier}, {loc:43.2967,5.3611,MuCEM}, and {loc:43.2840,5.3712,Notre-Dame de la Garde}. Avoid wandering around Gare Saint-Charles alone.'
      },
      {
        title: 'Say "Bonjour!" First',
        text: 'Always greet shopkeepers and servers with "Bonjour!" before switching to English—it makes every interaction warmer.'
      },
      {
        title: 'Monday Open Alert',
        text: 'Good news: {loc:43.2967,5.3611,MuCEM} is OPEN on Mondays (it closes Tuesdays), making Monday a great museum day!'
      },
      {
        title: 'Mistral Wind & Restrooms',
        text: 'Pack a windproof coat and scarf for the hilltop at {loc:43.2840,5.3712,Notre-Dame de la Garde}. Carry €0.50–€1 coins for public restrooms.'
      }
    ],
    stops: [
      {
        id: 'mrs-basilica',
        name: 'Notre-Dame de la Garde Basilica',
        address: 'Rue Fort du Sanctuaire, 13006 Marseille, France',
        category: 'Faith & Views',
        lat: 43.2840, lng: 5.3712,
        durationMin: 90,
        priceEur: 10,
        bestTimeLabel: 'Best 10:00–12:00 (Petit Train €10 RT)',
        preferredStartMin: 615,
        openWindow: [420, 1080],
        dayOfWeekNote: 'Mon: Open 07:00–18:00 (Cafeteria closed Mon)',
        overlapType: 'flexible',
        transitMode: 'bus',
        soloRating: 4.8, englishRating: 4.0,
        summary: 'Golden hilltop Catholic basilica with 360° views over Marseille and the sea.',
        soloTip: 'Take the cheerful Petit Train (€10 RT) or Bus 60 (€2) from Vieux-Port right to the top.',
        wikiSearch: 'Notre-Dame de la Garde Marseille',
        localImg: './images/stops/mrs-basilica.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Basilique_Notre-Dame-de-la-Garde_Marseille.jpg?width=800',
        links: [
          { label: 'Official Basilica Site', sourceType: 'Official', url: 'https://www.notredamedelagarde.com/' }
        ]
      },
      {
        id: 'mrs-vieuxport',
        name: 'Vieux-Port Bouillabaisse & Soap Stroll',
        address: 'Quai des Belges, 13001 Marseille, France',
        category: 'Harbor & Dining',
        lat: 43.2951, lng: 5.3744,
        durationMin: 75,
        priceEur: 28,
        bestTimeLabel: 'Flexible 12:00–14:00 (Lunch)',
        preferredStartMin: 735,
        openWindow: [480, 1080],
        dayOfWeekNote: 'Mon: Open all day — Flexible dining & shopping',
        overlapType: 'flexible',
        transitMode: 'walk',
        soloRating: 4.3, englishRating: 4.0,
        summary: 'Historic Old Port promenade, café terraces, and authentic Savon de Marseille.',
        soloTip: 'Busy, open waterfront hub where port shuttles drop off.',
        wikiSearch: 'Vieux-Port de Marseille',
        localImg: './images/stops/mrs-vieuxport.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Vieux-Port_de_Marseille.jpg?width=800',
        links: [
          { label: 'Marseille Tourism', sourceType: 'Official', url: 'https://www.marseille-tourisme.com/en/' }
        ]
      },
      {
        id: 'mrs-mucem',
        name: 'MuCEM & Fort Saint-Jean',
        address: '1 Esp. J4, 13002 Marseille, France',
        category: 'Museum & Waterfront',
        lat: 43.2967, lng: 5.3611,
        durationMin: 105,
        priceEur: 11,
        bestTimeLabel: 'Best 13:45–15:30 (Open Mondays!)',
        preferredStartMin: 825,
        openWindow: [600, 1080],
        dayOfWeekNote: 'Mon: OPEN 10:00–18:00 (Closed Tuesdays)',
        overlapType: 'flexible',
        transitMode: 'walk',
        soloRating: 4.9, englishRating: 4.2,
        summary: 'Dramatic seaside museum and 17th-century fortress linked by a skywalk.',
        soloTip: 'Warm indoor highlight if the December Mistral wind is blowing.',
        wikiSearch: 'MuCEM Marseille',
        localImg: './images/stops/mrs-mucem.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/MuCEM_Marseille.jpg?width=800',
        links: [
          { label: 'Official MuCEM Site', sourceType: 'Official', url: 'https://www.mucem.org/en' }
        ]
      },
      {
        id: 'mrs-panier',
        name: 'Guided Walking Tour of Le Panier & Old Town',
        address: 'Place de Lenche, 13002 Marseille, France',
        category: 'Guided Walk',
        lat: 43.2994, lng: 5.3694,
        durationMin: 120,
        priceEur: 39,
        bestTimeLabel: 'FIXED 10:00–12:00 (2h English Guide)',
        preferredStartMin: 600,
        openWindow: [600, 960],
        dayOfWeekNote: 'Mon: Fixed 10:00 AM departure from Vieux-Port',
        overlapType: 'fixed',
        transitMode: 'walk',
        soloRating: 4.9, englishRating: 5.0,
        summary: 'Solo-friendly English walking tour through Marseille’s oldest colorful district.',
        soloTip: 'Best way to explore Le Panier’s winding lanes comfortably with a group.',
        wikiSearch: 'Le Panier Marseille',
        localImg: './images/stops/mrs-panier.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Le_Panier,_Marseille.jpg?width=800',
        links: [
          { label: 'Book on Viator', sourceType: 'Viator', url: 'https://www.viator.com/tours/Marseille/Guided-Walking-Tour-in-Marseille/d485-325421P27?pid=P00320376&medium=mcp&mcid=42383&client=gemini' }
        ]
      },
      {
        id: 'mrs-shorex',
        name: 'Marseille Shore Excursion City Sightseeing Tour',
        address: 'Môle Léon Gourret, Porte 4, 13015 Marseille, France',
        category: 'Guided Shore Excursion',
        lat: 43.2951, lng: 5.3744,
        durationMin: 240,
        priceEur: 80,
        bestTimeLabel: 'FIXED 10:00–14:00 (Port Pickup)',
        preferredStartMin: 600,
        openWindow: [600, 840],
        dayOfWeekNote: 'Mon: Fixed 4h small-group tour w/ cruise terminal pickup',
        overlapType: 'fixed',
        transitMode: 'shuttle',
        soloRating: 5.0, englishRating: 4.7,
        summary: 'Zero-hassle sightseeing tour with direct cruise terminal pickup and drop-off.',
        soloTip: 'Skips the industrial port transit completely.',
        wikiSearch: 'Palais Longchamp Marseille',
        localImg: './images/stops/mrs-shorex.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Palais_Longchamp_Marseille.jpg?width=800',
        links: [
          { label: 'Book on Viator', sourceType: 'Viator', url: 'https://www.viator.com/tours/Marseille/Marseille-Shore-Excursion-City-Sightseeing-Small-Group-Tour-of-Marseille/d485-31494P16?pid=P00320376&medium=mcp&mcid=42383&client=gemini' }
        ]
      }
    ]
  },
  {
    id: 'dec15',
    tabLabel: 'Dec 15 · Genoa',
    shortTabLabel: 'Dec 15',
    dateLabel: 'Tue, Dec 15, 2026',
    title: 'Genoa, Italy',
    shortName: 'Genoa',
    isPort: true,
    dockTime: '08:00',
    departTime: '18:00',
    allAboard: '17:00',
    portHours: '08:00 – 18:00',
    terminalName: 'Stazione Marittima (Walkable!)',
    terminalAddress: 'Ponte dei Mille, 16126 Genova GE, Italy',
    coords: [44.4150, 8.9189],
    pdfFile: 'Dec-15-Genoa.pdf',
    mapImage: './images/maps/dec15.png',
    portTransitNote: 'Walk straight off the ship—no shuttle needed!',
    scorecard: { safety: 4.2, english: 3.7, transit: 4.9, price: '€' },
    tips: [
      {
        title: 'Walk Straight Off the Ship',
        text: 'Stazione Marittima is right in town! Walk 12 minutes along the flat waterfront to {loc:44.4105,8.9265,Porto Antico & Aquarium}—no shuttle or taxi needed.'
      },
      {
        title: 'Navigating Medieval Alleys (Caruggi)',
        text: 'GPS can bounce in narrow alleys. Stick to bright, main arteries like {loc:44.4112,8.9324,Via Garibaldi} and {loc:44.4071,8.9340,Piazza De Ferrari}, or join a guided food walk.'
      },
      {
        title: 'Restrooms & €1 Coins',
        text: 'Carry €1 coins and pocket tissues—Italian public restrooms often charge €1 and sometimes lack paper.'
      },
      {
        title: 'Focaccia & Coffee Like a Local',
        text: 'Drink espresso standing at the bar ("al banco") for ~€1.20 and try warm Genovese focaccia near {loc:44.4075,8.9315,San Lorenzo Cathedral}.'
      },
      {
        title: 'Tuesday Museums Open!',
        text: 'Because {loc:44.4112,8.9324,Via Garibaldi Palaces} close on Mondays, your Tuesday visit is perfectly timed.'
      }
    ],
    stops: [
      {
        id: 'goa-garibaldi',
        name: 'Via Garibaldi (Palazzi dei Rolli UNESCO)',
        address: 'Via Garibaldi, 9, 16124 Genova GE, Italy',
        category: 'UNESCO Heritage',
        lat: 44.4112, lng: 8.9324,
        durationMin: 90,
        priceEur: 9,
        bestTimeLabel: 'Best 09:00–10:30 (Open Tue!)',
        preferredStartMin: 555,
        openWindow: [540, 1110],
        dayOfWeekNote: 'Tue: OPEN 09:00–18:30 (Closed Mondays)',
        overlapType: 'flexible',
        transitMode: 'walk',
        soloRating: 4.9, englishRating: 4.2,
        summary: 'Grand Renaissance boulevard of gilded UNESCO palaces and art museums.',
        soloTip: 'Wide, stately pedestrian street with clear English signage.',
        wikiSearch: 'Via Garibaldi Genoa',
        localImg: './images/stops/goa-garibaldi.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Via_Garibaldi_Genova.jpg?width=800',
        links: [
          { label: 'Visit Genoa Official', sourceType: 'Official', url: 'https://www.visitgenoa.it/en' }
        ]
      },
      {
        id: 'goa-food',
        name: 'Genoa Food, Pesto & Historic Alleys Guided Tour',
        address: 'Piazza De Ferrari, 16121 Genova GE, Italy',
        category: 'Food & Guided Walk',
        lat: 44.4071, lng: 8.9339,
        durationMin: 120,
        priceEur: 59,
        bestTimeLabel: 'FIXED 11:00–13:00 (2h Guided)',
        preferredStartMin: 660,
        openWindow: [660, 780],
        dayOfWeekNote: 'Tue: Fixed 11:00–13:00 English food & history walk',
        overlapType: 'fixed',
        transitMode: 'walk',
        soloRating: 5.0, englishRating: 5.0,
        summary: 'Taste warm focaccia, authentic pesto Genovese, and farinata with a local guide.',
        soloTip: 'The safest, most social way to explore Genoa’s historic alleys solo.',
        wikiSearch: 'Piazza De Ferrari Genoa',
        localImg: './images/stops/goa-food.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Piazza_De_Ferrari_Genova.jpg?width=800',
        links: [
          { label: 'Book on Viator', sourceType: 'Viator', url: 'https://www.viator.com/tours/Genoa/Genoa-Food-and-Wine-Tasting-also-Vegetarian-and-Vegan/d805-5516192P1?pid=P00320376&medium=mcp&mcid=42383&client=gemini' }
        ]
      },
      {
        id: 'goa-aquarium',
        name: 'Acquario di Genova & Porto Antico',
        address: 'Ponte Spinola, 16128 Genova GE, Italy',
        category: 'Waterfront & Indoor',
        lat: 44.4105, lng: 8.9265,
        durationMin: 120,
        priceEur: 26,
        bestTimeLabel: 'Flexible 13:30–16:00 (12m walk to ship)',
        preferredStartMin: 810,
        openWindow: [600, 1200],
        dayOfWeekNote: 'Tue: Open 10:00–20:00 — Great warm afternoon stop',
        overlapType: 'flexible',
        transitMode: 'walk',
        soloRating: 5.0, englishRating: 4.5,
        summary: 'Europe’s largest aquarium just a 12-minute flat waterfront walk from the ship.',
        soloTip: 'Full English exhibits and an effortless stroll back to MSC Sinfonia.',
        wikiSearch: 'Acquario di Genova',
        localImg: './images/stops/goa-aquarium.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Acquario_di_Genova.jpg?width=800',
        links: [
          { label: 'Official Aquarium Site', sourceType: 'Official', url: 'https://www.acquariodigenova.it/en/' }
        ]
      },
      {
        id: 'goa-cathedral',
        name: 'San Lorenzo Cathedral & Focaccia Bakery',
        address: 'Piazza San Lorenzo, 16123 Genova GE, Italy',
        category: 'Faith & Dining',
        lat: 44.4075, lng: 8.9315,
        durationMin: 60,
        priceEur: 5,
        bestTimeLabel: 'Best 09:30–11:45 (Closed 12:00–15:00)',
        preferredStartMin: 600,
        openWindow: [480, 720],
        dayOfWeekNote: 'Tue: Cathedral closes midday 12:00–15:00!',
        overlapType: 'flexible',
        transitMode: 'walk',
        soloRating: 4.7, englishRating: 4.0,
        summary: 'Black-and-white striped Ligurian Gothic cathedral and nearby focaccia bakeries.',
        soloTip: 'Central, lively, and easy to pair with Piazza De Ferrari.',
        wikiSearch: 'Genoa Cathedral San Lorenzo',
        localImg: './images/stops/goa-cathedral.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Cattedrale_di_San_Lorenzo_Genova.jpg?width=800',
        links: [
          { label: 'Visit Genoa Info', sourceType: 'Official', url: 'https://www.visitgenoa.it/en' }
        ]
      }
    ]
  },
  {
    id: 'dec16',
    tabLabel: 'Dec 16 · Livorno',
    shortTabLabel: 'Dec 16',
    dateLabel: 'Wed, Dec 16, 2026',
    title: 'Livorno (Florence & Pisa), Italy',
    shortName: 'Livorno',
    isPort: true,
    dockTime: '07:00',
    departTime: '19:00',
    allAboard: '18:00',
    portHours: '07:00 – 19:00',
    terminalName: 'Piazza del Municipio (Port Shuttle Drop-Off)',
    terminalAddress: 'Piazza del Municipio, 57123 Livorno LI, Italy',
    coords: [43.5515, 10.3082],
    pdfFile: 'Dec-16-Livorno-Florence-Pisa.pdf',
    mapImage: './images/maps/dec16.png',
    portTransitNote: 'Direct bus tour recommended (DIY needs shuttle + bus + train)',
    scorecard: { safety: 4.5, english: 4.1, transit: 3.2, price: '€€' },
    tips: [
      {
        title: 'Crucial Shuttle-to-Train Gap',
        text: 'The port shuttle drops you at {loc:43.5515,10.3082,Piazza del Municipio}, NOT {loc:43.5542,10.3358,Livorno Centrale Station} (2.5 km away). Take Bus 1+ or a €10 taxi to reach the train.'
      },
      {
        title: 'Validate Trenitalia Paper Tickets!',
        text: 'If taking the DIY train to {loc:43.7230,10.3966,Pisa}, ALWAYS stamp paper tickets in the green/yellow validation machine before boarding (or buy digital tickets in the Trenitalia app) to avoid a €50+ fine.'
      },
      {
        title: 'Florence + Pisa in One Day?',
        text: '{loc:43.7731,11.2560,Florence} is ~1h 30m each way. Do NOT DIY both Florence and Pisa by train—book a direct shore-excursion bus from Piazza del Municipio so you make All-Aboard safely.'
      },
      {
        title: 'Florence Christmas Market & Gelato',
        text: 'In December, enjoy the festive Christmas Market at Piazza Santa Croce near {loc:43.7680,11.2531,Ponte Vecchio}. Look for artisanal gelato stored in covered metal tins.'
      },
      {
        title: 'Restrooms & December Layers',
        text: 'Carry €1 coins and pocket tissues for station restrooms. Tuscan winter is crisp (~7–12°C / 45–54°F)—pack gloves and warm layers.'
      }
    ],
    stops: [
      {
        id: 'liv-viator-florence',
        name: 'Full-Day Shore Excursion: Florence & Pisa (w/ Tasting)',
        address: 'Piazza del Duomo, 50122 Firenze FI, Italy',
        category: 'Full-Day Shore Excursion',
        lat: 43.7731, lng: 11.2560,
        durationMin: 480,
        priceEur: 43,
        bestTimeLabel: 'FIXED 08:30–16:30 (8h Bus Tour)',
        preferredStartMin: 510,
        openWindow: [510, 990],
        dayOfWeekNote: 'Wed: Fixed 08:30–16:30 coach from Piazza del Municipio',
        overlapType: 'fixed',
        transitMode: 'bus',
        soloRating: 5.0, englishRating: 4.9,
        summary: 'Unbeatable value coach excursion covering Florence’s Duomo, Ponte Vecchio & Pisa.',
        soloTip: 'The #1 easiest, safest way for a solo traveler to see both cities with zero train stress.',
        wikiSearch: 'Cathedral of Santa Maria del Fiore Florence',
        localImg: './images/stops/liv-viator-florence.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Florence_Duomo_from_Michelangelo_hill.jpg?width=800',
        links: [
          { label: 'Book on Viator', sourceType: 'Viator', url: 'https://www.viator.com/tours/Livorno/FULL-DAY-GUIDED-SHORE-EXCURSION-TO-FLORENCE-AND-PISA-FROM-LIVORNO-WITH-TASTING/d22138-6367P53?pid=P00320376&medium=mcp&mcid=42383&client=gemini' },
          { label: 'TuscanyBus Direct', sourceType: 'Official', url: 'https://www.tuscanybus.com/' },
          { label: 'Livorno Transit (Reddit)', sourceType: 'Reddit', url: 'https://www.reddit.com/r/Cruise/comments/1n0y47a/transportation_from_livorno_cruise_port_to/' }
        ]
      },
      {
        id: 'liv-pisa-diy',
        name: 'DIY Train to Pisa (Leaning Tower & Field of Miracles)',
        address: 'Piazza del Duomo, 56126 Pisa PI, Italy',
        category: 'DIY Half-Day',
        lat: 43.7230, lng: 10.3966,
        durationMin: 210,
        priceEur: 26,
        bestTimeLabel: 'Flexible 09:00–13:00 (15m train)',
        preferredStartMin: 540,
        openWindow: [540, 1080],
        dayOfWeekNote: 'Wed: Regional trains every 20 min; Tower open 09:00–18:00',
        overlapType: 'flexible',
        transitMode: 'train',
        soloRating: 4.6, englishRating: 4.5,
        summary: 'Relaxed DIY half-day—just a 15-minute regional train from Livorno Centrale to Pisa.',
        soloTip: 'Plenty of time buffer; ignore bracelet sellers around the Leaning Tower.',
        wikiSearch: 'Leaning Tower of Pisa',
        localImg: './images/stops/liv-pisa-diy.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Leaning_Tower_of_Pisa.jpg?width=800',
        links: [
          { label: 'Official Pisa Tickets', sourceType: 'Official', url: 'https://www.opapisa.it/en/' },
          { label: 'Trenitalia Schedules', sourceType: 'Official', url: 'https://www.trenitalia.com/en.html' },
          { label: 'Pisa/Florence Guide (Reddit)', sourceType: 'Reddit', url: 'https://www.reddit.com/r/NCL/comments/1jccsn0/livorno_pisaflorence_port_of_call/' }
        ]
      },
      {
        id: 'liv-terrazza',
        name: 'Terrazza Mascagni & Livorno Waterfront Walk',
        address: 'Viale Italia, 57126 Livorno LI, Italy',
        category: 'Local Walk',
        lat: 43.5335, lng: 10.3016,
        durationMin: 90,
        priceEur: 0,
        bestTimeLabel: 'Flexible 14:00–16:00 (After Pisa)',
        preferredStartMin: 840,
        openWindow: [480, 1080],
        dayOfWeekNote: 'Wed: Open 24/7 — Iconic black-and-white checkered seaside terrace',
        overlapType: 'flexible',
        transitMode: 'walk',
        soloRating: 4.7, englishRating: 3.6,
        summary: 'Stunning checkered marble promenade overlooking the Ligurian Sea in Livorno.',
        soloTip: 'Peaceful, scenic afternoon stroll to pair with a morning train to Pisa.',
        wikiSearch: 'Terrazza Mascagni Livorno',
        localImg: './images/stops/liv-terrazza.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Terrazza_Mascagni_Livorno.jpg?width=800',
        links: [
          { label: 'Visit Livorno Official', sourceType: 'Official', url: 'https://www.visitlivorno.it/en/' }
        ]
      },
      {
        id: 'liv-pontevecchio',
        name: 'Florence Ponte Vecchio & Santa Croce (DIY Train)',
        address: 'Ponte Vecchio, 50125 Firenze FI, Italy',
        category: 'DIY Full-Day',
        lat: 43.7680, lng: 11.2531,
        durationMin: 240,
        priceEur: 22,
        bestTimeLabel: 'Flexible 10:30–14:30 (1h 20m train each way)',
        preferredStartMin: 630,
        openWindow: [540, 1020],
        dayOfWeekNote: 'Wed: Allow 1h 30m each way by train; return by 15:30 train!',
        overlapType: 'flexible',
        transitMode: 'train',
        soloRating: 4.8, englishRating: 4.7,
        summary: 'Iconic medieval stone bridge, artisan shops, and Santa Croce Christmas Market.',
        soloTip: 'Only choose DIY Florence if you skip Pisa; catch a return train no later than 15:30.',
        wikiSearch: 'Ponte Vecchio Florence',
        localImg: './images/stops/liv-pontevecchio.jpg',
        fallbackImg: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ponte_Vecchio_from_Ponte_alle_Grazie.jpg?width=800',
        links: [
          { label: 'Trenitalia Official', sourceType: 'Official', url: 'https://www.trenitalia.com/en.html' }
        ]
      }
    ]
  },
  {
    id: 'dec17',
    tabLabel: 'Dec 17 · Disembark',
    shortTabLabel: 'Dec 17',
    dateLabel: 'Thu, Dec 17, 2026',
    title: 'Civitavecchia (Rome), Italy · Disembarkation',
    shortName: 'Civitavecchia',
    isPort: false,
    portHours: 'Arrives 08:00',
    coords: [42.0938, 11.7969],
    pdfFile: 'Dec-17-Civitavecchia-Disembarkation.pdf',
    mapImage: './images/maps/overview.png',
    summary: 'Final disembarkation morning at Civitavecchia. No city exploration time scheduled.',
    notes: [
      'Place tagged luggage outside your cabin door on Dec 16 evening, or use Self-Assist walk-off if you have an early train or flight.',
      'For Rome Fiumicino (FCO) flights, book departures after 13:00 to allow comfortable port-to-airport transfer time.'
    ]
  }
];
