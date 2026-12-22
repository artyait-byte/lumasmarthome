"""New-home communities east of I-75: one area hub, one lighting page, two articles.

Who this is for: owners who just closed on (or are building) a new home in
Hawkstone, Skye Ranch, Grand Park, Windward, SkySail or the newer Lakewood
Ranch villages. Their first questions are tray-ceiling and kitchen lighting,
Lutron with Apple Home, permanent roofline lighting and the HOA's ARC.

Facts used here, and where they come from:
  - Community names and locations: builder and listing pages (M/I Homes,
    Taylor Morrison, Neal Communities, NewHomeSource), checked 2026-12-16.
  - How we light a tray ceiling, drivers in closets, patching, step lights
    only after an electrician's inspection: our own agreements for new homes
    in Hawkstone (2026-11/12).
  - Lutron Caseta and RadioRA 3 with Apple Home: Lutron support articles.
  - ARC submissions with product sheets and a certificate of insurance: what
    we sent for a Hawkstone permanent-lighting job (2026-11).
No prices here: the budget estimator and line-item proposals carry them.
"""

AREA_ID = "east-of-i-75"

AREA = {
    "id": AREA_ID,
    "name": "East of I-75",
    "county": "Sarasota & Manatee Counties",
    # a region of new communities, not a city: kept out of schema areaServed
    "region": True,
    "map_query": "Skye Ranch, Sarasota, Florida",
    # no geotagged photo of this area yet: the hero reuses the Lakewood Ranch
    # place photo and the house photo is the Lakewood Ranch one for now.
    # To do (owner, 2026-12-16): a labelled visualization of permanent
    # roofline or lighting control on a new home here. No holiday-light
    # photos on this site: that is the other brand.
    "place": "lakewood-ranch",
    # hero: a new two-story home east of I-75 at dusk (labelled visualization)
    "hero": "/assets/photos/new-homes/permanent-front-warm.jpg",
    "hero_alt": "Visualization: a new two-story Sarasota home at dusk with warm white permanent lighting under the eaves",
    "home_photo": "/assets/photos/new-homes/permanent-front-warm.jpg",
    "home_alt": "Visualization: a new two-story home east of I-75 at dusk with permanent roofline lighting",
    "tagline": "Hawkstone, Skye Ranch, Grand Park and the Fruitville Road corridor.",
    "h1": "Smart home and lighting for new homes east of I-75",
    "title": "New Home Smart Lighting East of I-75, Sarasota | LUMA",
    "description": "Lighting and smart home for new homes east of I-75: Hawkstone, Skye Ranch, Grand Park, Windward and SkySail. Tray-ceiling coves, roofline, Lutron.",
    "lede": "East of I-75 is where Sarasota is being built right now: Hawkstone off State Road 72, Skye Ranch and Grand Park next to it, Windward and SkySail along Fruitville Road. The houses are new, the builder packages are basic, and most owners decide what the house should do in the first months after closing.",
    "paragraphs": [
        "We work in these communities as one trade: LED lighting in tray ceilings, kitchens and stairs, Lutron control that also shows up in Apple Home, permanent roofline lighting, Wi-Fi that reaches the bonus room, cameras and shades. Line-voltage work goes to a licensed electrician, and the low-voltage work is carried out with our Florida-licensed low-voltage partner.",
        "If the house already has its ceilings, start with [LED cove and tray-ceiling lighting](sa-east-of-i-75-lighting). If it is still being framed, read [what to wire before drywall](journal-prewire-lwr) first.",
    ],
    "neighborhoods": [
        "Hawkstone (M/I Homes, off State Road 72)",
        "Skye Ranch: Cassia, Esplanade and The Towns",
        "Grand Park",
        "Windward and SkySail on the Fruitville Road corridor",
    ],
    "image": "/assets/photos/new-homes/permanent-front-warm.jpg",
    "services": [],
    # Packages for $600-800k new homes. Prices approved by the owner on
    # 2026-12-17 (see _Company/Pakety-East-of-I-75-DRAFT-2026-12-17.md).
    # Fence and landscape stay without a price until he approves one.
    "packages_h2": "Packages for new homes east of I-75",
    "packages_lede": "Most owners here start with one of these. Each is fitted to your house on a free walkthrough, and you get a line-item price before any work starts.",
    "packages": [
        {"id": "tray-kitchen", "group": "inside", "photo": "/assets/video/kitchen-zones-poster.jpg", "video": "/assets/video/kitchen-zones", "photo_alt": "Visualization: kitchen and tray-ceiling LED zones switching on one by one, then dimming to an evening scene", "tag": "Most asked for", "name": "LED cove and kitchen glow",
         "fit": "Start with one zone: a tray ceiling, the kitchen counters or the stairs. Add zones later.",
         "price": "from $3,499", "price_note": "per zone, installed",
         "items": ["One zone: a tray-ceiling cove, kitchen under-cabinet or stair lighting", "Warm, dot-free LED in an aluminum channel or cove molding", "Driver in a closet, cable through the attic, openings patched", "Dimmable; Lutron Caseta with Apple Home as an option"],
         "link": ["sa-east-of-i-75-lighting", "How we light a tray ceiling"]},
        {"id": "ra3", "group": "inside", "photo": "/assets/photos/lighting-lutron-hero.jpg", "photo_alt": "A bright living room with Lutron lighting control", "tag": "Whole floor", "name": "Lutron RadioRA 3 lighting control",
         "fit": "Scenes across the main rooms on the wiring you already have.",
         "price": "from $12,500", "price_note": "installed and programmed",
         "items": ["RadioRA 3 processor, dimmers and engraved keypads", "Evening, Movie, Goodnight and Away scenes", "LED coves on the same keypads, tunable white on request", "Works with Apple Home and Siri", "Installed and programmed by our Lutron-certified team"],
         "link": ["journal-lutron-apple-home", "Caseta or RadioRA 3?"]},
        {"id": "accent", "group": "inside", "photo": "", "photo_alt": "", "tag": "Inside", "name": "Interior accent lighting",
         "fit": "Inside the house: light on the art, shelves and the TV wall, not just more cans in the ceiling.",
         "price": "", "price_note": "priced from the rooms and fixtures",
         "items": ["Picture lights over the art in the living and dining rooms", "LED in built-in shelves and display niches", "A soft glow behind the TV wall and under floating vanities", "Indoor stair-tread lights, dimmable on Caseta or RadioRA 3"],
         "link": ["sa-east-of-i-75-lighting", "Interior LED lighting"]},
        {"id": "shades", "group": "inside", "photo": "/assets/photos/hero-shading.jpg", "photo_alt": "Motorized roller shades lowered over tall living-room windows", "tag": "Inside", "name": "Motorized shades on Lutron",
         "fit": "The main first-floor windows, on a schedule and on the same keypads as the lights.",
         "price": "from $10,000", "price_note": "first-floor main windows, installed",
         "items": ["Lutron motorized roller shades, wired or battery", "Solar screen by day, blackout where you sleep", "Sunrise, sunset and away schedules", "On the RadioRA 3 keypads and in Apple Home"],
         "link": ["shading", "Motorized shades"]},
        {"id": "permanent", "group": "outside", "photo": "/assets/photos/new-homes/permanent-front-warm.jpg", "photo_alt": "Visualization: warm white permanent lighting under the front eaves of a new two-story home", "tag": "Outside", "name": "Permanent roofline lighting",
         "fit": "Warm white every night, colour for game days and holidays.",
         "price": "from $3,400", "price_note": "front of a typical two-story home, installed",
         "items": ["Track under the eaves, colour-matched to the fascia", "Warm white and full colour from one app", "Schedules and holiday presets", "HOA submission prepared with you"],
         "link": ["permanent-lighting", "Permanent lighting"]},
        {"id": "fence", "group": "outside", "photo": "/assets/photos/new-homes/fence-warm.jpg", "photo_alt": "Visualization: warm light under the top rail and in the post caps of a white vinyl fence at dusk", "tag": "Outside", "name": "Fence lighting",
         "fit": "A soft glow along the fence and posts, on a timer or in colour from an app.",
         "price": "", "price_note": "priced from your fence length",
         "items": ["Low-voltage post or rail lights, warm white or colour", "Transformers on the outdoor outlets you have", "Licensed electrician for any new outlet", "Solar option where there is no outlet nearby, from $1,500"],
         "link": ["contact", "Request a quote"]},
        {"id": "landscape", "group": "outside", "photo": "/assets/photos/new-homes/landscape-front.jpg", "photo_alt": "Visualization: palm uplights, path lights and wall washers on a new two-story home at night", "tag": "Outside", "name": "Landscape lighting",
         "fit": "Palms, trees, beds and the lanai, lit after dark.",
         "price": "", "price_note": "priced from the number of lights",
         "items": ["Solid-brass low-voltage fixtures", "Warm white on a sunset timer, or colour from an app", "Cable buried, final aiming after dark", "Solar option where there is no outlet nearby, from $1,500"],
         "link": ["contact", "Request a quote"]},
        {"id": "pool", "group": "outside", "photo": "", "photo_alt": "", "tag": "Outside", "name": "Pool and lanai lighting",
         "fit": "The lanai, the screen cage and the pool deck, lit for evenings outside.",
         "price": "", "price_note": "priced from the lanai and pool layout",
         "items": ["Dimmable lights in the lanai ceiling", "Soft light along the cage and pool deck", "Colour pool light on the same app, through your pool contractor", "Scenes for swimming, dinner and late night"],
         "link": ["contact", "Request a quote"]},
        {"id": "cameras", "group": "security", "photo": "/assets/photos/cameras/cam-kit-home4.jpg", "photo_alt": "Four UniFi cameras and a recorder: the Home 4 kit", "tag": "Security", "name": "Home cameras, no monthly fee",
         "fit": "Four cameras covering the entry, driveway and lanai.",
         "price": "from $2,500", "price_note": "+ tax, equipment and installation",
         "items": ["UniFi Protect cameras and a recorder at home", "Phone app, no cloud subscription", "Bigger systems from $4,200"],
         "link": ["security", "Security cameras"]},
    ],
    # Designers-page layout (Fusion audience pattern): who it is for, packages,
    # what every package includes, communities, two-column FAQ, callout.
    "audiences": [
        {"title": "Just moved in", "photo": "/assets/photos/lighting-day.jpg", "alt": "A new Florida living room open to the pool",
         "body": "Builder-grade switches, a few cans and a router in a closet. We start with the tray ceilings, the kitchen and the stairs, then the network and the outside."},
        {"title": "Still building", "photo": "/assets/photos/trade-roughin.jpg", "alt": "Low-voltage rough-in on open studs before drywall",
         "body": "Before insulation and drywall, cable and boxes are cheap. Bring the plan set and we mark where the lighting, keypads, Wi-Fi and shades go."},
        {"title": "Outside and the HOA", "photo": "/assets/photos/landscape-white.jpg", "alt": "A Florida home and palms lit at dusk",
         "body": "Roofline, fence and landscape lighting need the architectural review committee first. We prepare the submission with you and install after approval."},
    ],
    "includes_h2": "Every package includes",
    "includes_lede": "The same way of working whether it is one tray ceiling or the whole floor.",
    "includes_photo": "/assets/photos/cases/huge-family/web-great-room.jpg",
    "includes": [
        "A free walkthrough at the house",
        "A line-item proposal you can trim",
        "Licensed electrician for line-voltage work",
        "Our certificate of insurance for the HOA",
        "Openings patched smooth, ready for paint",
        "Programming done with you in the room",
        "Apple Home and Siri where the system supports it",
        "Scene tweaks after you move in",
    ],
    "sections": [
        {
            "h2": "Just closed on a new home? What to do first",
            "text": [
                "A production home arrives with builder-grade lighting: switches, a handful of recessed cans, maybe a pendant over the island, and an internet provider's router in a closet. None of that is wrong. It is just the starting point, and the order you change things in decides how much drywall gets opened twice.",
            ],
            "bullets": [
                "Walk the house at night once you have furniture in it. Note where it feels dark: the tray ceilings, the kitchen counters, the stairs, the lanai.",
                "Decide the interior lighting first, because it is the only part that touches ceilings and walls.",
                "Then the network: one access point per floor or zone, wired back to a small rack, so the bonus room and the lanai get real Wi-Fi.",
                "Then the outside: roofline, fence and landscape lighting and cameras, which usually need HOA approval before anything goes up.",
            ],
        },
        {
            "h2": "Tray ceilings, kitchens and stairs: the lighting the builder left out",
            "text": [
                "Most homes here have a tray ceiling in the primary suite and often in the living room or bonus room, and nothing lighting it. A warm, dimmable LED line hidden in the tray, under the kitchen cabinets and along the stairs is the change owners notice most. We explain how we build it, what goes where and how it is controlled on [LED cove and tray-ceiling lighting east of I-75](sa-east-of-i-75-lighting), and the build itself in [LED cove lighting in a tray ceiling](journal-tray-ceiling-cove).",
            ],
        },
        {
            "h2": "The outside: roofline, fence, landscape and the ARC",
            "text": [
                "Permanent roofline lighting fits these houses well: long eaves, two storeys, a stucco facade that looks flat at night. The track sits under the eaves, warm white most evenings and colour for game days and December. See [permanent outdoor lighting](permanent-lighting) and a [finished colour-changing roofline](case-permanent) on a new two-story home.",
                "These communities have an HOA with an architectural review committee, and exterior lighting, fixtures on the facade and cameras normally need its approval first. We prepare the submission with you: product sheets, photos of the house with the lights marked, the install method, and our certificate of insurance when the HOA asks for one. How long the board takes is up to the board, so we do not promise install dates until it answers.",
            ],
        },
        {
            "h2": "Still under construction? Wire it before drywall",
            "text": [
                "If the house is still at framing, the cheapest moment to plan lighting, network and shades is before insulation and drywall. Bring the plan set and we mark it up. The details are in [smart home pre-wire for a new build east of I-75](journal-prewire-lwr).",
            ],
        },
    ],
    "faq": [
        {"q": "Which communities east of I-75 do you work in?", "a": "Hawkstone, Skye Ranch, Grand Park, Windward and SkySail, and other new communities across Sarasota and Manatee Counties; [Lakewood Ranch](sa-new-homes-lakewood-ranch), [Venice](sa-new-homes-venice) and [Nokomis](sa-new-homes-nokomis) have their own pages. If the house is in either county, we can come out."},
        {"q": "Can you add LED cove lighting to a tray ceiling after closing?", "a": "Yes. Most production tray ceilings have no ledge to hide a light, so we add a cove molding or lighting cornice around the tray and set the LED strip in an aluminum channel behind it. The driver goes in the nearest closet, cable runs through the attic, and every opening is patched smooth, ready for paint."},
        {"q": "Will my HOA let me put up permanent roofline lighting?", "a": "Usually it needs approval from the architectural review committee first. We put together the submission with product sheets, marked-up photos of the house and our certificate of insurance, and we install after the approval comes back."},
        {"q": "Does Lutron work with Apple Home?", "a": "Yes. Lutron Caseta and RadioRA 3 both link to Apple Home through the Lutron app, so the lights and shades show up in the Home app and answer to Siri. Lutron recommends adding devices in the Lutron app rather than in Apple Home."},
        {"q": "Who installs and programs the Lutron system?", "a": "Our installation team, which holds Lutron certification. Ask and we will show you the certificate. Line-voltage work goes to a licensed electrician. See [the team's certifications](about)."},
        {"q": "Caseta or RadioRA 3?", "a": "Caseta suits a few rooms. RadioRA 3 suits a whole house: one processor, engraved keypads and scenes that cover every room. We compare them in [Lutron and Apple Home](journal-lutron-apple-home)."},
    ],
}

