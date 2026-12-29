#!/usr/bin/env python3
"""Generate crawlable HTML shells + sitemap for the LUMA SPA.

Google currently indexes only `/` because the live site is a client-rendered
SPA: every other view lives behind `?p=` or is 301'd back to the homepage.
This script writes a real HTML file per public URL (unique title, description,
canonical, Open Graph, JSON-LD, and a noscript fallback with real links) so
crawlers can discover and index each page even before JavaScript runs.

Re-run after changing titles/descriptions in ROUTES, or after editing the
shared head chrome. The SPA itself lives in css/spa.css + js/app.js.

The shells still load Babel standalone + js/app.js so they work on their own
(local preview). `npm run build` then runs scripts/prerender.mjs, which
renders each page into #root, drops Babel and points at js/app.min.js.
"""
from __future__ import annotations

import json
import re
from datetime import date
from pathlib import Path

from seo_content import CITIES, CITY_SERVICES, NAP, extra_routes, geo_payload

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://lumasmarthome.com"
PHONE = NAP["telephone"]
EMAIL = NAP["email"]
MAPS_URL = NAP["mapsUrl"]
LASTMOD = date.today().isoformat()
LINK_RE = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")

# id → public path, title, description, h1 (noscript), og image, sitemap priority
ROUTES: list[dict] = [
    {
        "id": "home",
        "path": "/",
        "file": "index.html",
        "title": "Smart Home Installation Sarasota, FL | LUMA Smart Home",
        "description": "Smart home installation in Sarasota & Manatee: Lutron lighting control, motorized shades, whole-home audio, security cameras and Wi-Fi by a local studio.",
        "h1": "Smart Home Installation in Sarasota.",
        "og_title": "LUMA Smart Home Installation | Sarasota, FL",
        "og_description": "Smart home installation in Sarasota & Manatee: lighting control, motorized shades, audio, security and Wi-Fi.",
        "og_image": "/assets/og/home.jpg",
        "priority": 1.0,
        "changefreq": "weekly",
        "kind": "home",
        "index": True,
    },
    {
        "id": "lighting",
        "path": "/lighting",
        "file": "lighting.html",
        "title": "Smart Lighting Control | Lutron & Ketra | LUMA Smart Home",
        "description": "Decorative and architectural lighting under one control spec. Lutron RadioRA 3, Ketra, warm-dim scenes, and designer keypads for Gulf Coast homes.",
        "h1": "Lutron Lighting Control · Sarasota & Manatee",
        "og_image": "/assets/og/lighting.jpg",
        "priority": 0.9,
        "changefreq": "monthly",
        "kind": "service",
        "service_name": "Smart lighting control",
        "index": True,
    },
    {
        "id": "shading",
        "path": "/shading",
        "file": "shading.html",
        "title": "Motorized Window Shades | Somfy & Lutron Sivoia | LUMA",
        "description": "Motorized shades and drapery for Gulf Coast sun: solar screens, blackout, and Lutron Sivoia QS / Somfy, programmed to the hour of the day.",
        "h1": "Motorized Shades & Blinds · Sarasota & Manatee",
        "og_image": "/assets/og/shading.jpg",
        "priority": 0.9,
        "changefreq": "monthly",
        "kind": "service",
        "service_name": "Motorized window treatments",
        "index": True,
    },
    {
        "id": "theaters",
        "path": "/theaters",
        "file": "theaters.html",
        "title": "Home Theater Design & Installation | Sarasota | LUMA",
        "description": "Dedicated cinema rooms designed from the walls out — acoustics, sightlines, calibration, and seating for Gulf Coast residences.",
        "h1": "Home Theater Installation · Sarasota & Manatee",
        "og_image": "/assets/og/theaters.jpg",
        "priority": 0.9,
        "changefreq": "monthly",
        "kind": "service",
        "service_name": "Home theater design and installation",
        "index": True,
    },
    {
        "id": "automation",
        "path": "/automation",
        "file": "automation.html",
        "title": "Home Automation | Control4, Lutron, Josh.ai | LUMA Sarasota",
        "description": "One-press scenes that move lighting, shades, climate, audio, and security together. Open platforms — Control4, Lutron, Josh.ai — for Gulf Coast homes.",
        "h1": "Home Automation Systems · Sarasota & Manatee",
        "og_image": "/assets/og/automation.jpg",
        "priority": 0.9,
        "changefreq": "monthly",
        "kind": "service",
        "service_name": "Home automation",
        "index": True,
    },
    {
        "id": "audio",
        "path": "/audio",
        "file": "audio.html",
        "title": "Whole-Home Audio & Video | Sonos, Sonance | LUMA Smart Home",
        "description": "Invisible in-ceiling, in-wall, and outdoor audio tuned to each room, with one app across every zone. Sarasota & Manatee Counties.",
        "h1": "Whole-Home Audio & Video · Sarasota & Manatee",
        "og_image": "/assets/og/audio.jpg",
        "priority": 0.9,
        "changefreq": "monthly",
        "kind": "service",
        "service_name": "Whole-home audio and video",
        "index": True,
    },
    {
        "id": "security",
        "path": "/security",
        "file": "security.html",
        "title": "Security Cameras & Video Surveillance Sarasota | LUMA",
        "description": "Security cameras and video surveillance for homes and businesses in Sarasota & Manatee: UniFi Protect, on-site recorder, no monthly fees.",
        "h1": "Security Cameras & Video Surveillance in Sarasota & Manatee",
        "og_image": "/assets/og/security.jpg",
        "priority": 0.9,
        "changefreq": "monthly",
        "kind": "service",
        "service_name": "Security and surveillance",
        "index": True,
    },
    {
        "id": "networking",
        "path": "/networking",
        "file": "networking.html",
        "title": "Wi-Fi 6/7 & Structured Cabling | UniFi | LUMA Smart Home",
        "description": "Enterprise-grade UniFi Wi-Fi and Cat6A structured cabling designed before drywall. Wired spine first, wireless where it belongs.",
        "h1": "Home Wi-Fi & Network Cabling · Sarasota & Manatee",
        "og_image": "/assets/og/networking.jpg",
        "priority": 0.9,
        "changefreq": "monthly",
        "kind": "service",
        "service_name": "Residential networking and Wi-Fi",
        "index": True,
    },
    {
        "id": "permanent-lighting",
        "path": "/permanent-lighting",
        "file": "permanent-lighting.html",
        "title": "Permanent Outdoor Lighting | Soffit LEDs | LUMA Smart Home",
        "description": "Permanent roofline lighting for Sarasota homes: a colour-matched channel under the overhangs, warm white nightly, game day and holiday presets.",
        "h1": "Permanent Outdoor Lighting · Sarasota & Manatee",
        "og_image": "/assets/og/permanent-lighting.jpg",
        "priority": 0.9,
        "changefreq": "monthly",
        "kind": "service",
        "service_name": "Permanent outdoor LED lighting",
        "index": True,
    },
    {
        "id": "landscape-lighting",
        "path": "/landscape-lighting",
        "file": "landscape-lighting.html",
        "title": "Landscape Lighting Sarasota | Instant Quote | LUMA Smart Home",
        "description": "Solid brass landscape lighting for Sarasota homes: palms, paths, pool and dock. Build your plan and get an instant installed price, then a free layout.",
        "h1": "Palms, paths and the pool, lit after dark.",
        "og_image": "/assets/photos/landscape-white.jpg",
        "priority": 0.8,
        "changefreq": "monthly",
        "kind": "service",
        "service_name": "Landscape lighting",
        # Off the index until the owner switches it on after the SEO pass.
        "index": False,
    },
    {
        "id": "designers",
        "path": "/designers",
        "file": "designers.html",
        "title": "For Designers & Builders | Trade Partner | LUMA Smart Home",
        "description": "One low-voltage trade for lighting, shades, AV, security and networking. Trade pricing, submittals and site coordination on the Gulf Coast.",
        "h1": "Your vision. Our wiring.",
        "og_image": "/assets/og/designers.jpg",
        "priority": 0.8,
        "changefreq": "monthly",
        "kind": "page",
        "index": True,
    },
    {
        "id": "work",
        "path": "/work",
        "file": "work.html",
        "title": "Our Work | Finished Smart Home Projects | LUMA",
        "description": "A selection of finished LUMA projects: the systems we installed and the equipment in each, from a Siesta Key golf room to whole-home audio and lighting.",
        "h1": "Our work",
        "og_image": "/assets/og/work.jpg",
        "priority": 0.8,
        "changefreq": "monthly",
        "kind": "page",
        "index": True,
    },
    {
        "id": "about",
        "path": "/about",
        "file": "about.html",
        "title": "About LUMA Smart Home | Sarasota Residential Technology",
        "description": "LUMA is a Sarasota residential technology studio. Open platforms, line-item proposals, and ongoing care across Sarasota and Manatee Counties.",
        "h1": "We build homes around the Gulf Coast hour.",
        "og_image": "/assets/og/about.jpg",
        "priority": 0.8,
        "changefreq": "monthly",
        "kind": "page",
        "index": True,
    },
    {
        "id": "contact",
        "path": "/contact",
        "file": "contact.html",
        "title": "Start a Project | Contact LUMA Smart Home | Sarasota, FL",
        "description": "Book a consultation with LUMA Smart Home for lighting, shades, AV, security or Wi-Fi in Sarasota and Manatee Counties. Call +1 (941) 431-4640.",
        "h1": "Start Your Project",
        "og_image": "/assets/og/contact.jpg",
        "priority": 0.8,
        "changefreq": "monthly",
        "kind": "contact",
        "index": True,
    },
    {
        "id": "budget-calculator",
        "path": "/budget",
        "file": "budget.html",
        "title": "Smart Home Budget Calculator | Gulf Coast Ranges | LUMA",
        "description": "Honest budget ranges for Gulf Coast smart homes — lighting, shades, audio, theater, security, and networking. Walk through it like we would on site.",
        "h1": "Three tiers. One honest range.",
        "og_image": "/assets/photos/hero-modern-home.jpg",
        "priority": 0.7,
        "changefreq": "monthly",
        "kind": "page",
        "index": True,
    },
    {
        "id": "support",
        "path": "/support",
        "file": "support.html",
        "title": "LUMA Care | Smart Home Support Plans | Sarasota, FL",
        "description": "Ongoing stewardship for the systems we installed — remote diagnostics, scene tweaks, and technicians who already know your rack. LUMA Care memberships.",
        "h1": "Keep the house effortless — long after install.",
        "og_image": "/assets/og/support.jpg",
        "priority": 0.7,
        "changefreq": "monthly",
        "kind": "page",
        "index": True,
    },
    {
        "id": "case-spacious",
        "path": "/work/spacious-modern",
        "file": "work/spacious-modern.html",
        "title": "Spacious Modern | Sonos & UniFi Case Study | LUMA",
        "description": "A modern home with Sonos whole-home audio, UniFi networking, and WattBox managed power — calm in the rooms, organized in the rack.",
        "h1": "Spacious Modern",
        "og_image": "/assets/photos/cases/spacious-modern/web-hero.jpg",
        "priority": 0.6,
        "changefreq": "yearly",
        "kind": "case",
        "index": True,
    },
    {
        "id": "case-urban",
        "path": "/work/urban-home",
        "file": "work/urban-home.html",
        "title": "Urban Home | Bowers & Wilkins Case Study | LUMA",
        "description": "An urban residence built around Bowers & Wilkins, a 7.1.2 Dolby Atmos array, landscape audio, and a UniFi network.",
        "h1": "Urban Home",
        "og_image": "/assets/photos/cases/urban-home/web-hero.jpg",
        "priority": 0.6,
        "changefreq": "yearly",
        "kind": "case",
        "index": True,
    },
    {
        "id": "case-permanent",
        "path": "/work/color-changing-roofline",
        "file": "work/color-changing-roofline.html",
        "title": "Color-Changing Roofline | Lighting Case Study | LUMA",
        "description": "Permanent colour-changing lights under the eaves of a two-story home: Wi-Fi control from a phone, schedules, and a red-and-green December preset. With video.",
        "h1": "Color-Changing Roofline",
        "og_image": "/assets/photos/cases/permanent-roofline/web-hero.jpg",
        "priority": 0.6,
        "changefreq": "yearly",
        "kind": "case",
        "index": True,
    },
    {
        "id": "case-golf",
        "path": "/work/golf-simulator-room",
        "file": "work/golf-simulator-room.html",
        "title": "Golf Simulator Room | Siesta Key Case Study | LUMA",
        "description": "A turnkey golf simulator room on Siesta Key: Uneekor EYE XO2 launch monitor, 180-inch impact screen, 4K laser projector, acoustic panels, netting and turf.",
        "h1": "Golf Simulator Room",
        "og_image": "/assets/photos/cases/golf-simulator-room/web-hero.jpg",
        "priority": 0.6,
        "changefreq": "yearly",
        "kind": "case",
        "index": True,
    },
    {
        "id": "case-waterfront",
        "path": "/work/waterfront-family-home",
        "file": "work/waterfront-family-home.html",
        "title": "Waterfront Family Home | Sonos & UniFi Case Study | LUMA",
        "description": "A relaxed coastal home on the water with discreet Sonos in-ceiling audio, Samsung TVs, and a UniFi network behind a clean equipment rack.",
        "h1": "Waterfront Family Home",
        "og_image": "/assets/photos/cases/waterfront-family-home/web-hero.jpg",
        "priority": 0.6,
        "changefreq": "yearly",
        "kind": "case",
        "index": True,
    },
    {
        "id": "case-family",
        "path": "/work/huge-family-house",
        "file": "work/huge-family-house.html",
        "title": "Huge Family House | Lighting Case Study | LUMA",
        "description": "A new-construction family estate with hidden cove LEDs, layered Lutron RadioRA 3 scenes, and designer keypads in every room.",
        "h1": "Huge Family House",
        "og_image": "/assets/photos/cases/huge-family/web-hero.jpg",
        "priority": 0.6,
        "changefreq": "yearly",
        "kind": "case",
        "index": True,
    },
    {
        "id": "case-modern",
        "path": "/work/modern-residence",
        "file": "work/modern-residence.html",
        "title": "Modern Residence | Five-Zone AV Case Study | LUMA",
        "description": "Five independent AV zones in a hillside home — entertainment room, living room, and three outdoor patios — unified under one control layer.",
        "h1": "Modern Residence",
        "og_image": "/assets/photos/proj-mr-exterior.jpg",
        "priority": 0.6,
        "changefreq": "yearly",
        "kind": "case",
        "index": True,
    },
    {
        "id": "case-bighouse",
        "path": "/work/big-modern-house",
        "file": "work/big-modern-house.html",
        "title": "Big Modern House | Whole-Home Integration Case Study | LUMA",
        "description": "16 audio zones, 6 video zones, a Dolby Atmos theater, and 80+ speakers from a single processor — documented for long-term ownership.",
        "h1": "Big Modern House",
        "og_image": "/assets/photos/proj-bm-exterior.jpg",
        "priority": 0.6,
        "changefreq": "yearly",
        "kind": "case",
        "index": True,
    },
]