AREA_LIGHTING = {
    "city": AREA_ID,
    "service": "lighting",
    "h1": "LED cove and tray-ceiling lighting for new homes east of I-75",
    "title": "LED Cove & Tray Ceiling Lighting, Sarasota New Homes | LUMA",
    "description": "LED cove lighting for tray ceilings, kitchens and stairs in new homes east of I-75: Hawkstone, Skye Ranch, Lakewood Ranch. Dimmable, warm, Apple Home.",
    "photo": "/assets/video/kitchen-zones-poster.jpg",
    "video": "/assets/video/kitchen-zones",
    "hero": "/assets/photos/new-homes/kitchen-3layer.jpg",
    "hero_alt": "Visualization: LED above and under the kitchen cabinets, toe-kick glow and a tray-ceiling cove in a new Florida home",
    "faq_h2": "LED cove and tray-ceiling lighting: common questions",
    # region service page layout (same blocks as the area page)
    "price": "from $3,499",
    "price_note": "per zone, installed",
    "zones_h2": "Pick your first zone",
    "zones": [
        {"title": "Tray ceiling", "photo": "/assets/photos/new-homes/zone-tray.jpg", "alt": "Visualization: warm LED cove in a great-room tray ceiling",
         "body": "A cove molding or aluminum channel around the tray, a warm dot-free line, the driver in a closet and the cable through the attic."},
        {"title": "Kitchen", "photo": "/assets/photos/new-homes/zone-kitchen.jpg", "alt": "Visualization: LED above and under the upper cabinets and at the toe-kick",
         "body": "Light on top of the upper cabinets, under them on the counters, and a toe-kick glow under the cabinets and the island."},
        {"title": "Dimming and scenes", "photo": "/assets/photos/new-homes/zone-dimmed.jpg", "alt": "Visualization: the same kitchen dimmed to an evening scene",
         "body": "Every zone on a dimmer: bright for cooking, low for the evening, a faint line at night. Caseta or RadioRA 3, in Apple Home."},
    ],
    "includes_h2": "Every zone includes",
    "includes_lede": "One tray ceiling or the whole floor, the work is the same.",
    "includes": [
        "A free walkthrough at the house",
        "Aluminum channel or cove molding",
        "Warm 2700K to 3000K, dot-free",
        "Driver in a closet, cable via the attic",
        "Licensed electrician for line voltage",
        "Openings patched smooth, ready for paint",
        "Dimming set up with you in the room",
        "Apple Home with Lutron Caseta",
    ],
    "photo_alt": "Warm LED coves glowing along a wall in a new-construction home before move-in",
    "lede": "The tray ceiling is already there. The builder just did not light it. A warm, dimmable LED line hidden in the tray, under the kitchen cabinets and along the stairs is the change that makes a new house feel finished at night.",
    "paragraphs": [
        "We design and install it as a system rather than tape from a box: 24-volt LED strip in aluminum channels, drivers placed where they can be reached and stay cool, and dimming on Lutron, so the coves, the cans and the pendants share one keypad and one scene. You choose the colour of the white, usually 2700K to 3000K in bedrooms and living areas.",
        "Line-voltage work, such as a receptacle for the drivers in a closet, goes to a licensed electrician. Everything else is ours, from the drawing to the programming. Next: [new homes east of I-75](sa-east-of-i-75), [the lighting overview](lighting), or [book a walkthrough](contact).",
    ],
    "bullets": [
        "Tray-ceiling coves in the primary suite, bonus room and living room",
        "Under-cabinet and pantry lighting in the kitchen",
        "Stair and step lights, after an electrician checks the stairs",
        "Lutron Caseta or RadioRA 3, with Apple Home and Siri",
    ],
    "sections": [
        {
            "h2": "How we light a tray ceiling",
            "text": [
                "In most production homes the tray is a stepped drywall recess with no ledge to hide a light. We add a cove molding or lighting cornice around the tray, set the LED strip in an aluminum channel behind it so you see the glow and not the dots, and feed it from a driver in the nearest closet. Low-voltage cable goes through the attic, so no wiring shows in the room.",
                "Every opening we make, for the feed, the pass-through or a new keypad, is patched smooth and left ready for paint. Floors and stairs are covered while we work. Painting itself stays with you or your painter.",
            ],
        },
        {
            "h2": "Kitchen, pantry and stairs",
            "text": [
                "Under-cabinet strips light the counters instead of the back of your head, and the drivers hide inside or above the cabinets. A butler's pantry or coffee bar gets the same treatment. An island is a separate question: on a slab, power may not reach it without opening the floor, so we check before we put it in a proposal.",
                "Stair and step lights look simple and are not. Depending on how the stairs are built, the cable may need access under the treads or a few test holes. We price step lights only after an electrician has looked at the stairs, as a separate line, so nothing in the rest of the job waits on it.",
            ],
        },
        {
            "h2": "Control: Lutron and Apple Home",
            "text": [
                "For a few rooms, Lutron Caseta dimmers and Pico remotes are enough. For scenes across the house, such as Evening, Movie and Goodnight on one engraved keypad, we use RadioRA 3. Both link to Apple Home through the Lutron app, so the lights appear in the Home app, answer to Siri and join your Apple automations. We compare the two in [Lutron and Apple Home: Caseta or RadioRA 3](journal-lutron-apple-home).",
            ],
        },
        {
            "h2": "What it costs",
            "text": [
                "The price depends on the footage of LED, the number of zones and the control system. You get a line-item proposal: strip and channels, drivers, control, installation, programming and electrical as separate lines, so you can drop a room instead of cutting the whole job. For a rough frame before we visit, our [budget estimator](budget-calculator) shows ranges for lighting control, and [what Lutron RadioRA 3 costs](journal-lutron-cost) goes into the control side.",
            ],
        },
    ],
    "faq": [
        {"q": "Can you add cove lighting to a finished tray ceiling?", "a": "Yes. We add a cove molding or lighting cornice around the tray and hide the LED strip in an aluminum channel behind it. The driver goes in a nearby closet and cable runs through the attic, so nothing shows in the room."},
        {"q": "What colour of white should I choose?", "a": "Most owners choose 2700K to 3000K for bedrooms and living areas, which reads warm and calm at night. Tunable white that shifts through the day is possible, but it costs noticeably more, so we quote it as an option."},
        {"q": "Will the lights work with Apple Home and Siri?", "a": "Yes, with Lutron Caseta or RadioRA 3. Both link to Apple Home through the Lutron app, so the coves show up in the Home app next to your other accessories. Installed and programmed by our Lutron-certified team."},
        {"q": "Do I need an electrician?", "a": "For the line-voltage part, yes: the drivers need power, usually a receptacle in a closet or a switched feed. A licensed electrician does that, and we coordinate it inside the same proposal."},
        {"q": "Can you light the stairs too?", "a": "Yes. Stair and step lights depend on how the stairs are built, so a licensed electrician looks at them first and we price them as a separate line. Nothing else in the job waits on it."},
        {"q": "Do you only work in Hawkstone and Skye Ranch?", "a": "No. We work across Sarasota and Manatee Counties. This page is about the new communities east of I-75 because that is where tray ceilings without lighting are most common."},
    ],
}

ARTICLES_NEW = [
    {
        "id": "journal-tray-ceiling-cove",
        "slug": "led-cove-lighting-tray-ceiling",
        "title": "LED Cove Lighting in a Tray Ceiling: How It Is Done | LUMA",
        "h1": "LED cove lighting in a tray ceiling: how it is done in a new Florida home",
        "description": "How LED cove lighting goes into a tray ceiling in a new Florida home: molding, channel, driver, attic route, dimming, Apple Home and what sets the price.",
        "og": "/assets/photos/cases/huge-family/web-led-cove.jpg",
        "date": "2026-12-16",
        "category": "Lighting",
        "dek": "Most new homes east of I-75 have a tray ceiling and nothing lighting it. Here is how a cove goes in after closing, step by step, and what the price depends on.",
        "blocks": [
            {"type": "p", "text": "Walk through a new home in Hawkstone, Skye Ranch or the newer Lakewood Ranch villages and you will see the same ceiling in the primary suite: a tray, one or two steps up from the flat ceiling, painted the same colour, lit by nothing. It is there because it makes the room feel taller. At night it is a dark rectangle. A warm LED line hidden in that step is the single change owners notice most once they have moved in."},
            {"type": "p", "text": "This is how we add cove lighting to a tray ceiling in a finished new home, what can go wrong when it is done cheaply, and what the price depends on."},
            {"type": "h2", "text": "Why a tray ceiling needs more than tape"},
            {"type": "p", "text": "A cove works when you see the glow on the ceiling and never see the light itself. In a custom home the architect draws a ledge for that. In most production homes the tray is a stepped drywall recess with no ledge at all, so LED tape stuck to the drywall shows every dot, can peel away over time, and looks like an afterthought."},
            {"type": "p", "text": "So the first decision is the detail that hides the light. We usually add a cove molding or a lighting cornice around the tray, painted to match the ceiling, with an aluminum channel behind it. The channel holds the strip straight, carries heat away from it, and its diffuser turns a row of dots into a smooth line."},
            {"type": "h2", "text": "How the cove goes in, step by step"},
            {"type": "ul", "items": [
                "Measure the tray and mark where the molding sits and where the light should wash",
                "Pick the driver location: the nearest closet or a spot reachable from the attic, never sealed behind drywall",
                "Run low-voltage cable from the driver through the attic to the tray, so nothing shows in the room",
                "Have a licensed electrician add a receptacle or a switched feed for the driver, if there is none",
                "Mount the molding, set the channel and the strip, and test the full run before anything is closed",
                "Patch every opening smooth and leave it ready for paint",
                "Put the cove on the dimmer or keypad, and into the scenes, with you in the room",
            ]},
            {"type": "h2", "text": "Choosing the strip and the white"},
            {"type": "p", "text": "We use 24-volt strip rather than 12-volt on runs of this length, because the light stays even from one end of the tray to the other. For the colour of the white, most owners choose 2700K to 3000K in bedrooms and living areas, which reads warm at night. Tunable white, which can move from a cooler daytime white to a candle-warm evening, is possible and looks lovely, but it costs noticeably more because the strip, the drivers and the control are all different. We quote it as an option, not the default."},
            {"type": "h2", "text": "Dimming and control"},
            {"type": "p", "text": "A cove that only switches on and off is half the job. On Lutron, the cove sits on its own dimmer and joins the scenes with the recessed cans and the pendants: bright for cleaning, low for reading, a faint line for the night. Lutron Caseta and RadioRA 3 both link to Apple Home, so the cove also shows up in the Home app and answers to Siri. The choice between the two is in [Lutron and Apple Home: Caseta or RadioRA 3](journal-lutron-apple-home)."},
            {"type": "h2", "text": "What drives the price"},
            {"type": "p", "text": "There is no honest flat price for a cove, because three things move it: the footage of strip and molding, the number of separately dimmed zones, and the control system. A single primary-suite tray on one dimmer is a small job. Every tray in the house, the kitchen counters and the stairs on a RadioRA 3 keypad system is a project."},
            {"type": "p", "text": "What we can promise is a proposal you can read: strip and channels, molding, drivers, control, installation, programming and electrical as separate lines. If the total is more than you want to spend, you take out a room, not quality. The [budget estimator](budget-calculator) gives ranges for lighting control before we visit, and [LED cove and tray-ceiling lighting east of I-75](sa-east-of-i-75-lighting) shows what else we light in these homes."},
            {"type": "h2", "text": "Frequently asked questions"},
            {"type": "faq", "items": [
                {"q": "Can cove lighting be added to a tray ceiling after the house is finished?", "a": "Yes. A cove molding or lighting cornice is added around the tray, the LED strip sits in an aluminum channel behind it, and the driver goes in a nearby closet with cable through the attic. Openings are patched and left ready for paint."},
                {"q": "Why not just stick LED tape inside the tray?", "a": "Without a ledge or molding the dots show, adhesive tape can let go in Florida heat, and the light looks uneven. A channel and a molding hide the source and keep the line straight and cool."},
                {"q": "Which colour temperature is best for a bedroom tray ceiling?", "a": "Usually 2700K to 3000K. It reads warm and calm at night. Tunable white is an option at a higher price."},
                {"q": "Does a cove work with Apple Home?", "a": "Yes, when it is dimmed by Lutron Caseta or RadioRA 3. Both link to Apple Home through the Lutron app."},
            ]},
        ],
    },
    {
        "id": "journal-lutron-apple-home",
        "slug": "lutron-apple-home-caseta-radiora-3",
        "title": "Lutron and Apple Home: Caseta or RadioRA 3? | LUMA",
        "h1": "Lutron and Apple Home: Caseta or RadioRA 3 for a new home",
        "description": "Lutron Caseta or RadioRA 3 with Apple Home in a new Florida home: how each links to the Home app and Siri, keypads, scenes, and which one fits your house.",
        "og": "/assets/photos/lighting-scene.jpg",
        "date": "2026-12-16",
        "category": "Lighting",
        "dek": "Both Lutron systems work with Apple Home. The difference is how many rooms, how many scenes, and whether you want engraved keypads on the wall.",
        "blocks": [
            {"type": "p", "text": "Many owners who call us from new homes east of I-75 already run their life on an iPhone and want the lights in the Home app with everything else. The good news is that Lutron, the lighting control we install, works with Apple Home on both of its residential systems we use most, Caseta and RadioRA 3. The question is which one fits the house."},
            {"type": "h2", "text": "How Lutron links to Apple Home"},
            {"type": "p", "text": "With either system, the lights and shades are set up in the Lutron app first, and the Lutron hub is linked to Apple Home from there. Lutron itself advises adding new Lutron devices in the Lutron app, not through Add Accessory in the Home app; once linked, they sync into Apple Home on their own. For control from away from home, Apple Home needs a home hub on the network, such as an Apple TV."},
            {"type": "p", "text": "Once linked, the dimmers appear in the Home app, Siri can set them, and they can be part of Apple automations, for example lights to 30 percent when the last person leaves, or the porch on at sunset."},
            {"type": "h2", "text": "Caseta: a few rooms, no wiring back to a panel"},
            {"type": "p", "text": "Caseta replaces ordinary switches with wireless dimmers and adds Pico remotes where you want a switch without a wire, such as the bedside or the far end of a room. A Smart Bridge ties them together and links to Apple Home. It suits a house where you want a handful of rooms smart, the coves dimmable, and the porch on a schedule. In a Hawkstone home we are lighting now, Caseta keypads go by the kitchen entry, in the upstairs living room, in the primary bedroom and on the stairs, each with presets for the new LED coves."},
            {"type": "h2", "text": "RadioRA 3: whole-house scenes and engraved keypads"},
            {"type": "p", "text": "RadioRA 3 is the system for the whole house. Its processor runs scenes across many rooms, designer keypads replace banks of switches with engraved buttons such as Evening, Movie and Goodnight, and shades can join the same buttons. It links to Apple Home through the Lutron app as well. It is programmed by the installer, so the scenes are built with you, room by room."},
            {"type": "h2", "text": "Which one fits a new home"},
            {"type": "ul", "items": [
                "A few rooms, a cove or two and a porch schedule: Caseta",
                "Scenes that cover the whole floor, keypads you want to look like architecture, shades on the same buttons: RadioRA 3",
                "Not sure yet: start with the rooms that matter most; both systems keep the wiring you have",
            ]},
            {"type": "p", "text": "What either one costs depends on the number of dimmers, keypads and programming hours; we break that down in [what Lutron RadioRA 3 costs in Sarasota](journal-lutron-cost). For new homes with tray ceilings, see [LED cove and tray-ceiling lighting east of I-75](sa-east-of-i-75-lighting), or [book a walkthrough](contact)."},
            {"type": "h2", "text": "Frequently asked questions"},
            {"type": "faq", "items": [
                {"q": "Does Lutron RadioRA 3 work with Apple Home?", "a": "Yes. RadioRA 3 links to Apple Home through the Lutron app, and the lights and shades you choose sync into the Home app and work with Siri."},
                {"q": "Does Lutron Caseta work with Apple Home?", "a": "Yes. Caseta links to Apple Home through its Smart Bridge and the Lutron app."},
                {"q": "Should I add Lutron devices in the Apple Home app?", "a": "No. Lutron recommends adding devices in the Lutron app; once the system is linked, they appear in Apple Home on their own."},
                {"q": "Can I control the lights when I am away from home?", "a": "Through the Lutron app, yes. Through Apple Home, you need a home hub such as an Apple TV on the home network."},
                {"q": "Who installs and programs Lutron for LUMA?", "a": "Our installation team, which holds Lutron certification. The certificate is available on request."},
            ]},
        ],
    },
]