ROUTES.extend(extra_routes())

NAV_LINKS = [
    ("/", "Home"),
    ("/lighting", "Lighting"),
    ("/shading", "Shading"),
    ("/theaters", "Home theaters"),
    ("/audio", "Audio & video"),
    ("/security", "Security"),
    ("/networking", "Networking"),
    ("/automation", "Automation"),
    ("/service-areas", "Service areas"),
    ("/journal", "Journal"),
    ("/luma-smart-home-sarasota", "LUMA Smart Home Sarasota"),
    ("/work", "Our work"),
    ("/budget", "Budget calculator"),
    ("/designers", "For designers & builders"),
    ("/about", "About"),
    ("/support", "Customer support"),
    ("/contact", "Contact"),
]

AREA_SERVED = [
    "Sarasota County, FL",
    "Manatee County, FL",
]

# regions such as "East of I-75" are not cities: keep them out of areaServed
AREA_CITIES = [f"{c['name']}, FL" for c in CITIES if not c.get("region")]
REGIONS = {c["id"]: c["county"] for c in CITIES if c.get("region")}


def esc(value: str) -> str:
    return (
        value.replace("&", "&amp;")
        .replace('"', "&quot;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def abs_url(path: str) -> str:
    if path.startswith("http"):
        return path
    return SITE + path


def route_path(page_id: str) -> str:
    for r in ROUTES:
        if r["id"] == page_id:
            return r["path"]
    if page_id == "home":
        return "/"
    return "/" + page_id


def md_to_html(text: str) -> str:
    parts: list[str] = []
    last = 0
    for m in LINK_RE.finditer(text):
        parts.append(esc(text[last : m.start()]))
        parts.append(f'<a href="{esc(route_path(m.group(2)))}">{esc(m.group(1))}</a>')
        last = m.end()
    parts.append(esc(text[last:]))
    return "".join(parts)


def local_business_node() -> dict:
    return {
        "@type": ["LocalBusiness", "HomeAndConstructionBusiness"],
        "@id": f"{SITE}/#business",
        "name": "LUMA Smart Home",
        "legalName": "Tegra-Media LLC",
        "url": f"{SITE}/",
        "telephone": PHONE,
        "email": EMAIL,
        "priceRange": "$$$",
        "image": abs_url("/assets/photos/sarasota-bay-house.jpg"),
        "logo": abs_url("/assets/favicon.svg"),
        "address": {
            "@type": "PostalAddress",
            "addressLocality": NAP["locality"],
            "addressRegion": NAP["region"],
            "addressCountry": NAP["country"],
        },
        "hasMap": MAPS_URL,
        "areaServed": [
            {"@type": "AdministrativeArea", "name": name} for name in AREA_SERVED
        ]
        + [{"@type": "City", "name": name} for name in AREA_CITIES],
        "openingHoursSpecification": [
            {
                "@type": "OpeningHoursSpecification",
                "dayOfWeek": [
                    "Monday",
                    "Tuesday",
                    "Wednesday",
                    "Thursday",
                    "Friday",
                    "Saturday",
                ],
                "opens": "09:00",
                "closes": "18:00",
            }
        ],
    }


def crumb_list(elements: list[tuple[str, str]]) -> dict:
    return {
        "@type": "BreadcrumbList",
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": i,
                "name": name,
                "item": abs_url(path),
            }
            for i, (name, path) in enumerate(elements, start=1)
        ],
    }