# ---------------------------------------------------------------------------
# More new-home areas on the same layout. Facts checked 2026-12-19 on builder
# and listing pages (Toll Brothers / TBBW on Monterey, homes.com, NewHomeSource,
# BuildTB, local guides). Community lists are what is being built, not a claim
# that we have worked in each one.
_COMMON = {k: AREA[k] for k in ("region", "place", "services", "packages_lede", "packages",
                                "audiences", "includes_h2", "includes_lede", "includes")}

def _region(**kw):
    r = dict(_COMMON); r.update(kw)
    r.setdefault("image", r["hero"]); r.setdefault("home_photo", r["hero"])
    r.setdefault("communities_h2", "Communities we serve in " + kw["short"])
    r.setdefault("callout_kicker", "New homes in " + kw["short"])
    r.setdefault("packages_h2", "Packages for new homes in " + kw["short"])
    return r

AREA_LWR = _region(
    id="new-homes-lakewood-ranch", short="Lakewood Ranch", name="Lakewood Ranch new homes",
    county="Manatee & Sarasota Counties", map_query="Lakewood Ranch, Florida",
    hero="/assets/photos/new-homes/hero-lwr.jpg",
    hero_alt="Visualization: a large new Lakewood Ranch home at dusk with permanent roofline lighting and lit royal palms",
    home_alt="Visualization: a large new Lakewood Ranch home at dusk with roofline and palm lighting",
    tagline="Waterside, Star Farms, Azario, Palm Grove and Monterey.",
    h1="Smart home and lighting for new homes in Lakewood Ranch",
    title="New Home Lighting & Smart Home, Lakewood Ranch | LUMA",
    description="Lighting, Lutron and smart home for new homes in Lakewood Ranch: Waterside, Star Farms, Azario, Palm Grove and Monterey. Coves, roofline, shades.",
    lede="Lakewood Ranch keeps adding villages: Waterside on Kingfisher Lake, Star Farms, Esplanade at Azario, Palm Grove and Monterey, the newest luxury community with its own lineup of custom builders. Many of these homes are large, the builders' lighting is basic, and the first year after closing is when owners decide what the house should do at night.",
    paragraphs=[
        "We work here as one trade: LED coves in the tray ceilings and the kitchen, Lutron RadioRA 3 scenes across a big floor plan, motorized shades on the west windows, permanent roofline and landscape lighting outside. Line-voltage work goes to a licensed electrician; the low-voltage work is carried out with our Florida-licensed low-voltage partner.",
        "Start with [LED cove and kitchen lighting](sa-east-of-i-75-lighting), or, if the house is still framed, with [what to wire before drywall](journal-prewire-lwr).",
    ],
    neighborhoods=[
        "Waterside: Kingfisher Estates, Wild Blue and the other neighborhoods on Kingfisher Lake",
        "Star Farms",
        "Esplanade at Azario",
        "Palm Grove",
        "Monterey and its luxury builders",
    ],
    faq=[
        {"q": "Which Lakewood Ranch villages do you work in?", "a": "All of them, including Waterside, Star Farms, Azario, Palm Grove and Monterey, and the finished villages too. We serve Sarasota and Manatee Counties."},
        {"q": "Our house is large. Caseta or RadioRA 3?", "a": "For a big floor plan with many rooms and scenes, RadioRA 3 is usually the better fit: one processor, engraved keypads, shades on the same buttons. Caseta suits a few rooms. Both work with Apple Home. See [Caseta or RadioRA 3](journal-lutron-apple-home)."},
        {"q": "Do we need approval for roofline or landscape lighting?", "a": "Usually yes: each village has its own architectural review. We prepare the submission with you, with product sheets, marked-up photos and our certificate of insurance, and install after approval."},
        {"q": "We have not closed yet. When should we call?", "a": "Before drywall if you can, so cable and boxes go in while the walls are open. After closing works too: coves, keypads and shades can all be added to a finished house."},
    ],
)

AREA_VENICE = _region(
    id="new-homes-venice", short="Venice", name="Venice new homes",
    county="Sarasota County", map_query="Wellen Park, Venice, Florida",
    hero="/assets/photos/new-homes/hero-venice.jpg",
    hero_alt="Visualization: a new one-story coastal home in Wellen Park at dusk with roofline and path lighting",
    home_alt="Visualization: a new coastal-style Venice home at dusk with roofline lighting",
    tagline="Wellen Park, Grand Palm, Venice Woodlands and North Venice.",
    h1="Smart home and lighting for new homes in Venice and Wellen Park",
    title="New Home Lighting & Smart Home, Venice & Wellen Park | LUMA",
    description="Lighting, Lutron and smart home for new homes in Venice: Wellen Park villages, Grand Palm, Venice Woodlands and North Venice. Coves, roofline, shades.",
    lede="Most new homes around Venice are going up in Wellen Park, in villages such as Brightmore, Sunstone and Everly around the Town Center, and in Grand Palm, with Venice Woodlands, Toscana Isles and Venetian River Club in North Venice. For owners who split the year between here and up north, being able to run lights, shades and cameras from a phone matters as much as the lighting itself.",
    paragraphs=[
        "We work in these communities as one trade: LED coves and kitchen lighting, Lutron scenes and shades in Apple Home, permanent roofline and landscape lighting, cameras with no monthly fee. Line-voltage work goes to a licensed electrician; the low-voltage work is carried out with our Florida-licensed low-voltage partner.",
        "Spending part of the year away? Read [running a seasonal house from up north](journal-snowbird-smart-home). For the lighting itself, start with [LED cove and kitchen lighting](sa-east-of-i-75-lighting).",
    ],
    neighborhoods=[
        "Wellen Park: Brightmore (55+), Sunstone, Everly and the villages around the Town Center",
        "Grand Palm",
        "Venice Woodlands (55+)",
        "Toscana Isles and Venetian River Club in North Venice",
    ],
    faq=[
        {"q": "Which Venice communities do you work in?", "a": "Wellen Park and its villages, Grand Palm, Venice Woodlands, Toscana Isles, Venetian River Club and the rest of Venice and North Venice, plus older neighborhoods across Sarasota County."},
        {"q": "We are here only part of the year. What should the house do while we are away?", "a": "Lights on a lived-in schedule, shades that close against the summer sun, cameras and leak and humidity alerts you can check from a phone. We set it up before you leave and test it with you."},
        {"q": "We live in an active-adult (55+) community. Is anything different?", "a": "The work is the same; the review by the community board is the main step. Many owners ask for simple engraved keypads and a few clear scenes instead of more apps."},
        {"q": "Do we need approval for outside lighting?", "a": "Usually yes. We prepare the submission for the architectural review with product sheets, marked-up photos and our certificate of insurance, and install after approval."},
    ],
)