def json_ld(route: dict) -> str:
    page_url = abs_url(route["path"])
    kind = route.get("kind")
    graph: list[dict] = [local_business_node()]
    graph.append(
        {
            "@type": "WebSite",
            "@id": f"{SITE}/#website",
            "url": f"{SITE}/",
            "name": "LUMA Smart Home",
            "publisher": {"@id": f"{SITE}/#business"},
            "inLanguage": "en-US",
        }
    )
    webpage_type = "WebPage"
    if kind == "article":
        webpage_type = ["WebPage", "Article"]
    elif kind == "contact":
        webpage_type = "ContactPage"
    elif kind == "brand":
        webpage_type = "AboutPage"
    webpage: dict = {
        "@type": webpage_type,
        "@id": f"{page_url}#webpage",
        "url": page_url,
        "name": route["title"],
        "description": route["description"],
        "isPartOf": {"@id": f"{SITE}/#website"},
        "about": {"@id": f"{SITE}/#business"},
        "inLanguage": "en-US",
    }
    if route["path"] != "/":
        crumbs: list[tuple[str, str]] = [("Home", "/")]
        if kind in ("areas-hub", "city", "city-service"):
            crumbs.append(("Service Areas", "/service-areas"))
            if kind == "city":
                crumbs.append((route.get("city_name") or route["h1"], route["path"]))
            elif kind == "city-service":
                crumbs.append(
                    (route.get("city_name") or "City", f"/service-areas/{route['city']}")
                )
                crumbs.append((route["h1"], route["path"]))
        elif kind in ("journal-hub", "article"):
            crumbs.append(("Journal", "/journal"))
            if kind == "article":
                crumbs.append((route["h1"], route["path"]))
        elif kind == "brand":
            crumbs.append((route["h1"], route["path"]))
        else:
            crumbs.append((route["h1"], route["path"]))
        webpage["breadcrumb"] = crumb_list(crumbs)
    graph.append(webpage)

    if kind == "service":
        graph.append(
            {
                "@type": "Service",
                "name": route.get("service_name") or route["h1"],
                "description": route["description"],
                "provider": {"@id": f"{SITE}/#business"},
                "areaServed": [
                    {"@type": "AdministrativeArea", "name": name}
                    for name in AREA_SERVED
                ],
                "url": page_url,
            }
        )
    if kind == "city-service":
        graph.append(
            {
                "@type": "Service",
                "name": f"{route.get('service_name') or route['h1']} in {route.get('city_name')}",
                "description": route["description"],
                "provider": {"@id": f"{SITE}/#business"},
                "areaServed": (
                    {"@type": "Place", "name": f"{route.get('city_name')}, {REGIONS[route['city']]}, FL"}
                    if route.get("city") in REGIONS
                    else {"@type": "City", "name": f"{route.get('city_name')}, FL"}
                ),
                "url": page_url,
            }
        )
    if kind == "article":
        graph.append(
            {
                "@type": "Article",
                "headline": route["h1"],
                "description": route["description"],
                "image": abs_url(route["og_image"]),
                "datePublished": route.get("datePublished", "2026-08-24"),
                "dateModified": route.get("datePublished", LASTMOD),
                "author": {"@id": f"{SITE}/#business"},
                "publisher": {"@id": f"{SITE}/#business"},
                "mainEntityOfPage": {"@id": f"{page_url}#webpage"},
                "inLanguage": "en-US",
                "articleBody": " ".join(LINK_RE.sub(r"\1", p) for p in (route.get("paragraphs") or [])),
            }
        )
    if kind == "brand":
        graph.append(
            {
                "@type": "FAQPage",
                "mainEntity": [
                    {
                        "@type": "Question",
                        "name": "Is LUMA Smart Home the same as luma.com?",
                        "acceptedAnswer": {
                            "@type": "Answer",
                            "text": "No. luma.com is an events platform. LUMA Smart Home (lumasmarthome.com) is a Sarasota, Florida residential technology studio.",
                        },
                    },
                    {
                        "@type": "Question",
                        "name": "Is this Luma AI or Luma Labs?",
                        "acceptedAnswer": {
                            "@type": "Answer",
                            "text": "No. Luma AI (lumalabs.ai) builds generative video tools. LUMA Smart Home installs lighting, shades, audio, security, and Wi-Fi in Gulf Coast homes.",
                        },
                    },
                    {
                        "@type": "Question",
                        "name": "Do you sell Snap One Luma cameras?",
                        "acceptedAnswer": {
                            "@type": "Answer",
                            "text": "No. Snap One's Luma is a camera hardware line. When LUMA Smart Home specs cameras, we use on-premise UniFi Protect.",
                        },
                    },
                ],
            }
        )
    payload = {"@context": "https://schema.org", "@graph": graph}
    return json.dumps(payload, ensure_ascii=False, indent=2)


def noscript_block(route: dict) -> str:
    extra = ""
    for para in route.get("paragraphs") or []:
        extra += f"    <p>{md_to_html(para)}</p>\n"
    grouped: dict[str, list[tuple[str, str]]] = {
        "Studio": [],
        "Solutions": [],
        "Service areas": [],
        "Journal": [],
    }
    for r in ROUTES:
        if not r.get("index", True):
            continue
        kind = r.get("kind")
        item = (r["path"], r.get("h1") or r["title"])
        if kind in ("service",):
            grouped["Solutions"].append(item)
        elif kind in ("areas-hub", "city", "city-service"):
            grouped["Service areas"].append(item)
        elif kind in ("journal-hub", "article"):
            grouped["Journal"].append(item)
        else:
            grouped["Studio"].append(item)
    nav_chunks = []
    for label, items in grouped.items():
        lis = "\n".join(
            f'        <li><a href="{esc(href)}">{esc(name)}</a></li>' for href, name in items
        )
        nav_chunks.append(f"      <p><strong>{esc(label)}</strong></p>\n      <ul>\n{lis}\n      </ul>")
    nav = "\n".join(nav_chunks)
    nap = (
        f'    <p><a href="{esc(MAPS_URL)}" rel="noopener">{esc(NAP["mapsLabel"])}</a></p>\n'
    )
    return f"""<noscript>
  <header class="seo-noscript">
    <p><a href="/">LUMA Smart Home</a> · Sarasota, FL · <a href="{esc(NAP["telHref"])}">{esc(NAP["telephoneDisplay"])}</a> · <a href="mailto:{esc(EMAIL)}">{esc(EMAIL)}</a></p>
    <h1>{esc(route["h1"])}</h1>
    <p>{esc(route["description"])}</p>
{extra}{nap}    <nav aria-label="All pages">
{nav}
    </nav>
  </header>
</noscript>"""