AREA_NOKOMIS = _region(
    id="new-homes-nokomis", short="Nokomis", name="Nokomis new homes",
    county="Sarasota County", map_query="Laurel Road, Nokomis, Florida",
    hero="/assets/photos/new-homes/hero-nokomis.jpg",
    hero_alt="Visualization: new two-story townhomes in Nokomis at dusk, cove and kitchen lighting in the end unit",
    home_alt="Visualization: new Nokomis townhomes at dusk with interior LED lighting",
    tagline="Laurel Road: Vistera, Magnolia Bay, Tiburon and Aqua Bella.",
    h1="Smart home and lighting for new homes in Nokomis",
    title="New Home Lighting & Smart Home, Nokomis FL | LUMA",
    description="Lighting, Lutron and smart home for new homes in Nokomis along Laurel Road: Vistera, Magnolia Bay and The Towns at Tiburon. Coves, roofline, cameras.",
    lede="In Nokomis the new building is along the Laurel Road corridor: Vistera of Venice by David Weekley Homes and Neal Communities, Magnolia Bay east of I-75, The Towns at Tiburon by Taylor Morrison off Honore Avenue, and Aqua Bella Villas. Townhomes and single-family homes side by side, most of them with basic builder lighting.",
    paragraphs=[
        "We work here as one trade: LED coves and kitchen lighting, Lutron dimming in Apple Home, Wi-Fi that reaches every room, cameras with no monthly fee, and outside lighting where the HOA allows it. Line-voltage work goes to a licensed electrician; the low-voltage work is carried out with our Florida-licensed low-voltage partner.",
        "Start with [LED cove and kitchen lighting](sa-east-of-i-75-lighting); one zone is often enough in a townhome.",
    ],
    neighborhoods=[
        "Vistera of Venice",
        "Magnolia Bay",
        "The Towns at Tiburon",
        "Aqua Bella Villas",
        "other new homes along Laurel Road",
    ],
    faq=[
        {"q": "Which Nokomis communities do you work in?", "a": "Vistera, Magnolia Bay, The Towns at Tiburon, Aqua Bella Villas and the rest of Nokomis and North Venice, plus established neighborhoods across Sarasota County."},
        {"q": "We bought a townhome. What can we do?", "a": "Inside, everything: coves, kitchen lighting, Lutron dimming, Wi-Fi and cameras. Outside, the HOA usually controls the exterior, so roofline or fence lighting is case by case and needs its approval first."},
        {"q": "Is one zone enough to start?", "a": "Often, yes. A tray ceiling or the kitchen is a good first zone, from $3,499 installed, and more zones can be added later on the same dimmers."},
        {"q": "Do you work with the builder before closing?", "a": "Where the builder allows an outside low-voltage contractor before closing, yes; otherwise we start right after. Check the builder's policy early, in writing."},
    ],
)

REGIONS_MORE = [AREA_LWR, AREA_VENICE, AREA_NOKOMIS]