# The contact form is rendered by React, which Netlify's deploy-time parser
# never sees. This hidden twin registers the form and its fields; the SPA
# posts to it with form-name=contact. A field missing here is dropped.
CONTACT_FIELDS = [
    "first_name", "last_name", "email", "phone", "address", "city", "zip",
    "inquiry", "systems", "message", "preferred_contact", "heard_from",
    "source_page",
]


# The inline "Free camera plan" form on the camera pages (CameraQuoteForm in
# js/app.js) posts with form-name=camera-quote. Registered on every page that
# shows it.
CAMERA_QUOTE_FIELDS = [
    "name", "phone", "email", "property_type", "cameras", "city", "message",
    "package", "page", "offer",
]
CAMERA_QUOTE_PAGES = {"security"} | {
    f"sa-{r['city']}-{r['service']}" for r in CITY_SERVICES if r.get("camera")
}

# The lighting calculators post their leads the same way.
QUOTE_FIELDS = [
    "name", "email", "phone", "style", "yard", "lights", "estimate", "parts",
    "source_page",
]
QUOTE_FORMS = {
    "permanent-lighting": "permanent-lighting-quote",
    "landscape-lighting": "landscape-lighting-quote",
}


# Window photos for a shade price range (ShadePhotoForm in js/app.js), on the
# city shade pages with "layout": "sun". Netlify keeps one file per field.
SHADE_PHOTO_FIELDS = ["windows", "facing", "name", "phone", "email", "city", "message", "source_page"]
AGENT_REQUEST_FIELDS = ["service", "city", "name", "phone", "email", "message", "source_page"]
PROJECT_PHOTO_FIELDS = ["service", "scope", "city", "name", "phone", "email", "message", "source_page"]
SUN_PAGES = {f"sa-{r['city']}-{r['service']}" for r in CITY_SERVICES if r.get("layout") == "sun"}


# Email subject; leadSubject() in js/app.js fills in the details.
LEAD_SUBJECT = '<input type="hidden" name="subject" data-remove-prefix value="LUMA lead: website form">'


def netlify_form(route: dict) -> str:
    out = ""
    if route["id"] in SUN_PAGES:
        inputs = "".join(f'<input name="{f}">' for f in SHADE_PHOTO_FIELDS)
        files = "".join(f'<input type="file" name="photo{i}">' for i in range(1, 5))
        out += (
            '<form name="shade-photo-quote" data-netlify="true" netlify-honeypot="bot-field" enctype="multipart/form-data" hidden>'
            f'<input name="bot-field">{LEAD_SUBJECT}{inputs}{files}</form>\n'
        )
    if route["id"] == "contact":
        # Quote requests an AI assistant sends through /mcp (request_quote).
        inputs = "".join(f'<input name="{f}">' for f in AGENT_REQUEST_FIELDS)
        out += (
            '<form name="agent-request" data-netlify="true" netlify-honeypot="bot-field" hidden>'
            f'<input name="bot-field">{LEAD_SUBJECT}{inputs}</form>\n'
        )
        # Photos or a plan from any service or city page (LxForm in js/app.js).
        inputs = "".join(f'<input name="{f}">' for f in PROJECT_PHOTO_FIELDS)
        files = "".join(f'<input type="file" name="photo{i}">' for i in range(1, 5))
        out += (
            '<form name="project-photos" data-netlify="true" netlify-honeypot="bot-field" enctype="multipart/form-data" hidden>'
            f'<input name="bot-field">{LEAD_SUBJECT}{inputs}{files}</form>\n'
        )
        inputs = "".join(f'<input name="{f}">' for f in CONTACT_FIELDS)
        out += (
            '<form name="contact" data-netlify="true" netlify-honeypot="bot-field" hidden>'
            f'<input name="bot-field">{LEAD_SUBJECT}{inputs}</form>\n'
        )
    if route["id"] in CAMERA_QUOTE_PAGES:
        inputs = "".join(f'<input name="{f}">' for f in CAMERA_QUOTE_FIELDS)
        out += (
            '<form name="camera-quote" data-netlify="true" netlify-honeypot="bot-field" hidden>'
            f'<input name="bot-field">{LEAD_SUBJECT}{inputs}</form>\n'
        )
    if route["id"] in QUOTE_FORMS:
        inputs = "".join(f'<input name="{f}">' for f in QUOTE_FIELDS)
        out += (
            f'<form name="{QUOTE_FORMS[route["id"]]}" data-netlify="true" netlify-honeypot="bot-field" hidden>'
            f'<input name="bot-field">{LEAD_SUBJECT}{inputs}</form>\n'
        )
    return out



def head_for(route: dict) -> str:
    canonical = abs_url(route["path"])
    # scripts/make-og.py writes a 1200x630 card per page; prefer it when present
    if (ROOT / "assets/og" / f"{route['id']}.jpg").exists():
        route = {**route, "og_image": f"/assets/og/{route['id']}.jpg"}
    og_image = abs_url(route["og_image"])
    og_dims = ('<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n'
               if route["og_image"].startswith("/assets/og/") else "")
    robots = "index,follow,max-image-preview:large" if route.get("index", True) else "noindex,follow"
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(route["title"])}</title>
<meta name="description" content="{esc(route["description"])}">
<link rel="canonical" href="{esc(canonical)}">
<meta name="robots" content="{robots}">
<meta name="theme-color" content="#0E3A46">
<meta name="author" content="Tegra-Media LLC">
<meta name="geo.region" content="US-FL">
<meta name="geo.placename" content="Sarasota">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preconnect" href="https://unpkg.com" crossorigin>
<meta property="og:site_name" content="LUMA Smart Home">
<meta property="og:type" content="{'article' if route.get('kind') == 'article' else 'website'}">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="{esc(route.get("og_title", route["title"]))}">
<meta property="og:description" content="{esc(route.get("og_description", route["description"]))}">
<meta property="og:url" content="{esc(canonical)}">
<meta property="og:image" content="{esc(og_image)}">
{og_dims}<meta property="og:image:alt" content="{esc(route["h1"])}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(route.get("og_title", route["title"]))}">
<meta name="twitter:description" content="{esc(route.get("og_description", route["description"]))}">
<meta name="twitter:image" content="{esc(og_image)}">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
<link rel="sitemap" type="application/xml" href="/sitemap.xml">
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..125,400..700&family=Cormorant+Garamond:wght@700&display=swap" onload="this.onload=null;this.rel='stylesheet'">
<noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..125,400..700&family=Cormorant+Garamond:wght@700&display=swap"></noscript>
<link rel="stylesheet" href="/css/spa.css">
<script type="application/ld+json">
{json_ld(route)}
</script>
<script src="https://unpkg.com/react@18.3.1/umd/react.production.min.js" integrity="sha384-DGyLxAyjq0f9SPpVevD6IgztCFlnMF6oW/XQGmfe+IsZ8TqEiDrcHkMLKI6fiB/Z" crossorigin="anonymous"></script>
<script src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js" integrity="sha384-gTGxhz21lVGYNMcdJOyq01Edg0jhn/c22nsx0kyqP0TxaV5WVdsSH1fSDUf5YJj1" crossorigin="anonymous"></script>
<script src="https://unpkg.com/@babel/standalone@7.29.0/babel.min.js" integrity="sha384-m08KidiNqLdpJqLq95G/LEi8Qvjl/xUYll3QILypMoQ65QorJ9Lvtp2RXYGBFj1y" crossorigin="anonymous"></script>
<script src="/js/seo-data.js"></script>
</head>
<body>
{noscript_block(route)}
<div id="root"></div>
{netlify_form(route)}<script>window.__LUMA_PAGE={json.dumps(route["id"])};</script>
<script type="text/babel" data-presets="react" src="/js/app.js"></script>
</body>
</html>
"""


def write_seo_data() -> None:
    payload = {
        "siteUrl": SITE,
        "routes": {
            r["id"]: {
                "id": r["id"],
                "path": r["path"],
                "title": r["title"],
                "description": r["description"],
                "kind": r.get("kind"),
                "city": r.get("city"),
                "service": r.get("service"),
                "h1": r.get("h1"),
            }
            for r in ROUTES
        },
    }
    # Also map legacy aliases so old ?p= and hash URLs still resolve.
    aliases = {
        "budget": "budget-calculator",
        "projects": "work",
        "our-work": "work",
        "serviceplans": "support",
        "service-plans": "support",
        "customer-support": "support",
        "builders": "designers",
    }
    text = (
        "/* Generated by scripts/generate-seo-pages.py — do not edit by hand. */\n"
        "window.LUMA_SEO = "
        + json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        + ";\n"
        "window.LUMA_SEO_ALIASES = "
        + json.dumps(aliases, ensure_ascii=False)
        + ";\n"
        "window.LUMA_GEO = "
        + json.dumps(geo_payload(), ensure_ascii=False, separators=(",", ":"))
        + ";\n"
    )
    (ROOT / "js" / "seo-data.js").write_text(text, encoding="utf-8")


def write_sitemap() -> None:
    # The build date is a placeholder: scripts/agent-files.mjs runs last and
    # replaces it with the day each page's content really changed.
    urls = []
    for r in ROUTES:
        if not r.get("index", True):
            continue
        urls.append(
            "  <url>\n"
            f"    <loc>{esc(abs_url(r['path']))}</loc>\n"
            f"    <lastmod>{LASTMOD}</lastmod>\n"
            f"    <changefreq>{esc(r['changefreq'])}</changefreq>\n"
            f"    <priority>{r['priority']:.1f}</priority>\n"
            "  </url>"
        )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(urls)
        + "\n</urlset>\n"
    )
    (ROOT / "sitemap.xml").write_text(xml, encoding="utf-8")


def write_robots() -> None:
    (ROOT / "robots.txt").write_text(
        "User-agent: *\n"
        # contentsignals.org: may be indexed and quoted by AI answers, not used to train models
        "Content-Signal: search=yes, ai-input=yes, ai-train=no\n"
        "Allow: /\n"
        "Disallow: /_archive/\n"
        "Disallow: /thank-you.html\n"
        "Disallow: /brochure.html\n"
        "\n"
        f"Sitemap: {SITE}/sitemap.xml\n",
        encoding="utf-8",
    )


def write_redirects() -> None:
    lines = [
        "# Generated by scripts/generate-seo-pages.py — plus legacy aliases.",
        "# Pretty HTML files exist for public paths; do not send them home.",
        "/projects           /work        301",
        "/projects.html      /work        301",
        "/testimonials       /work        301",
        "/our-work           /work        301",
        "/serviceplans       /support     301",
        "/service-plans      /support     301",
        "/customer-support   /support     301",
        "/builders           /designers   301",
        "/builders.html      /designers   301",
        "/budget-calculator  /budget      301",
        "/smart-home-demo    /automation  301",
        "/demo               /automation  301",
        "/demo.html          /automation  301",
        # "!" forces the rule: the file exists, and Netlify would serve it
        # with 200 instead of redirecting (shadowing).
        "/index.html         /            301!",
        "",
        "# Service area narrowed to Sarasota & Manatee Counties (2026-09)",
        "/service-areas/naples/*        /service-areas  301",
        "/service-areas/naples          /service-areas  301",
        "/service-areas/naples.html     /service-areas  301",
        "/service-areas/fort-myers/*    /service-areas  301",
        "/service-areas/fort-myers      /service-areas  301",
        "/service-areas/fort-myers.html /service-areas  301",
        "/service-areas/punta-gorda/*   /service-areas  301",
        "/service-areas/punta-gorda     /service-areas  301",
        "/service-areas/punta-gorda.html /service-areas 301",
        "",
        "# Duplicate .html URLs → canonical pretty paths.",
        "# Forced (301!): the .html files are real, so an unforced rule is",
        "# shadowed and the duplicate answers 200 (GSC: alternate page with",
        "# proper canonical tag).",
    ]
    skip_files = {"brochure.html", "404.html", "thank-you.html"}
    for r in ROUTES:
        file = r["file"]
        if file in skip_files:
            continue
        pretty = r["path"]
        html_url = "/" + file if not file.startswith("/") else file
        if pretty == "/":
            continue
        if html_url.rstrip("/") == pretty:
            continue
        lines.append(f"{html_url}  {pretty}  301!")
    (ROOT / "_redirects").write_text("\n".join(lines) + "\n", encoding="utf-8")


def write_404() -> None:
    wanted = [
        ("/", "Home"),
        ("/lighting", "Lighting"),
        ("/shading", "Shading"),
        ("/theaters", "Home theaters"),
        ("/audio", "Audio"),
        ("/security", "Security"),
        ("/networking", "Networking"),
        ("/automation", "Automation"),
        ("/service-areas", "Service areas"),
        ("/journal", "Journal"),
        ("/luma-smart-home-sarasota", "LUMA Smart Home Sarasota"),
        ("/work", "Our work"),
        ("/about", "About"),
        ("/contact", "Contact"),
    ]
    lis = "\n".join(f'    <li><a href="{esc(h)}">{esc(l)}</a></li>' for h, l in wanted)
    (ROOT / "404.html").write_text(
        f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found | LUMA Smart Home</title>
<meta name="robots" content="noindex,follow">
<link rel="stylesheet" href="/css/spa.css">
</head>
<body>
<main class="seo-noscript">
  <p><a href="/">LUMA Smart Home</a> · Sarasota, FL</p>
  <h1>That page is not on this site.</h1>
  <p>Try one of these — lighting, service areas, the journal, or contact.</p>
  <nav aria-label="Useful pages"><ul>
{lis}
  </ul></nav>
</main>
</body>
</html>
""",
        encoding="utf-8",
    )


def write_pages() -> None:
    # Shared SPA is loaded from /js/app.js so each HTML shell stays small.
    # Babel standalone fetches that file (connect-src 'self' in netlify.toml).
    for r in ROUTES:
        dest = ROOT / r["file"]
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(head_for(r), encoding="utf-8")
        print(f"[ok] {r['file']}  →  {r['path']}")


def main() -> None:
    write_seo_data()
    write_pages()
    write_sitemap()
    write_robots()
    write_redirects()
    write_404()
    print(f"[ok] wrote {len(ROUTES)} HTML shells, sitemap.xml, robots.txt, _redirects, 404.html, js/seo-data.js")


if __name__ == "__main__":
    main()
