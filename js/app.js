const {useState, useEffect, useRef} = React;

/* ─── PATH ROUTING (crawlable URLs, not ?p=) ─── */
const ROUTE_KEYS = new Set(['home','shading','theaters','automation','audio','security','networking','lighting','permanent-lighting','landscape-lighting','designers','contact','budget-calculator','work','about','support','case-modern','case-bighouse','case-spacious','case-urban','case-family','case-waterfront','case-golf','case-permanent']);

function knownPages(){
  const keys = new Set(ROUTE_KEYS);
  try {
    Object.keys((window.LUMA_SEO && window.LUMA_SEO.routes) || {}).forEach(k=>keys.add(k));
  } catch(e) {}
  return keys;
}
function isKnownPage(id){
  return !!id && knownPages().has(id);
}
function geoData(){
  return window.LUMA_GEO || {cities:{}, services:{}, cityServices:{}, articles:{}, articleOrder:[], nap:{}, hub:{}, journalHub:{}, brand:{}};
}
function napInfo(){
  const nap = geoData().nap || {};
  const telephoneDisplay = nap.telephoneDisplay || '+1 (941) 431-4640';
  const email = nap.email || 'hello@lumasmarthome.com';
  const hours = nap.hours || 'Mon–Sat · 9am – 6pm';
  const area = nap.area || 'Sarasota & Manatee Counties';
  const telHref = nap.telHref || ('tel:' + String(nap.telephone || '+19414314640').replace(/[^\d+]/g, ''));
  const mailHref = 'mailto:' + email;
  const mapsUrl = nap.mapsUrl || 'https://www.google.com/maps/search/?api=1&query=LUMA+Smart+Home+Sarasota+FL';
  const mapsLabel = nap.mapsLabel || 'Find us on Google Maps';
  return Object.assign({}, nap, {telephoneDisplay, email, hours, area, telHref, mailHref, mapsUrl, mapsLabel});
}
/* Subject of the email Netlify sends for a form. "LUMA lead" always comes first,
   so one mail filter can put every website request in one folder. */
const LEAD_NAMES = {'shade-photo-quote':'window photos', 'camera-quote':'cameras', 'project-photos':'price range request', 'landscape-lighting-quote':'landscape lighting', 'permanent-lighting-quote':'permanent lighting'};
function leadSubject(data){
  const who = data.get('name') || [data.get('first_name'), data.get('last_name')].filter(Boolean).join(' ');
  const what = (data.get('service') && data.get('service') !== 'general' && data.get('service').replace(/-/g, ' ')) || LEAD_NAMES[data.get('form-name')] || data.get('inquiry') || 'contact form';
  data.set('subject', ['LUMA lead: ' + what, who, data.get('city')].filter(Boolean).join(', ').replace(/\s+/g, ' ').slice(0, 140));
}
function cityPageId(city){ return 'sa-'+city; }
function cityServicePageId(city, service){ return 'sa-'+city+'-'+service; }
function hasCityService(city, service){
  const g = geoData();
  return !!(g.cityServices && g.cityServices[city+'/'+service]);
}
function servicePageForCity(city, service){
  if (hasCityService(city, service)) return cityServicePageId(city, service);
  // a service without its own top-level page (business-security) points at its parent page
  const svc = (geoData().services || {})[service];
  return (svc && svc.page) || service;
}

function pathFor(page){
  const seo = window.LUMA_SEO;
  if (seo && seo.routes && seo.routes[page] && seo.routes[page].path) return seo.routes[page].path;
  if (page === 'home') return '/';
  return '/' + page;
}

function normalizePath(p){
  if (!p) return '/';
  p = String(p).split('?')[0].split('#')[0];
  p = p.replace(/\/index\.html$/, '/');
  p = p.replace(/\.html$/, '');
  p = p.replace(/\/+$/, '') || '/';
  return p;
}

function applySeo(page){
  const route = window.LUMA_SEO && window.LUMA_SEO.routes && window.LUMA_SEO.routes[page];
  if (!route) return;
  if (route.title) document.title = route.title;
  const desc = document.querySelector('meta[name="description"]');
  if (desc && route.description) desc.setAttribute('content', route.description);
  // Only when the address bar is this page: if the route table is stale (a
  // cached seo-data.js) the app can fall back to another page, and it must
  // never point the canonical of the URL Google fetched somewhere else.
  const here = normalizePath(window.location.pathname) === normalizePath(route.path);
  const canon = document.querySelector('link[rel="canonical"]');
  if (here && canon && window.LUMA_SEO.siteUrl) canon.setAttribute('href', window.LUMA_SEO.siteUrl + route.path);
  const ogUrl = document.querySelector('meta[property="og:url"]');
  if (here && ogUrl && window.LUMA_SEO.siteUrl) ogUrl.setAttribute('content', window.LUMA_SEO.siteUrl + route.path);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle && route.title) ogTitle.setAttribute('content', route.title);
}

function spaClick(e, page, navigate, extra){
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  if (extra) extra();
  navigate(page);
}

function NavLink({page, className, children, navigate, style, onNavigate, ...rest}){
  return (
    <a href={pathFor(page)} className={className} style={style}
      onClick={e=>spaClick(e, page, navigate, onNavigate)} {...rest}>
      {children}
    </a>
  );
}

const MD_LINK = /\[([^\]]+)\]\(([^)]+)\)/g;
function LinkedText({text, navigate}){
  if (!text) return null;
  const parts = [];
  let last = 0;
  let m;
  const re = new RegExp(MD_LINK.source, 'g');
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push(<NavLink key={'l'+i++} page={m[2]} navigate={navigate} className="inline-link">{m[1]}</NavLink>);
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function RelatedLinks({page, navigate}){
  const items = (geoData().related && geoData().related[page]) || [];
  if (!items.length) return null;
  return (
    <section className="related-links" aria-label="Related pages">
      <div className="related-links-inner">
        <div className="sec-label" style={{textAlign:'left'}}>Keep reading</div>
        <div className="geo-chip-row">
          {items.map(it=>(
            <NavLink key={it.id} page={it.id} navigate={navigate} className="geo-chip">{it.label}</NavLink>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── PHOTO URLS ─── */
// Local assets: /assets/photos/ — bump ?v= when you replace files (cache bust).
// Every .jpg/.png under assets/ has a .webp twin (scripts/make-webp.py).
const lu = (path) => path.replace(/\.(jpe?g|png)$/i, '.webp') + '?v=21';
const PHOTOS = {
  lighting:    lu('/assets/photos/interior-dining-warm.jpg'),
  window:      lu('/assets/photos/hero-shading.jpg'),
  theater:     lu('/assets/photos/hero-theater.jpg'),
  security:    lu('/assets/photos/hero-security-v2.jpg'),
  audio:       lu('/assets/photos/hero-audio-hifi.jpg'),
  networking:  lu('/assets/photos/hero-networking.jpg'),
  automation:  lu('/assets/photos/hero-automation.jpg'),

  heroHome:        lu('/assets/photos/sarasota-bay-house.jpg'),
  permanentHero:   lu('/assets/photos/permanent-warm.jpg'),
  permanentHoliday:lu('/assets/photos/permanent-holiday.jpg'),
  permDay:         lu('/assets/photos/permanent-day.jpg'),
  permWarm:        lu('/assets/photos/permanent-warm.jpg'),
  permGameday:     lu('/assets/photos/permanent-gameday.jpg'),
  permSecurity:    lu('/assets/photos/permanent-security.jpg'),
  permEaveDay:     lu('/assets/photos/permanent-eave-day.jpg'),
  permEaveNight:   lu('/assets/photos/permanent-eave-night.jpg'),
  landWhite:       lu('/assets/photos/landscape-white.jpg'),
  landColor:       lu('/assets/photos/landscape-color.jpg'),
  tradeFlatlay:    lu('/assets/photos/trade-flatlay.jpg'),
  workBayfront:    lu('/assets/photos/work-bayfront.jpg'),
  workFamily:      lu('/assets/photos/work-family.jpg'),
  workRebuild:     lu('/assets/photos/work-rebuild.jpg'),
  heroSplash:      lu('/assets/photos/sarasota-downtown-bayfront.jpg'),
  heroAbout:       lu('/assets/photos/sarasota-marina.jpg'),
  heroShading:     lu('/assets/photos/hero-shading.jpg'),
  heroLighting:    lu('/assets/photos/lighting-lutron-hero.jpg'),
  lightingKetra:   lu('/assets/photos/lighting-scene.jpg'),
  lightingRania:   lu('/assets/photos/interior-recessed-warm.jpg'),
  handPhone:       lu('/assets/photos/hand-phone.jpg'),
  handPanel:       lu('/assets/photos/hand-panel.jpg'),
  handTheater:     lu('/assets/photos/hand-theater.jpg'),
  lightingDay:     lu('/assets/photos/lighting-day.jpg'),
  shadeFascia:     lu('/assets/photos/shade-fascia.jpg'),
  lightingLumaris: lu('/assets/photos/interior-living-fl.jpg'),
  heroDesigners:   lu('/assets/photos/hero-designers-new.jpg'),
  lumaVan:         lu('/assets/photos/luma-van.jpg'),
  theaterCinema:   lu('/assets/photos/theater-cinema.jpg'),
  theaterLiving:   lu('/assets/photos/theater-living.jpg'),
  theaterMedia:    lu('/assets/photos/theater-media.jpg'),

  moment1: lu('/assets/photos/shade-open.jpg'),
  moment2: lu('/assets/photos/shade-closed.jpg'),
  moment3: lu('/assets/photos/gulf-sunset.jpg'),
  moment4: lu('/assets/photos/scene-night.jpg'),

  theaterAnamorphic:    lu('/assets/photos/hero-theater.jpg'),
  theaterRoom:          lu('/assets/photos/hero-theater.jpg'),
  projectBayfront:      lu('/assets/photos/waterfront-lanai.jpg'),
  projectWarmInterior:  lu('/assets/photos/lighting-scene.jpg'),
  projectArchitectural: lu('/assets/photos/designers-chandelier.jpg'),
  gulfSunset:           lu('/assets/photos/gulf-sunset.jpg'),

  automationHero:     lu('/assets/photos/hero-automation.jpg'),
  automationKeypad:   lu('/assets/photos/lighting-lutron-hero.jpg'),
  projectAutomation1: lu('/assets/photos/networking-rack.jpg'),
  projectAutomation2: lu('/assets/photos/waterfront-lanai.jpg'),
  projectAutomation3: lu('/assets/photos/scene-midday.jpg'),

  audioHero:      lu('/assets/photos/hero-audio-hifi.jpg'),
  audioInvisible: lu('/assets/photos/audio-system.jpg'),
  securityHero:   lu('/assets/photos/hero-security-v2.jpg'),
  securityFootage:lu('/assets/photos/cam-nvr.jpg'),

  installDome:      lu('/assets/photos/cam-dome.jpg'),
  installDoorbell:  lu('/assets/photos/cam-doorbell.jpg'),
  installNvr:       lu('/assets/photos/cam-nvr.jpg'),
  installPanel:     lu('/assets/photos/cam-panel.jpg'),
  installDock:      lu('/assets/photos/cam-dock.jpg'),
  installPhone:     lu('/assets/photos/cam-phone.jpg'),
  installBullet:    lu('/assets/photos/cam-bullet.jpg'),
  installTablet:    lu('/assets/photos/wall-tablet.jpg'),
  networkingHero:   lu('/assets/photos/hero-networking.jpg'),
  networkingRack:   lu('/assets/photos/networking-rack.jpg'),
  netAP:            lu('/assets/photos/net-wifi-ap.jpg'),
  netSwitch:        lu('/assets/photos/net-switch.jpg'),
  netPatch:         lu('/assets/photos/net-patch.jpg'),
  netRack:          lu('/assets/photos/net-tech.jpg'),
  projectModernVilla: lu('/assets/photos/waterfront-lanai.jpg'),
  projectLuxuryPool:  lu('/assets/photos/gulf-sunset.jpg'),
  heroWork:           lu('/assets/photos/sarasota-sunset.jpg'),
  projMrExterior:     lu('/assets/photos/proj-mr-exterior.jpg'),
  projBmExterior:     lu('/assets/photos/proj-bm-exterior.jpg'),
  projBmTv:           lu('/assets/photos/proj-bm-tv.jpg'),
  projBmLiving:       lu('/assets/photos/proj-bm-living.jpg'),
  projBmRack:         lu('/assets/photos/proj-bm-rack.jpg'),
  projBmPatio:        lu('/assets/photos/proj-bm-patio.jpg'),
  projBmGameroom:     lu('/assets/photos/proj-bm-gameroom.jpg'),
  projBmKef:          lu('/assets/photos/proj-bm-kef.jpg'),
  projBmControl:      lu('/assets/photos/proj-bm-control.jpg'),
  projMrTv:           lu('/assets/photos/proj-mr-tv-fireplace.jpg'),
  projMrLiving:       lu('/assets/photos/proj-mr-living-view.jpg'),
  projMrAvRoom:       lu('/assets/photos/proj-mr-av-room.jpg'),
  projMrPatio:        lu('/assets/photos/proj-mr-patio.jpg'),
  projectLido:        lu('/assets/photos/sarasota-lido-day.jpg'),
  projectBridge:      lu('/assets/photos/sarasota-ringling-bridge.jpg'),
  projectIsland:      lu('/assets/photos/sarasota-turtle-aerial.jpg'),

  'lit-cove':         lu('/assets/photos/fl-golden-hour.jpg'),
  'lit-keypad':       lu('/assets/photos/lighting-lutron-hero.jpg'),
  'lit-pendants':     lu('/assets/photos/designers-chandelier.jpg'),
  'lit-app':          lu('/assets/photos/scene-midday.jpg'),
  'lit-lanai-fl':     lu('/assets/photos/waterfront-lanai.jpg'),
  lightingDining:     lu('/assets/photos/interior-dining-warm.jpg'),
  heroModernHome:     lu('/assets/photos/hero-modern-home.jpg'),

  /* ── Case study: Spacious Modern (Sonos · WattBox · UniFi) ── */
  caseSpHero:         lu('/assets/photos/cases/spacious-modern/web-hero.jpg'),
  caseSpVan:          lu('/assets/photos/cases/spacious-modern/web-van.jpg'),
  caseSpCeiling:      lu('/assets/photos/cases/spacious-modern/web-ceiling-speakers.jpg'),
  caseSpSceneA:       lu('/assets/photos/cases/spacious-modern/web-scene-a.jpg'),
  caseSpSceneB:       lu('/assets/photos/cases/spacious-modern/web-scene-b.jpg'),

  /* ── Case study: Urban Home (B&W · UniFi · 7.1.2) ── */
  caseUrHero:         lu('/assets/photos/cases/urban-home/web-hero.jpg'),
  caseUrPool:         lu('/assets/photos/cases/urban-home/web-pool-audio.jpg'),
  caseUrRack:         lu('/assets/photos/cases/urban-home/web-rack.jpg'),
  caseUrSpeakerDetail:lu('/assets/photos/cases/urban-home/web-speaker-detail.jpg'),
  caseUrInWall:       lu('/assets/photos/cases/urban-home/web-in-wall-speaker.jpg'),

  /* ── Case study: Huge Family House (architectural lighting) ── */
  caseHfHero:         lu('/assets/photos/cases/huge-family/web-hero.jpg'),
  caseHfGreatRoom:    lu('/assets/photos/cases/huge-family/web-great-room.jpg'),
  caseHfLedCove:      lu('/assets/photos/cases/huge-family/web-led-cove.jpg'),
  caseHfLedDetail:    lu('/assets/photos/cases/huge-family/web-led-detail.jpg'),
  caseHfShower:       lu('/assets/photos/cases/huge-family/web-shower-niche.jpg'),

  /* ── Case study: Golf Simulator Room (Uneekor EYE XO2 · turnkey room) ── */
  caseGfHero:         lu('/assets/photos/cases/golf-simulator-room/web-hero.jpg'),
  casePrHero:         lu('/assets/photos/cases/permanent-roofline/web-hero.jpg'),
  casePrDay:          lu('/assets/photos/cases/permanent-roofline/web-day.jpg'),
  casePrKits:         lu('/assets/photos/cases/permanent-roofline/web-kits.jpg'),
  casePrPurple:       lu('/assets/photos/cases/permanent-roofline/web-purple.jpg'),
  casePrTeal:         lu('/assets/photos/cases/permanent-roofline/web-teal.jpg'),
  casePrRed:          lu('/assets/photos/cases/permanent-roofline/web-red.jpg'),
  casePrDecember:     lu('/assets/photos/cases/permanent-roofline/web-december.jpg'),
  caseGfRoom:         lu('/assets/photos/cases/golf-simulator-room/web-room.jpg'),
  caseGfEnclosure:    lu('/assets/photos/cases/golf-simulator-room/web-enclosure.jpg'),
  caseGfScreen:       lu('/assets/photos/cases/golf-simulator-room/web-screen.jpg'),
  caseGfTee:          lu('/assets/photos/cases/golf-simulator-room/web-tee.jpg'),

  /* ── Case study: Waterfront Family Home (Sonos · Samsung · UniFi) ── */
  caseWfHero:         lu('/assets/photos/cases/waterfront-family-home/web-hero.jpg'),
  caseWfLivingTv:     lu('/assets/photos/cases/waterfront-family-home/web-living-tv.jpg'),
  caseWfKitchen:      lu('/assets/photos/cases/waterfront-family-home/web-kitchen.jpg'),
  caseWfOutdoor:      lu('/assets/photos/cases/waterfront-family-home/web-outdoor-speaker.jpg'),
  caseWfDining:       lu('/assets/photos/cases/waterfront-family-home/web-dining.jpg'),
  caseWfRack:         lu('/assets/photos/cases/waterfront-family-home/web-rack.jpg'),
};

/* ─── ICON PATHS ─── */
const serviceIcons = {
  lighting: <g fill="none" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="15" cy="13" r="5"/><path d="M12.5 18.5h5M13 20.5h4"/><line x1="15" y1="6.5" x2="15" y2="5.5"/><line x1="19.5" y1="8.5" x2="20.3" y2="7.7"/><line x1="21" y1="13" x2="22" y2="13"/><line x1="10.5" y1="8.5" x2="9.7" y2="7.7"/><line x1="9" y1="13" x2="8" y2="13"/></g>,
  window:   <g fill="none" stroke="white" strokeWidth="1.4" strokeLinecap="round"><rect x="8" y="7" width="14" height="17" rx="1"/><line x1="8" y1="11.5" x2="22" y2="11.5"/><line x1="8" y1="15.5" x2="22" y2="15.5"/><line x1="8" y1="19.5" x2="22" y2="19.5"/><line x1="15" y1="23" x2="15" y2="25"/><circle cx="15" cy="25.5" r="1" fill="white" stroke="none"/></g>,
  theater:  <g fill="none" stroke="white" strokeWidth="1.4" strokeLinecap="round"><rect x="5" y="7" width="20" height="13" rx="1.5"/><polygon points="12.5,10.5 12.5,16.5 19.5,13.5" fill="rgba(255,255,255,.8)" stroke="none"/><line x1="9" y1="22" x2="21" y2="22"/><line x1="14" y1="20" x2="16" y2="22"/></g>,
  security: <g fill="none" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 4.5L7 8v6c0 4.8 3.5 8.5 8 10 4.5-1.5 8-5.2 8-10V8L15 4.5z"/><path d="M11.5 13.5l2.5 2.5 4.5-5"/></g>,
  audio:    <g fill="none" stroke="white" strokeWidth="1.4" strokeLinecap="round"><path d="M9 11.5h3l3.5-4.5v16.5L12 19H9V11.5z"/><path d="M18 11a5 5 0 010 8"/><path d="M20 8.5a8.5 8.5 0 010 13"/></g>,
  networking:<g fill="none" stroke="white" strokeWidth="1.4" strokeLinecap="round"><path d="M5.5 11A12.8 12.8 0 0124.5 11" strokeOpacity=".4"/><path d="M8 14a10 10 0 0114 0" strokeOpacity=".65"/><path d="M10.5 17a6.5 6.5 0 019 0" strokeOpacity=".88"/><circle cx="15" cy="21" r="1.8" fill="white" stroke="none"/></g>,
  permanent:<g fill="none" stroke="white" strokeWidth="1.4" strokeLinecap="round"><path d="M4 10h22"/><circle cx="8" cy="14" r="1.6" fill="white" stroke="none"/><circle cx="15" cy="14" r="1.6" fill="white" stroke="none"/><circle cx="22" cy="14" r="1.6" fill="white" stroke="none"/><path d="M8 17v4M15 17v6M22 17v4" strokeOpacity=".6"/></g>,
  automation:<g fill="none" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="5,15 15,6 25,15"/><path d="M8.5 14.5v8.5h5.5v-5h2v5h5.5v-8.5"/><circle cx="22" cy="9" r="3" fill="rgba(15,96,115,.9)" stroke="white" strokeWidth="1.1"/><line x1="22" y1="7.4" x2="22" y2="10.6" strokeWidth=".9"/><line x1="20.4" y1="9" x2="23.6" y2="9" strokeWidth=".9"/></g>,
};

function HexIcon({type='lighting', size=30, color='#0F6073'}) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30">
      <polygon points="15,0 27.99,7.5 27.99,22.5 15,30 2.01,22.5 2.01,7.5" fill={color}/>
      {serviceIcons[type]||serviceIcons.automation}
    </svg>
  );
}

/* ─── SERVICES DATA ─── */
const services = [
  {id:'lighting',   name:'Lighting Control',          sub:'Lutron · Ketra · scenes in every room', page:'lighting'},
  {id:'window',     name:'Window Treatments',          sub:'Motorized shades & drapery',           page:'shading'},
  {id:'theater',    name:'Home Theaters',              sub:'Calibrated rooms · cinema seating',    page:'theaters'},
  {id:'security',   name:'Security & Surveillance',    sub:'On-prem cameras · no monthly fees',    page:'security'},
  {id:'camsrq',     name:'Security Cameras Sarasota',   sub:'Homes · UniFi 4K · no monthly fees',    page:'sa-sarasota-security'},
  {id:'audio',      name:'Audio & Video',              sub:'Whole-home audio · indoor + lanai',    page:'audio'},
  {id:'networking', name:'Networking',                  sub:'Wi-Fi 6 / 7 · enterprise-grade',       page:'networking'},
  {id:'automation', name:'Home Automation',             sub:'Daily routines · one tap',             page:'automation'},
  {id:'permanent',  name:'Permanent Outdoor Lighting',  sub:'Roofline LEDs · warm white to holiday',  page:'permanent-lighting'},
  {id:'business',   name:'Business Security Cameras',   sub:'Offices · shops · no monthly fees',     page:'sa-sarasota-business-security'},
  {id:'landscape',  name:'Landscape Lighting',  sub:'Palms, paths, pool · brass fixtures',  page:'landscape-lighting'},
];
// the business and Sarasota camera entries reuse the security icon and preview photo
serviceIcons.business = serviceIcons.camsrq = serviceIcons.security;
PHOTOS.business = PHOTOS.camsrq = PHOTOS.security;

/* ─── MEGA DROPDOWN ─── */
function MegaDropdown({active, hoverId, setHoverId, navigate}) {
  const half  = Math.ceil(services.length/2);
  const left  = services.slice(0,half);
  const right = services.slice(half);
  const hovered = services.find(s=>s.id===hoverId)||services[0];
  return (
    <div className={`dropdown-wrap${active?' open':''}`}>
      <div className="dropdown-inner">
        <div className="dropdown-col">
          {left.map(s=>(
            <NavLink key={s.id} page={s.page} navigate={navigate}
              className={`dd-item${hoverId===s.id?' active':''}`}
              onMouseEnter={()=>setHoverId(s.id)}>
              <HexIcon type={s.id} size={30} color={hoverId===s.id?'#0B4858':'#0F6073'}/>
              <div className="dd-text"><strong className="dd-name">{s.name}</strong><p>{s.sub}</p></div>
            </NavLink>
          ))}
        </div>
        <div className="dropdown-col">
          {right.map(s=>(
            <NavLink key={s.id} page={s.page} navigate={navigate}
              className={`dd-item${hoverId===s.id?' active':''}`}
              onMouseEnter={()=>setHoverId(s.id)}>
              <HexIcon type={s.id} size={30} color={hoverId===s.id?'#0B4858':'#0F6073'}/>
              <div className="dd-text"><strong className="dd-name">{s.name}</strong><p>{s.sub}</p></div>
            </NavLink>
          ))}
        </div>
        <div className="dropdown-col">
          <div className="dd-preview">
            <img loading="lazy" decoding="async" src={PHOTOS[hovered.id]} alt={hovered.name}/>
            <div className="dd-preview-overlay">
              <div className="dd-preview-tag">Live Preview</div>
              <div className="dd-preview-name">{hovered.name}</div>
            </div>
          </div>
        </div>
        <div className="dd-foot">
          <NavLink page="service-areas" navigate={navigate} className="dd-foot-link">Service areas by city →</NavLink>
          <NavLink page="journal" navigate={navigate} className="dd-foot-link">Journal →</NavLink>
        </div>
      </div>
    </div>
  );
}

/* ─── NAV ─── */
function Nav({navigate}) {
  /* The reference's header: transparent over a dark hero with white type,
     solid once you scroll or on a page with no hero; plain 18px links, one
     dropdown, two pills on the right. The mobile panel is a flat list with
     a single accordion for Solutions, the phone, and the same two pills. */
  const [ddOpen, setDdOpen] = useState(false);
  const [hoverId, setHoverId] = useState('lighting');
  const [mobOpen, setMobOpen] = useState(false);
  const [solOpen, setSolOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef(null);
  useEffect(()=>{
    const h = e=>{if(navRef.current&&!navRef.current.contains(e.target))setDdOpen(false);};
    document.addEventListener('mousedown',h);
    const f = ()=>{ setScrolled(window.scrollY>40); setDdOpen(false); };
    const k = e=>{ if (e.key==='Escape') setDdOpen(false); };
    window.addEventListener('scroll',f,{passive:true}); document.addEventListener('keydown',k);
    setScrolled(window.scrollY>40);
    return()=>{document.removeEventListener('mousedown',h);window.removeEventListener('scroll',f);document.removeEventListener('keydown',k);};
  },[]);
  /* hover opens and closes the menu on a mouse; a tap still toggles it */
  const hoverable = ()=> window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const closeTimer = useRef(null);
  const openDd  = ()=>{ if (!hoverable()) return; clearTimeout(closeTimer.current); setDdOpen(true); };
  const closeDd = ()=>{ if (!hoverable()) return; clearTimeout(closeTimer.current); closeTimer.current = setTimeout(()=>setDdOpen(false), 140); };
  useEffect(()=>{
    document.body.style.overflow = mobOpen ? 'hidden' : '';
    return ()=>{ document.body.style.overflow=''; };
  },[mobOpen]);
  useEffect(()=>{
    try { const v = new URLSearchParams(window.location.search).get('menu'); if (v === '1' || v === 'open') setMobOpen(true); } catch(_) {}
  },[]);
  const nap = napInfo();
  const close = ()=>{setMobOpen(false);setSolOpen(false);};
  const LINKS = [
    {label:'Work', page:'work'},
    {label:'Service Areas', page:'service-areas'},
    {label:'Journal', page:'journal'},
    {label:'About', page:'about'},
  ];
  return (
    <div ref={navRef} className={`nav-shell${scrolled?' nav--solid':''}`} onMouseLeave={closeDd}>
      <nav className="nav">
        <NavLink page="home" navigate={navigate} className="nav-logo" aria-label="LUMA Smart Home home">
          <div className="logo-dot"/>
          <div className="logo-text">
            <span className="logo-luma">LUMA</span>
            <span className="logo-sub">Smart Home</span>
          </div>
        </NavLink>
        <div className="nav-links">
          <button type="button" className={`nav-link nav-link--dd${ddOpen?' open':''}`} onClick={()=>setDdOpen(v=>!v)} onMouseEnter={openDd} aria-expanded={ddOpen} aria-haspopup="true">
            Solutions
            <svg className={`chevron${ddOpen?' open':''}`} width="12" height="8" viewBox="0 0 12 8" fill="none"><path d="M1 1l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
          </button>
          {LINKS.map(({label,page})=>(
            <NavLink key={page} page={page} navigate={navigate} className="nav-link" onMouseEnter={closeDd}>{label}</NavLink>
          ))}
        </div>
        <div className="nav-actions">
          <NavLink page="support" navigate={navigate} className="nav-pill nav-pill--ghost">Customer Support</NavLink>
          <NavLink page="contact" navigate={navigate} className="nav-pill nav-pill--solid">Contact</NavLink>
        </div>
        <button type="button" className={`nav-burger${mobOpen?' open':''}`} onClick={()=>setMobOpen(v=>!v)} aria-label="Toggle menu" aria-expanded={mobOpen}>
          <span/><span/><span/>
        </button>
      </nav>
      <div onMouseEnter={openDd}>
        <MegaDropdown active={ddOpen} hoverId={hoverId} setHoverId={setHoverId} navigate={p=>{navigate(p);setDdOpen(false)}}/>
      </div>

      {/* MOBILE PANEL */}
      <div className={`nav-mobile-panel${mobOpen?' open':''}`}>
        <div className="nav-mobile-head">
          <NavLink page="home" navigate={navigate} className="nav-logo" onNavigate={close} aria-label="LUMA Smart Home home">
            <div className="logo-dot"/>
            <div className="logo-text"><span className="logo-luma">LUMA</span><span className="logo-sub">Smart Home</span></div>
          </NavLink>
          <button className="nav-mobile-close" onClick={close} aria-label="Close menu">×</button>
        </div>
        <ul className="nav-mobile-list">
          <li>
            <button type="button" className={`nav-mobile-row${solOpen?' open':''}`} onClick={()=>setSolOpen(v=>!v)} aria-expanded={solOpen}>
              Solutions <svg width="10" height="16" viewBox="0 0 10 16" fill="none"><path d="M2 2l6 6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>
            {solOpen && (
              <ul className="nav-mobile-sub">
                {services.map(s=>(<li key={s.id}><NavLink page={s.page} navigate={navigate} onNavigate={close}>{s.name}</NavLink></li>))}
              </ul>
            )}
          </li>
          {LINKS.map(({label,page})=>(<li key={page}><NavLink page={page} navigate={navigate} className="nav-mobile-row" onNavigate={close}>{label}</NavLink></li>))}
          <li><NavLink page="support" navigate={navigate} className="nav-mobile-row" onNavigate={close}>Support</NavLink></li>
          <li><NavLink page="designers" navigate={navigate} className="nav-mobile-row" onNavigate={close}>Designers &amp; builders</NavLink></li>
        </ul>
        <a className="nav-mobile-phone" href={nap.telHref}>
          <span className="nav-mobile-phone-ic" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/></svg></span>
          {nap.telephoneDisplay}
        </a>
        <div className="nav-mobile-cta">
          <NavLink page="support" navigate={navigate} className="nav-pill nav-pill--outline" onNavigate={close}>Customer Support</NavLink>
          <NavLink page="contact" navigate={navigate} className="nav-pill nav-pill--solid" onNavigate={close}>Contact</NavLink>
        </div>
      </div>
    </div>
  );
}

/* ─── BENTO IMAGE MAP (data-img keys) ─── */
/* ─── BENTO ICONS (16px white SVG) ─── */
/* ─── SERVICE PHOTO CARD ─── */
function ServiceCard({id, name, height=240}) {
  return (
    <div className="photo-card" style={{height}}>
      <img loading="lazy" decoding="async" src={PHOTOS[id]} alt={name} style={{width:'100%',height:'100%',objectFit:'cover',display:'block',transition:'transform .5s'}}/>
      <div className="photo-card-overlay">
        <div className="photo-card-icon"><HexIcon type={id} size={30}/></div>
        <div className="photo-card-title" dangerouslySetInnerHTML={{__html:name}}/>
        <div className="photo-card-explore">EXPLORE →</div>
      </div>
    </div>
  );
}

/* ─── HOME PAGE ─── */
/* ═══════════════════════════════════════════════════════════════════════════
   FX SECTION KIT
   The Fusion A+V home page, section for section, rebuilt in LUMA's palette
   and voice. Their structure is followed literally — a hero carrying nothing
   but its headline, an intro split 96px apart, two 500px solution cards whose
   titles sit on the foot, a twelve-column media row, three work cards under
   320px of headroom, a 60%-wide quote carousel, a colour panel at eight-and-
   four, and a closing invitation with no form in it.
   ═══════════════════════════════════════════════════════════════════════════ */


/* The eight real projects, taken verbatim from their case pages. Nothing on
   the site may describe a project that is not in this list. */
const LUMA_CASES = {
  'case-permanent': {title:'Color-Changing Roofline', place:'', photo:PHOTOS.casePrHero,
    scope:'Permanent under-eave lighting · Wi-Fi colour control · holiday presets',
    lede:'A two-story home with permanent colour-changing lights under every front eave: warm white most nights, any colour from the app, and a red-and-green setting for December.'},
  'case-golf':     {title:'Golf Simulator Room', place:'Siesta Key', photo:PHOTOS.caseGfHero,
    scope:'Uneekor EYE XO2 · 180-inch impact screen · turnkey room build',
    lede:'A bare ground-floor room turned into a turnkey golf studio: a tour-grade Uneekor launch monitor, a 15-foot impact screen, acoustic walls, safety netting and two-layer turf.'},
  'case-waterfront': {title:'Waterfront Family Home', place:'', photo:PHOTOS.caseWfHero,
    scope:'Sonos in-ceiling audio · Samsung TVs · UniFi network',
    lede:'A relaxed coastal home on the water, where the technology stays out of sight: Sonos audio, Samsung TVs and a UniFi network by the water.'},
  'case-urban':    {title:'Urban Home',        place:'',  photo:PHOTOS.caseUrHero,
    scope:'Bowers & Wilkins · 7.1.2 Dolby Atmos · UniFi network',
    lede:'A waterfront urban residence built around music: Bowers & Wilkins from the media room to the pool deck, and a UniFi network that just works.'},
  'case-family':   {title:'Huge Family House', place:'Texas',           photo:PHOTOS.caseHfHero,
    scope:'Cove lighting · Lutron RadioRA 3 · landscape lighting',
    lede:'A new-construction family estate where the lighting was designed to disappear into the architecture. Hidden cove LEDs, layered scenes, one keypad in every room.'},
  'case-spacious': {title:'Spacious Modern',   place:'Texas',  photo:PHOTOS.caseSpHero,
    scope:'Sonos whole-home audio · UniFi network · Sonance in-ceiling',
    lede:'A modern home wired end-to-end for music, network and effortless ownership.'},
  'case-modern':   {title:'Modern Residence',  place:'',       photo:PHOTOS.projMrExterior,
    scope:'Five AV zones · Denon · Martin Logan · Sonos Arc',
    lede:'Five independent AV zones in a single hillside home, unified under one control layer.'},
  'case-bighouse': {title:'Big Modern House',  place:'Texas',   photo:PHOTOS.projBmExterior,
    scope:'URC · 16 audio / 6 video zones · 7.2.4 Atmos theater · perimeter cameras',
    lede:'16 audio zones, 6 video zones and a full Dolby Atmos theater, all running from a single URC processor.'},
};

const FX_SOLUTIONS = [
  {page:'work',      photo:PHOTOS.heroHome,      title:'For owners',  cta:'See finished houses'},
  {page:'designers', photo:PHOTOS.tradeFlatlay,  title:'Designers & builders', cta:'How we work with you'}
];

const FX_WORK = ['case-urban','case-family','case-spacious'];

/* Real client reviews only (e.g. copied from the Google Business Profile, with
   permission). The home-page carousel stays hidden until this has entries. */
const FX_QUOTES = [];

/* Reel tiles render at 259x270 and 319x388 — serve crops cut for that,
   not the full-size hero photos. Ten files, under half a megabyte total. */
const FX_REEL = [
  ['sarasota-bay-house', 'Waterfront house on Sarasota Bay at dusk, pool lit beside the lanai doors'],
  ['lighting-scene', 'Dining room with warm-dimmed pendants and cove light, lanai and palms beyond the glass'],
  ['hero-theater', 'Dedicated home theater with a projection screen and rows of white recliners'],
  ['permanent-warm', 'Two-storey Florida home at twilight with warm permanent roofline and facade lighting'],
  ['hero-designers-new', 'Interior designer finish samples: wood, fabric and drawings on a table by the window'],
  ['hero-shading', 'Living room with motorized roller shades half down over a turquoise Gulf view'],
  ['reel-bedroom', 'Bedroom at night with blackout shades closed and low bedside lighting'],
  ['work-bayfront', 'Bayfront home at night with pool, landscape lighting and reflections on the canal'],
  ['work-family', 'Mediterranean-style family home at sunset with lit windows and entry'],
  ['hero-automation', 'Wall-mounted touch panel controlling lights and shades in a hallway'],
].map(([n, alt]) => ({src: lu('/assets/photos/reel/' + n + '.jpg'), alt}));

function FxCall() {
  const nap = napInfo();
  return (
    <a className="fx-call" href={nap.telHref}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>
      </svg>
      {nap.telephoneDisplay}
    </a>
  );
}

/* Their pairing at every conversion point: one filled pill, one phone number.
   No inline name/email/phone block anywhere on the site but /contact. */
function FxActions({navigate, label='Book a consultation', page='contact', align, tone, onNavigate}) {
  return (
    <div className={'fx-actions'+(align==='start'?' fx-actions--start':'')+(tone==='dark'?' fx-actions--onDark':'')}>
      <NavLink page={page} navigate={navigate} onNavigate={onNavigate} className="fx-btn">{label}</NavLink>
      <FxCall/>
    </div>
  );
}

/* Below-the-fold clip: the poster shows first, the video file is only fetched
   when the block comes near the viewport (autoPlay would download it at once). */
function LazyVideo({poster, base, label}) {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(()=>{
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) { setOn(true); return; }
    const io = new IntersectionObserver((es)=>{
      if (es.some(e=>e.isIntersecting)) { setOn(true); io.disconnect(); }
    }, {rootMargin:'200px'});
    io.observe(el);
    return ()=>io.disconnect();
  },[]);
  useEffect(()=>{
    if (!on || !ref.current) return;
    ref.current.load();
    const p = ref.current.play(); if (p && p.catch) p.catch(()=>{});
  },[on]);
  return (
    <video ref={ref} muted loop playsInline preload="none" poster={poster} aria-label={label}>
      {on && <source src={base+'.webm'} type="video/webm"/>}
      {on && <source src={base+'.mp4'} type="video/mp4"/>}
    </video>
  );
}

/* ── 1. HERO — the headline and nothing else ──────────────────────────── */
function FxHero({navigate}) {
  return <LxHero navigate={navigate} here h1="Smart Home Installation in Sarasota" line="A house that answers to the light."
    lede="Lutron lighting, motorized shades, cameras, audio, theaters and Wi-Fi, planned as one drawing set for homes in Sarasota and Manatee Counties."
    image={lu('/assets/video/hero-sarasota-poster.jpg')} alt="Sarasota bayfront at dusk"
    media={
      <video className="fx-hero-media" autoPlay muted loop playsInline preload="metadata" aria-hidden="true">
        {/* phones get a 854px encode (~0.45 MB) instead of the 1600px one (~2 MB) */}
        <source src="/assets/video/hero-sarasota-mobile.webm" type="video/webm" media="(max-width: 767px)"/>
        <source src="/assets/video/hero-sarasota-mobile.mp4" type="video/mp4" media="(max-width: 767px)"/>
        <source src="/assets/video/hero-sarasota.webm" type="video/webm"/>
        <source src="/assets/video/hero-sarasota.mp4" type="video/mp4"/>
      </video>}/>;
}

/* ── 2. INTRO ─────────────────────────────────────────────────────────── */
function FxIntro({navigate}) {
  return (
    <section className="fx-band">
      <div className="fx-field" style={{paddingTop:96}}>
        <div className="fx-intro">
          <div>
            <h2 className="fx-d2">We draw the systems before the drywall goes up.</h2>
          </div>
          <div className="fx-lede">
            <p>Lighting, shade, sound, cameras and the network are one drawing set, issued to your architect and your electrician before a single box is hung.</p>
            <p>We are based in Sarasota and work across Sarasota and Manatee Counties. Controls are matched to your switch plates, speakers are flush-trimmed and painted, and the rack lives where nobody has to look at it.</p>
            <p>Cameras only? We also take on <NavLink page="sa-sarasota-security" navigate={navigate} className="fx-inline">security camera installation in Sarasota</NavLink> as a project of its own.</p>
            <p style={{marginTop:16}}>
              <NavLink page="about" navigate={navigate} className="fx-more">Learn more <i aria-hidden="true">→</i></NavLink>
            </p>
          </div>
        </div>
      </div>
      <div className="fx-reel" aria-hidden="true">
        <div className="fx-reel-track">
          {FX_REEL.concat(FX_REEL).map((r,i) => (
            <img key={i} src={r.src} alt={i < FX_REEL.length ? r.alt : ''} decoding="async" loading={i < 6 ? 'eager' : 'lazy'}/>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── 3. SOLUTIONS ─────────────────────────────────────────────────────── */
function FxSolutions({navigate}) {
  return (
    <section className="fx-band fx-py-xl">
      <div className="fx-wide">
        <div className="fx-heads">
          <h2 className="fx-d3">Two ways we work</h2>
          <p className="fx-lede">Directly with owners on their own house, or behind an architect, designer or builder on a project already in drawings.</p>
        </div>
        <div className="fx-cards2">
          {FX_SOLUTIONS.map(s => (
            <NavLink key={s.page} page={s.page} navigate={navigate} className="fx-card">
              <img src={s.photo} alt={s.title} loading="lazy" decoding="async"/>
              <div className="fx-card-veil" aria-hidden="true"/>
              <div className="fx-card-foot">
                <h3 className="fx-d3">{s.title}</h3>
                <span className="fx-more">{s.cta} <i aria-hidden="true">→</i></span>
              </div>
            </NavLink>
          ))}
        </div>
      </div>
    </section>
  );
}


/* ── SCENES — one room, four states. The part a photograph of a nice room
   cannot show: the house doing something. Same camera, same furniture, only
   the light and the shades move; each state lists what the system changed.
   Advances on its own until someone picks a state, then stays put. ── */
const FX_SCENES = [
  {id:'alba',  time:'07:00', name:'Alba',  img:lu('/assets/photos/scenes/scene-morning.jpg'),
   what:'East shades rise, the west side stays down to hold the cool. Lights stay off; the coffee station wakes.',
   moved:['3 shades up','3 shades held','Lights off','Coffee on']},
  {id:'day',   time:'14:30', name:'Day',   img:lu('/assets/photos/scenes/scene-day.jpg'),
   what:'Solar shades drop to 75% on the pool side. The glare goes, the view stays, the AC stops fighting the glass.',
   moved:['6 shades to 75%','Lights off','Cooling eased']},
  {id:'sera',  time:'19:30', name:'Sera',  img:lu('/assets/photos/scenes/scene-evening.jpg'),
   what:'Every shade lifts for the sunset. Pendants and cove come up to 30%, the lamp by the sofa, the lanai and the pool.',
   moved:['6 shades up','Pendants 30%','Cove 30%','Lanai + pool on']},
  {id:'notte', time:'22:45', name:'Notte', img:lu('/assets/photos/scenes/scene-night.jpg'),
   what:'Shades close, pendants and cove go dark, footlights along the hall hold at 5%. Doors lock and the cameras arm.',
   moved:['6 shades down','Footlights 5%','Doors locked','Cameras armed']},
];

function FxScenes({heading, lede, band}) {
  const [i, setI] = React.useState(2);
  const [held, setHeld] = React.useState(false);
  React.useEffect(()=>{
    if (held) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const t = setInterval(()=>setI(v => (v+1) % FX_SCENES.length), 5200);
    return ()=>clearInterval(t);
  },[held]);
  const pick = (k)=>{ setI(k); setHeld(true); };
  const s = FX_SCENES[i];
  return (
    <section className={band===false ? 'fx-band--plain fx-py-lg' : 'fx-band fx-py-lg'}>
      <div className="fx-wide">
        <div className="fx-heads" style={{marginBottom:40}}>
          <h2 className="fx-d3" dangerouslySetInnerHTML={{__html: heading || 'One room, <em>four states</em>'}}/>
          <p className="fx-lede">{lede || 'An example programme for a Gulf Coast great room. Same room, same camera: only the light and the shades change, and nobody touched a switch. Tap a time to see what the house does on its own.'}</p>
        </div>
        <div className="fx-scenes">
          <div className="fx-scenes-stage" role="img" aria-label={`${s.name} scene at ${s.time}`}>
            {FX_SCENES.map((x,k)=>(
              <img key={x.id} src={x.img} alt={`Gulf Coast great room, ${x.name} scene at ${x.time}: ${x.what}`} loading={k===2?'eager':'lazy'} decoding="async" className={k===i?'on':''}/>
            ))}
            <div className="fx-scenes-chip" aria-live="polite">
              <span className="fx-scenes-dot" aria-hidden="true"/>
              <strong>{s.name}</strong><span>{s.time}</span>
            </div>
          </div>
          <div className="fx-scenes-side">
            <div className="fx-scenes-tabs" role="tablist" aria-label="Scenes">
              {FX_SCENES.map((x,k)=>(
                <button key={x.id} role="tab" aria-selected={k===i} className={`fx-scenes-tab${k===i?' on':''}`} onClick={()=>pick(k)}>
                  <span className="fx-scenes-time">{x.time}</span>
                  <span className="fx-scenes-name">{x.name}</span>
                  {!held && k===i && <i className="fx-scenes-bar" aria-hidden="true"/>}
                </button>
              ))}
            </div>
            <p className="fx-scenes-what">{s.what}</p>
            <ul className="fx-scenes-moved" aria-label="What the system changed">
              {s.moved.map(m=><li key={m}>{m}</li>)}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 4. CARE — copy left, video right ─────────────────────────────────── */
function FxSupport({navigate}) {
  return (
    <section className="fx-py-md">
      <div className="fx-wide">
        <div className="fx-row">
          <div className="fx-row-copy">
            <h2 className="fx-d3">The year after the install</h2>
            <div className="fx-lede">
              <p>Our service team is based in Sarasota and works across Sarasota and Manatee Counties. As the systems evolve, we keep them current.</p>
              <p>Take a care plan or call us when something drifts. Either way firmware, network health, camera storage and scene tuning stay someone's job, and that someone is us.</p>
            </div>
            <FxActions navigate={navigate} align="start"/>
          </div>
          <div className="fx-row-media">
            <LazyVideo poster="/assets/video/luma-care-poster.jpg" base="/assets/video/luma-care"
                       label="A LUMA technician walking a homeowner through the control app"/>
          </div>
        </div>
      </div>
    </section>
  );
}


/* ── DISCIPLINES — the reference's card row: cream card, 16:9 photo on top,
   sans title, a 3px accent rule 100px wide, prose, "Learn more →". Seven
   cards, three in view, the rest a swipe away. ── */
const FX_DISCIPLINES = [
  {page:'lighting',   photo:PHOTOS.lightingKetra, title:'Lighting control',
   body:'Lutron and Ketra on every circuit, warm-dim tuned for evening, keypads matched to your plates.'},
  {page:'shading',    photo:PHOTOS.window,        title:'Motorized shades',
   body:'Three layers on the west glass, quiet drives, pockets drawn before the drywall goes up.'},
  {page:'security',   photo:PHOTOS.securityHero,  title:'Cameras & security',
   body:'Footage stored on the property, encrypted, no monthly fee and no cloud in the way.'},
  {page:'theaters',   photo:PHOTOS.theater,       title:'Home theaters',
   body:'Rooms designed for sound first, calibrated in place, with the gear out of sight.'},
  {page:'audio',      photo:PHOTOS.audio,         title:'Audio & video',
   body:'Speakers flush in the ceiling and out on the lanai, one source list across every zone.'},
  {page:'automation', photo:PHOTOS.handPanel,     title:'Home automation',
   body:'Morning, afternoon, evening, away. One press on a keypad and the house takes the state.'},
  {page:'networking', photo:PHOTOS.networkingRack,title:'Networking',
   body:'Wired wherever wire can land, Wi-Fi 6/7 where it cannot, and a rack somebody can read.'},
  {page:'permanent-lighting', photo:PHOTOS.permWarm, title:'Permanent outdoor lighting',
   body:'A colour-matched channel under the overhangs, invisible by day. A warm-white line every night; security, game day and December on a preset.'}
];

function FxDisciplines({navigate}) {
  const track = React.useRef(null);
  const step = (dir) => {
    const el = track.current; if (!el) return;
    const card = el.querySelector('.fx-panel-card');
    el.scrollBy({left: dir * (card ? card.offsetWidth + 16 : el.clientWidth / 3), behavior:'smooth'});
  };
  return (
    <section className="fx-band--plain fx-py-md">
      <div className="fx-wide">
        <div className="fx-heads" style={{maxWidth:768, marginBottom:48}}>
          <p className="fx-lede"><strong style={{color:'var(--dark)'}}>Eight systems, one drawing set.</strong><br/>
          Every layer of the house is designed together, so a keypad in the hall knows about the shades, the lights and the music behind it.</p>
        </div>
        <div className="fx-panels" ref={track}>
          {FX_DISCIPLINES.map(d => (
            <NavLink key={d.page} page={d.page} navigate={navigate} className="fx-panel-card">
              <span className="fx-panel-img"><img src={d.photo} alt={d.title} loading="lazy" decoding="async"/></span>
              <span className="fx-panel-body">
                <h3>{d.title}</h3>
                <i className="fx-panel-rule" aria-hidden="true"/>
                <p>{d.body}</p>
                <span className="fx-panel-more">Learn more <i aria-hidden="true">→</i></span>
              </span>
            </NavLink>
          ))}
        </div>
        <div className="fx-quotes-nav">
          <button className="fx-qbtn" onClick={()=>step(-1)} aria-label="Previous">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
          </button>
          <button className="fx-qbtn" onClick={()=>step(1)} aria-label="Next">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6"/></svg>
          </button>
        </div>
      </div>
    </section>
  );
}

/* ── 5. WORK ──────────────────────────────────────────────────────────── */
function FxWork({navigate}) {
  return (
    <section className="fx-band fx-py-lg">
      <div className="fx-wide">
        <div className="fx-heads" style={{marginBottom:0}}>
          <h2 className="fx-d3">Selected work</h2>
          <p className="fx-lede">Finished projects, each with its own case study: the brief, the systems and the equipment list.</p>
        </div>
        <div className="fx-work">
          {FX_WORK.map(id => { const c = LUMA_CASES[id]; return (
            <NavLink key={id} page={id} navigate={navigate} className="fx-work-card">
              <img src={c.photo} alt={c.title} loading="lazy" decoding="async"/>
              <div className="fx-work-meta">{c.place && <span>{c.place}</span>}<span>{c.scope}</span></div>
              <h3>{c.title}</h3>
              <p>{c.lede}</p>
            </NavLink>
          );})}
        </div>
        <p style={{textAlign:'center',marginTop:32}}>
          <NavLink page="work" navigate={navigate} className="fx-more">See our work <i aria-hidden="true">→</i></NavLink>
        </p>
      </div>
    </section>
  );
}

/* ── 6. QUOTES ────────────────────────────────────────────────────────── */
function FxQuotes() {
  const track = React.useRef(null);
  const step = (dir) => {
    const el = track.current; if (!el) return;
    const card = el.querySelector('.fx-quote');
    el.scrollBy({left: dir * (card ? card.offsetWidth : el.clientWidth * .6), behavior:'smooth'});
  };
  return (
    <section className="fx-band fx-py-lg">
      <div className="fx-wide">
        <div className="fx-heads">
          <h2 className="fx-d3">What owners say a year later</h2>
          <p className="fx-lede">The part you can only judge after the crew has gone home.</p>
        </div>
        <div className="fx-quotes-track" ref={track}>
          {FX_QUOTES.map((t,i) => (
            <div className="fx-quote" key={i}>
              <figure className="fx-quote-card">
                <div className="fx-stars" aria-label="Five out of five">
                  {[0,1,2,3,4].map(s => (
                    <svg key={s} width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path d="M10 1l2.5 6.5L19 8.5l-4.5 4.5L16 20l-6-3.5L4 20l1.5-7L1 8.5l6.5-1L10 1z"/>
                    </svg>
                  ))}
                </div>
                <blockquote>{t.q}</blockquote>
                <figcaption className="fx-quote-by">
                  <span className="fx-quote-av" aria-hidden="true">{t.n.split(' ').map(x=>x[0]).join('').slice(0,2)}</span>
                  <span>
                    <span className="fx-quote-name">{t.n}</span><br/>
                    <span className="fx-quote-where">{t.w}</span>
                  </span>
                </figcaption>
              </figure>
            </div>
          ))}
        </div>
        <div className="fx-quotes-nav">
          <button className="fx-qbtn" onClick={()=>step(-1)} aria-label="Previous testimonial">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
          </button>
          <button className="fx-qbtn" onClick={()=>step(1)} aria-label="Next testimonial">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6"/></svg>
          </button>
        </div>
      </div>
    </section>
  );
}

/* ── 7. REGION PANEL — the reference's "why homeowners choose" grid:
   photo in five columns, copy and a two-column icon list in seven. Here the
   list is the nine cities, so every city page keeps its link from home. ── */
function FxRegion({navigate}) {
  const nap = napInfo();
  const cities = geoData().cities || {};
  return (
    <section className="fx-values">
      <div className="fx-wide">
        <div className="fx-values-grid">
          <div className="fx-values-photo">
            <img src={PHOTOS.heroSplash} alt="Sarasota bayfront" loading="lazy" decoding="async"/>
          </div>
          <div className="fx-values-copy">
            <div>
              <h2 className="fx-d3">One studio, two counties</h2>
              <div className="fx-lede">
                <p>We cover {nap.area} out of Sarasota. Same crew, same drawing set and same aftercare whether the house is on Siesta Key or forty minutes inland.</p>
              </div>
            </div>
            <div className="fx-values-list">
              {Object.keys(cities).map(id => {
                const c = cities[id];
                return (
                  <NavLink key={id} page={cityPageId(id)} navigate={navigate} className="fx-value">
                    <span className="fx-tile" aria-hidden="true">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s7-7.5 7-12a7 7 0 1 0-14 0c0 4.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.4"/></svg>
                    </span>
                    <span>
                      <strong>{c.name}</strong>
                      <small>{c.county}</small>
                      <p>{c.tagline}</p>
                    </span>
                  </NavLink>
                );
              })}
            </div>
            <p><NavLink page="service-areas" navigate={navigate} className="fx-more">All service areas <i aria-hidden="true">→</i></NavLink></p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 7b. BRANDS — the reference's logo row: each maker's own mark, taken
   from the maker (site header, press kit, Snap One brand sheet, Wikimedia /
   Simple Icons for Sonos and Ubiquiti, Wikimedia for B&W) and set in one ink so the
   row reads as ours. Files and sources: assets/brands/README.md. ── */
const FX_BRANDS = [
  ['lutron','Lutron','svg',6.53], ['savant','Savant','svg',6.58], ['rti','RTI','png',3.19], ['clare','Clare','svg',2.53],
  ['sonos','Sonos','svg',4.98], ['sonance','Sonance','svg',7.75], ['bowers-wilkins','Bowers & Wilkins','svg',12.42],
  ['kef','KEF','svg',3.04], ['ubiquiti','Ubiquiti','svg',0.99], ['urc','URC','png',4.05], ['wattbox','WattBox','svg',4.89]
];
/* every mark gets the same visual area, so a long wordmark and a square
   badge weigh the same in the row; the longest are capped at 210px */
function FxBrandCard({slug, name, ext, ratio}) {
  let h = Math.min(56, Math.sqrt(5200 / ratio)), w = h * ratio;
  if (w > 210) { w = 210; h = w / ratio; }
  return (
    <div className="fx-brand" title={name}>
      <img src={lu('/assets/brands/'+slug+'.'+ext)} alt={name} loading="lazy" decoding="async"
        style={{width:Math.round(w), height:Math.round(h)}}/>
    </div>
  );
}
function FxBrands() {
  return (
    <section className="fx-band--plain fx-py-md">
      <div className="fx-wide">
        <h2 className="fx-d3" style={{fontSize:36, marginBottom:32}}>Our brands</h2>
        <div className="fx-brands">
          {FX_BRANDS.map(([slug,name,ext,ratio]) => <FxBrandCard key={slug} slug={slug} name={name} ext={ext} ratio={ratio}/>)}
        </div>
      </div>
    </section>
  );
}

/* ── 7c. JOURNAL — four notes in the reference's card row, no photo ── */
function FxJournal({navigate}) {
  const g = geoData();
  const articles = g.articles || {};
  const order = (g.articleOrder || []).slice(0,4);
  return (
    <section className="fx-band fx-py-lg">
      <div className="fx-wide">
        <div className="fx-heads" style={{marginBottom:48}}>
          <h2 className="fx-d3">From the journal</h2>
          <p className="fx-lede">Notes for the searches that are not a trade name yet: smart home Sarasota, then Lutron, shades and cameras.</p>
        </div>
        <div className="fx-panels">
          {order.map(id => {
            const a = articles[id]; if (!a) return null;
            return (
              <NavLink key={id} page={id} navigate={navigate} className="fx-panel-card fx-panel-card--text">
                <span className="fx-panel-body">
                  <small>{a.category} · {fmtDate(a.date)}</small>
                  <h3>{a.h1}</h3>
                  <i className="fx-panel-rule" aria-hidden="true"/>
                  <p>{a.dek}</p>
                  <span className="fx-panel-more">Read the note <i aria-hidden="true">→</i></span>
                </span>
              </NavLink>
            );
          })}
        </div>
        <p style={{textAlign:'center', marginTop:32}}>
          <NavLink page="journal" navigate={navigate} className="fx-more">All notes <i aria-hidden="true">→</i></NavLink>
          <span style={{margin:'0 16px', color:'var(--cream3)'}}>·</span>
          <NavLink page="luma-smart-home-sarasota" navigate={navigate} className="fx-more">This LUMA, not the others <i aria-hidden="true">→</i></NavLink>
        </p>
      </div>
    </section>
  );
}

/* ── 8. CTA ───────────────────────────────────────────────────────────── */
function FxCta({navigate, title, body, label, onNavigate, here}) {
  return <LxEnd navigate={navigate} title={title} here={here} onNavigate={onNavigate} label={label}
    body={body || 'New build, remodel, or a system you inherited and never liked. Send the plans or describe the rooms, and we come back with a scope and a price range.'}/>;
}

function HomePage({navigate}) {
  return (
    <div className="page">
      <FxHero navigate={navigate}/>
      <LxFacts service="general" navigate={navigate}/>
      <FxDisciplines navigate={navigate}/>
      <FxScenes/>
      <LxStart service="general"/>
      <FxWork navigate={navigate}/>
      <FxIntro navigate={navigate}/>
      <FxSolutions navigate={navigate}/>
      <FxSupport navigate={navigate}/>
      {FX_QUOTES.length > 0 && <FxQuotes/>}
      <FxRegion navigate={navigate}/>
      <FxBrands/>
      <LxFaq items={LX.general.faq} h2="Smart home questions, answered" navigate={navigate}/>
      <FxJournal navigate={navigate}/>
      <FxCta navigate={navigate} here/>
    </div>
  );
}

/* ─── SHADING PAGE ─── */
function ShadingPage({navigate}) {
  return <ServicePageShell service="shading" navigate={navigate}
    hero={{eyebrow:'Motorized shades', h1:'Three layers <em>of shade.</em>', kw:'Motorized Shades & Blinds in Sarasota & Manatee',
      lead:'A Gulf Coast home needs solar shades for heat and glare, blackout for sleep and privacy, and drapery for the room. We design all three as one system, on the drawings, before the pockets are framed.',
      image: PHOTOS.heroShading, primaryLabel:'Plan my shading →', primaryAction:()=>navigate('contact'),
      secondaryLabel:'See finished houses', secondaryAction:()=>navigate('work')}}
    intro={{lead:'The sun moves; the shades already know.',
      body:'Lutron Sivoia QS and Somfy drives, quiet enough for a bedroom, on a schedule built around the actual sun on your actual glass. West-facing solar shades drop before the afternoon heat, every shade lifts ten minutes before sunset so the view comes back, and blackout closes when the house goes to bed.'}}
    panels={{h2:'Three layers, <em>one pocket</em>',
      items:[
        {photo: PHOTOS.shadeFascia, title:'Solar shades', body:'Openness-weave fabric that tames glare and heat on the water side while keeping the view. The everyday layer on every gulf-facing pane.'},
        {photo: PHOTOS.moment1,     title:'Drapery', body:'Motorized tracks for the linen and sheers your designer chose, so the room still reads as a room and not as hardware.'},
        {photo: lu('/assets/photos/reel-bedroom.jpg'), title:'Blackout', body:'Side-channel blackout in bedrooms and the theater, quiet drives, and a keypad by the bed that closes the house for the night.'},
      ]}}
    ctaTitle='Ready to take the glare <em>out of the day?</em>'
    ctaBody='Tell us which windows fight you and when. We will come back with a shade plan, fabric, drive and pockets, and an honest range before anything is ordered.'
  />;
}
/* ─── LIGHTING PORTFOLIO ROW ─── */
const PORTFOLIO_ITEMS = [
  {
    img: 'lightingDining',
    eyebrow: 'Scene Design',
    headline: 'Every moment has its light.',
    desc: 'Morning coffee, focused work, candlelit dinner, movie night — we pre-program each scene to the exact colour temperature and intensity your life calls for. One keypad tap shifts the entire home.',
    cta: 'See How Scenes Work →',
    flip: false,
  },
  {
    img: 'lightingRania',
    eyebrow: 'Fixture Coordination',
    headline: 'Your spec, perfectly executed.',
    desc: 'We work downstream of your interior designer and lighting consultant. Visual Comfort chandeliers, RH pendants, custom cove in the millwork — every fixture is tuned to dim smoothly, hold colour across levels, and respond to the right scene.',
    cta: 'Talk to a Lighting Specialist →',
    flip: true,
  },
  {
    img: 'lightingLumaris',
    eyebrow: 'Unified Control',
    headline: 'One system. Every zone.',
    desc: 'Keypads, app, voice — all unified under a single control layer. We match keypad finishes to your hardware and wood tones, commission every zone on-site, and leave you with a system that any family member can use without a manual.',
    cta: 'Start Your Project →',
    flip: false,
  },
];

function PortfolioRow({item, navigate}) {
  return (
    <div className={`portfolio-row${item.flip ? ' portfolio-row--flip' : ''}`}>
      <div className="portfolio-row-img">
        <img loading="lazy" decoding="async" src={PHOTOS[item.img]} alt={item.headline}/>
      </div>
      <div className="portfolio-row-text">
        <span className="portfolio-row-eyebrow">{item.eyebrow}</span>
        <h3 className="portfolio-row-title">{item.headline}</h3>
        <p className="portfolio-row-body">{item.desc}</p>
        <button className="btn-solid" style={{alignSelf:'flex-start',marginTop:6,fontSize:15,padding:'13px 22px'}} onClick={()=>navigate('contact')}>{item.cta}</button>
      </div>
    </div>
  );
}

/* ─── LIGHTING MOSAIC ("What we install") ─── */
const MOSAIC_TILES = [
  {area:'a', img:'lit-cove',         eyebrow:'Architectural',  name:'Cove & soffit',           detail:'Hidden warm 2700K LED tape, dimmable to 0.1%',
    icon:(<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="white" strokeWidth="1.4" strokeLinecap="round"><path d="M2 5.5h12"/><path d="M3 8h10" strokeOpacity=".7"/><path d="M4 10.5h8" strokeOpacity=".45"/><path d="M5 13h6" strokeOpacity=".25"/></svg>)},
  {area:'b', img:'lit-keypad',       eyebrow:'Wall control',   name:'Lutron Palladiom keypad', detail:'Engraved buttons in your own words',
    icon:(<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="white" strokeWidth="1.4" strokeLinecap="round"><rect x="3" y="2.5" width="10" height="11" rx="1"/><line x1="5" y1="5" x2="11" y2="5"/><line x1="5" y1="7.5" x2="11" y2="7.5"/><line x1="5" y1="10" x2="11" y2="10"/><line x1="5" y1="12.5" x2="11" y2="12.5"/></svg>)},
  {area:'c', img:'lit-landscape-fl', eyebrow:'Exterior',       name:'Landscape uplighting',    detail:'Sabal palms, oak canopies, façade wash',
    icon:(<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2.5c-2.2 0-3.5 1.8-3 3.5.5-.6 1.4-.9 2.2-.5C6.6 6 6 6.7 6.2 7.6c.6-.5 1.4-.4 1.8.2-.4.6-.4 1.4 0 1.9V14"/><line x1="6" y1="14.5" x2="10" y2="14.5"/><path d="M3.5 13.5l1-2M12.5 13.5l-1-2" strokeOpacity=".55"/></svg>)},
  {area:'d', img:'lit-pendants',     eyebrow:'Decorative',     name:'Pendants & sconces',      detail:'Phase-cut to ELV, no flicker on camera',
    icon:(<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="1.5" x2="8" y2="6"/><path d="M5 6h6l-1 4.5H6z"/><path d="M6.3 11l-.5 2M9.7 11l.5 2" strokeOpacity=".55"/></svg>)},
  {area:'e', img:'lit-app',          eyebrow:'In hand',        name:'Mobile scenes',           detail:'One press: Alba · Day · Sera · Notte',
    icon:(<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><rect x="4.5" y="1.5" width="7" height="13" rx="1.2"/><path d="M6 5.5c0 1.1.9 2 2 2s2-.9 2-2"/><circle cx="8" cy="12" r=".7" fill="white" stroke="none"/></svg>)},
  {area:'f', img:'lit-lanai-fl',     eyebrow:'Outdoor living', name:'Lanai & path',            detail:'Warm path tape, gulf-side glare control',
    icon:(<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="2.5,13 5,13 5,10 8,10 8,7 11,7 11,4 13.5,4"/></svg>)},
];

function LightingMosaic() {
  return (
    <section className="svc-mosaic">
      <style>{`
        .svc-mosaic{background:var(--cream);padding:clamp(4rem,8vw,6.5rem) 0}
        .svc-mosaic-inner{max-width:1280px;margin:0 auto;padding:0 80px}
        .svc-mosaic-head{text-align:center;max-width:680px;margin:0 auto 44px}
        .svc-mosaic-head .sec-label{margin-bottom:12px}
        .svc-mosaic-head h2{font-family:var(--serif);font-size:clamp(2rem,3.4vw,3rem);line-height:1.1;font-weight:600;text-wrap:pretty}
        .svc-mosaic-head h2 em{color:var(--accent)}
        .svc-mosaic-head .lead{margin-top:14px;color:var(--mid);line-height:1.7;font-size:15px}
        .svc-mosaic-grid{display:grid;gap:.5rem;grid-template-columns:1.4fr 1fr 1fr;grid-template-rows:repeat(2,320px);grid-template-areas:"a b c" "a d e" "f f e"}
        .svc-tile{position:relative;overflow:hidden;border-radius:14px;margin:0;background:#10262D;isolation:isolate}
        .svc-tile[data-area="a"]{grid-area:a}
        .svc-tile[data-area="b"]{grid-area:b}
        .svc-tile[data-area="c"]{grid-area:c}
        .svc-tile[data-area="d"]{grid-area:d}
        .svc-tile[data-area="e"]{grid-area:e}
        .svc-tile[data-area="f"]{grid-area:f}
        .svc-tile .svc-bg{position:absolute;inset:0;background-size:cover;background-position:center;transform:scale(1);transition:transform 600ms cubic-bezier(.2,.7,.2,1);z-index:0}
        .svc-tile:hover .svc-bg{transform:scale(1.05)}
        .svc-tile .svc-grad{position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,transparent 0%,transparent 40%,rgba(15,74,66,0.85) 100%);transition:background 420ms ease}
        .svc-tile:hover .svc-grad{background:linear-gradient(180deg,transparent 0%,rgba(15,74,66,0.25) 30%,rgba(15,74,66,0.95) 100%)}
        .svc-tile .hex{position:absolute;top:1.25rem;left:1.25rem;z-index:3;width:38px;height:38px;background:var(--accent);color:#fff;display:flex;align-items:center;justify-content:center;clip-path:polygon(50% 0%,100% 25%,100% 75%,50% 100%,0% 75%,0% 25%)}
        .svc-tile .svc-text{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:1.25rem;color:#fff}
        .svc-tile .svc-eyebrow{display:block;font-size:.7rem;letter-spacing:.18em;text-transform:uppercase;color:rgba(255,255,255,.7);margin-bottom:6px}
        .svc-tile h4{font-family:var(--sans);font-size:1.05rem;font-weight:500;color:#fff;margin:0;display:inline-block;position:relative;padding-bottom:3px;line-height:1.3}
        .svc-tile h4::after{content:'';position:absolute;left:0;right:0;bottom:0;height:1.5px;background:var(--accent);transform:scaleX(0);transform-origin:left;transition:transform 320ms ease}
        .svc-tile:hover h4::after{transform:scaleX(1)}
        .svc-tile p{font-family:var(--sans);font-size:.85rem;color:rgba(255,255,255,.7);margin:6px 0 0;line-height:1.45}
        .svc-mosaic-foot{text-align:center;margin-top:36px;color:var(--mid);font-size:.9rem}
        @media (max-width:1099px){
          .svc-mosaic-inner{padding:0 40px}
          .svc-mosaic-grid{grid-template-columns:1fr 1fr;grid-template-rows:auto;grid-template-areas:"a a" "b c" "d e" "f f"}
          .svc-tile{min-height:280px}
        }
        @media (max-width:759px){
          .svc-mosaic-inner{padding:0 24px}
          .svc-mosaic-grid{grid-template-columns:1fr;grid-template-areas:"a" "b" "c" "d" "e" "f"}
          .svc-tile{aspect-ratio:4/3;min-height:0}
        }
      `}</style>
      <div className="svc-mosaic-inner">
        <header className="svc-mosaic-head">
          <span className="sec-label">What we install</span>
          <h2>Light is <em>six layers</em>, not one switch.</h2>
          <p className="lead">Recessed downs, cove, accent, decorative, task, and exterior — each on its own dimming track, all on one keypad. Designed with the architect, not after.</p>
        </header>
        <div className="svc-mosaic-grid">
          {MOSAIC_TILES.map(t=>(
            <figure key={t.area} className="svc-tile" data-area={t.area} aria-label={`${t.eyebrow} — ${t.name}`}>
              <div className="svc-bg" data-img={t.img} style={{backgroundImage:`url(${PHOTOS[t.img]})`}}/>
              <div className="svc-grad"/>
              <span className="hex" aria-hidden="true">{t.icon}</span>
              <div className="svc-text">
                <span className="svc-eyebrow">{t.eyebrow}</span>
                <h4>{t.name}</h4>
                <p>{t.detail}</p>
              </div>
            </figure>
          ))}
        </div>
        <p className="svc-mosaic-foot">All on Lutron RadioRA 3. One scene, one press, the whole house responds.</p>
      </div>
    </section>
  );
}

/* ─── LIGHTING PAGE ─── */
function LightingPage({navigate}) {
  const I = (d) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>;
  return <ServicePageShell service="lighting" navigate={navigate}
    hero={{eyebrow:'Lighting control', h1:'Your fixtures. <em>Our controls.</em>', kw:'Lutron Lighting Control in Sarasota & Manatee',
      lead:'Lighting is the most personal layer of a home. LUMA coordinates your fixture specification with a control design that makes every room feel exactly as intended, at 8am and at 8pm.',
      image: PHOTOS.lightingKetra, primaryLabel:'Start your lighting project →', primaryAction:()=>navigate('contact'),
      secondaryLabel:'For designers & builders', secondaryAction:()=>navigate('designers')}}
    intro={{lead:'Light is six layers, not one switch.',
      body:'Recessed downs, cove, accent, decorative, task and exterior, each on its own dimming track and all on one keypad. We design it with the architect and the interior designer before the drywall, on Lutron RadioRA 3 and Ketra, so the decorative fixtures you chose dim the way they were meant to. LUMA is a Lutron Preferred Pro. Installed and programmed by our Lutron-certified team.'}}
    values={{h2:'What the system <em>does for you</em>',
      lead:'Four things you feel the first evening, none of which need a manual.',
      diagram:{image:lu('/assets/photos/layers-lighting.jpg'), alt:'Cutaway of a great room at evening: warm downlights, a glowing ceiling cove, a keypad and touch panel by the door, uplit palms on the lanai', pins:[[35,17],[14.2,43.7],[22,21],[84.4,52]], base:'base',
        states:{base:lu('/assets/photos/live/lighting-base.jpg'), bright:lu('/assets/photos/live/light-bright.jpg'), warmdim:lu('/assets/photos/live/light-warmdim.jpg'), cove:lu('/assets/photos/live/light-cove.jpg'), landscape:lu('/assets/photos/live/light-landscape.jpg'),
          morning:lu('/assets/photos/live/sc-l-morning.jpg'), movie:lu('/assets/photos/live/sc-l-movie.jpg'), party:lu('/assets/photos/live/sc-l-party.jpg'), goodnight:lu('/assets/photos/live/sc-l-goodnight.jpg'), away:lu('/assets/photos/live/sc-l-away.jpg')},
        modesTitle:'Scenarios',
        modes:[{key:'morning',label:'Wake-up'},{key:'movie',label:'Movie night'},{key:'party',label:'Party'},{key:'goodnight',label:'Goodnight'},{key:'away',label:'Away'}],
        labels:{bright:'Day', warmdim:'Dinner', cove:'Evening', landscape:'Outside'}},
      items:[
        {icon:I('M3 12h18M12 3v18'), title:'Warm-dim evenings', show:'warmdim', desc:'Ketra and warm-dim LEDs slide from 2700K to 1800K as they dim, so the house goes candle-warm at night instead of grey.'},
        {icon:I('M4 6h16v12H4zM8 10h.01M12 10h.01M16 10h.01'), title:'Controls in your words', show:['bright','warmdim','cove','landscape'], fx:[{t:'spot',at:[14.2,43],r:5}], desc:'Touch panels and keypads with scenes named "Dinner", "Reading", "Goodnight", finished to match your plates, hardware and wood tones.'},
        {icon:I('M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8'), title:'Cove, soffit and accent', show:'cove', desc:'Hidden 2700K tape dimmable to 0.1%, art and niche accents on their own track, no visible hardware in the ceiling plane.'},
        {icon:I('M12 22s7-7.5 7-12a7 7 0 1 0-14 0c0 4.5 7 12 7 12zM12 10h.01'), title:'Landscape and lanai', show:'landscape', desc:'Sabal palms, oak canopies and the façade washed from the same keypad; warm path tape on the lanai with gulf-side glare kept off the glass.'},
      ]}}
    pair={{
      h2:'Same room, <em>eight in the morning and eight at night.</em>',
      lead:'Nothing in the room changes but the light. The pendants, the cove and the lamp each hold their own level, and one keypad press moves all of them.',
      items:[
        {photo: PHOTOS.lightingDay,   label:'Day, no artificial light'},
        {photo: PHOTOS.lightingKetra, label:'Evening scene, 2700K'},
      ]
    }}
    panels={{h2:'How we work <em>the light</em>',
      items:[
        {photo: PHOTOS.lightingKetra, title:'Scene design', body:'Morning coffee, focused work, candlelit dinner, movie night. Each scene pre-programmed to the exact colour temperature and level your life calls for, one press shifts the whole home.'},
        {photo: PHOTOS.lightingRania, title:'Fixture coordination', body:'We work downstream of your interior designer and lighting consultant. Visual Comfort chandeliers, RH pendants, custom cove in the millwork: every fixture tuned to dim smoothly and hold colour.'},
        {photo: PHOTOS.handPanel, title:'Unified control', body:'Keypads, app and voice under a single control layer. We match keypad finishes to your hardware, commission every zone on site, and leave a system any family member can use.'},
      ]}}
    cases={['case-family']}
    ctaTitle='Ready to light the house <em>properly?</em>'
    ctaBody='Send us the fixture schedule, or just the floor plan. We will come back with a control design that matches what your designer specified, and an honest range.'
  />;
}
/* ─── DESIGNERS PAGE ─── */
/* ─── DESIGNERS & BUILDERS ───
   The reference's audience page (their /commercial): hero, one paragraph
   over a row of audience cards, the navy values panel with a photo, then a
   cutaway of how a build runs, the brands, a two-column FAQ and the callout.
   The copy is the page's own; nothing new is promised. */
const DB_AUDIENCES = [
  {title:'Interior designers', photo:PHOTOS.tradeFlatlay, alt:'Plans, finish samples and touch-panel samples on a designer\'s desk',
   body:'Send the FF&E schedule. We flag anything that needs a dimmer, driver or special wiring before walls close, and one proposal covers fixtures, drivers, dimmers, plates and commissioning.'},
  {title:'Architects', photo:lu('/assets/photos/trade-plans.jpg'), alt:'A floor plan marked up with lighting and low-voltage locations',
   body:'We mark up the plan set early: keypad, speaker and camera locations, shade pockets, the equipment room and every conduit run. Submittals in PDF or Revit.'},
  {title:'Custom builders', photo:lu('/assets/photos/trade-roughin.jpg'), alt:'Labelled network and speaker cable run through the studs at rough-in',
   body:'A rough-in package the electrician installs in one pass, walks before insulation and before drywall, and a trim-out that does not hold up the certificate of occupancy.'},
];

const DB_DELIVER = [
  'Pre-construction walk and a marked-up plan set',
  'One coordinated, line-item proposal',
  'Submittal packages in PDF or Revit',
  'Rough-in package: conduit, boxes, home-run map',
  'Walks before insulation and before drywall',
  'Trim-out and commissioning on your schedule',
  'Client orientation and a printed quick-reference card',
  'Referral fee on signed contracts, paid at commissioning',
];

const DB_PROCESS = {
  h2:'How a build runs <em>with us</em>',
  lead:'Four stages, one low-voltage trade, from the drawings to the day the family moves in.',
  diagram:{image:lu('/assets/photos/layers-trade.jpg'),
    alt:'Cutaway of one house in four stages: drawings on the slab, open framing with network cable, a finished wall with keypad, rack and access point, a furnished living room',
    pins:[[15.6,58],[33.3,46.7],[58,44],[77.8,52]],
    fx:[
      [{t:'spot',at:[15.6,58],r:14}],
      [{t:'spot',at:[32,48],r:15},{t:'line',pts:[[29,70],[32,50],[31,30],[40,26]],tone:'teal'}],
      [{t:'spot',at:[57,42],r:10},{t:'rings',at:[56,24.7],r:8,tone:'teal'}],
      [{t:'spot',at:[76,50],r:15}],
    ]},
  items:[
    {title:'Plans and specs', desc:'We join the kickoff or site walk, review the plans and your FF&E schedule, and mark up every conduit run, box location and equipment room before anything is built.'},
    {title:'Rough-in', desc:'A single PDF for the electrician: conduit layout, home-run map, box heights, rack dimensions and PoE drops. We walk the job before insulation and before drywall.'},
    {title:'Trim-out and commissioning', desc:'We install the devices, terminate every cable and program the system while other trades finish.'},
    {title:'Handoff', desc:'We attend the final walk. Every scene, shade and camera is verified, and the client gets a 60-minute orientation and a printed quick-reference card.'},
  ],
};

const DB_FAQ = [
  {q:'When should we bring you in?', a:'At the plans. If low-voltage is on the first-round electrical drawings, nothing has to be opened up later.'},
  {q:'Do you work with our electrician?', a:'Yes. The electrician gets one rough-in package and installs in one pass; we walk the job with them before insulation and before drywall.'},
  {q:'Can you work from our drawings?', a:'Yes. We mark up your plan set and return submittals, cut sheets and wiring diagrams as PDF or Revit.'},
  {q:'What do you cover?', a:'Lighting control, shading, audio and video, security and networking, under one contractor, one schedule and one RFI queue.'},
  {q:'Are you licensed and insured?', a:'Low-voltage work is carried out with our Florida-licensed low-voltage partner. LUMA carries general liability insurance, and a certificate of insurance is available on request.'},
  {q:'Do you pay referral fees?', a:'Yes, on signed contracts, paid at commissioning. Ask us for the one-page agreement.'},
  {q:'Where do you work?', a:'Sarasota and Manatee Counties: Sarasota, Bradenton, Lakewood Ranch, Venice, Siesta Key, Longboat Key, Anna Maria Island and Palmetto.'},
  {q:'What does the client get at the end?', a:'A verified system, a 60-minute orientation, a printed quick-reference card, and a service team that already knows the house.'},
];

function DesignersPage({navigate}) {
  const trade = () => { CONTACT_PRESET = 'Designer or builder'; };
  return (
    <div className="page">
      <FxInnerHero navigate={navigate} h1="Smart Home Partner for Designers & Builders" line="Your vision. Our wiring." label="Start a trade inquiry" image={PHOTOS.heroDesigners} alt="Architectural lighting in a finished Gulf Coast living room"/>

      <section className="fx-band--plain fx-py-lg">
        <div className="fx-wide">
          <div className="fx-heads" style={{marginBottom:48}}>
            <h2 className="sr-only">Who we work with</h2>
            <p className="fx-lede" style={{maxWidth:768,margin:'0 auto',color:'var(--dark)'}}>LUMA works alongside interior designers, architects, and custom builders across Sarasota and Manatee. One contractor for lighting, shading, AV, security, and networking. One schedule. One proposal your client can actually read.</p>
          </div>
          <div className="fx-panels fx-panels--static fx-panels--three">
            {DB_AUDIENCES.map(a => (
              <div key={a.title} className="fx-panel-card">
                <span className="fx-panel-img"><img src={a.photo} alt={a.alt} loading="lazy" decoding="async"/></span>
                <span className="fx-panel-body">
                  <h3>{a.title}</h3>
                  <i className="fx-panel-rule" aria-hidden="true"/>
                  <p>{a.body}</p>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="fx-values">
        <div className="fx-wide">
          <div className="fx-values-grid">
            <div className="fx-values-photo"><img src={PHOTOS.caseHfGreatRoom} alt="Huge Family House: cove lighting designed with the architect" loading="lazy" decoding="async"/></div>
            <div className="fx-values-copy">
              <div>
                <h2 className="fx-d3">What we deliver</h2>
                <div className="fx-lede"><p>We fit our process to yours: FF&amp;E coordination, submittal packages, pre-wire rough-in, and the final punch-list.</p></div>
              </div>
              <ul className="fx-checks fx-checks--grid">{DB_DELIVER.map(d => <li key={d}>{d}</li>)}</ul>
            </div>
          </div>
        </div>
      </section>

      <FxDiagram vals={DB_PROCESS}/>

      <FxBrands/>

      <section className="fx-band fx-py-lg">
        <div className="fx-wide">
          <div className="fx-heads" style={{marginBottom:32}}><h2 className="fx-d3">Frequently asked questions</h2></div>
          <div className="fx-faq fx-faq--two">
            {DB_FAQ.map(q => (
              <details key={q.q} className="fx-faq-item">
                <summary>{q.q}<i aria-hidden="true">+</i></summary>
                <p>{q.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <FxCallout kicker="Designers & builders" h2="Have a project coming up?"
        body="Send the plans or a quick note about the project, and we will come back with a scope."
        label="Start a trade inquiry" onNavigate={trade} navigate={navigate}/>
    </div>
  );
}

/* ─── THEATERS PAGE ─── */
const TH_LAYERS = [
  {k:'projection', title:'Projection', icon:(
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><rect x="2.5" y="6" width="12" height="8" rx="1.5"/><circle cx="8" cy="10" r="2"/><path d="M14.5 8.5l3-1.5v6l-3-1.5z"/></svg>
  ), desc:'JVC NZ-series or Sony VPL laser projectors paired with Stewart Filmscreen or Seymour AT canvas. 4K HDR, anamorphic option for 2.40:1 rooms.'},
  {k:'sound', title:'Sound', icon:(
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><rect x="3" y="6" width="14" height="8" rx="1.2"/><circle cx="6.5" cy="10" r="1.4"/><circle cx="13.5" cy="10" r="1.4"/><line x1="9.5" y1="9" x2="10.5" y2="9"/><line x1="9.5" y1="11" x2="10.5" y2="11"/></svg>
  ), desc:'Trinnov Altitude or Storm Audio processing. Dolby Atmos and DTS:X in 7.4.4 or 9.4.6 layouts, every channel tuned to the room.'},
  {k:'speakers', title:'Speakers', icon:(
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><rect x="6" y="2.5" width="8" height="15" rx="1.2"/><circle cx="10" cy="7.5" r="1.4"/><circle cx="10" cy="13" r="2.2"/></svg>
  ), desc:'Sonance Reference or James Loudspeaker behind acoustically transparent screens. The room reads as architecture; nothing visible.'},
  {k:'acoustics', title:'Acoustics', icon:(
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M3.5 10c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4.5 0"/><path d="M3.5 13.5c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4.5 0" strokeOpacity=".55"/><path d="M3.5 6.5c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4.5 0" strokeOpacity=".35"/></svg>
  ), desc:'Fabric-wrapped absorbers and diffusers designed in from day one. Bass traps in corners. No flutter, no slap echo, no audible room.'},
  {k:'seating', title:'Seating', icon:(
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14v-4a2 2 0 012-2h8a2 2 0 012 2v4"/><path d="M3 14h14v2.5H3z"/><line x1="6" y1="14" x2="6" y2="17"/><line x1="14" y1="14" x2="14" y2="17"/></svg>
  ), desc:'Cineak or Fortress motorized seats with butt-kickers and cup-cooled holders. Risers cut on-site so every seat owns a sightline.'},
  {k:'control', title:'Control', icon:(
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="14" height="14" rx="2"/><circle cx="7" cy="7" r="1"/><circle cx="13" cy="7" r="1"/><circle cx="7" cy="13" r="1"/><circle cx="13" cy="13" r="1"/></svg>
  ), desc:'One Crestron or Josh.ai press: lights dim, shades drop, projector wakes, source ready. Zero remotes on the coffee table.'},
];

const TH_ROOMS = [
  {name:'Living room theater', desc:'Visible TV, hidden subs, ambient-friendly. Movie nights without darkening the whole room.'},
  {name:'Dedicated theater',   desc:'Light-controlled, riser seating, reference sound. Built for the film, not the furniture.'},
  {name:'Outdoor cinema',      desc:'Weatherized lanai screen, all-weather speakers. Sunset to credits.'},
];

const TH_WHY = [
  {n:'01', text:'Acoustically modeled before construction. We send REW data, not vibes — predicted response, treatment placement, and seat-by-seat coverage maps.'},
  {n:'02', text:'CEDIA-aligned design process. We build theaters every month, not once a year. The mistakes are out of our system.'},
  {n:'03', text:'Calibrated and recalibrated. Every theater includes a 12-month tune-up visit at no charge — speakers settle, rooms breathe, ears recalibrate.'},
];


const TH_CREDS = [
  'CEDIA Member','THX-Aligned Design','Trinnov Certified','ISF Calibrator','12-Month Tune-Up Included',
];

function TheatersPage({navigate}) {
  const I = (d) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>;
  return <ServicePageShell service="theaters" navigate={navigate}
    hero={{eyebrow:'Home theaters', h1:'Designed for <em>sound,</em> not retrofitted.', kw:'Home Theater Installation in Sarasota & Manatee',
      lead:'The difference between a TV in a media room and a true home theater is acoustic intent: walls, seating, screen and speakers designed together, then calibrated in the room they live in.',
      image: PHOTOS.theater, primaryLabel:'Plan my theater →', primaryAction:()=>navigate('contact'),
      secondaryLabel:'See recent rooms', secondaryAction:()=>navigate('work')}}
    intro={{lead:'A room built for the first movie night, and the thousandth.',
      body:'We start with the room, not the projector: dimensions, sightlines, where the sound will reflect and where it must not. Then the screen size follows the seating distance, the speakers follow the screen, and the acoustic treatment follows all three. The gear goes out of sight and the room gets calibrated in place before you see a frame.'}}
    values={{h2:'Four layers, <em>one room</em>',
      lead:'What actually makes a theater, in the order we design it.',
      diagram:{image:lu('/assets/photos/live/theater-base.jpg'), alt:'Cutaway of a dedicated home theater: acoustic panels, screen and speakers, two rows of recliners on a riser, a measurement microphone at the main seat',
        pins:[[62.2,36.7],[24.4,40],[58,66],[44.4,48.3]], base:'base',
        states:{base:lu('/assets/photos/live/theater-base.jpg'), movie:lu('/assets/photos/live/theater-movie.jpg'), lights:lu('/assets/photos/live/theater-lights.jpg'),
          game:lu('/assets/photos/live/sc-t-game.jpg'), clean:lu('/assets/photos/live/sc-t-clean.jpg'), music:lu('/assets/photos/live/sc-t-music.jpg')},
        modesTitle:'Scenarios',
        modes:[{key:'movie',label:'Movie'},{key:'game',label:'Game night'},{key:'music',label:'Music'},{key:'lights',label:'Intermission'},{key:'clean',label:'Cleaning'}]},
      items:[
        {icon:I('M3 5h18v14H3zM3 10h18M8 5v14'), title:'Acoustic treatment', show:'lights', fx:[{t:'spot',at:[60,38],r:15}], desc:'Fabric-wrapped absorption and diffusion placed by measurement, so dialogue lands and bass does not boom. The walls look like walls.'},
        {icon:I('M2 7h20v10H2zM6 21h12'), title:'Screen and projection', show:'movie', desc:'Screen size from the seating distance, not the wall. 4K laser projection or a direct-view LED wall, calibrated to reference.'},
        {icon:I('M4 20V10l8-6 8 6v10M9 20v-6h6v6'), title:'Seating and sightlines', fx:[{t:'line',pts:[[47.8,60],[24.4,40]]},{t:'line',pts:[[62.2,61.7],[24.4,40]]},{t:'line',pts:[[73.3,55],[24.4,40]]}], desc:'Rows, risers and aisle set so every seat sees the whole screen and sits in the sound, not behind it.'},
        {icon:I('M12 3v18M6 8v8M18 8v8M3 11v2M21 11v2'), title:'Calibration', fx:[{t:'rings',at:[44.4,48.3],r:12,tone:'teal'},{t:'rings',at:[30,12],r:6},{t:'rings',at:[41.7,13.8],r:6},{t:'rings',at:[58.3,18.7],r:6},{t:'rings',at:[72.2,22.2],r:6},{t:'rings',at:[47.2,24.2],r:6}], desc:'ISF-calibrated picture, speakers time-aligned and equalised in the finished room, with Atmos placed to the ceiling you actually have.'},
      ]}}
    panels={{h2:'From <em>media room</em> to private cinema',
      items:[
        {photo: PHOTOS.theaterCinema, title:'Dedicated cinema', body:'A room with one job: fabric walls, tiered recliners, a star ceiling if you want one, and the projector and rack out of sight.'},
        {photo: PHOTOS.theaterLiving, title:'Living-room theater', body:'A great room that turns into a cinema at 8pm: hidden screen, in-ceiling surrounds, shades and lights on one press.'},
        {photo: PHOTOS.theaterMedia, title:'Media room', body:'A family room with a large display, a proper soundbar-free system, and acoustics that keep game day from taking over the house.'},
      ]}}
    cases={['case-bighouse', 'case-urban', 'case-modern']}
    ctaTitle='Start a <em>theater conversation</em>'
    ctaBody='Tell us about the room: square footage, ceiling height, how you will use it. We answer with a calibration plan, not a quote form.'
  />;
}
/* ─── AUTOMATION PAGE ─── */
const AU_STATES = [
  {time:'06:30', name:'Alba',   hour:6,  min:30, desc:'Shades east rise. Hallway keypads warm to 2700K. Coffee station wakes. Front cameras armed-stay clears.'},
  {time:'10:00', name:'Day',    hour:10, min:0,  desc:'Glare side shades drop on the sun. Office overheads to task. Alarm to "armed-away" if everyone has left.'},
  {time:'sunset – 30', name:'Sera', hour:18, min:30, desc:'Lanai lights to 30%. Kitchen pendants warm. Music fades up where you are.'},
  {time:'22:30', name:'Notte',  hour:22, min:30, desc:'Doors lock, perimeter cameras armed, hallways at 5% footlights, primary bedroom shades close, theater off.'},
];

function ClockIcon({hour, min}) {
  // 12-hour analog face with hands at hour/min
  const h = ((hour % 12) + min/60) * 30 - 90; // degrees from 3 o'clock
  const m = (min/60) * 360 - 90;
  const r = 18;
  const cx = 22, cy = 22;
  const hx = cx + Math.cos(h*Math.PI/180)*9;
  const hy = cy + Math.sin(h*Math.PI/180)*9;
  const mx = cx + Math.cos(m*Math.PI/180)*13;
  const my = cy + Math.sin(m*Math.PI/180)*13;
  return (
    <svg width="22" height="22" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <circle cx={cx} cy={cy} r={r}/>
      <line x1={cx} y1={cy} x2={hx} y2={hy} strokeWidth="2"/>
      <line x1={cx} y1={cy} x2={mx} y2={my}/>
    </svg>
  );
}

const AU_CONTROLS = [
  {label:'Lighting',   page:'lighting'},
  {label:'Shading',    page:'shading'},
  {label:'Climate',    page:null},
  {label:'Audio',      page:'audio'},
  {label:'Security',   page:'security'},
  {label:'Networking', page:'networking'},
];

const AU_WHY = [
  {n:'01', text:'We program the routines with you for 90 days, not just once on day one. The first month is observation — the second and third are the real tuning.'},
  {n:'02', text:'Every keypad button is documented and labeled in your own words — "Reading," "Movie," "Goodnight" — not LED1 / Scene 4 / Group 12.'},
  {n:'03', text:'Annual visit included. We re-tune as your habits change — kids grow up, work hours shift, the lanai becomes a gym. The routines move with you.'},
];


function AutomationPage({navigate}) {
  const I = (d) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>;
  return <ServicePageShell service="automation" navigate={navigate}
    hero={{eyebrow:'Home automation', h1:'One press, <em>the right state.</em>', kw:'Home Automation Systems in Sarasota & Manatee',
      lead:'Automation is the quiet layer that lets lighting, shades, climate, audio and security move together. Four states the house already knows; you can override any of them, but most days you will not need to.',
      image: PHOTOS.automationHero, primaryLabel:'Plan my system →', primaryAction:()=>navigate('contact')}}
    intro={{lead:'We build on open, professional platforms.',
      body:'Lutron RadioRA 3 is the spine: every light, shade and keypad on a single mesh that does not depend on anyone\'s cloud to dim a sconce. Above it, Control4 or Josh.ai for the rest of the house. No closed consumer ecosystems, no rented automations that vanish when a startup pivots. Your house\'s logic lives in your house.'}}
    values={{h2:'Four states <em>the house already knows</em>',
      lead:'Alba, Day, Sera, Notte: named in your words and tuned with you for ninety days. Point at a state to see what the whole house does, or try leaving and coming home.',
      diagram:{alt:'Cutaway of a whole Florida home: bedroom, office, living room and kitchen, garage and pool lanai', base:'base',
        states:{base:lu('/assets/photos/live/auto-base.jpg'), alba:lu('/assets/photos/live/a-alba.jpg'), day:lu('/assets/photos/live/a-day.jpg'), sera:lu('/assets/photos/live/a-sera.jpg'), notte:lu('/assets/photos/live/a-notte.jpg'), away:lu('/assets/photos/live/a-away.jpg'), arrive:lu('/assets/photos/live/a-arrive.jpg')},
        modesTitle:'Scenarios',
        modes:[{key:'away',label:'Leaving home'},{key:'arrive',label:'Coming home'}]},
      items:AU_STATES.map((st,i) => ({title:st.time + ' · ' + st.name, desc:st.desc, show:['alba','day','sera','notte'][i]}))}}
    panels={{h2:'Routines that <em>survive real life</em>',
      items:[
        {photo: PHOTOS.handPhone, title:'Tuned for ninety days', body:'We program the routines with you for three months, not once on day one. The first month is observation; the second and third are the real tuning.'},
        {photo: PHOTOS.installPanel, title:'Scenes in your words', body:'Every scene named the way you say it, Reading, Movie, Goodnight, on the touch panel by the door and in the app. Never LED1, Scene 4, Group 12.'},
        {photo: PHOTOS.heroHome, title:'An annual visit, included', body:'We re-tune as your habits change. Kids grow up, work hours shift, the lanai becomes a gym. The routines move with you.'},
      ]}}
    cases={['case-bighouse', 'case-family']}
    ctaTitle='Start an <em>automation conversation</em>'
    ctaBody='Tell us how the house is used through the day. We map it to scenes, then show you the plan before anything is ordered.'
  />;
}
/* ─── SHARED VALUE-PROP / WHY / WORK BLOCKS ─── */
function ServicePageShell({hero, valueProp, why, projects, credentials, ctaCopy, formName, installGrid, navigate, intro, values, panels, pair, faq, ctaTitle, ctaBody, scenes, cases, diagram, aside, packages, quote, reel, service}) {
  /* The reference's inner page, section for section: a short hero, one
     centred paragraph with a bold lead, a "what it does for you" grid (copy
     in five columns, four icon items in seven), a row of photo cards, and
     the wave CTA. Pages that still pass the older hero/valueProp/why/projects
     props are mapped onto those slots here; pages built for this shell pass
     intro / values / panels / pair / faq directly. */
  const stripEm = (h) => String(h||'').replace(/<\/?em>/g,'');
  const introLead = intro ? intro.lead : hero.lead;
  const introBody = intro ? intro.body : (valueProp && valueProp.lead);
  const vals = values || (valueProp && {
    h2: valueProp.h2,
    lead: why ? stripEm(why.h2) : '',
    items: [
      ...valueProp.cards.map(c => ({icon:c.icon, title:c.title, desc:c.desc})),
      ...(valueProp.split && valueProp.split.rows ? [{title:valueProp.split.rows[0].name, desc:valueProp.split.rows[0].desc}] : [])
    ].slice(0,4)
  });
  const cards = panels;
  const valsD = vals && diagram ? {...vals, diagram} : vals;
  const pin = <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>;
  return (
    <div className="page">
      <LxHero navigate={navigate} here h1={stripEm(hero.kw || hero.h1)} line={hero.kw ? stripEm(hero.h1) : null} lede={introLead} image={hero.image} alt={hero.eyebrow}/>
      <LxFacts service={service} navigate={navigate}/>
      {service === 'shading' && <LxSun/>}
      {service === 'theaters' && <LxScreen/>}
      {!quote && <LxStart service={service}/>}

      {introBody && <section className="fx-band--plain fx-py-md"><div className="fx-field"><div className="fx-intro-prose"><p>{introBody}</p></div></div></section>}

      {/* 2b. instant quote — pages that price themselves, straight under the intro */}
      {quote}

      {packages}

      {aside && (
        <section className="fx-band--plain fx-py-md" id={aside.id}>
          <div className="fx-field">
            <div className="fx-lede">
              <h2 className="fx-d3">{aside.h2}</h2>
              <p>{aside.body} <NavLink page={aside.page} navigate={navigate} className="fx-more">{aside.link} <i aria-hidden="true">→</i></NavLink></p>
              {aside.links && <p>{aside.links.map(([pg,label],i,arr)=>(
                <React.Fragment key={pg}><NavLink page={pg} navigate={navigate} className="fx-inline">{label}</NavLink>{i < arr.length-1 ? ' · ' : ''}</React.Fragment>
              ))}</p>}
            </div>
          </div>
        </section>
      )}

      {service === 'shading' && <LxShadeSystem/>}
      {service === 'shading' && (
        <section className="sx sx-sec ss-film"><div className="sx-wrap">
          <LazyVideo poster={lu('/assets/video/shades-day-poster.jpg')} base="/assets/video/shades-day" label="One room through a day: the shades lower for the afternoon, lift for sunset and close at night"/>
          <div><h2>One press, every shade</h2><p>The same room through one day. Shades come down on the bright side, lift for sunset, and close for the night. Lights follow on the same keypad.</p><p className="ss-cap">Illustration of the system, not a finished project.</p><a className="sx-btn" href="#start">Get a price range</a></div>
        </div></section>)}

      {scenes && <FxScenes heading={scenes.h2} lede={scenes.lead} band={false}/>}

      {/* 3. what it does for you — copy left, four icon items right; or, where a
          page has one, a cutaway with numbered pins tied to the same items */}
      {valsD && valsD.diagram && <FxDiagram vals={valsD}/>}
      {vals && !(valsD && valsD.diagram) && (
        <section className="fx-values fx-values--plain">
          <div className="fx-wide">
            <div className="fx-values-grid">
              <div className="fx-values-copy" style={{gap:16}}>
                <h2 className="fx-d3" style={{fontSize:'clamp(28px,2.4vw,32px)'}} dangerouslySetInnerHTML={{__html: vals.h2}}/>
                {vals.lead && <div className="fx-lede"><p>{vals.lead}</p></div>}
              </div>
              <div className="fx-values-list">
                {vals.items.map((it,i) => (
                  <div key={i} className="fx-value">
                    <span className="fx-tile" aria-hidden="true">{it.icon || pin}</span>
                    <span><strong>{it.title}</strong><p>{it.desc}</p></span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3b. day / night pair — only pages that have one */}
      {/* a finished job on film — copy left, the portrait reel right */}
      {reel && (
        <section className="fx-band--plain fx-py-lg">
          <div className="fx-wide">
            <div className="fx-row">
              <div className="fx-row-copy">
                <h2 className="fx-d3" dangerouslySetInnerHTML={{__html: reel.h2}}/>
                <div className="fx-lede">{reel.body.map((t,i) => <p key={i}>{t}</p>)}</div>
              </div>
              <div className="fx-row-media fx-row-media--portrait">
                <LazyVideo poster={reel.poster} base={reel.base} label={reel.label}/>
              </div>
            </div>
          </div>
        </section>
      )}

      {pair && (
        <section className="fx-band--plain fx-py-md">
          <div className="fx-wide">
            <div className="fx-heads" style={{marginBottom:40}}>
              <h2 className="fx-d3" dangerouslySetInnerHTML={{__html: pair.h2}}/>
              {pair.lead && <p className="fx-lede">{pair.lead}</p>}
            </div>
            <div className="fx-pair">
              {pair.items.map((p,i) => (
                <figure key={i}><img src={p.photo} alt={p.label} loading="lazy" decoding="async"/><figcaption>{p.label}</figcaption></figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. photo cards */}
      {cards && (
        <section className="fx-band--plain fx-py-lg">
          <div className="fx-wide">
            {cards.h2 && <div className="fx-heads" style={{marginBottom:40}}><h2 className="fx-d3" dangerouslySetInnerHTML={{__html: cards.h2}}/>{cards.lead && <p className="fx-lede">{cards.lead}</p>}</div>}
            <div className="fx-panels fx-panels--static">
              {cards.items.map((c,i) => (
                <div key={i} className="fx-panel-card">
                  <span className="fx-panel-img"><img src={c.photo} alt={c.title} loading="lazy" decoding="async"/></span>
                  <span className="fx-panel-body">
                    <h3>{c.title}</h3>
                    <i className="fx-panel-rule" aria-hidden="true"/>
                    <p>{c.body}</p>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4b. install strip — pages with a parts list */}
      {installGrid && (
        <section className="th-section" style={{paddingTop:0,paddingBottom:64}}>
          <div className="sec-label">{installGrid.eyebrow || 'On the property'}</div>
          <h2 className="sec-title" dangerouslySetInnerHTML={{__html: installGrid.h2}}/>
          {installGrid.lead && <p className="sec-body">{installGrid.lead}</p>}
          <div className="th-install-grid">
            {installGrid.items.map((it,i)=>(
              <div key={i} className={`th-install-cell${it.size?' '+it.size:''}`}>
                <img loading="lazy" decoding="async" src={PHOTOS[it.key]} alt={it.cap}/>
                <div className="th-install-cap">{it.cap}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4c. real projects that used this system — linked to their case studies */}
      {cases && cases.length > 0 && (
        <section className="fx-band fx-py-lg">
          <div className="fx-wide">
            <div className="fx-heads" style={{marginBottom:40}}><h2 className="fx-d3">Where we have done this</h2></div>
            <div className="fx-cases">
              {cases.map(id => { const c = LUMA_CASES[id]; return (
                <NavLink key={id} page={id} navigate={navigate} className="fx-work-card">
                  <img src={c.photo} alt={c.title} loading="lazy" decoding="async"/>
                  {c.place && <div className="fx-work-meta"><span>{c.place}</span></div>}
                  <h3>{c.title}</h3>
                  <p>{c.scope}</p>
                </NavLink>
              );})}
            </div>
          </div>
        </section>
      )}

      {quote && <LxStart service={service}/>}
      <LxFaq items={faq || lxOf(service).faq} navigate={navigate}/>

      {/* 6. CTA — the wave field, form-free */}
      <FxCta navigate={navigate}
        title={ctaTitle || (ctaCopy && ctaCopy.h2)}
        body={ctaBody || (ctaCopy && ctaCopy.lead)}
        here/>
    </div>
  );
}

/* The live layer over a diagram, in the picture's own percent coordinates
   (x 0–100 across, y 0–100 down, drawn on a 150×100 box for a 3:2 image):
   rings for sound and signal, cones for camera views, dashed runs for
   cable and sightlines, and a spotlight that dims everything but the part
   in question. */
function FxDiagramFx({fx}){
  const P = ([x,y]) => [x*1.5, y];
  const spots = fx.filter(f => f.t === 'spot');
  const id = 'fxm' + Math.random().toString(36).slice(2,8);
  return (
    <svg className="fx-live" viewBox="0 0 150 100" preserveAspectRatio="none" aria-hidden="true">
      {spots.length > 0 && (
        <>
          <defs><mask id={id}><rect width="150" height="100" fill="#fff"/>
            {spots.map((f,i) => { const [x,y] = P(f.at); return <ellipse key={i} cx={x} cy={y} rx={f.r||8} ry={f.r||8} fill="#000"/>; })}
          </mask></defs>
          <rect className="fx-live-dim" width="150" height="100" mask={'url(#'+id+')'}/>
          {spots.map((f,i) => { const [x,y] = P(f.at); return <circle key={'r'+i} className="fx-live-ring-static" cx={x} cy={y} r={f.r||8}/>; })}
        </>
      )}
      {fx.map((f,i) => {
        if (f.t === 'rings') { const [x,y] = P(f.at); const r = f.r || 10;
          return <g key={i} className={'fx-live-rings' + (f.tone ? ' fx-live--' + f.tone : '')}>
            {[0,1,2].map(k => <circle key={k} cx={x} cy={y} r={r} style={{animationDelay:(k*0.6)+'s'}}/>)}
          </g>; }
        if (f.t === 'cone') { const [x,y] = P(f.at), [tx,ty] = P(f.to); const w = f.w || 10;
          const dx = tx-x, dy = ty-y, L = Math.hypot(dx,dy) || 1, nx = -dy/L*w, ny = dx/L*w;
          return <polygon key={i} className="fx-live-cone" points={x+','+y+' '+(tx+nx)+','+(ty+ny)+' '+(tx-nx)+','+(ty-ny)}/>; }
        if (f.t === 'line') { const pts = f.pts.map(P).map(q => q.join(',')).join(' ');
          return <polyline key={i} className={'fx-live-line' + (f.tone ? ' fx-live--' + f.tone : '')} points={pts}/>; }
        if (f.t === 'dot') { const [x,y] = P(f.at);
          return <circle key={i} className="fx-live-dot" cx={x} cy={y} r={1.4}/>; }
        return null;
      })}
    </svg>
  );
}

/* A cutaway that works. Hovering a pin or a list item lights both, and when
   the diagram carries `states` the picture itself changes: an item can show
   one state or run a short sequence (`show: ['day','off','all']`), and a row
   of `modes` under the picture switches the whole scene. Every state is the
   same model from the same camera, so only the light moves. */
function FxDiagram({vals}){
  const d = vals.diagram;
  const pins = d.pins || [];
  const items = pins.length ? vals.items.slice(0, pins.length) : vals.items;
  const [on, setOn] = useState(-1);
  const [mode, setMode] = useState(d.base || null);
  const [frame, setFrame] = useState(0);
  const show = on >= 0 && items[on].show;
  const seq = Array.isArray(show) ? show : null;
  useEffect(() => {
    setFrame(0);
    if (!seq) return;
    const t = setInterval(() => setFrame(f => (f + 1) % seq.length), 1400);
    return () => clearInterval(t);
  }, [on]);
  const modeObj = d.modes && d.modes.find(m => m.key === mode);
  const want = seq ? seq[frame] : (show || (modeObj ? (modeObj.state || modeObj.key) : d.base));
  const current = d.states ? (d.states[want] ? want : d.base) : null;
  const liveFx = on >= 0 ? (items[on].fx || (d.fx && d.fx[on])) : (modeObj && modeObj.fx);
  const pickMode = (k) => { setMode(k); setOn(-1); };
  return (
    <section className="fx-band fx-py-lg">
      <div className="fx-wide">
        <div className="fx-heads" style={{marginBottom:48}}>
          <h2 className="fx-d3" dangerouslySetInnerHTML={{__html: vals.h2}}/>
          {vals.lead && <p className="fx-lede">{vals.lead}</p>}
        </div>
        <div className="fx-diagram">
          <div>
            <figure className={'fx-diagram-art' + (d.states ? ' fx-diagram-art--states' : '')}>
              {d.states
                ? Object.keys(d.states).map(k => (
                    <img key={k} src={d.states[k]} alt={k === current ? d.alt : ''} aria-hidden={k !== current}
                      className={k === current ? 'on' : ''} loading={k === d.base ? 'eager' : 'lazy'} decoding="async"/>
                  ))
                : <img src={d.image} alt={d.alt} loading="lazy" decoding="async"/>}
              {pins.map(([x,y],i) => (
                <button key={i} type="button" className={'fx-pin'+(on===i?' on':'')} style={{left:x+'%',top:y+'%'}}
                  aria-label={items[i].title} onMouseEnter={()=>setOn(i)} onMouseLeave={()=>setOn(-1)}
                  onFocus={()=>setOn(i)} onBlur={()=>setOn(-1)} onClick={()=>setOn(on===i?-1:i)}>{i+1}</button>
              ))}
              {liveFx && <FxDiagramFx key={on + ':' + mode} fx={liveFx}/>}
              {seq && seq[frame] && d.labels && <figcaption className="fx-diagram-tag">{d.labels[seq[frame]]}</figcaption>}
            </figure>
            {d.modes && (
              <div className="fx-diagram-modes" role="group" aria-label={d.modesTitle || 'Modes'}>
                {d.modesTitle && <span className="fx-diagram-modes-t">{d.modesTitle}</span>}
                {d.modes.map(m => (
                  <button key={m.key} type="button" className={'fx-chip' + (on < 0 && mode === m.key ? ' on' : '')}
                    onClick={() => pickMode(mode === m.key && !d.base ? null : m.key)}>{m.label}</button>
                ))}
              </div>
            )}
            {d.modesNote && <p className="fx-diagram-note">{d.modesNote}</p>}
          </div>
          <ol className="fx-diagram-list">
            {items.map((it,i) => (
              <li key={it.title} className={on===i?'on':''} tabIndex={d.states ? 0 : undefined}
                onMouseEnter={()=>setOn(i)} onMouseLeave={()=>setOn(-1)} onFocus={()=>setOn(i)} onBlur={()=>setOn(-1)}
                onClick={()=>setOn(on===i?-1:i)}>
                <span className="fx-diagram-n" aria-hidden="true">{i+1}</span>
                <span><strong>{it.title}</strong><p>{it.desc}</p></span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ─── AUDIO PAGE ─── */
function AudioPage({navigate}) {
  return <ServicePageShell service="audio"
    navigate={navigate}
    formName="audio-inquiry"
    hero={{
      eyebrow:'Audio & video',
      h1:'Sound that <em>fills the room,</em> not the architecture.', kw:'Whole-Home Audio & Video in Sarasota & Manatee',
      lead:'Whole-home audio that disappears into the architecture — invisible in-ceiling, in-wall, and outdoor speakers tuned to each room\'s geometry, with one app and one source list across every zone.',
      image: PHOTOS.audioHero,
      primaryLabel:'Hear a finished system →', primaryAction:()=>navigate('work'),
      secondaryLabel:'Talk to us', secondaryAction:()=>navigate('contact'),
    }}
    diagram={{image:lu('/assets/photos/layers-audio.jpg'), alt:'Cutaway of a living room, kitchen and pool lanai: flush in-ceiling speakers, an equipment closet with the audio rack, a wall keypad, a measurement microphone in the room', pins:[[44.4,17.5],[33.3,70],[33.3,29.2],[33.9,45]],
      fx:[
        [{t:'rings',at:[25.6,25],r:8},{t:'rings',at:[44.4,17.5],r:8},{t:'rings',at:[51.7,14.7],r:8},{t:'rings',at:[77.8,61.3],r:8,tone:'teal'},{t:'rings',at:[91,50],r:8,tone:'teal'}],
        [{t:'spot',at:[33.3,70],r:9},{t:'line',pts:[[33.3,70],[25.6,25]]},{t:'line',pts:[[33.3,70],[44.4,17.5]]},{t:'line',pts:[[33.3,70],[77.8,61.3]],tone:'teal'},{t:'line',pts:[[33.3,70],[91,50]],tone:'teal'}],
        [{t:'spot',at:[33.3,29.2],r:4},{t:'spot',at:[47.8,31.7],r:4},{t:'rings',at:[33.3,29.2],r:5}],
        [{t:'spot',at:[33.9,45],r:6},{t:'rings',at:[33.9,45],r:15,tone:'teal'}],
      ],
      modesTitle:'Scenarios',
      modes:[
        {key:'party', label:'Party', fx:[{t:'rings',at:[25.6,25],r:9},{t:'rings',at:[44.4,17.5],r:9},{t:'rings',at:[51.7,14.7],r:9},{t:'rings',at:[77.8,61.3],r:9},{t:'rings',at:[91,50],r:9},{t:'rings',at:[76.7,20],r:9}]},
        {key:'dinner', label:'Dinner', fx:[{t:'rings',at:[44.4,17.5],r:7},{t:'rings',at:[51.7,14.7],r:7}]},
        {key:'pool', label:'Pool', fx:[{t:'rings',at:[77.8,61.3],r:10,tone:'teal'},{t:'rings',at:[91,50],r:10,tone:'teal'}]},
        {key:'morning', label:'Morning news', fx:[{t:'spot',at:[47.8,31.7],r:4},{t:'rings',at:[44.4,17.5],r:6}]},
        {key:'doorbell', label:'Doorbell', fx:[{t:'rings',at:[25.6,25],r:6,tone:'teal'},{t:'rings',at:[44.4,17.5],r:6,tone:'teal'},{t:'rings',at:[51.7,14.7],r:6,tone:'teal'},{t:'rings',at:[77.8,61.3],r:6,tone:'teal'}]},
      ]}}
    valueProp={{
      eyebrow:'What we install',
      h2:'Audio you <em>can\'t see,</em> control you <em>don\'t think about.</em>',
      lead:'Three layers per home — the speakers in the architecture, the matrix that routes them, and the control surface that makes it all feel like one room.',
      cards:[
        {title:'Speakers',  icon:<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="10" cy="10" r="7"/><circle cx="10" cy="10" r="2.5"/></svg>,
         desc:'Sonance Reference and Architectural in-ceiling, James Loudspeaker outdoor, Sonos Architectural for budget zones. Flush-trim, paint-matched.'},
        {title:'Matrix',    icon:<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2.5" y="6" width="15" height="8" rx="1"/><line x1="6" y1="6" x2="6" y2="14"/><line x1="10" y1="6" x2="10" y2="14"/><line x1="14" y1="6" x2="14" y2="14"/></svg>,
         desc:'Sonos, Crestron DM NVX, or Savant audio matrices. 16+ zones, lossless streaming, every source available in every room.'},
        {title:'Control',   icon:<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="10" cy="10" r="7"/><line x1="10" y1="3" x2="10" y2="6"/><line x1="10" y1="14" x2="10" y2="17"/></svg>,
         desc:'One app for the family, keypads for the wall, voice through Josh.ai. Zones named in your words — "kitchen," not "Output 7."'},
      ],
      split:{
        eyebrow:'Acoustic detail',
        h2:'Tuned to <em>each room,</em> not the spec sheet.',
        image: PHOTOS.audioInvisible,
        alt:'Invisible in-ceiling audio',
        rows:[
          {name:'REW measurement pass',  desc:'Every zone measured with Room EQ Wizard. Bass response, decay, and time alignment captured before final EQ.'},
          {name:'Lanai & poolside',       desc:'James Loudspeaker AT or LANDSCAPE Series — IP-rated, hurricane-tested, voiced for outdoor air.'},
          {name:'Theater & two-channel',  desc:'Reference rooms designed alongside our home theater team. Trinnov processing optional.'},
        ],
      },
    }}
    why={{
      h2:'Sound that <em>ages well.</em>',
      rows:[
        {n:'01', text:'We tune speakers with REW measurements, not by ear in the showroom. Every zone gets a target curve and a measured-response file you keep.'},
        {n:'02', text:'Every zone is named in your own words ("kitchen," not "Zone 3"). The app you actually use looks like the house you actually live in.'},
        {n:'03', text:'One-year service visit included — drivers age, rooms change. We re-measure, re-tune, and replace anything that drifts.'},
      ],
    }}
    cases={['case-urban', 'case-spacious', 'case-bighouse']}
    credentials={['CEDIA Member','THX-Aligned Design','Trinnov Certified','ISF Calibrator','Insured & bonded']}
    ctaCopy={{
      h2:'Start an <em>audio conversation.</em>',
      lead:'Tell us about the home and the rooms that matter most. We\'ll send a zone plan within 48 hours.',
      placeholder:'Square footage, indoor + outdoor zones, listening preferences…',
      onSubmit:()=>navigate('contact'),
    }}
  />;
}

/* ─── LIGHTING QUOTE CALCULATORS ───
   One engine, laid out part for part like the SmartNova landscape
   quick-quote: two photo cards to choose a style, typical packages, a
   catalogue of real products with photo, model, unit price and − / +
   steppers (the other style under "add more"), home size for the cable
   run, and an estimate card with lights & equipment, installation, 7%
   sales tax on equipment, a priced parts list and a request form.
   Equipment (transformers, controllers, cable, connectors) is added by
   each catalogue's own `gear` function, the way transformers are added on
   theirs. Product photos are the manufacturers' own, hosted here. */
const qcImg = (n) => lu('/assets/photos/catalog/' + n + '.jpg');
const qcMoney = (n) => '$' + Math.round(n).toLocaleString('en-US');
const qcMoney2 = (n) => '$' + n.toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
const qcRound50 = (n) => Math.round(n/50)*50;
const QC_YARDS = [
  {k:'compact', label:'Compact', note:'Villa / townhome', img:'yard-compact'},
  {k:'average', label:'Average', note:'Typical single family', img:'yard-average'},
  {k:'large',   label:'Large', note:'Big lot / long drive', img:'yard-large'},
  {k:'estate',  label:'Estate', note:'Waterfront / acreage', img:'yard-estate'},
];

function qcCalc(cat, q, yard){
  const all = cat.all, lines = [];
  let n = 0, nB = 0, wA = 0, wB = 0;
  const count = {};
  Object.keys(q).forEach(id => {
    const k = q[id]|0; if (!k) return; const f = all[id];
    lines.push([f.prod, k, f.price]);
    n += k; count[f.kind] = (count[f.kind]||0) + k;
    if (f.alt) { nB += k; wB += k*f.w; } else { wA += k*f.w; }
  });
  const feet = n ? Math.round(cat.leadIn + n*cat.yard[yard]) : 0;
  const g = n ? cat.gear({n, nB, wA, wB, feet, count}) : {lines:[], units:0};
  g.lines.forEach(l => lines.push(l));
  const equip = lines.reduce((s, l) => s + l[1]*l[2], 0);
  let labor = n ? cat.labor({n, nB, feet, count, units:g.units}) : 0;
  labor = Math.round(labor/10)*10;
  const tax = equip*cat.taxRate, total = equip + labor + tax;
  return {lines, n, feet, equip, labor, tax, total, days: n ? Math.max(1, Math.ceil(labor/(cat.rate||72)/16)) : 0};
}

function QcStepper({value, onChange, label}){
  const set = (v) => onChange(Math.max(0, Math.min(200, v|0)));
  return (
    <div className="pq-stepper">
      <button type="button" aria-label={'Fewer ' + label} onClick={() => set(value - 1)}>−</button>
      <input type="number" min="0" max="200" inputMode="numeric" aria-label={label + ' quantity'} value={value} onChange={e => set(parseInt(e.target.value, 10) || 0)}/>
      <button type="button" aria-label={'More ' + label} onClick={() => set(value + 1)}>+</button>
    </div>
  );
}

function QuoteCalculator({cat}){
  const nap = napInfo();
  const [step, setStep] = React.useState(1);
  const [mode, setMode] = React.useState('a');
  const [q, setQ] = React.useState({...cat.presets.a.q});
  const [yard, setYard] = React.useState(cat.presets.a.yard);
  const [preset, setPreset] = React.useState('a');
  const [more, setMore] = React.useState(false);
  const [lead, setLead] = React.useState('closed');
  const top = useRef(null), moved = useRef(false);
  const r = qcCalc(cat, q, yard);
  const st = cat.styles[mode];
  React.useEffect(() => {
    if (moved.current && top.current) top.current.scrollIntoView({behavior:'smooth', block:'start'});
    moved.current = false;
    document.body.classList.toggle('pq-step2', step === 2);
    return () => document.body.classList.remove('pq-step2');
  }, [step]);
  const usePreset = (m) => { setMode(m); setQ({...cat.presets[m].q}); setYard(cat.presets[m].yard); setPreset(m); setMore(false); };
  const choose = (m) => { usePreset(m); moved.current = true; setStep(2); };
  const setQty = (id, v) => { setQ(prev => ({...prev, [id]: v})); setPreset(null); };
  const from = (m) => qcMoney(qcRound50(qcCalc(cat, cat.presets[m].q, 'compact').total));
  const range = r.n ? 'Typical range ' + qcMoney(qcRound50(r.total*cat.rangeLow)) + ' – ' + qcMoney(qcRound50(r.total*cat.rangeHigh)) : 'Add some lights to see your estimate';
  const primary = mode === 'a' ? cat.listA : cat.listB, secondary = mode === 'a' ? cat.listB : cat.listA;
  const moreOpen = more || secondary.some(f => q[f.id] > 0);

  const fxRow = (f) => {
    const v = q[f.id]|0;
    return (
      <div key={f.id} className={'pq-fx' + (v ? ' on' : '')}>
        <img src={qcImg(f.img)} alt="" loading="lazy" decoding="async"/>
        <div>
          <div className="pq-name">{f.name} <span className={'pq-badge' + (f.alt ? ' rgb' : '')}>{f.alt ? cat.badgeB : cat.badgeA}</span></div>
          <div className="pq-use">{f.use}</div>
          <div className="pq-prod">{f.prod} · {f.price ? qcMoney2(f.price) : 'price pending'}</div>
        </div>
        <QcStepper value={v} label={f.name} onChange={k => setQty(f.id, k)}/>
      </div>
    );
  };

  async function send(e){
    e.preventDefault();
    const f = e.currentTarget;
    if (!r.n) return;
    if (!f.checkValidity()) { f.reportValidity(); return; }
    const data = new FormData(f);
    const picked = Object.keys(q).filter(k => q[k] > 0);
    data.set('style', st.title);
    data.set('yard', yard.charAt(0).toUpperCase() + yard.slice(1));
    data.set('lights', picked.map(k => q[k] + ' x ' + cat.all[k].name).join(', '));
    data.set('estimate', cat.pending ? 'price pending (installation ' + qcMoney(r.labor) + ')' : qcMoney(r.total) + ' (' + range.replace('Typical range ', 'typical range ') + ')');
    data.set('parts', r.lines.map(l => l[1] + ' x ' + l[0]).join('; '));
    data.set('source_page', window.location.pathname);
    setLead('sending');
    try {
      leadSubject(data);
      const res = await fetch('/', {method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:new URLSearchParams(data).toString()});
      if (!res.ok) throw new Error('HTTP ' + res.status);
      setLead('sent');
    } catch(err) { setLead('error'); }
  }

  const arrow = <span className="pq-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v15M5 12l7 7 7-7"/></svg></span>;
  return (
    <section className="pq-band" id="quote" ref={top} aria-labelledby="pq-title">
      <div className="pq-inner">
        <h2 className="pq-band-title" id="pq-title">{cat.title} <span>in under a minute</span></h2>
        <div className="pq-cue"><span className="pq-pill">{arrow}<span>Use our calculator to get a quick quote</span>{arrow}</span></div>

        {step === 1 && (
          <div className="pq-choices">
            {['a','b'].map(k => { const c = cat.styles[k]; return (
              <button key={k} type="button" className="pq-choice" onClick={() => choose(k)} aria-label={c.title}>
                <img src={c.photo} alt={c.alt}/>
                <div className="pq-choice-body">
                  <span className="pq-tag"><i className={'pq-dot ' + c.dot}/>{c.tag}</span>
                  <h3>{c.title}</h3>
                  <p>{c.body}</p>
                </div>
                <div className="pq-from"><span>{cat.pending ? 'Pricing coming soon' : <>{cat.fromLabel} <b>{from(k)}</b></>}</span><span className="pq-go">Start →</span></div>
              </button>
            );})}
          </div>
        )}

        {step === 2 && (
          <div className="pq-builder">
            <div className="pq-builder-head">
              <button type="button" className="pq-back" onClick={() => { moved.current = true; setStep(1); }}>← Change style</button>
              <h3 className="pq-h1">{st.h1}</h3>
              <p className="pq-sub">{st.sub}</p>
            </div>
            <div className="pq-grid">
              <div>
                <div className="pq-panel">
                  <h4>Start from a typical package</h4>
                  <p className="pq-hint">Pick one to fill in the quantities, then adjust as you like.</p>
                  <div className="pq-presets">
                    {['a','b'].map(m => (
                      <button key={m} type="button" className="pq-chip" aria-pressed={preset === m} onClick={() => usePreset(m)}>
                        <i className={'pq-dot ' + cat.styles[m].dot}/> {cat.presets[m].label}<small>{cat.presets[m].note}</small>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pq-panel">
                  <h4>{st.listTitle}</h4>
                  <p className="pq-hint">{st.listHint}</p>
                  <div className="pq-fixtures">{primary.map(fxRow)}</div>
                  <details className="pq-more" open={moreOpen} onToggle={e => setMore(e.currentTarget.open)}>
                    <summary>{st.moreLabel}</summary>
                    <div className="pq-fixtures">{secondary.map(fxRow)}</div>
                  </details>
                </div>

                <div className="pq-panel">
                  <h4>Property size</h4>
                  <p className="pq-hint">{cat.yardHint}</p>
                  <div className="pq-seg pq-seg--4" role="radiogroup" aria-label="Property size">
                    {QC_YARDS.map(o => (
                      <button key={o.k} type="button" role="radio" aria-checked={yard === o.k} className={yard === o.k ? 'on' : ''} onClick={() => { setYard(o.k); setPreset(null); }}>
                        <img src={qcImg(o.img)} alt="" loading="lazy" decoding="async"/>
                        <b>{o.label}</b><small>{o.note}</small>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pq-panel">
                  <h4>Every quote includes</h4>
                  <div className="pq-includes">
                    {cat.includes.map(([t, d]) => <div key={t} className="pq-inc"><b>{t}</b><span>{d}</span></div>)}
                  </div>
                </div>
              </div>

              <aside className="pq-summary" id="pq-estimate" aria-label="Estimate" aria-live="polite">
                <div className="pq-label">Estimated installed price</div>
                <div className="pq-total">{cat.pending ? 'On request' : qcMoney(r.total)}</div>
                <div className="pq-range">{cat.pending ? 'Product prices are being confirmed with the manufacturer. Your plan is counted below; send it and we quote the same day.' : range}</div>
                <div className="pq-stats">
                  <div className="pq-stat"><b>{r.n}</b><span>{cat.statLabel}</span></div>
                  <div className="pq-stat"><b>{r.feet} ft</b><span>wire run</span></div>
                  <div className="pq-stat"><b>{r.days}</b><span>install days</span></div>
                </div>
                <div className="pq-rows">
                  <div className="pq-row"><span>Lights &amp; equipment</span><b>{cat.pending ? 'pending' : qcMoney(r.equip)}</b></div>
                  <div className="pq-row"><span>Installation &amp; setup</span><b>{qcMoney(r.labor)}</b></div>
                  <div className="pq-row"><span>Sales tax (7%, equipment)</span><b>{cat.pending ? 'pending' : qcMoney(r.tax)}</b></div>
                  <div className="pq-row sum"><span>Estimated total</span><b>{cat.pending ? 'on request' : qcMoney(r.total)}</b></div>
                </div>
                <details className="pq-bom">
                  <summary>See full parts list</summary>
                  <ul>{r.lines.length ? r.lines.map((l, i) => <li key={i}><span>{l[1]} × {l[0]}</span><b>{l[2] ? qcMoney2(l[1]*l[2]) : '—'}</b></li>) : <li className="pq-empty">No items yet</li>}</ul>
                </details>
                {lead === 'closed' && <button type="button" className="pq-cta" onClick={() => setLead('open')}>{cat.cta}</button>}
                {(lead === 'open' || lead === 'sending' || lead === 'error') && (
                  <form className="pq-lead" name={cat.form} method="POST" onSubmit={send}>
                    <input type="hidden" name="form-name" value={cat.form}/>
                    <p hidden><label>Leave this empty <input name="bot-field" tabIndex={-1} autoComplete="off"/></label></p>
                    <p className="pq-lead-title">{cat.leadTitle}</p>
                    <label>Name<input name="name" autoComplete="name" required/></label>
                    <label>Email<input name="email" type="email" autoComplete="email" required/></label>
                    <label>Phone<input name="phone" type="tel" autoComplete="tel" required/></label>
                    <button type="submit" className="pq-cta" disabled={lead === 'sending' || !r.n}>{lead === 'sending' ? 'Sending…' : cat.send}</button>
                    {!r.n && <p className="pq-msg">Add at least one light to your plan first.</p>}
                    {lead === 'error' && <p className="pq-msg">Sorry, that didn't go through. Please call <a href={nap.telHref}>{nap.telephoneDisplay}</a> or write to <a href={nap.mailHref}>{nap.email}</a>.</p>}
                  </form>
                )}
                {lead === 'sent' && <div className="pq-done" role="status"><b>Thanks! Your request is in.</b>{cat.done}</div>}
                <a className="pq-cta ghost" href={nap.telHref}>Call {nap.telephoneDisplay}</a>
                <p className="pq-fine">{cat.fine}</p>
              </aside>
            </div>
            <div className="pq-mbar">
              <div><span>Estimated total</span><b>{qcMoney(r.total)}</b></div>
              <a href="#pq-estimate" onClick={e => { e.preventDefault(); const el = document.getElementById('pq-estimate'); if (el) el.scrollIntoView({behavior:'smooth', block:'start'}); }}>See estimate</a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* Landscape lighting — AMP Lighting catalogue, the SmartNova AV quick-quote
   line for line: AMP pro prices from amplighting.com (October 2026), lamp
   included, solid brass. Colour = AMP iQ smart RGBCW fixtures. */
const LANDSCAPE_A = [
  {id:'spot',  kind:'fixture', name:'Spotlight', use:'Uplight palms, trees, columns and walls', prod:'AMP PinnaclePro MR16 brass spotlight + 5W 2700K LED', price:66.98, w:5, img:'amp-spot'},
  {id:'path',  kind:'fixture', name:'Path light', use:'Line walkways, driveways and garden beds', prod:'AMP MagnumPro brass path & area light + 3W LED', price:86.98, w:3, img:'amp-path'},
  {id:'step',  kind:'fixture', name:'Step / wall light', use:'Stairs, retaining walls, pool decks', prod:'AMP InfusePro thin LED step light (louvered)', price:79.99, w:2, img:'amp-step'},
  {id:'hard',  kind:'fixture', name:'Hardscape light', use:'Under wall caps, seat walls, outdoor kitchens', prod:'AMP ControlPro modular rotatable LED hardscape light', price:59.99, w:3, img:'amp-hard'},
  {id:'well',  kind:'fixture', name:'In-ground well light', use:'Flush with the lawn: facades, columns, palms', prod:'AMP Core Drill MR11 well light + LED lamp', price:65.98, w:4, img:'amp-well'},
  {id:'down',  kind:'fixture', name:'Downlight (moonlighting)', use:'Mounted high in trees for soft moonlight', prod:'AMP PinnaclePro MR16 downlight + 5W LED', price:80.98, w:5, img:'amp-down'},
  {id:'deck',  kind:'fixture', name:'Deck / dock light', use:'Docks, decks, fences and posts', prod:'AMP Deck-Design Pro brass deck light + LED', price:56.98, w:2, img:'amp-deck'},
];
const LANDSCAPE_B = [
  {id:'cspot', kind:'fixture', name:'Colour spotlight', use:'Palms, trees and the facade in any colour', prod:'AMP iQ smart RGBCW LED spotlight (16W)', price:249.99, w:16, alt:1, img:'amp-iq-spot'},
  {id:'cpath', kind:'fixture', name:'Colour path light', use:'Walkways that change with the occasion', prod:'AMP iQ smart RGBCW MagnumPro path light', price:199.99, w:7, alt:1, img:'amp-iq-path'},
  {id:'cwell', kind:'fixture', name:'Colour well light', use:'In-ground colour washes on walls and palms', prod:'AMP iQ smart RGBCW LED well light', price:224.99, w:12, alt:1, img:'amp-iq-well'},
  {id:'chard', kind:'fixture', name:'Colour hardscape light', use:'Wall caps, seat walls and steps in colour', prod:'AMP iQ smart RGBCW rotatable hardscape light', price:89.99, w:5, alt:1, img:'amp-iq-hard'},
  {id:'cdeck', kind:'fixture', name:'Colour deck / dock light', use:'Docks, decks and posts in colour', prod:'AMP iQ smart RGBCW LED deck light', price:99.99, w:3, alt:1, img:'amp-iq-deck'},
];
const LANDSCAPE_CAT = (() => {
  const all = {}; LANDSCAPE_A.concat(LANDSCAPE_B).forEach(f => { all[f.id] = f; });
  return {
    all, listA: LANDSCAPE_A, listB: LANDSCAPE_B, badgeA:'White', badgeB:'Colour',
    taxRate: 0.07, rangeLow: 0.9, rangeHigh: 1.12, leadIn: 25,
    rate: 95,                                               // what we sell a crew hour for
    yard: {compact:6, average:9, large:13, estate:18},     // feet of trench and wire per fixture
    title: 'Price your landscape lighting', fromLabel: 'Small front yard from', statLabel: 'fixtures',
    form: 'landscape-lighting-quote', cta: 'Get my free lighting layout', send: 'Send my free layout',
    leadTitle: 'Where should we send your layout?',
    done: "We'll call to set up a short site visit, then send your scaled lighting layout, usually within a week.",
    fine: 'This is a ballpark estimate, not a final price. Your final proposal comes after a short site visit and a lighting layout drawing. Assumes standard soil and an outdoor GFCI outlet near the transformer. Fixture prices are current AMP Lighting prices.',
    yardHint: 'This sets how much wire and trenching we plan for, measured from the power outlet to the lights.',
    presets: {
      a: {label:'White basic', note:'6 spots · 4 path', q:{spot:6, path:4}, yard:'average'},
      b: {label:'Colour basic', note:'6 colour spots · 4 colour path', q:{cspot:6, cpath:4}, yard:'average'},
    },
    styles: {
      a: {title:'White, any standard light', tag:'Classic white · 2700K', dot:'warm', photo: PHOTOS.landWhite,
          alt:'Florida home at night with palms and facade lit in warm white',
          body:'Elegant lighting for palms, walkways, steps and walls in warm 2700K white, solid brass fixtures. On at dusk, off on a schedule.',
          h1:'White landscape lighting', sub:'Timeless warm-white light on a dusk-to-dawn timer. Pick a package or set quantities below.',
          listTitle:'Choose your lights', listHint:'Solid brass AMP Lighting fixtures in bronze, with a lifetime warranty. Priced with a warm 2700K lamp; other whites are available. Prices are per fixture, lamp included.',
          moreLabel:'Add a few colour lights (app-controlled)'},
      b: {title:'Colour scenes', tag:'Millions of colours · app control', dot:'rgb', photo: PHOTOS.landColor,
          alt:'The same Florida home at night with palms and the pool in colour',
          body:'Smart RGBCW lights you control from your phone: holidays, game days and parties, then back to white with one tap.',
          h1:'Colour landscape lighting', sub:'Smart colour lights for holidays, parties and game days, and classic white every other night.',
          listTitle:'Choose your colour lights', listHint:'AMP iQ smart RGBCW fixtures in brass, on an iQ smart transformer and Wi-Fi gateway. Control and schedule them from the app.',
          moreLabel:'Add white lights to the same system'},
    },
    includes: [
      ['Lighting layout', 'A scaled plan showing where each fixture, transformer and wire run goes, usually ready within a week.'],
      ['Pro-grade gear', 'Solid brass AMP Lighting fixtures, a sized transformer, timer and photocell, plus direct-burial cable.'],
      ['Clean install', 'Trenching, wire runs, waterproof connections, aiming at night and system setup.'],
      ['Peace of mind', 'Workmanship warranty from LUMA in writing, plus the manufacturer warranties on the hardware.'],
    ],
    gear({n, nB, wA, wB, feet}){
      const out = [];
      let units = 0;
      // white: size the transformer to 80% load
      if (wA) {
        const k = wA <= 240 ? 1 : Math.ceil(wA/480);
        if (wA <= 80) out.push(['AMP 100W Slim Line LED transformer', 1, 134.99], ['AMP timer & photocell combo (Slim Line)', 1, 34.99]);
        else if (wA <= 120) out.push(['AMP 150W Slim Line LED transformer', 1, 179.99], ['AMP timer & photocell combo (Slim Line)', 1, 34.99]);
        else if (wA <= 240) out.push(['AMP 300W multi-tap low voltage transformer', 1, 204.99], ['Timer & photocell extension combo', 1, 34.99], ['Photocell with swivel mount', 1, 22.99]);
        else out.push(['AMP 600W multi-tap low voltage transformer', k, 249.99], ['Timer & photocell extension combo', k, 34.99], ['Photocell with swivel mount', k, 22.99]);
        units += k;
      }
      if (nB) {
        const k = Math.max(1, Math.ceil(wB/240));
        out.push(['AMP iQ 300W smart transformer with repeater', k, 299.99], ['AMP iQ smart gateway (Wi-Fi / app control)', 1, 59.99]);
        units += k;
      }
      if (feet <= 120) out.push(['12/2 direct burial cable, 100 ft', 1, 18.99]);
      else {
        const spools = Math.max(1, Math.round(feet/2/250));  // 12/2 home runs + 16/2 branches
        out.push(['12/2 direct burial cable, 250 ft', spools, 123.99], ['16/2 direct burial cable, 250 ft', spools, 67.99]);
      }
      out.push(['AMP Pro Nano-Junction 3-way connectors (2-pack)', Math.max(1, Math.ceil(n*0.36)), 9.99]);
      out.push(['Waterproof wire connectors (25 pcs)', Math.max(1, Math.ceil(n/40)), 19.99]);
      return {lines: out, units};
    },
    // SmartNova's labour model is in dollars at ~$72 per crew hour; we bill `rate`
    labor({n, nB, feet, units}){
      return (200 + 150*units + 37*n + 3.00*feet + (nB ? 150 + 15*nB : 0)) / 72 * this.rate;
    },
  };
})();

/* Permanent lighting — ASCEND by Dauer. Product list, wattage and power
   rules from the 2026 Ascend brochure (dauermanufacturing.com).
   PRICES ARE PENDING: Dauer publishes no prices ("call for price" at
   distributors); set `price` on each item from the Dauer price sheet. */
const ASCEND_PENDING = true;
const PERMANENT_A = [
  {id:'single', kind:'section', name:'Roofline section, 40"', use:'Under the eaves and across the gables, one section every 40 in', prod:'Ascend 40" aluminum single track (APL11210) + RGBW 3000K 5-light string (APL11012-5)', price:0, w:4.8, img:'ascend-track'},
  {id:'light',  kind:'light', name:'Single light, 8"', use:'Short returns, columns and corners between sections', prod:'Ascend RGBW 3000K 12V single light (APL11012-1)', price:0, w:0.96, img:'ascend-single'},
];
const PERMANENT_B = [
  {id:'parapet', kind:'section', name:'Parapet section, 40"', use:'Flat roofs and parapet walls: light along the top edge', prod:'Ascend 40" parapet track 90° (APL11230-90) + RGBW 3000K 5-light string (APL11012-5)', price:0, w:4.8, alt:1, img:'ascend-track'},
  {id:'plight',  kind:'light', name:'Single light, 8"', use:'Short runs and corners on the parapet', prod:'Ascend RGBW 3000K 12V single light (APL11012-1)', price:0, w:0.96, alt:1, img:'ascend-single'},
];
const PERMANENT_CAT = (() => {
  const all = {}; PERMANENT_A.concat(PERMANENT_B).forEach(f => { all[f.id] = f; });
  return {
    all, listA: PERMANENT_A, listB: PERMANENT_B, badgeA:'Eaves', badgeB:'Parapet', pending: ASCEND_PENDING,
    taxRate: 0.07, rangeLow: 0.9, rangeHigh: 1.12, leadIn: 10,
    yard: {compact:1, average:2, large:3, estate:4.5},
    title: 'Price your permanent lighting', fromLabel: 'Front of the house from', statLabel: 'sections & lights',
    form: 'permanent-lighting-quote', cta: 'Get my free run plan', send: 'Send my free run plan',
    leadTitle: 'Where should we send your run plan?',
    done: "We'll call to set up a short site visit, then send your run plan, usually within a week.",
    fine: 'This is a ballpark estimate, not a final price. Your final proposal comes after a short site visit and a run plan drawing. Assumes fascia we can fasten to and an outdoor outlet within reach of the control box.',
    yardHint: 'This sets the power and data cable from the control box to the first light and between the runs.',
    presets: {
      a: {label:'Front of the house', note:'36 sections · 120 ft', q:{single:36}, yard:'average'},
      b: {label:'Flat roof front', note:'36 parapet sections · 120 ft', q:{parapet:36}, yard:'average'},
    },
    styles: {
      a: {title:'Pitched roof, under the eaves', tag:'RGBW + 3000K white · app control', dot:'warm', photo: PHOTOS.permWarm,
          alt:'Sarasota home at dusk with a warm-white line of light under every eave',
          body:'A 40-inch aluminum track fastened under the fascia, a light every 8 inches. Warm white every night, any colour from the app.',
          h1:'Roofline permanent lighting', sub:'Single track under the eaves, colour-matched to your trim. Pick a package or set quantities below.',
          listTitle:'Choose your roofline', listHint:'ASCEND by Dauer: 40" aluminum track sections in white, black, cream or dark brown, five RGBW + 3000K lights per section, lifetime warranty. Prices are per section.',
          moreLabel:'Add parapet sections for a flat roof'},
      b: {title:'Flat roof or parapet', tag:'90° parapet track · app control', dot:'rgb', photo: PHOTOS.permanentHoliday,
          alt:'The same home at dusk with the roofline in warm white and red for the holidays',
          body:'A 90° parapet track along the top of flat roofs and parapet walls, for modern Florida homes. Warm white, colours and holiday presets.',
          h1:'Parapet permanent lighting', sub:'Parapet track along the top edge of a flat roof. Pick a package or set quantities below.',
          listTitle:'Choose your parapet runs', listHint:'ASCEND by Dauer 90° parapet track, five RGBW + 3000K lights per 40" section. Prices are per section.',
          moreLabel:'Add roofline sections under the eaves'},
    },
    includes: [
      ['Run plan', 'A drawing of every run, corner, control box and power injection point on your house, usually ready within a week.'],
      ['Pro-grade gear', 'ASCEND by Dauer aluminum track and sealed RGBW pucks, UL- and ETL-listed, IP67, Wi-Fi control box.'],
      ['Clean install', 'Track fastened to the fascia, cable in loom, power injected every 75 lights, every run tested after dark.'],
      ['Peace of mind', 'Workmanship warranty from LUMA in writing, plus the Dauer limited lifetime warranty on the lights.'],
    ],
    gear({n, wA, wB, feet, count}){
      const lights = (count.section||0)*5 + (count.light||0), out = [];
      const big = lights > 300;
      const boxes = big ? Math.ceil(lights/510) : 1;
      out.push([(big ? 'Ascend 12V 600W control box with Wi-Fi hub controller, signal booster, female adapter (APL11111-600-KIT)' : 'Ascend 12V 350W control box with Wi-Fi hub controller, signal booster, female adapter (APL11111-350-KIT)'), boxes, 0]);
      const inj = Math.max(0, Math.ceil(lights/75) - boxes);
      if (inj) out.push(['Ascend 12V power injection T (APL11123)', inj, 0]);
      if (feet > 50) out.push(["Ascend 50' extension with signal booster (APL11130)", Math.floor(feet/50), 0]);
      out.push(['Ascend system wire end cap IP67, bag of 25 (APL11330)', 1, 0]);
      out.push(["Ascend wire loom 17mm, 300' (APL11331)", Math.max(1, Math.ceil(feet/300)), 0]);
      return {lines: out, units: boxes};
    },
    labor({n, feet, count, units}){
      return 200 + 150*units + 30*(count.section||0) + 8*(count.light||0) + 3.00*feet + 150;
    },
  };
})();

/* ─── LANDSCAPE LIGHTING PAGE ─── */
function LandscapeLightingPage({navigate}) {
  return <ServicePageShell service="landscape-lighting"
    navigate={navigate}
    hero={{
      eyebrow:'Landscape lighting',
      h1:'Palms, paths and the pool, <em>lit after dark.</em>',
      image: PHOTOS.landWhite,
    }}
    intro={{
      lead:'Low-voltage landscape lighting for Gulf Coast homes, priced before anyone visits.',
      body:'LUMA designs and installs solid brass landscape lighting across Sarasota and Manatee Counties: uplights on the palms, path lights along the walk, step and hardscape lights on the pool deck, deck lights on the dock, and colour scenes from your phone when you want them. Build your plan below for a ballpark price, then we walk the property and send a scaled layout.'
    }}
    quote={<QuoteCalculator cat={LANDSCAPE_CAT}/>}
    faq={[
      {q:'What fixtures do you install?', a:'Solid brass AMP Lighting fixtures with warm 2700K LED lamps and a lifetime warranty, or AMP iQ smart colour fixtures where you want colour. The calculator shows the exact models and their current prices.'},
      {q:'Is the price in the calculator final?', a:'It is a ballpark from current fixture prices and our installation rates. The final proposal follows a short site visit and a scaled lighting layout.'},
      {q:'How are the lights switched on?', a:'A transformer with a photocell and timer turns them on at dusk and off when you choose. Colour lamps add app control, schedules and scenes; if LUMA does your lighting control, the landscape joins the same keypad scenes.'},
      {q:'Can you light the pool and the dock?', a:'Yes: step and hardscape lights on the pool deck, deck lights along the dock edges, and colour versions of both. Lights inside the pool itself are quoted after the site visit.'},
    ]}
    ctaTitle='Tell us what your yard should do after dark'
    ctaBody='Send a photo of the front of the house and the back yard. We will come back with a layout, the fixture list and an honest range.'
  />;
}

/* ─── PERMANENT LIGHTING PAGE ─── */
function PermanentLightingPage({navigate}) {
  const I = (d) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>;
  return <ServicePageShell service="permanent-lighting"
    navigate={navigate}
    hero={{
      eyebrow:'Permanent outdoor lighting',
      h1:'The roofline, <em>drawn in light.</em>', kw:'Permanent Outdoor Lighting in Sarasota & Manatee',
      lead:'A slim channel under the overhangs, colour-matched to the fascia and invisible by day. At night it traces the architecture in warm white, and the same line does security, game day and the holidays from a preset.',
      image: PHOTOS.permWarm,
      primaryLabel:'See a lit house →', primaryAction:()=>navigate('work'),
      secondaryLabel:'Talk to us', secondaryAction:()=>navigate('contact'),
    }}
    intro={{
      lead:'Architectural lighting for the part of the house landscape lights never reach.',
      body:'LUMA installs permanent roofline lighting on Gulf Coast residences across Sarasota and Manatee Counties: a channel matched to the fascia, individually addressed diodes inside it, and a controller in the rack with the rest of the house. Most nights it is a quiet warm-white line that finishes the elevation. When you want the house bright for security, in your team\'s colours, or dressed for December, it is one preset, and nothing goes up or comes down.'
    }}
    values={{
      h2:'Every light outside, <em>one keypad</em>',
      lead:'Point at a layer to light it on its own, or pick a mode under the picture. The roofline is the permanent line; the rest is the landscape and lanai lighting it runs with.',
      diagram:{
        alt:'Model of a Gulf Coast pool home at dusk showing each exterior lighting layer',
        base:'all',
        states:{
          all:lu('/assets/photos/outdoor/all.jpg'), off:lu('/assets/photos/outdoor/off.jpg'),
          day:lu('/assets/photos/outdoor/day.jpg'), roofline:lu('/assets/photos/outdoor/roofline.jpg'), facade:lu('/assets/photos/outdoor/facade.jpg'),
          landscape:lu('/assets/photos/outdoor/landscape.jpg'), pool:lu('/assets/photos/outdoor/pool.jpg'), dock:lu('/assets/photos/outdoor/dock.jpg'),
          zones:lu('/assets/photos/outdoor/zones.jpg'), security:lu('/assets/photos/outdoor/security.jpg'),
          gameday:lu('/assets/photos/outdoor/gameday.jpg'), december:lu('/assets/photos/outdoor/december.jpg'),
        },
        labels:{day:'Noon · off', off:'Sunset', all:'Sunset + 5 min · on'},
        modes:[
          {key:'all', label:'Evening'}, {key:'roofline', label:'Warm white'}, {key:'security', label:'Security'},
          {key:'gameday', label:'Game day'}, {key:'december', label:'December'}, {key:'day', label:'Daylight'},
        ],
        modesNote:'A 2700K warm white that reads like landscape lighting, and every team, flag and holiday colour on top.',
      },
      items:[
        {title:'Roofline', show:'roofline',
         desc:'A sealed channel fastened into the fascia, not clipped to a gutter, so the line stays straight and nothing goes up or comes down with the seasons.'},
        {title:'Facade', show:'facade',
         desc:'Uplights at the base of the walls and columns wash the stucco, so the house itself reads at night, not only its outline.'},
        {title:'Landscape', show:'landscape',
         desc:'Sabal palms and planting beds lit from the ground, path lights along the walk, on the same keypad as the house.'},
        {title:'Pool and lanai', show:'pool',
         desc:'Pool and spa lights and the lanai downlights as their own scene, for a swim without lighting the whole lot.'},
        {title:'Dock', show:'dock',
         desc:'Low lights along the dock edges, on the same schedule as the rest.'},
        {title:'Zone by zone', show:'zones',
         desc:'Front roofline, lanai, dock and the garage side each on their own run, so the pool cage can glow while the street side stays dark or warm white.'},
        {title:'Set it and forget it', show:['day','off','all'],
         desc:'Sunset-on, midnight-off, a schedule for the season and a preset for the date. The lights remember the plan; you stop thinking about them.'},
      ]
    }}
    reel={{
      h2:'A finished roofline, <em>day to switch-on.</em>',
      body:[
        'Our installer\'s own phone footage from a recent job: the house in daylight, the Wi-Fi under-eave kits on site, the first switch-on at dusk.',
        'Then the same roofline run through its colours from the app, and the red-and-green December setting. No renders: this is the house as the street sees it.',
      ],
      poster:'/assets/video/permanent-reel-poster.jpg', base:'/assets/video/permanent-reel',
      label:'A two-story home before and after permanent under-eave lighting, cycling through colours at night',
    }}
    pair={{
      h2:'Invisible by day, <em>bright by night.</em>',
      lead:'The channel is colour-matched to your fascia or soffit before it is ordered. From the street in daylight it reads as trim; from the street at night it reads as the house.',
      items:[
        {photo: PHOTOS.permEaveDay,   label:'The eave at noon'},
        {photo: PHOTOS.permEaveNight, label:'The same eave at nine'},
      ]
    }}
    panels={{
      h2:'One house, <em>four evenings.</em>',
      lead:'The same Sarasota residence in the settings owners actually use. Switched from the app, a Lutron keypad by the door, or the evening scene.',
      items:[
        {photo: PHOTOS.permWarm,     title:'Architectural warm white',   body:'A quiet 2700K line under every overhang that finishes the elevation the way uplighting finishes the palms. This is the everyday setting.'},
        {photo: PHOTOS.permSecurity, title:'Security',                   body:'Full-brightness cool white on demand or on a camera event, so the whole front of the house and the motor court are evenly lit.'},
        {photo: PHOTOS.permGameday,  title:'Game day',                   body:'Pewter and red for the Bucs, blue and white for the Rays, kept restrained enough for this house. Scheduled to kick-off if you like.'},
        {photo: PHOTOS.permanentHoliday, title:'December',               body:'Warm white and deep red for the holidays, a preset you set once. Nothing goes up in November and nothing comes down in January.'},
      ]
    }}
    faq={[
      {q:'How does it look during the day?', a:'Like trim. The channel is a slim extrusion powder-coated to match your fascia or soffit colour, and the diodes sit inside it. Most visitors do not notice it until you turn it on.'},
      {q:'Do you have a warm white?', a:'Yes, and it is what most owners run most nights: a 2700K warm white close to what good landscape lighting produces. The colours are there for when you want them.'},
      {q:'Will the channel fit my roofline?', a:'It is cut and fitted on site to your eaves, gables and returns, including barrel-tile rooflines and pool cages. Corners and peaks are planned on the drawing before the ladder goes up.'},
      {q:'How is it fixed to the house?', a:'The channel is fastened to the fascia, not clipped to a gutter, so it stays put through summer storms and does not interfere with drainage.'},
      {q:'Can it join the rest of the house?', a:'If LUMA did the lighting or automation, the roofline joins the same scenes: Evening turns it on with the lanai, Away turns it off with everything else, and a keypad by the door has a button for it.'},
      {q:'What is the warranty?', a:'Warranty terms depend on the product line you choose; we set them out in writing in the proposal, before anything is ordered.'},
    ]}
    quote={ASCEND_PENDING ? null : <QuoteCalculator cat={PERMANENT_CAT}/>}  /* shown once the Dauer prices are in */
    ctaTitle='Tell us what your roofline should do'
    ctaBody='Send a photo of the front of the house. We will come back with a run plan, a channel colour, and an honest range before anything is ordered.'
  />;
}

/* ─── NETWORKING PAGE ─── */
function NetworkingPage({navigate}) {
  return <ServicePageShell service="networking"
    navigate={navigate}
    formName="networking-inquiry"
    installGrid={{
      eyebrow:'What goes in',
      h2:'The parts you <em>never have to look at.</em>',
      lead:'Access points that disappear into the ceiling, switching and patch panels dressed so the next person can read them, and a rack that stays tidy years later.',
      items:[
        {key:'netAP',     cap:'Wi-Fi 6 / 7 access point'},
        {key:'netSwitch', cap:'Managed PoE switching'},
        {key:'netPatch',  cap:'Structured cabling'},
        {key:'netRack',   cap:'Clean rack'},
      ],
    }}
    hero={{
      eyebrow:'Networking',
      h1:'A network <em>your home is built on,</em> not bolted to.', kw:'Home Wi-Fi & Network Cabling in Sarasota & Manatee',
      lead:'Enterprise-grade Wi-Fi and structured cabling designed before drywall. Wired wherever wires can land, mesh only where it belongs — so every device works the day you move in.',
      image: PHOTOS.netRack,
      primaryLabel:'See a finished rack →', primaryAction:()=>navigate('work'),
      secondaryLabel:'Talk to us', secondaryAction:()=>navigate('contact'),
    }}
    diagram={{image:lu('/assets/photos/layers-networking.jpg'), alt:'Cutaway of a two-story home: network cable runs in the walls, ceiling Wi-Fi access points, a rack with gateway and switches under the stairs', pins:[[60,40],[71.7,21],[76.7,71.7]],
      fx:[
        [{t:'line',pts:[[76.7,71.7],[64,72],[60,48],[60,16],[48,15.5],[36.7,15.8]],tone:'teal'},{t:'line',pts:[[60,48],[40,48.5],[22,47]],tone:'teal'}],
        [{t:'spot',at:[71.7,21],r:3},{t:'spot',at:[37.8,18.8],r:3},{t:'spot',at:[33.3,49.5],r:3},{t:'rings',at:[71.7,21],r:20,tone:'teal'},{t:'rings',at:[37.8,18.8],r:20,tone:'teal'},{t:'rings',at:[33.3,49.5],r:20,tone:'teal'}],
        [{t:'spot',at:[76.7,71.7],r:9}],
      ],
      modesTitle:'Scenarios',
      modes:[
        {key:'call', label:'Work call', fx:[{t:'spot',at:[72.2,35.8],r:7},{t:'line',pts:[[76.7,71.7],[64,72],[60,48],[66,40],[72.2,35.8]],tone:'teal'}]},
        {key:'stream', label:'4K streaming', fx:[{t:'spot',at:[23.3,55.8],r:7},{t:'line',pts:[[76.7,71.7],[64,72],[60,48],[40,48.5],[23.3,55.8]],tone:'teal'}]},
        {key:'guest', label:'Guest Wi-Fi', fx:[{t:'rings',at:[33.3,49.5],r:20}]},
        {key:'remote', label:'Remote support', fx:[{t:'spot',at:[76.7,71.7],r:9},{t:'rings',at:[76.7,71.7],r:12,tone:'teal'}]},
      ]}}
    valueProp={{
      eyebrow:'The wired backbone',
      h2:'Wires <em>where they should be,</em> wireless where they can\'t.',
      lead:'A modern Gulf Coast home runs 60–100+ connected devices. Mesh alone doesn\'t scale to that. We engineer a wired spine first, then layer wireless on top.',
      cards:[
        {title:'Cabling', icon:<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M3.5 16.5C3.5 11 7 9 10 9s6.5 2 6.5 7.5"/><circle cx="10" cy="5" r="2.2"/></svg>,
         desc:'Cat6A or Cat7 to every TV, AP, camera, and workspace. Fiber backbone between floors. Every drop labeled at both ends.'},
        {title:'Wi-Fi 6/7', icon:<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M2.5 8A12 12 0 0 1 17.5 8" strokeOpacity=".4"/><path d="M5 11a8 8 0 0 1 10 0" strokeOpacity=".7"/><path d="M7.5 14a4 4 0 0 1 5 0"/><circle cx="10" cy="16.5" r="0.9" fill="currentColor"/></svg>,
         desc:'Ubiquiti U7 Pro or U7 Pro Max access points, surveyed for coverage. 6 GHz where devices support it, 5 GHz fallback for the rest.'},
        {title:'Rack & gateway', icon:<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><rect x="3" y="3" width="14" height="14" rx="1"/><line x1="3" y1="7" x2="17" y2="7"/><line x1="3" y1="11" x2="17" y2="11"/><line x1="3" y1="15" x2="17" y2="15"/><circle cx="14.5" cy="5" r="0.5" fill="currentColor"/></svg>,
         desc:'UniFi Dream Machine SE or Pro Max gateway. PoE switching, VLAN isolation for IoT, dual-WAN failover. Photographed and documented.'},
      ],
      split:{
        eyebrow:'Four signs',
        h2:'<em>Four signs</em> your network is the bottleneck.',
        image: PHOTOS.networkingRack,
        alt:'Network rack with structured cabling',
        rows:[
          {name:'Devices reconnect at random',     desc:'Mesh nodes hand off badly when they\'re overloaded. A wired backbone fixes it permanently.'},
          {name:'Streaming buffers in one room',   desc:'Almost always a coverage gap or an underpowered AP. A site survey finds it in an hour.'},
          {name:'Smart-home commands lag',         desc:'Lutron, cameras, and Sonos share a flat network with the kids\' Xbox. VLAN isolation removes the contention.'},
          {name:'Guest Wi-Fi slows the house',     desc:'A separate guest VLAN with rate limits keeps a teenager\'s download from killing the security cameras.'},
        ],
      },
    }}
    why={{
      h2:'A network <em>you forget exists.</em>',
      rows:[
        {n:'01', text:'Wired wherever wires can land. Mesh only where it belongs — never as a substitute for a Cat6A drop you should have run during framing.'},
        {n:'02', text:'Every drop is labeled at both ends. Patch panel photographed and filed with you, alongside a network map of every VLAN, AP, and reserved IP.'},
        {n:'03', text:'We ship the network 30 days before move-in so you arrive online — gateway provisioned, APs surveyed, every device pre-onboarded.'},
      ],
    }}
    aside={{id:'business', h2:'Networks for offices and cameras', page:'sa-sarasota-business-security', link:'Office security camera systems in Sarasota',
      body:'Business camera systems run on the same UniFi switching: cameras on their own network segment, the recorder on a battery backup, and fiber where a yard camera is beyond copper range.'}}
    cases={['case-spacious', 'case-urban']}
    credentials={['Ubiquiti UEWA','Ubiquiti UWA-Pro','Cat6A bonded subcontractor','Insured & bonded']}
    ctaCopy={{
      h2:'Start a <em>network conversation.</em>',
      lead:'Tell us about the home, the floor plan, and the timeline. We\'ll send a cabling plan within 48 hours.',
      placeholder:'Square footage, # of floors, current pain points, move-in date…',
      onSubmit:()=>navigate('contact'),
    }}
  />;
}

/* ─── CONTACT PAGE ─── */
/* ─── CONTACT ───
   The reference's /contact: hero, one paragraph, a single-column form with
   pill choices, then the location cards. The form posts to Netlify Forms;
   its hidden twin lives in contact.html (scripts/generate-seo-pages.py). */
let CONTACT_PRESET = null;  // a link that opens the form for a reason sets this first
const CF_INQUIRY = ['New project','Service request','Designer or builder'];
const CF_SYSTEMS = ['Lighting control','Shades','Home theater','Audio & video','Security cameras','Networking & Wi-Fi','Permanent lighting','Whole-home automation'];
const CF_CONTACT = ['Phone','Email','Text','No preference'];
const CF_HEARD = ['Google','Client referral','Builder referral','Designer or architect','Social media','Other'];

function FxChoice({name, value, type='radio', checked, onChange}){
  return (
    <label className={'fx-chip'+(checked?' on':'')}>
      <input type={type} name={name} value={value} checked={checked} onChange={onChange}/>
      <span>{value}</span>
    </label>
  );
}

function FxContactForm(){
  const nap = napInfo();
  const [inquiry, setInquiry] = useState(() => {
    const preset = CONTACT_PRESET; CONTACT_PRESET = null;
    if (preset) return preset;
    const q = new URLSearchParams(window.location.search).get('type');
    return q === 'service' ? 'Service request' : q === 'trade' ? 'Designer or builder' : 'New project';
  });
  const [systems, setSystems] = useState([]);
  const [how, setHow] = useState('');
  const [heard, setHeard] = useState('');
  const [status, setStatus] = useState('idle');
  const toggle = (s) => setSystems(xs => xs.includes(s) ? xs.filter(x => x !== s) : [...xs, s]);

  async function submit(e){
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    data.set('systems', systems.join(', '));
    data.set('source_page', window.location.pathname);
    setStatus('sending');
    try {
      leadSubject(data);
      const res = await fetch('/', {method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:new URLSearchParams(data).toString()});
      if (!res.ok) throw new Error('HTTP ' + res.status);
      setStatus('sent');
    } catch(err) { setStatus('error'); }
  }

  if (status === 'sent') return (
    <div className="fx-form-done" role="status">
      <h2 className="fx-d3">Thank you.</h2>
      <p className="fx-lede">Your request is with us and we will come back with next steps. If it cannot wait, call <a href={nap.telHref}>{nap.telephoneDisplay}</a>.</p>
    </div>
  );

  const field = (name, label, type='text', required=false, auto) => (
    <label className="fx-input">
      <span>{label}{required && <b aria-hidden="true"> *</b>}</span>
      <input name={name} type={type} required={required} autoComplete={auto}/>
    </label>
  );
  return (
    <form className="fx-form" name="contact" method="POST" onSubmit={submit}>
      <input type="hidden" name="form-name" value="contact"/>
      <p hidden><label>Leave this empty <input name="bot-field" tabIndex={-1} autoComplete="off"/></label></p>
      {field('first_name','First name','text',true,'given-name')}
      {field('last_name','Last name','text',true,'family-name')}
      {field('email','Email','email',true,'email')}
      {field('phone','Phone','tel',true,'tel')}
      {field('address','Street address','text',false,'street-address')}
      {field('city','City','text',false,'address-level2')}
      {field('zip','ZIP code','text',false,'postal-code')}
      <fieldset className="fx-chips">
        <legend>What is this about?</legend>
        {CF_INQUIRY.map(v => <FxChoice key={v} name="inquiry" value={v} checked={inquiry===v} onChange={()=>setInquiry(v)}/>)}
      </fieldset>
      <fieldset className="fx-chips">
        <legend>Which systems? <small>Choose any</small></legend>
        {CF_SYSTEMS.map(v => <FxChoice key={v} type="checkbox" value={v} checked={systems.includes(v)} onChange={()=>toggle(v)}/>)}
      </fieldset>
      <label className="fx-input">
        <span>How can we help?</span>
        <textarea name="message" rows={5} placeholder="Square footage, architect or builder, timeline, what you want the house to do"/>
      </label>
      <fieldset className="fx-chips">
        <legend>Best way to reach you</legend>
        {CF_CONTACT.map(v => <FxChoice key={v} name="preferred_contact" value={v} checked={how===v} onChange={()=>setHow(v)}/>)}
      </fieldset>
      <fieldset className="fx-chips">
        <legend>How did you hear about us?</legend>
        {CF_HEARD.map(v => <FxChoice key={v} name="heard_from" value={v} checked={heard===v} onChange={()=>setHeard(v)}/>)}
      </fieldset>
      <button type="submit" className="fx-btn" disabled={status==='sending'}>{status==='sending' ? 'Sending…' : 'Send request'}</button>
      {status === 'error' && <p className="fx-form-err" role="alert">That did not go through. Please call <a href={nap.telHref}>{nap.telephoneDisplay}</a> or write to <a href={nap.mailHref}>{nap.email}</a>.</p>}
    </form>
  );
}

function ContactPage({navigate}) {
  const nap = napInfo();
  const cities = geoData().cities || {};
  const byCounty = (county) => Object.keys(cities).filter(id => (cities[id].county || '').includes(county));
  const countyCard = (county, photo) => (
    <div className="fx-panel-card" key={county}>
      <span className="fx-panel-img"><img src={photo} alt={county + ' County'} loading="lazy" decoding="async"/></span>
      <span className="fx-panel-body">
        <h3>{county} County</h3>
        <i className="fx-panel-rule" aria-hidden="true"/>
        <p>{byCounty(county).map((id,i,a) => (
          <React.Fragment key={id}><NavLink page={cityPageId(id)} navigate={navigate} className="fx-inline">{cities[id].name}</NavLink>{i < a.length-1 ? ', ' : ''}</React.Fragment>
        ))}</p>
      </span>
    </div>
  );
  return (
    <div className="page">
      <FxInnerHero navigate={navigate} h1="Start your project" action={false} lede="Tell us about the house and what you want it to do. We answer in 1 to 2 business days." image={PLACE_PHOTO('sarasota')} alt="Sarasota from the bay"/>

      <section className="fx-band--plain fx-py-md" style={{paddingBottom:32}}>
        <div className="fx-field">
          <div className="fx-intro-prose">
            <p><strong>New build, renovation, or a system you already live with.</strong> Tell us about the house and what you want it to do. If you would rather talk, call <a href={nap.telHref} className="fx-inline">{nap.telephoneDisplay}</a>, {nap.hours}.</p>
          </div>
        </div>
      </section>

      <section className="fx-band--plain" style={{paddingBottom:96}}>
        <FxContactForm/>
      </section>

      <section className="fx-band fx-py-lg">
        <div className="fx-wide">
          <div className="fx-heads" style={{marginBottom:40}}>
            <h2 className="fx-d3">Where we work</h2>
            <p className="fx-lede">One studio in Sarasota, serving Sarasota and Manatee Counties.</p>
          </div>
          <div className="fx-panels fx-panels--static fx-panels--three">
            {countyCard('Sarasota', PLACE_PHOTO('sarasota'))}
            {countyCard('Manatee', PLACE_PHOTO('bradenton'))}
            <div className="fx-panel-card">
              <span className="fx-panel-img"><img src={PHOTOS.handPhone} alt="Calling the studio" loading="lazy" decoding="async"/></span>
              <span className="fx-panel-body">
                <h3>Talk to the studio</h3>
                <i className="fx-panel-rule" aria-hidden="true"/>
                <p><a href={nap.telHref} className="fx-inline">{nap.telephoneDisplay}</a><br/><a href={nap.mailHref} className="fx-inline">{nap.email}</a><br/>{nap.hours}</p>
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ─── FOOTER ─── */
function Footer({navigate}) {
  const nap = napInfo();
  const cities = geoData().cities || {};
  const groups = [
    {label:'Solutions', links:[
      ['lighting','Lighting'],['shading','Shading'],['theaters','Home theaters'],
      ['audio','Audio & video'],['security','Security'],['networking','Networking'],['automation','Automation'],['permanent-lighting','Permanent outdoor lighting'],['landscape-lighting','Landscape lighting'],
      ['sa-sarasota-security','Security cameras Sarasota'],['sa-sarasota-business-security','Business cameras'],
    ]},
    {label:'Studio', links:[
      ['work','Our work'],['about','About'],      ['journal','Journal'],
      ['journal-smart-home-sarasota','Smart home Sarasota'],
      ['luma-smart-home-sarasota','This LUMA, not the others'],
      ['designers','Designers & builders'],
      ['budget-calculator','Budget calculator'],['support','Customer support'],['contact','Contact'],
    ]},
    {label:'Service areas', links:[
      ['service-areas','All service areas'],
      ...Object.keys(cities).map(id=>[cityPageId(id), cities[id].name]),
    ]},
  ];
  const go = navigate || ((p)=>{ window.location.href = pathFor(p); });
  return (
    <footer className="footer">
      <div className="footer-brand">
        <NavLink page="home" navigate={go} className="footer-logo">LUMA Smart Home</NavLink>
        <p className="footer-nap">
          <span className="footer-nap-name">LUMA Smart Home</span><br/>
          Sarasota, Florida<br/>
          <a href={nap.mapsUrl} target="_blank" rel="noopener noreferrer">{nap.mapsLabel}</a>
        </p>
        <p>Residential technology studio. Lighting, shades, audio, security, and Wi-Fi for Gulf Coast homes.</p>
        <p>
          <a href={nap.telHref}>{nap.telephoneDisplay}</a><br/>
          <a href={nap.mailHref}>{nap.email}</a><br/>
          <span>{nap.hours}</span>
        </p>
      </div>
      {groups.map(g=>(
        <nav key={g.label} className="footer-col" aria-label={g.label}>
          <strong>{g.label}</strong>
          {g.links.map(([page,label])=>(
            <NavLink key={page} page={page} navigate={go}>{label}</NavLink>
          ))}
        </nav>
      ))}
      <div className="footer-meta">
        <span>© 2026 LUMA Smart Home · Sarasota, FL</span>
        <span>Serving {nap.area}</span>
      </div>
    </footer>
  );
}

/* ─── BUDGET CALCULATOR PAGE ─── */
const BUDGET_TIERS = [
  {tier:'Foundation',  range:'$45k – $85k',   sqft:'2,500 – 4,000 sq ft',
   includes:['Lutron RadioRA 3 lighting','Structured cabling + Wi-Fi 6','4–6 cameras + on-prem NVR','One keypad zone, one app']},
  {tier:'Signature',   range:'$120k – $220k', sqft:'4,000 – 7,500 sq ft', featured:true,
   includes:['Lutron HomeWorks lighting + shades','Whole-home audio (8–12 zones)','12+ cameras, perimeter alarm','Crestron / Savant control','Theater or media room']},
  {tier:'Estate',      range:'$300k+',        sqft:'7,500+ sq ft / multi-building',
   includes:['Multi-residence Crestron','Outdoor audio + dock systems','24+ cameras, PTZ + analytics','Dedicated cinema room','Two-year on-call service']},
];

/* ─── DETAILED BUDGET WIZARD ─── */
/* Range estimator. Each option contributes [low, high] to a category bucket.
   Calibrated for Gulf Coast luxury market — slightly above the national HTA reference,
   reflects union labor + island access fees + post-hurricane site conditions.        */
const WIZARD_STEPS = [
  {id:'home',   label:'The home'},
  {id:'enter',  label:'Entertainment'},
  {id:'safety', label:'Security & Wi-Fi'},
  {id:'ctrl',   label:'Lighting & control'},
  {id:'recap',  label:'Your range'},
];

function pricePerSqft(sqft, perLow, perHigh){
  return [Math.round(sqft*perLow), Math.round(sqft*perHigh)];
}

function DetailedBudgetWizard(){
  const [step, setStep] = useState(0);
  const [a, setA] = useState({
    sqft: 5000,
    wiring: 'existing',
    musicRooms: '4-7',
    tvCount: '4-7',
    videoMatrix: 'no',
    theater: 'none',
    surround: 'enhanced',
    alarm: 'yes',
    cameras: '4-7',
    wifi: 'performance',
    lighting: 'main-ext',
    shades: 8,
    appUnify: 'single',
    hvac: 'yes',
    voice: 'yes',
  });
  const set = (k,v)=>setA(s=>({...s,[k]:v}));

  // ── pricing tables (Gulf Coast calibration) ──
  const wiringRange = {
    'existing':  ['Already wired',           [0,0]],
    'partial':   ['Some new runs needed',    pricePerSqft(a.sqft, 0.6, 1.6)],
    'old':       ['Old wiring · full rewire',pricePerSqft(a.sqft, 1.4, 3.6)],
    'newbuild':  ['New construction · all new',pricePerSqft(a.sqft, 1.6, 3.4)],
  };
  const musicRoomRange = {
    'none':  ['No whole-home audio',[0,0]],
    '1-3':   ['1–3 rooms',          [3500, 9500]],
    '4-7':   ['4–7 rooms',          [9500, 26000]],
    '8-14':  ['8–14 rooms',         [21000, 58000]],
    '15+':   ['15+ rooms · indoor + lanai',[42000, 130000]],
  };
  const tvRange = {
    'none':  ['No TVs to install',[0,0]],
    '1-3':   ['1–3 TVs',          [1800, 5500]],
    '4-7':   ['4–7 TVs',          [5500, 16000]],
    '8-14':  ['8–14 TVs',         [12000, 36000]],
    '15+':   ['15+ TVs',          [26000, 80000]],
  };
  const videoMatrix = {
    'no':  ['Each TV stays standalone',[0,0]],
    'yes': ['Centralized video matrix',[8500, 32000]],
  };
  const theaterRange = {
    'none':       ['No dedicated theater',[0,0]],
    'coastal':    ['Coastal · 4–6 seats', [11000, 26000]],
    'resident':   ['Resident · 6–8 seats',[27000, 56000]],
    'estate':     ['Estate · 8–12 seats', [58000, 130000]],
    'cinema':     ['Cinema · reference room',[140000, 290000]],
  };
  const surroundRange = {
    'none':      ['No surround room',[0,0]],
    'soundbar':  ['Soundbar + sub',  [900, 3200]],
    'enhanced':  ['Receiver-based 5.1 / 7.1',[3500, 11500]],
    'perform':   ['Atmos 9-spkr performance',[12000, 24000]],
    'reference': ['Atmos 11-spkr reference',[24000, 48000]],
  };
  const alarmRange = {
    'no':  ['Skip burglar alarm', [0,0]],
    'yes': ['On-prem alarm · no monthly',[1800, 5500]],
  };
  const camerasRange = {
    'none':  ['No cameras',     [0,0]],
    '1-3':   ['1–3 cameras',    [2400, 5200]],
    '4-7':   ['4–7 cameras',    [4800, 12500]],
    '8-14':  ['8–14 cameras',   [10500, 26000]],
    '15+':   ['15+ cameras · perimeter',[22000, 55000]],
  };
  const wifiRange = {
    'none':       ['Use existing router',[0,0]],
    'consumer':   ['Consumer mesh',     [800, 1700]],
    'performance':['Performance UniFi', [2600, 5400]],
    'enterprise': ['Enterprise · multi-AP',[6500, 24000]],
  };
  const lightingRange = {
    'none':     ['Conventional switches',[0,0]],
    'few':      ['A few rooms only',     [1400, 3200]],
    'main-ext': ['Main areas + exterior',[3800, 9500]],
    'whole':    ['Whole house + landscape',[12000, 38000]],
  };
  const shadesRange = (() => {
    const n = Math.max(0, Math.min(80, Number(a.shades)||0));
    return ['Motorized shades · '+n, [Math.round(n*900), Math.round(n*1900)]];
  })();
  const unifyRange = {
    'none':   ['No unified app',     [0,0]],
    'multi':  ['Multiple vendor apps',[0,0]],
    'single': ['Single LUMA app',    [6500, 16500]],
  };
  const hvacRange = {
    'no':  ['Standalone thermostats',[0,0]],
    'yes': ['HVAC integrated to app',[900, 2400]],
  };
  const voiceRange = {
    'no':  ['No voice control',[0,0]],
    'yes': ['Voice control layer',[600, 1900]],
  };

  const lines = [
    {cat:'Pre-wire & infrastructure', sub:wiringRange[a.wiring][0],  rng:wiringRange[a.wiring][1]},
    {cat:'Whole-home music',          sub:musicRoomRange[a.musicRooms][0], rng:musicRoomRange[a.musicRooms][1]},
    {cat:'Televisions',               sub:tvRange[a.tvCount][0],     rng:tvRange[a.tvCount][1]},
    {cat:'Video distribution',        sub:videoMatrix[a.videoMatrix][0], rng:videoMatrix[a.videoMatrix][1]},
    {cat:'Dedicated theater',         sub:theaterRange[a.theater][0],rng:theaterRange[a.theater][1]},
    {cat:'Media-room sound',          sub:surroundRange[a.surround][0],rng:surroundRange[a.surround][1]},
    {cat:'Alarm system',              sub:alarmRange[a.alarm][0],    rng:alarmRange[a.alarm][1]},
    {cat:'Cameras & NVR',             sub:camerasRange[a.cameras][0],rng:camerasRange[a.cameras][1]},
    {cat:'Network & Wi-Fi',           sub:wifiRange[a.wifi][0],      rng:wifiRange[a.wifi][1]},
    {cat:'Lighting control',          sub:lightingRange[a.lighting][0],rng:lightingRange[a.lighting][1]},
    {cat:'Motorized shading',         sub:shadesRange[0],            rng:shadesRange[1]},
    {cat:'Unified control app',       sub:unifyRange[a.appUnify][0], rng:unifyRange[a.appUnify][1]},
    {cat:'HVAC integration',          sub:hvacRange[a.hvac][0],      rng:hvacRange[a.hvac][1]},
    {cat:'Voice control',             sub:voiceRange[a.voice][0],    rng:voiceRange[a.voice][1]},
  ];
  const totalLow  = lines.reduce((s,l)=>s+l.rng[0], 0);
  const totalHigh = lines.reduce((s,l)=>s+l.rng[1], 0);
  // Add base design + project management overhead (15% of mid)
  const base = Math.round((totalLow+totalHigh)/2 * 0.15);
  const finalLow  = totalLow + base;
  const finalHigh = totalHigh + Math.round(base * 1.4);
  const fmt = n => n>=1000 ? '$'+Math.round(n/1000)+'k' : '$'+n;

  const Pill = ({k,v,label,group}) => (
    <button type="button" onClick={()=>set(group, k)}
      className={'bw-option'+(a[group]===k?' selected':'')}>{label||v}</button>
  );
  const Stack = ({k,group,title,sub}) => (
    <button type="button" onClick={()=>set(group, k)}
      className={'bw-option'+(a[group]===k?' selected':'')}><strong>{title}</strong><span>{sub}</span></button>
  );

  return (
    <section className="th-section--cream" id="detailed-wizard">
      <div className="th-section--cream-inner">
        <div className="sec-label">Detailed estimator</div>
        <h2 className="sec-title">Walk through it <em>like we would.</em></h2>
        <p className="sec-body">Twelve quick questions, organized the way we'd ask them on a property walk-through. The range adjusts as you answer. No email required to see the number.</p>

        <div className="bw-shell">
          {/* progress */}
          <div className="bw-step-label"><span>Step {Math.min(step+1,WIZARD_STEPS.length)} of {WIZARD_STEPS.length}</span><strong>{WIZARD_STEPS[step].label}</strong></div>
          <div className="bw-progress">
            {WIZARD_STEPS.map((s,i)=>(
              <span key={s.id} className={'bw-step-dot'+(i<step?' done':i===step?' active':'')}/>
            ))}
          </div>

          {/* STEP 0 — HOME */}
          {step===0 && <>
            <div className="bw-q">
              <div className="bw-q-label">How large is the residence?</div>
              <div className="bw-q-help">Heated/cooled square footage. Lanais and detached structures we'll cover separately on the proposal.</div>
              <div style={{display:'flex',alignItems:'center',gap:14,flexWrap:'wrap'}}>
                <input type="number" className="bw-input" value={a.sqft} step="100" min="1500" max="25000"
                  onChange={e=>set('sqft', Math.max(1500, Math.min(25000, +e.target.value||0)))} />
                <span style={{fontSize:13,color:'var(--mid)'}}>sq ft</span>
                <input type="range" min="1500" max="20000" step="250" value={a.sqft}
                  onChange={e=>set('sqft', +e.target.value)} style={{flex:1,minWidth:200,accentColor:'#0F6073'}}/>
              </div>
            </div>
            <div className="bw-q">
              <div className="bw-q-label">What's the wiring situation?</div>
              <div className="bw-q-help">Pre-wire is the single biggest swing factor. Honest input here keeps the range tight.</div>
              <div className="bw-option-stack" style={{gridTemplateColumns:'1fr 1fr'}}>
                <Stack k="existing" group="wiring" title="Already wired" sub="House has structured cabling and we just integrate."/>
                <Stack k="partial"  group="wiring" title="Some new runs" sub="Add a few drops to existing infrastructure."/>
                <Stack k="old"      group="wiring" title="Old wiring, full rewire" sub="Pull and replace through finished walls."/>
                <Stack k="newbuild" group="wiring" title="New construction" sub="Coordinated rough-in with the builder."/>
              </div>
            </div>
          </>}

          {/* STEP 1 — ENTERTAINMENT */}
          {step===1 && <>
            <div className="bw-q">
              <div className="bw-q-label">Whole-home music — how many rooms?</div>
              <div className="bw-q-help">Count interior rooms + outdoor zones (lanai, pool, dock).</div>
              <div className="bw-options">
                <Pill k="none" group="musicRooms" label="None"/>
                <Pill k="1-3" group="musicRooms" label="1–3"/>
                <Pill k="4-7" group="musicRooms" label="4–7"/>
                <Pill k="8-14" group="musicRooms" label="8–14"/>
                <Pill k="15+" group="musicRooms" label="15+"/>
              </div>
            </div>
            <div className="bw-q">
              <div className="bw-q-label">How many televisions across the home?</div>
              <div className="bw-options">
                <Pill k="none" group="tvCount" label="None"/>
                <Pill k="1-3" group="tvCount" label="1–3"/>
                <Pill k="4-7" group="tvCount" label="4–7"/>
                <Pill k="8-14" group="tvCount" label="8–14"/>
                <Pill k="15+" group="tvCount" label="15+"/>
              </div>
            </div>
            <div className="bw-q">
              <div className="bw-q-label">Centralize sources to one rack?</div>
              <div className="bw-q-help">Cable boxes, Apple TVs, and security feeds in one closet — viewable from any TV.</div>
              <div className="bw-options">
                <Pill k="yes" group="videoMatrix" label="Yes, video matrix"/>
                <Pill k="no" group="videoMatrix" label="No, keep separate"/>
              </div>
            </div>
            <div className="bw-q">
              <div className="bw-q-label">Dedicated theater room?</div>
              <div className="bw-q-help">Hardware + calibration only — seating and architectural build-out priced separately.</div>
              <div className="bw-option-stack" style={{gridTemplateColumns:'1fr 1fr'}}>
                <Stack k="none"     group="theater" title="No theater" sub="Skip for now."/>
                <Stack k="coastal"  group="theater" title="Coastal · $11k–$26k" sub="4–6 seats, 100″–120″ screen, in-wall speakers."/>
                <Stack k="resident" group="theater" title="Resident · $27k–$56k" sub="6–8 seats, brighter projector, dedicated processor."/>
                <Stack k="estate"   group="theater" title="Estate · $58k–$130k" sub="8–12 seats, 12–15ft screen, theater-grade sound."/>
                <Stack k="cinema"   group="theater" title="Cinema · $140k–$290k" sub="Reference room: acoustics, riser, 4K laser."/>
              </div>
            </div>
            <div className="bw-q">
              <div className="bw-q-label">Surround sound in a media room?</div>
              <div className="bw-options">
                <Pill k="none" group="surround" label="None"/>
                <Pill k="soundbar" group="surround" label="Soundbar + sub"/>
                <Pill k="enhanced" group="surround" label="5.1 / 7.1 receiver"/>
                <Pill k="perform" group="surround" label="9-spkr Atmos"/>
                <Pill k="reference" group="surround" label="11-spkr reference"/>
              </div>
            </div>
          </>}

          {/* STEP 2 — SAFETY */}
          {step===2 && <>
            <div className="bw-q">
              <div className="bw-q-label">Burglar alarm?</div>
              <div className="bw-q-help">We install on-prem (no monthly contract). Optional cellular monitoring later.</div>
              <div className="bw-options">
                <Pill k="yes" group="alarm" label="Yes"/>
                <Pill k="no"  group="alarm" label="No"/>
              </div>
            </div>
            <div className="bw-q">
              <div className="bw-q-label">How many cameras?</div>
              <div className="bw-q-help">A typical Gulf Coast home runs 6–12: front door, drive, sides, lanai, pool, dock.</div>
              <div className="bw-options">
                <Pill k="none" group="cameras" label="None"/>
                <Pill k="1-3" group="cameras" label="1–3"/>
                <Pill k="4-7" group="cameras" label="4–7"/>
                <Pill k="8-14" group="cameras" label="8–14"/>
                <Pill k="15+" group="cameras" label="15+ · perimeter"/>
              </div>
            </div>
            <div className="bw-q">
              <div className="bw-q-label">Wi-Fi & networking grade?</div>
              <div className="bw-q-help">Network is the foundation. Underspec'd Wi-Fi sinks every other system.</div>
              <div className="bw-option-stack" style={{gridTemplateColumns:'1fr 1fr'}}>
                <Stack k="none"        group="wifi" title="Use existing" sub="Keep your current router. Risky for whole-home automation."/>
                <Stack k="consumer"    group="wifi" title="Consumer mesh" sub="Eero / Orbi class · OK for under 3,500 sq ft."/>
                <Stack k="performance" group="wifi" title="Performance UniFi" sub="Pro AP + switching, our common spec."/>
                <Stack k="enterprise"  group="wifi" title="Enterprise" sub="Multi-AP, segmented VLANs, dual-WAN failover."/>
              </div>
            </div>
          </>}

          {/* STEP 3 — CONTROL */}
          {step===3 && <>
            <div className="bw-q">
              <div className="bw-q-label">Lighting control coverage?</div>
              <div className="bw-option-stack" style={{gridTemplateColumns:'1fr 1fr'}}>
                <Stack k="none"     group="lighting" title="Conventional switches" sub="Manual everything. We'll skip the layer."/>
                <Stack k="few"      group="lighting" title="A few rooms" sub="Living, primary, key exterior fixtures."/>
                <Stack k="main-ext" group="lighting" title="Main + exterior" sub="Most living areas, lanai, landscape lights."/>
                <Stack k="whole"    group="lighting" title="Whole house + landscape" sub="Every keypad and dimmer, including landscape DMX."/>
              </div>
            </div>
            <div className="bw-q">
              <div className="bw-q-label">Motorized shades — how many windows?</div>
              <div className="bw-q-help">Round-number guess is fine. Lanai screens count if you'd like them automated.</div>
              <div style={{display:'flex',alignItems:'center',gap:14,flexWrap:'wrap'}}>
                <input type="number" className="bw-input" value={a.shades} min="0" max="80"
                  onChange={e=>set('shades', Math.max(0,Math.min(80, +e.target.value||0)))}/>
                <span style={{fontSize:13,color:'var(--mid)'}}>shades</span>
                <input type="range" min="0" max="40" step="1" value={a.shades}
                  onChange={e=>set('shades', +e.target.value)} style={{flex:1,minWidth:200,accentColor:'#0F6073'}}/>
              </div>
            </div>
            <div className="bw-q">
              <div className="bw-q-label">Single app or multiple apps?</div>
              <div className="bw-q-help">Single app means lighting, music, locks, cameras, climate — all unified. Costs more to integrate, but daily life is dramatically simpler.</div>
              <div className="bw-options">
                <Pill k="single" group="appUnify" label="Single unified app"/>
                <Pill k="multi"  group="appUnify" label="Multiple vendor apps"/>
                <Pill k="none"   group="appUnify" label="No app control"/>
              </div>
            </div>
            <div className="bw-q">
              <div className="bw-q-label">HVAC + voice control?</div>
              <div style={{display:'flex',gap:24,flexWrap:'wrap'}}>
                <div>
                  <div className="bw-q-help" style={{margin:0,marginBottom:8}}>Thermostats in the app</div>
                  <div className="bw-options">
                    <Pill k="yes" group="hvac" label="Yes"/>
                    <Pill k="no"  group="hvac" label="No"/>
                  </div>
                </div>
                <div>
                  <div className="bw-q-help" style={{margin:0,marginBottom:8}}>Voice (Alexa / Google / Apple)</div>
                  <div className="bw-options">
                    <Pill k="yes" group="voice" label="Yes"/>
                    <Pill k="no"  group="voice" label="No"/>
                  </div>
                </div>
              </div>
            </div>
          </>}

          {/* STEP 4 — RECAP */}
          {step===4 && <>
            <div className="bw-q">
              <div className="bw-q-label">Your estimated range</div>
              <div className="bw-q-help">Indicative only — design, hardware, installation, and one year of service all in. Final number depends on hardware tier, finish quality, site conditions, and integration depth. We'll send a real proposal within 48 hours of a property walk-through.</div>
            </div>
            <div className="bw-result">
              <div className="bw-result-row"><span>Category</span><span className="bw-rng">Low</span><span className="bw-rng">High</span></div>
              {lines.filter(l=>l.rng[1]>0).map(l=>(
                <div key={l.cat} className="bw-result-row">
                  <div className="bw-cat">{l.cat}<div className="bw-cat-sub">{l.sub}</div></div>
                  <div className="bw-rng">{fmt(l.rng[0])}</div>
                  <div className="bw-rng">{fmt(l.rng[1])}</div>
                </div>
              ))}
              <div className="bw-result-row">
                <div className="bw-cat">Design + project management<div className="bw-cat-sub">~15% of hardware + labor</div></div>
                <div className="bw-rng">{fmt(base)}</div>
                <div className="bw-rng">{fmt(Math.round(base*1.4))}</div>
              </div>
              <div className="bw-result-row total">
                <span>Total range</span>
                <div className="bw-rng">{fmt(finalLow)}</div>
                <div className="bw-rng">{fmt(finalHigh)}</div>
              </div>
            </div>
          </>}

          {/* nav */}
          <div className="bw-nav">
            <button type="button" className="btn-ghost" onClick={()=>setStep(s=>Math.max(0,s-1))} disabled={step===0} style={step===0?{opacity:.4,cursor:'default'}:{}}>← Back</button>
            <span className="bw-running">Running estimate <strong>{fmt(finalLow)} – {fmt(finalHigh)}</strong></span>
            {step<WIZARD_STEPS.length-1
              ? <button type="button" className="btn-solid" onClick={()=>setStep(s=>Math.min(WIZARD_STEPS.length-1, s+1))}>Continue →</button>
              : <button type="button" className="btn-solid" onClick={()=>{const el=document.querySelector('#detailed-wizard');if(el)el.scrollIntoView({behavior:'smooth'});setTimeout(()=>setStep(0),200);}}>Start over</button>}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ==========================================================================
   INNER PAGES — the reference's About, Support and Work, piece for piece.
   The copy is the studio's own, carried over from the pages these replace;
   nothing is added that the studio has not said before.
   ========================================================================== */
const FX_ICON_PATHS = {
  ticket:  <><path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4Z"/><path d="M14 6v12" strokeDasharray="2 2.5"/></>,
  plan:    <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h3M8 17h6"/></>,
  phone:   <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>,
  open:    <><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/></>,
  network: <><rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><path d="M7 7h.01M7 17h.01M11 7h.01M11 17h.01"/></>,
  lines:   <path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>,
  plans:   <><path d="M4 20l3.5-1 11-11-2.5-2.5-11 11L4 20Z"/><path d="M14.5 7.5l2.5 2.5M3 3h7v4"/></>,
  clock:   <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  sun:     <><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></>,
  people:  <><circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M21 20a6 6 0 0 0-4-5.7"/></>,
  shield:  <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3Z"/><path d="M9 12l2 2 4-4"/></>,
  gift:    <><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8H8.5a2.5 2.5 0 1 1 0-5C11 3 12 8 12 8Zm0 0h3.5a2.5 2.5 0 1 0 0-5C13 3 12 8 12 8Z"/></>,
};
function FxIcon({name}){
  return <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{FX_ICON_PATHS[name]}</svg>;
}

/* their "elegant tabs": a centred row of plain labels over one panel */
function FxTabs({tabs}){
  const [on, setOn] = useState(0);
  return (
    <div className="fx-tabs">
      <div className="fx-tabs-bar" role="tablist">
        {tabs.map((t,i) => (
          <button key={t.label} type="button" role="tab" aria-selected={on===i}
            className={'fx-tab'+(on===i?' on':'')} onClick={()=>setOn(i)}>{t.label}</button>
        ))}
      </div>
      <div className="fx-tabs-panel" role="tabpanel">{tabs[on].body}</div>
    </div>
  );
}

/* the values panel from the service shell, on its own */
function FxValuesPanel({h2, lead, items}){
  return (
    <section className="fx-values fx-values--plain">
      <div className="fx-wide">
        <div className="fx-values-grid">
          <div className="fx-values-copy" style={{gap:16}}>
            <h2 className="fx-d3" style={{fontSize:'clamp(28px,2.4vw,32px)'}}>{h2}</h2>
            {lead && <div className="fx-lede"><p>{lead}</p></div>}
          </div>
          <div className="fx-values-list">
            {items.map(it => (
              <div key={it.title} className="fx-value">
                <span className="fx-tile" aria-hidden="true"><FxIcon name={it.icon}/></span>
                <span><strong>{it.title}</strong><p>{it.desc}</p></span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* photo cards, the reference's big-panels */
function FxPhotoPanels({h2, lead, items, band}){
  return (
    <section className={(band ? 'fx-band' : 'fx-band--plain') + ' fx-py-lg'}>
      <div className="fx-wide">
        {h2 && <div className="fx-heads" style={{marginBottom:40}}><h2 className="fx-d3">{h2}</h2>{lead && <p className="fx-lede">{lead}</p>}</div>}
        <div className={'fx-panels fx-panels--static' + (items.length === 3 ? ' fx-panels--three' : '')}>
          {items.map(c => (
            <div key={c.title} className="fx-panel-card">
              <span className="fx-panel-img"><img src={c.photo} alt={c.alt || c.title} loading="lazy" decoding="async"/></span>
              <span className="fx-panel-body">
                {c.kicker && <span className="fx-panel-kicker">{c.kicker}</span>}
                <h3>{c.title}</h3>
                <i className="fx-panel-rule" aria-hidden="true"/>
                <p>{c.body}</p>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* their image-and-text block: a rounded teal card, photo left */
function FxImageText({photo, alt, h2, body, children}){
  return (
    <section className="fx-band--plain fx-py-lg">
      <div className="fx-wide">
        <div className="fx-imgtext">
          <img src={photo} alt={alt} loading="lazy" decoding="async"/>
          <div className="fx-imgtext-copy">
            <h2 className="fx-d3">{h2}</h2>
            <div className="fx-lede"><p>{body}</p></div>
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

function FxFaqBlock({items, h2='Frequently asked questions'}){
  return (
    <section className="fx-band--plain fx-py-lg">
      <div className="fx-field">
        <div className="fx-heads" style={{marginBottom:32}}><h2 className="fx-d3">{h2}</h2></div>
        <div className="fx-faq">
          {items.map((q,i) => (
            <details key={q.q} className="fx-faq-item" open={i===0}>
              <summary>{q.q}<i aria-hidden="true">+</i></summary>
              <p>{q.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── ABOUT ─── */
const ABOUT_PRINCIPLES = [
  {icon:'open',    title:'Open over proprietary',  desc:'Lutron, Ubiquiti, Somfy, Sonos. Professional platforms with documented APIs. No dealer lock: your home stays yours if you ever leave us.'},
  {icon:'network', title:'Network first',          desc:'Every project begins with the network. Wired backbone, segmented Wi-Fi, on-prem control. Everything else fails without it.'},
  {icon:'lines',   title:'Pricing in lines',       desc:'Every device, every labor hour. No bundled mysteries, no surprise change orders.'},
  {icon:'plans',   title:'Design with architects', desc:'We show up early in the build, not after drywall. Integration happens in plans, not in patches.'},
  {icon:'clock',   title:'Stay after turnover',    desc:'Twelve months of service bundled. Quarterly check-ins. Quiet system updates.'},
  {icon:'sun',     title:'Respect the hour',       desc:'Technology should disappear into the day. The best system is the one you stop noticing.'},
];

const ABOUT_PHASES = [
  {kicker:'Step 01', title:'Walk-through', photo:PHOTOS.heroDesigners, alt:'A finished living room',
   body:'60–90 minutes on site. We listen first, then sketch the system layers. Free, no obligation.'},
  {kicker:'Step 02', title:'Proposal', photo:PHOTOS.tradeFlatlay, alt:'Plans and finishes on a desk',
   body:'A line-item document within two business days. Every device priced, every hour counted, scope locked.'},
  {kicker:'Step 03', title:'Install', photo:PHOTOS.lumaVan, alt:'The LUMA van on a job site',
   body:'Coordinated with the builder, electrician, and AV trades. Daily clean-up, weekly progress photos.'},
  {kicker:'Step 04', title:'Service', photo:PHOTOS.handPhone, alt:'Adjusting the house from a phone',
   body:'Twelve months of priority service included. Same technicians, same phone number.'},
];

const ABOUT_FAQ = [
  {q:'What does LUMA Smart Home do?',
   a:'We design, install and look after lighting control, motorized shades, audio and video, home theaters, security cameras and networks in private homes.'},
  {q:'Where do you work?',
   a:'Sarasota and Manatee Counties: Sarasota, Bradenton, Lakewood Ranch, Venice, Siesta Key, Longboat Key, Anna Maria Island and Palmetto.'},
  {q:'When should we bring you in?',
   a:'As early as the plans. We would rather mark up drawings than patch finished walls, so the wiring goes in at rough-in, not after drywall.'},
  {q:'Who owns the system when it is done?',
   a:'You do. We build on open, documented platforms, so there is no dealer lock and the house stays yours if you ever change installers.'},
  {q:'What happens after the install?',
   a:'Service is part of the job: remote tuning, measured updates, and a technician who already knows the house. LUMA Care plans are on the Customer Support page.'},
];

/* Certifications held by the installation team that does LUMA installs
   (permanent subcontractor, by agreement). Worded as the team's credentials,
   not as LUMA company dealer status. */
const PARTNER_CERTS = [
  {logo:null, title:'CEDIA Certified IST',
   desc:'Integrated Systems Technician: a proctored exam covering pre-wire, trim-out, racks, networks, audio and video, control, lighting and testing. Renewed every three years, accredited by ANAB to ISO/IEC 17024.'},
  {logo:['lutron','svg',6.53], title:'Lutron Certified',
   desc:'Lutron lighting control and motorized shades: designed, installed and programmed, with scenes for morning, movie night and away.'},
  {logo:['rti','png',3.19], title:'RTI Certified',
   desc:'RTI processors, remotes and touch panels programmed around the house: one control for TV, music, lights and climate.'},
  {logo:['savant','svg',6.58], title:'Savant Certified',
   desc:'Savant whole-home automation: lighting, climate, audio, video, shades and security in one app, with scenes you can adjust yourself.'},
];

function PartnerCerts() {
  return (
    <section className="fx-band--plain fx-certs-band" id="certifications" aria-labelledby="certs-h">
      <div className="fx-wide">
        <p className="fx-cert-kicker">Certified installation</p>
        <h2 id="certs-h" className="fx-d3">Installed and programmed by a certified team.</h2>
        <p className="fx-certs-lead">Every system is installed and programmed by our certified installation team. LUMA Smart Home is a Lutron Preferred Pro.</p>
        <div className="fx-certs">
          {PARTNER_CERTS.map(c => {
            let mark = <span className="fx-cert-word">CEDIA</span>;
            if (c.logo) {
              const [slug, ext, ratio] = c.logo, h = Math.min(32, 150 / ratio);
              mark = <img src={lu('/assets/brands/'+slug+'.'+ext)} alt="" loading="lazy" decoding="async"
                          style={{width:Math.round(h*ratio), height:Math.round(h)}}/>;
            }
            return (
              <div key={c.title} className="fx-cert">
                <div className="fx-cert-mark" aria-hidden="true">{mark}</div>
                <strong>{c.title}</strong>
                <p>{c.desc}</p>
                {c.link && <a href={c.link} target="_blank" rel="noopener noreferrer" className="fx-cert-link">{c.linkLabel} →</a>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function AboutPage({navigate}) {
  return (
    <div className="page">
      <FxInnerHero navigate={navigate} h1="We build homes around the Gulf Coast hour." lede="LUMA Smart Home is a residential technology studio in Sarasota, Florida." image={PHOTOS.heroAbout} alt="Sarasota marina"/>

      <section className="fx-band--plain fx-py-md">
        <div className="fx-field">
          <div className="fx-intro-prose">
            <p><strong>LUMA is a residential technology studio based in Sarasota, Florida.</strong> We integrate lighting, shading, security, audio, and networking into homes that feel effortless, and we stay engaged long after turnover, because that is when most integrators disappear.</p>
          </div>
        </div>
      </section>

      <section className="fx-band--plain" style={{paddingBottom:96}}>
        <div className="fx-wide">
          <FxTabs tabs={[
            {label:'What we believe', body:(
              <>
                <p className="fx-tabs-lead">Six principles we do not bend on, from the first walk-through to the last service call.</p>
                <div className="fx-iconrow">
                  {ABOUT_PRINCIPLES.map(p => (
                    <div key={p.title} className="fx-iconrow-item">
                      <span className="fx-tile" aria-hidden="true"><FxIcon name={p.icon}/></span>
                      <strong>{p.title}</strong>
                      <p>{p.desc}</p>
                    </div>
                  ))}
                </div>
              </>
            )},
            {label:'Our story', body:(
              <div className="fx-tabs-prose">
                <h3 className="fx-d3">A different kind of integrator</h3>
                <p>LUMA was founded on a simple observation: the Gulf Coast smart-home market is crowded with dealer-locked systems, opaque pricing, and integrators who vanish after turnover. Homeowners pay for premium gear and receive a black box they can't manage, can't modify, and can't get serviced without waiting weeks for a call back.</p>
                <p>We started LUMA to flip that model. Open platforms, so you own your system. Line-item proposals, so you know exactly what you're paying for. Service bundled into every project, and a studio that stays with your home for years, not weeks.</p>
              </div>
            )},
          ]}/>
        </div>
      </section>

      <PartnerCerts/>

      <FxCallout kicker="What we believe" h2="The best smart home is the one you stop noticing."
        body="The windows are already where they should be. The music is already at dinner volume. The sun is still doing the work."
        actions={false} navigate={navigate}/>

      <FxPhotoPanels h2="Four phases, one studio." lead="How a project runs, from the first visit to the years after." items={ABOUT_PHASES}/>

      <FxImageText photo={PHOTOS.tradeFlatlay} alt="Plans, finish samples and touch panels on a designer's desk"
        h2="Working on a new build?"
        body="We work alongside interior designers, architects, and custom builders: marked-up plans, a rough-in package for the electrician, and one proposal your client can read.">
        <NavLink page="designers" navigate={navigate} className="fx-btn">Designers &amp; builders</NavLink>
      </FxImageText>

      <FxFaqBlock items={ABOUT_FAQ}/>

      <FxCta navigate={navigate}
        title="Let's meet at your property."
        body="First visit is free. 60–90 minutes on site, no obligation. You'll walk away knowing what a LUMA-tuned home could look like, whether we build it together or not."/>
    </div>
  );
}

/* ─── CUSTOMER SUPPORT (LUMA Care) ───
   The reference's /support and /support/247-support on one page: three
   ways in, how support works, the plans, a closing callout. */
const CARE_PLANS = [
  {tier:'Shoreline', price:75, tag:'For seasonal residences and lock-and-leave homes',
   bullets:[
     'Weekday remote diagnostics (Mon–Sat)',
     'Secure messaging and email within one business day',
     'Firmware and patch guidance for gear we installed',
     '10% off standard on-site service visits',
   ]},
  {tier:'Channel', price:119, tag:'For full-time Gulf Coast homes',
   bullets:[
     'Everything in Shoreline',
     'Priority queue: same team, faster call-backs',
     'Proactive log review when vendors ship updates',
     'Remote scene and keypad tweaks after you move in',
     '20% off standard on-site service visits',
   ]},
  {tier:'Open Gulf', price:189, tag:'For estates and homes where downtime is not an option',
   bullets:[
     'Everything in Channel',
     'Extended-hours phone line to the service desk',
     'Quarterly remote check on network, storage and backups',
     'One annual on-site visit (up to 90 min)',
     'Same-day on-site dispatch when available',
     '30% off standard on-site service visits',
   ]},
];

function ServiceSupportPage({navigate}) {
  const nap = napInfo();
  const service = () => { CONTACT_PRESET = 'Service request'; };
  const toPlans = (e) => { e.preventDefault(); const el = document.getElementById('plans'); if (el) el.scrollIntoView({behavior:'smooth'}); };
  return (
    <div className="page">
      <FxInnerHero navigate={navigate} h1="Keep the house effortless, long after install." lede="Service and care plans for smart homes in Sarasota and Manatee Counties, from $75 a month." label="Request service" image={lu('/assets/video/luma-care-poster.jpg')} alt="A LUMA technician walking a homeowner through the control app"/>

      <section className="fx-band--plain fx-py-lg">
        <div className="fx-wide">
          <div className="fx-heads" style={{marginBottom:48}}>
            <h2 className="fx-d3">Support you can count on</h2>
            <p className="fx-lede">Smart homes age like boats: sun, salt, and software updates never stop. LUMA Care is ongoing stewardship for the systems we designed, by technicians who already know your rack, your scenes, and how your family uses the place.</p>
          </div>
          <div className="fx-icards">
            <NavLink page="contact" navigate={navigate} onNavigate={service} className="fx-icard">
              <span className="fx-icard-tile"><FxIcon name="ticket"/></span>
              <small>Submit a request</small><h3>Request service</h3>
              <p>Tell us what feels wrong: a scene, a shade, a camera, Wi-Fi in the guest wing. Photos and short videos help.</p>
            </NavLink>
            <a href="#plans" onClick={toPlans} className="fx-icard">
              <span className="fx-icard-tile"><FxIcon name="plan"/></span>
              <small>LUMA Care</small><h3>View service plans</h3>
              <p>Three monthly plans, from ${CARE_PLANS[0].price} a month. Month-to-month after the first 90 days.</p>
            </a>
            <a href={nap.telHref} className="fx-icard">
              <span className="fx-icard-tile"><FxIcon name="phone"/></span>
              <small>Service line</small><h3>{nap.telephoneDisplay}</h3>
              <p>{nap.hours}. Or write to {nap.email}.</p>
            </a>
          </div>
        </div>
      </section>

      <FxPhotoPanels band h2="How we support you"
        lead="Wi-Fi maps change, cameras need cleaning and re-aiming, shade limits shift, and vendors ship updates that deserve a measured rollout. When something drifts, we realign it."
        items={[
          {kicker:'Step 01', title:'You signal us', photo:PHOTOS.handPhone, alt:'Reporting an issue from a phone',
           body:'Call, email, or text the service line and describe what feels wrong. Photos and quick videos welcome.'},
          {kicker:'Step 02', title:'We diagnose', photo:PHOTOS.networkingRack, alt:'A documented equipment rack',
           body:'Remote first: we connect to the network you own, pull logs with your consent, and reproduce the issue. If it is hardware, we schedule a visit with parts on the truck.'},
          {kicker:'Step 03', title:'We close the loop', photo:PHOTOS.lumaVan, alt:'The LUMA van on a job site',
           body:'Fix, verify, and leave notes in your file so the next technician, five years from now, isn’t guessing.'},
        ]}/>

      <section className="fx-plans" id="plans">
        <div className="fx-wide">
          <div className="fx-heads" style={{marginBottom:48}}>
            <h2 className="fx-d3">LUMA Care plans</h2>
            <p className="fx-lede">Month-to-month after the first 90 days, cancel anytime. Prices are for single-family homes in Sarasota and Manatee Counties; estates over 12,000 sq ft are quoted individually.</p>
          </div>
          <div className="fx-plans-grid">
            {CARE_PLANS.map(p => (
              <div key={p.tier} className="fx-plan">
                <h3>{p.tier}</h3>
                <div className="fx-plan-price">${p.price}<span>/mo</span></div>
                <p className="fx-plan-tag">{p.tag}</p>
                <ul className="fx-checks">{p.bullets.map(b => <li key={b}>{b}</li>)}</ul>
                <NavLink page="contact" navigate={navigate} onNavigate={service} className="fx-plan-link">Start {p.tier} <i aria-hidden="true">→</i></NavLink>
              </div>
            ))}
          </div>
          <p className="fx-plans-note">Membership covers planning, remote labor, and coordination. Hardware, truck rolls, and parts are invoiced separately at the discounted rates above. LUMA Smart Home is a DBA of Tegra-Media LLC, Sarasota. Low-voltage work is carried out with our Florida-licensed low-voltage partner.</p>
        </div>
      </section>

      <FxCallout kicker="LUMA Care" h2="Need help today?"
        body="Tell us what's going wrong. If you're not sure which plan fits, we'll recommend one after a short call."
        label="Request service" onNavigate={service} navigate={navigate}/>
    </div>
  );
}

/* ─── WORK ───
   The reference's /work: a short navy band, the newest project as a raised
   card, the rest in a grid. Only LUMA_CASES. */
const WORK_ORDER = ['case-permanent','case-golf','case-waterfront','case-urban','case-family','case-spacious','case-modern','case-bighouse'];

function CasesPage({navigate}) {
  const [lead, ...rest] = WORK_ORDER;
  const L = LUMA_CASES[lead];
  return (
    <div className="page">
      <section className="fx-work-hero">
        <div className="fx-work-hero-inner">
          <h1 className="fx-d2">Our work</h1>
          <p>A selection of finished projects: the systems we installed and the equipment in each.</p>
        </div>
      </section>

      <section className="fx-work-feature-wrap">
        <div className="fx-work-feature">
          <NavLink page={lead} navigate={navigate} className="fx-work-feature-img"><img src={L.photo} alt={L.title} loading="eager" decoding="async"/></NavLink>
          <div className="fx-work-feature-copy">
            {L.place && <span className="fx-panel-kicker">{L.place}</span>}
            <h2 className="fx-d3">{L.title}</h2>
            <p className="fx-lede">{L.lede}</p>
            <NavLink page={lead} navigate={navigate} className="fx-more">View project <i aria-hidden="true">→</i></NavLink>
          </div>
        </div>
      </section>

      <section className="fx-work-list">
        <div className="fx-wide">
          <div className="fx-work-grid">
            {rest.map(id => { const c = LUMA_CASES[id]; return (
              <NavLink key={id} page={id} navigate={navigate} className="fx-work-item">
                <span className="fx-work-item-img"><img src={c.photo} alt={c.title} loading="lazy" decoding="async"/></span>
                <span className="fx-work-item-copy">
                  {c.place && <small>{c.place}</small>}
                  <h3>{c.title}</h3>
                  <p>{c.scope}</p>
                </span>
              </NavLink>
            );})}
          </div>
        </div>
      </section>
    </div>
  );
}

function BudgetCalculatorPage({navigate}) {
  const [sqft, setSqft] = React.useState(5000);
  const [picks, setPicks] = React.useState({lighting:true, shading:true, audio:false, theater:false, security:true, network:true, automation:false});
  const services = [
    {k:'lighting', label:'Lighting',          per:18},
    {k:'shading',  label:'Shading',           per:14},
    {k:'audio',    label:'Audio',             per:12},
    {k:'theater',  label:'Theater',           flat:55000},
    {k:'security', label:'Security',          per:10},
    {k:'network',  label:'Networking',        per:8},
    {k:'automation',label:'Automation layer', per:6},
  ];
  const est = services.reduce((sum,s)=>{
    if(!picks[s.k]) return sum;
    return sum + (s.flat || s.per*sqft);
  }, 15000);
  const fmt = n => '$'+Math.round(n/1000)+'k';
  return (
    <div className="page">
      <LxHero navigate={navigate} h1="Smart home budget calculator" line="Three tiers. One honest range." image={PHOTOS.heroModernHome} alt="Modern Gulf Coast home"
        lede="Ranges for Gulf Coast homes, with design, hardware, installation and programming. Slide the size, pick the systems, and see where you land." label="Get a tailored quote"/>

      <section className="th-section">
        <div className="sec-label">Sample budgets</div>
        <h2 className="sec-title">Three tiers <em>of finished home.</em></h2>
        <div className="th-grid-3" style={{marginTop:44}}>
          {BUDGET_TIERS.map(t=>(
            <div key={t.tier} className="th-card" style={t.featured?{borderColor:'var(--accent)',background:'#fff'}:{}}>
              <div className="sec-label" style={{textAlign:'left',marginBottom:6}}>{t.tier}</div>
              <h3 style={{fontFamily:'var(--serif)',fontSize:30,fontWeight:600,margin:'4px 0 4px',color:'var(--accent)'}}>{t.range}</h3>
              <p style={{margin:'0 0 14px',fontSize:13,color:'var(--mid)'}}>{t.sqft}</p>
              <ul style={{listStyle:'none',padding:0,margin:0,display:'flex',flexDirection:'column',gap:8}}>
                {t.includes.map(x=><li key={x} style={{fontSize:14,lineHeight:1.5,color:'var(--dark)',paddingLeft:14,position:'relative'}}><span style={{position:'absolute',left:0,top:8,width:6,height:6,borderRadius:'50%',background:'var(--accent)'}}/>{x}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="th-section--cream">
        <div className="th-section--cream-inner">
          <div className="sec-label">Quick estimator</div>
          <h2 className="sec-title">Roughly, <em>where do you land?</em></h2>
          <div style={{maxWidth:760,margin:'40px auto 0',background:'#fff',borderRadius:4,padding:'32px 36px',border:'1px solid rgba(0,0,0,.06)'}}>
            <label style={{display:'block',fontSize:13,letterSpacing:0,textTransform:'none',color:'var(--mid)',marginBottom:10}}>Approx. square footage: <strong style={{color:'var(--accent)',fontSize:16,letterSpacing:0,textTransform:'none'}}>{sqft.toLocaleString('en-US')} sq ft</strong></label>
            <input type="range" min="2000" max="15000" step="250" value={sqft} onChange={e=>setSqft(+e.target.value)} style={{width:'100%',accentColor:'#0F6073'}}/>
            <div style={{display:'flex',flexWrap:'wrap',gap:10,marginTop:24}}>
              {services.map(s=>(
                <button type="button" key={s.k} onClick={()=>setPicks({...picks,[s.k]:!picks[s.k]})}
                  style={{padding:'10px 16px',borderRadius:4,border:'1px solid '+(picks[s.k]?'var(--accent)':'rgba(0,0,0,.15)'),background:picks[s.k]?'var(--accent)':'#fff',color:picks[s.k]?'#fff':'var(--dark)',fontSize:13,cursor:'pointer',transition:'all .15s'}}>
                  {s.label}
                </button>
              ))}
            </div>
            <div style={{marginTop:32,paddingTop:24,borderTop:'1px solid rgba(0,0,0,.08)',display:'flex',justifyContent:'space-between',alignItems:'baseline'}}>
              <span style={{fontSize:13,letterSpacing:0,textTransform:'none',color:'var(--mid)'}}>Estimated range</span>
              <span style={{fontFamily:'var(--serif)',fontSize:36,fontWeight:600,color:'var(--accent)'}}>{fmt(est*0.85)} – {fmt(est*1.2)}</span>
            </div>
            <p style={{fontSize:12,color:'var(--mid)',margin:'12px 0 0',lineHeight:1.6}}>Indicative only. Final numbers depend on hardware tier, finish quality, site conditions, and integration depth. We'll send a real proposal within 48 hours of a property walk-through.</p>
          </div>
        </div>
      </section>

      {/* Detailed multi-step wizard */}
      <DetailedBudgetWizard/>

      <section className="th-section" style={{textAlign:'left',paddingTop:64,paddingBottom:88}}>
        <h2 className="sec-title">Ready for a <em>real number?</em></h2>
        <p className="sec-body">Tell us about the property and the systems that matter. We'll send a tailored proposal within two business days.</p>
        <div style={{marginTop:28,display:'flex',gap:12,justifyContent:'flex-start',flexWrap:'wrap'}}>
          <button className="btn-solid" onClick={()=>navigate('contact')}>Start a conversation →</button>
          <button className="btn-ghost" onClick={()=>navigate('home')}>Back to home</button>
        </div>
      </section>
    </div>
  );
}

/* ─── CASE STUDIES ───
   The reference's single-project page: a tall photo hero with the place
   above the name, a centred lede and the systems list, a gallery band, the
   write-up, the wave CTA. Text and photos are the ones these pages always
   had. Most are portrait phone shots, so the band is a filmstrip of one
   height and each frame keeps its own shape instead of being cropped. */
const CASE_DETAIL = {
  'case-permanent': {
    lede:'A new two-story home with nothing on the roofline. We installed permanent colour-changing lights under the front eaves, on both storeys and over the garage, all on one Wi-Fi controller the owners run from their phone.',
    video:{base:'/assets/video/permanent-reel', poster:'/assets/video/permanent-reel-poster.jpg',
      label:'The house by day, the light kits on site, the first switch-on and the colour presets at night'},
    about:[
      'The house came to us with a bare roofline. We mounted the under-eave light kits along the front eaves of both storeys and the garage, and set them up on one Wi-Fi controller.',
      'The owners pick a colour or a scene from the app, set a schedule, and switch to a red-and-green December look for the holidays. Nothing goes up in November and nothing comes down in January. The video and photos are our installer\'s own phone footage from the evening we handed it over.',
    ],
    rooms:[
      {room:'Roofline',   gear:'Permanent under-eave lights · Front eaves, both storeys · Garage eave'},
      {room:'Control',    gear:'Wi-Fi controller · Phone app · Schedules'},
      {room:'Presets',    gear:'Full colour range · Red and green for December'},
    ],
    photos:[
      {src:PHOTOS.casePrDay, alt:'The two-story home by day, before the lights went on'},
      {src:PHOTOS.casePrKits, alt:'Wi-Fi colour-changing under-eave light kits on site'},
      {src:PHOTOS.casePrPurple, alt:'The roofline lit purple at night'},
      {src:PHOTOS.casePrTeal, alt:'The roofline lit green at night'},
      {src:PHOTOS.casePrRed, alt:'The roofline lit red at night'},
      {src:PHOTOS.casePrDecember, alt:'The red-and-green December setting'},
    ],
  },
  'case-golf': {
    lede:'A bare ground-floor room in a Siesta Key waterfront home, turned into a turnkey golf studio. We built the room, installed the simulator and calibrated it, so the owner walks in, tees up and plays.',
    about:[
      'The room started as bare walls. We built it out as a complete golf studio: a custom frame for the 180 × 113 inch impact screen, sound-isolation and absorption panels along the sides, padded wall panels and safety netting to take full-power drives, and a two-layer artificial turf floor.',
      'Then the technology went in: an overhead Uneekor EYE XO2 launch monitor with three Swing Optix HD cameras and a Balance Optix pressure mat, a BenQ 4K laser projector, and a dedicated simulator PC running a professional Uneekor license. Everything was set up, aligned and calibrated to the room, one team from bare walls to the first round.',
    ],
    rooms:[
      {room:'Launch monitor',  gear:'Uneekor EYE XO2 overhead · 3 Swing Optix HD cameras · Balance Optix pressure mat · Polycarbonate guard'},
      {room:'Display',         gear:'HiQ impact screen 180 × 113 in (16:10) · BenQ 4K laser projector · Ceiling mount'},
      {room:'Simulator',       gear:'Dedicated simulator PC · 4K monitor · Professional Uneekor software license'},
      {room:'Room build',      gear:'Custom screen frame · Sound-isolation and absorption side panels · Padded wall panels · Safety netting · Two-layer artificial turf'},
    ],
    photos:[
      {src:PHOTOS.caseGfRoom, alt:'Golf simulator room with the impact screen on, safety netting and sliding doors to the water'},
      {src:PHOTOS.caseGfEnclosure, alt:'Golf simulator room with acoustic wall panels, safety netting and an overhead launch monitor'},
      {src:PHOTOS.caseGfScreen, alt:'180-inch impact screen showing a golf hole with shot data'},
      {src:PHOTOS.caseGfTee, alt:'Uneekor Balance Optix pressure mat and ball on the turf'},
    ],
  },
  'case-waterfront': {
    lede:'A relaxed coastal home on the water, where the technology stays out of sight. Discreet in-ceiling speakers carry Sonos music through the main living spaces without touching the airy, beach-house look.',
    about:[
      'The brief was a beach house that stays a beach house. Discreet in-ceiling speakers deliver Sonos music through the main living spaces, set flush into the white shiplap ceilings so nothing competes with the view of the water.',
      'Samsung TVs handle effortless everyday viewing, and everything runs on a fast, reliable UniFi network, with a clean, organized equipment rack behind the scenes.',
    ],
    rooms:[
      {room:'Whole-home audio', gear:'Sonos · Discreet in-ceiling speakers · Main living spaces'},
      {room:'Outdoor',          gear:'Weatherproof speaker on the waterfront terrace'},
      {room:'Video',            gear:'Samsung TVs · Wall-mounted · Everyday streaming'},
      {room:'Network & rack',   gear:'UniFi network · Wi-Fi throughout · Clean, organized equipment rack'},
    ],
    photos:[
      {src:PHOTOS.caseWfLivingTv, alt:'Sunroom with a wall-mounted Samsung TV over the water'},
      {src:PHOTOS.caseWfKitchen, alt:'Kitchen with in-ceiling speakers in the shiplap ceiling'},
      {src:PHOTOS.caseWfDining, alt:'Dining and living room with a flush in-ceiling speaker'},
      {src:PHOTOS.caseWfOutdoor, alt:'Outdoor speaker under the eave, facing the bay'},
      {src:PHOTOS.caseWfRack, alt:'UniFi equipment rack'},
    ],
  },
  'case-spacious': {
    lede:'A modern home wired end-to-end for music, network, and effortless ownership: calm in the rooms, organized in the rack, easy on the family.',
    about:[
      'The brief was simple: music everywhere, no visible boxes, and a network the family could rely on year-round. We delivered a single Sonos backbone covering every interior zone plus the lanai and pool deck.',
      'Behind the scenes: a documented UniFi network with full Wi-Fi 6 coverage, a managed WattBox so the rack reboots itself if anything hangs, and remote monitoring so we see issues before the homeowner does.',
    ],
    rooms:[
      {room:'Whole-home audio',   gear:'Sonos Amp · in-ceiling architectural speakers · 8 zones interior + lanai'},
      {room:'Network & remote',   gear:'UniFi Dream Machine · Wi-Fi 6 mesh · WattBox managed power · 24/7 monitoring'},
      {room:'Outdoor experience', gear:'Landscape audio along the pool deck · weatherproof keypads · app control'},
      {room:'Service-friendly',   gear:'Labelled rack · documented for any technician · open platform, no dealer lock-in'},
    ],
    photos:[
      {src:PHOTOS.caseSpSceneA, alt:'Living room with hidden audio'},
      {src:PHOTOS.caseSpSceneB, alt:'Open-plan kitchen and dining'},
      {src:PHOTOS.caseSpCeiling, alt:'Architectural in-ceiling speakers'},
    ],
  },
  'case-urban': {
    lede:'A waterfront urban residence built around music. Bowers & Wilkins from the media room to the pool deck, a 7.1.2 Atmos array tuned in-room, and a UniFi network that just works.',
    about:[
      'The owners are music people. The system was specified around Bowers & Wilkins from day one: in-walls in the great room, a tuned 7.1.2 Atmos array in the media room, and a discreet landscape system that carries the sound out to the pool without disturbing the neighbors.',
      'The network and rack are equally serious: a UniFi backbone with hardwired drops to every TV, access points sized for guests, and a WattBox that keeps the rack online without a service call.',
    ],
    rooms:[
      {room:'Media room',        gear:'Bowers & Wilkins 7.1.2 Dolby Atmos · in-room calibration · acoustic treatment'},
      {room:'Great room & home', gear:'B&W in-wall + in-ceiling speakers · multi-zone streaming · keypad scenes'},
      {room:'Pool & landscape',  gear:'B&W weatherproof landscape audio · zoned for the pool, lanai, and lawn'},
      {room:'Network & rack',    gear:'UniFi · Wi-Fi 6 · WattBox managed power · documented patch panel'},
    ],
    photos:[
      {src:PHOTOS.caseUrPool, alt:'Pool with discreet landscape audio'},
      {src:PHOTOS.caseUrInWall, alt:'B&W in-wall speaker'},
      {src:PHOTOS.caseUrSpeakerDetail, alt:'B&W speaker close-up'},
      {src:PHOTOS.caseUrRack, alt:'UniFi network rack'},
    ],
  },
  'case-family': {
    lede:'A family residence where the architecture is the story, and the lighting was designed to disappear into it. Hidden cove LEDs, layered scenes, and one keypad in every room.',
    about:[
      'This was a lighting-led project from the first walkthrough. We worked with the architect and designer to hide the fixtures inside the architecture itself: coves above the great room, linear runs under the wood paneling, and a layered scheme that lets a single keypad take the home from morning to evening to overnight.',
      'The result is a house that feels handcrafted in light. No lamp clutter, no glare. Each scene was tuned in person after dark, then handed over with a one-page guide the family actually uses.',
    ],
    rooms:[
      {room:'Great room',            gear:'Hidden cove LEDs above the vault · downlight wash · dim-to-warm scenes'},
      {room:'Architectural accents', gear:'Linear LED runs under wood paneling · niche accent light · staircase grazing'},
      {room:'Bath & spa',            gear:'Backlit shower niche · vanity scenes · after-hours mode'},
      {room:'Control & exterior',    gear:'Lutron RadioRA 3 · designer keypads in every room · landscape & uplight scenes'},
    ],
    photos:[
      {src:PHOTOS.caseHfGreatRoom, alt:'Great room with hidden cove lighting'},
      {src:PHOTOS.caseHfLedCove, alt:'Architectural cove LEDs'},
      {src:PHOTOS.caseHfLedDetail, alt:'Linear LED detail under wood'},
      {src:PHOTOS.caseHfShower, alt:'Backlit shower niche'},
    ],
  },
  'case-modern': {
    lede:'Five independent AV zones in a single hillside home (entertainment room, main living room, and three outdoor patios), unified under one control layer.',
    about:[
      'A modern hillside home designed around five distinct entertainment zones. The client wanted each area to feel complete on its own, and seamlessly connected when the whole house is in use.',
      'No exposed wiring, no visible hardware. Every zone was calibrated after install and fully documented for future expansion.',
    ],
    rooms:[
      {room:'Entertainment room', gear:'Denon AVR · Martin Logan architectural ceiling speakers · Sony TV · 5.1 surround'},
      {room:'Main living room',   gear:'Sony 85" display · Sonos Arc soundbar · flush-mount over linear fireplace'},
      {room:'Patios × 3',         gear:'Polk Audio outdoor speakers · WiiM amplifier per zone · independent source & volume'},
    ],
    photos:[
      {src:PHOTOS.projMrLiving, alt:'Living room with panoramic view'},
      {src:PHOTOS.projMrTv, alt:'Sony TV over the fireplace'},
      {src:PHOTOS.projMrAvRoom, alt:'AV entertainment room'},
      {src:PHOTOS.projMrPatio, alt:'Patio zone'},
    ],
  },
  'case-bighouse': {
    lede:'16 audio zones, 6 video zones, a full Dolby Atmos theater, and 80+ speakers, all running from a single URC processor and built for long-term client ownership.',
    about:[
      'A full-home integration designed in close collaboration with the client, built around a URC processor managing 16 audio zones and 6 video zones. Planned for long-term ownership: open architecture, fully documented.',
      'The dedicated theater has a 4K Epson laser projector, a 130" Severtson screen, and a 7.2.4 Dolby Atmos array powered by KEF speakers, calibrated to the room.',
    ],
    rooms:[
      {room:'Control backbone', gear:'URC processor · 16 audio zones · 6 video zones · open architecture'},
      {room:'Home theater',     gear:'Epson 4K laser · 130" Severtson screen · KEF 7.2.4 Dolby Atmos'},
      {room:'Whole-home audio', gear:'80+ KEF architectural ceiling speakers across all zones'},
      {room:'Security & automation', gear:'Perimeter cameras · motorized shades · whole-home automation'},
    ],
    photos:[
      {src:PHOTOS.projBmLiving, alt:'Finished living room'},
      {src:PHOTOS.projBmTv, alt:'TV on dark marble'},
      {src:PHOTOS.projBmPatio, alt:'Covered patio with pool'},
      {src:PHOTOS.projBmRack, alt:'URC equipment rack'},
      {src:PHOTOS.projBmKef, alt:'KEF speaker delivery'},
      {src:PHOTOS.projBmGameroom, alt:'Game room with ceiling speakers'},
      {src:PHOTOS.projBmControl, alt:'Control panel'},
    ],
  },
};

function FxGallery({photos}){
  const track = useRef(null);
  const step = (dir) => {
    const el = track.current; if (!el) return;
    const slide = el.querySelector('figure');
    el.scrollBy({left: dir * (slide ? slide.offsetWidth + 24 : el.clientWidth), behavior:'smooth'});
  };
  return (
    <section className="fx-gallery-band" aria-label="Project photos">
      <div className="fx-slides" ref={track}>
        {photos.map(p => (
          <figure key={p.src} className="fx-slide">
            <img src={p.src} alt={p.alt} loading="lazy" decoding="async"/>
          </figure>
        ))}
      </div>
      <div className="fx-slides-nav">
        <button type="button" aria-label="Previous photo" onClick={()=>step(-1)}>←</button>
        <button type="button" aria-label="Next photo" onClick={()=>step(1)}>→</button>
      </div>
    </section>
  );
}

function FxCasePage({id, navigate}){
  const c = LUMA_CASES[id], d = CASE_DETAIL[id];
  return (
    <div className="page">
      <LxHero navigate={navigate} h1={c.title} line={c.place} lede={c.scope} image={c.photo} alt={c.title} label="Start a project"/>

      <article className="fx-case-intro">
        <div className="fx-case-inner">
          <NavLink page="work" navigate={navigate} className="fx-post-back">← All work</NavLink>
          <p className="fx-case-lede">{d.lede}</p>
          <h2>Systems</h2>
          <div className="fx-case-systems">
            {d.rooms.map(r => (
              <div key={r.room}>
                <small>{r.room}</small>
                <ul className="fx-checks">{r.gear.split(' · ').map(g => <li key={g}>{g}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      </article>

      {d.video && (
        <section className="fx-band--plain fx-py-md">
          <div className="fx-wide fx-case-video">
            <LazyVideo poster={d.video.poster} base={d.video.base} label={d.video.label}/>
          </div>
        </section>
      )}

      <FxGallery photos={d.photos}/>

      <section className="fx-case-prose">
        <div className="fx-case-inner">
          <h2>About this project</h2>
          {d.about.map(p => <p key={p.slice(0,24)}>{p}</p>)}
        </div>
      </section>

      <FxCta navigate={navigate}
        title="Want a similar setup?"
        body="We'll scope your home in one visit and have a line-item proposal back within two business days."
        label="Start a project"/>
    </div>
  );
}

/* ─── GEO / JOURNAL / BRAND ─── */
function Crumbs({items, navigate}){
  return (
    <nav className="geo-crumbs" aria-label="Breadcrumb">
      {items.map((it,i)=>(
        <span key={it.page || it.label}>
          {i>0 && <span className="geo-crumbs-sep">/</span>}
          {it.page
            ? <NavLink page={it.page} navigate={navigate}>{it.label}</NavLink>
            : <span>{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}

function GeoHero({h1, lede, image, alt, navigate, primary}){
  return <LxHero h1={h1} lede={lede} image={image} alt={alt || h1} navigate={navigate} page={primary && primary.page} label={primary && primary.label.replace(/ →$/, '')}/>;
}

/* ── Location pages, on the reference's /locations pattern ──────────────
   hub:  inner hero → centred paragraph → a card per place → map → callout
   city: inner hero → copy + a real photo of the place → (a finished project
         in that city, when there is one) → systems → areas we serve → map →
         callout. Place photos are real and geotagged: see
         assets/photos/places/CREDITS.md. Nothing here describes a job that
         is not in LUMA_CASES. */
const PLACE_PHOTO = (id) => lu('/assets/photos/places/' + id + '.jpg');
/* the kind of house each place page describes (generated, graded); the
   place itself stays a real geotagged photo in the hero */
const PLACE_HOME = (id) => lu('/assets/photos/homes/' + id + '.jpg');
const CITY_CASES = { 'siesta-key': 'case-golf' };
/* a region (e.g. east-of-i-75) has no geotagged photo of its own yet: it
   borrows a place photo and shows a real photo of a home we worked on */
const cityPlacePhoto = (id, c) => PLACE_PHOTO((c && c.place) || id);
const cityHomePhoto = (id, c) => (c && c.home_photo) ? lu(c.home_photo) : PLACE_HOME(id);
const cityWhere = (c) => c.region ? 'new homes ' + c.name.charAt(0).toLowerCase() + c.name.slice(1) : c.name;
const cityMapQuery = (c) => c.map_query || (c.name + ', Florida');

function FxInnerHero({h1, line, lede, image, alt, here, navigate, label, page, action}){
  return <LxHero h1={h1} line={line} lede={lede} image={image} alt={alt} here={here} navigate={navigate} label={label} page={page} action={action}/>;
}

function FxCallout({kicker, h2, body, navigate, actions=true, label, onNavigate, here}){
  if (actions) return <LxEnd navigate={navigate} title={h2} body={body} label={label} onNavigate={onNavigate} here={here}/>;
  return (
    <section className="fx-callout">
      <div className="fx-callout-inner">
        {kicker && <p className="fx-callout-kicker">{kicker}</p>}
        <h2 className="fx-d3">{h2}</h2>
        {body && <div className="fx-lede"><p>{body}</p></div>}
      </div>
    </section>
  );
}

function FxMap({query, title}){
  return (
    <section className="fx-map">
      <iframe title={title || ('Map of ' + query)} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
        src={'https://www.google.com/maps?q=' + encodeURIComponent(query) + '&z=11&output=embed'}/>
    </section>
  );
}

/* Service pages: the reference's "Areas we serve" — one centred line of places */
function GeoStrip({serviceId, navigate}){
  const g = geoData();
  const cities = g.cities || {};
  const svc = (g.services && g.services[serviceId]) || {};
  const ids = Object.keys(cities);
  if (!ids.length) return null;
  return (
    <section className="fx-areas">
      <div className="fx-field">
        <h3 className="fx-d3">{(svc.nav || 'This system')} across Sarasota &amp; Manatee</h3>
        <p className="fx-lede">
          {ids.map((id,i)=>(
            <React.Fragment key={id}>
              <NavLink page={servicePageForCity(id, serviceId)} navigate={navigate} className="fx-inline">{cities[id].name}</NavLink>{i < ids.length-1 ? ', ' : '. '}
            </React.Fragment>
          ))}
          <NavLink page="service-areas" navigate={navigate} className="fx-more">All service areas <i aria-hidden="true">→</i></NavLink>
        </p>
      </div>
    </section>
  );
}

function ServiceAreasHub({navigate}){
  const g = geoData();
  const cities = g.cities || {};
  const nap = napInfo();
  return (
    <div className="page">
      <FxInnerHero navigate={navigate} h1="Serving Sarasota & Manatee Counties" image={PLACE_PHOTO('sarasota')} alt="Sarasota bayfront"/>
      <section className="fx-band--plain fx-py-md">
        <div className="fx-field">
          <div className="fx-intro-prose">
            <p>{(g.hub && g.hub.lede) || 'Two counties, one studio in Sarasota.'} Wherever the house is, it gets the same drawings, the same crew and the same aftercare, and you reach us on <a href={nap.telHref} className="fx-inline">{nap.telephoneDisplay}</a>.</p>
          </div>
        </div>
      </section>
      <section className="fx-band--plain" style={{paddingBottom:96}}>
        <div className="fx-wide">
          <h2 className="sr-only">Cities we serve</h2>
          <div className="fx-panels fx-panels--static fx-panels--places">
            {Object.keys(cities).map(id => { const c = cities[id]; return (
              <NavLink key={id} page={cityPageId(id)} navigate={navigate} className="fx-panel-card">
                <span className="fx-panel-img"><img src={cityHomePhoto(id, c)} alt={c.home_alt || ('A typical ' + c.name + ' house')} loading="lazy" decoding="async"/></span>
                <span className="fx-panel-body">
                  <small className="fx-panel-kicker">{c.county}</small>
                  <h3>{c.name}</h3>
                  <i className="fx-panel-rule" aria-hidden="true"/>
                  <p>{c.tagline}</p>
                  <span className="fx-panel-more">Learn more <i aria-hidden="true">→</i></span>
                </span>
              </NavLink>
            );})}
          </div>
        </div>
      </section>
      <FxMap query="Sarasota County and Manatee County, Florida" title="Sarasota and Manatee Counties"/>
      <FxCallout navigate={navigate} kicker="Sarasota studio" h2="Ready for a walkthrough?"
        body="Tell us where the house is and what it should do. We come out, walk it with you, and send a line-item proposal."/>
    </div>
  );
}

/* Packages on an area page (e.g. east-of-i-75): same card look as the camera
   packages, text only until real or labelled photos exist. A package without
   a price shows its note and a quote link instead. */
function AreaPackages({city, navigate}){
  const nap = napInfo();
  return (
    <section className="fx-band fx-py-lg" id="packages">
      <div className="fx-wide">
        <div className="fx-heads" style={{marginBottom:40}}>
          <h2 className="fx-d3">{city.packages_h2 || 'Packages'}</h2>
          {city.packages_lede && <p className="fx-lede">{city.packages_lede}</p>}
        </div>
        {[['inside','Inside the house'],['outside','Outside']].map(([grp,label]) => {
          const list = city.packages.filter(p => p.group === grp);
          if (!list.length) return null;
          return (
            <div key={grp} style={{marginBottom:48}}>
              <h3 className="pk-group">{label}</h3>
              <div className={'pk-grid' + (list.length === 4 ? ' pk-grid--four' : '')}>
                {list.map((p,i) => (
                  <article key={p.id} className={'pk-card' + (grp === 'inside' && i === 0 ? ' is-lead' : '')}>
                    {p.photo && <div className="pk-media">{p.video ? <LazyVideo poster={lu(p.photo)} base={p.video} label={p.photo_alt || p.name}/> : <img src={lu(p.photo)} alt={p.photo_alt || p.name} loading="lazy" decoding="async" width="1200" height="900"/>}</div>}
                    <div className="pk-body">
                      <p className="pk-tag">{p.tag}</p>
                      <h3 className="pk-name">{p.name}</h3>
                      <p className="pk-fit">{p.fit}</p>
                      <ul className="pk-opts"><li><span className="pk-dot" aria-hidden="true"></span><span>{p.price ? <strong>{p.price}</strong> : <strong>Fixed price after a walkthrough</strong>}{p.price_note ? ' · ' + p.price_note : ''}</span></li></ul>
                      <p className="pk-sub">What is included:</p>
                      <ul className="pk-list">{p.items.map(x => <li key={x}>{x}</li>)}</ul>
                      <a className="pk-call" href={nap.telHref}>{nap.telephoneDisplay.replace(/^\+1\s*/, '')}<span className="pk-call-ic"><CxIcon name="call" size={16}/></span></a>
                      {p.link && <NavLink page={p.link[0]} navigate={navigate} className="pk-plan">{p.link[1]} <span aria-hidden="true">→</span></NavLink>}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          );
        })}
        {city.packages.filter(p => p.group === 'security').map(p => (
          <div key={p.id} className="pk-strip">
            {p.photo && <img src={lu(p.photo)} alt={p.photo_alt || p.name} loading="lazy" decoding="async"/>}
            <div className="pk-strip-copy">
              <p className="pk-tag">{p.tag}</p>
              <h3 className="pk-name">{p.name}</h3>
              <p className="pk-fit">{p.fit} <strong>{p.price}</strong>{p.price_note ? ' ' + p.price_note : ''}.</p>
            </div>
            {p.link && <NavLink page={p.link[0]} navigate={navigate} className="pk-plan">{p.link[1]} <span aria-hidden="true">→</span></NavLink>}
          </div>
        ))}
      </div>
    </section>
  );
}

/* A region of new communities (east-of-i-75) on the Designers / Fusion
   audience pattern: hero, centred intro + audience cards, packages, the teal
   "every package includes" panel, communities, two-column FAQ, map, callout. */
function RegionPage({cityId, city, navigate}){
  const g = geoData();
  const services = g.services || {};
  return (
    <div className="page">
      <FxInnerHero navigate={navigate} here h1={city.h1} image={city.hero ? lu(city.hero) : cityPlacePhoto(cityId, city)} alt={city.hero_alt || city.name}/>

      <LxFacts service="general" navigate={navigate} area={city.region ? city.name + ', Sarasota and Manatee Counties' : city.name + ' and the rest of ' + city.county}/>
      <section className="fx-band--plain fx-py-lg">
        <div className="fx-wide">
          <div className="fx-heads" style={{marginBottom:48}}>
            <h2 className="sr-only">Who this is for</h2>
            <p className="fx-lede" style={{maxWidth:820,margin:'0 auto',color:'var(--dark)'}}><LinkedText text={city.lede} navigate={navigate}/></p>
          </div>
          <div className="fx-panels fx-panels--static fx-panels--three">
            {(city.audiences||[]).map(a => (
              <div key={a.title} className="fx-panel-card">
                <span className="fx-panel-img"><img src={lu(a.photo)} alt={a.alt} loading="lazy" decoding="async"/></span>
                <span className="fx-panel-body">
                  <h3>{a.title}</h3>
                  <i className="fx-panel-rule" aria-hidden="true"/>
                  <p>{a.body}</p>
                </span>
              </div>
            ))}
          </div>
          <div className="fx-lede" style={{maxWidth:820,margin:'40px auto 0',textAlign:'center'}}>
            {(city.paragraphs||[]).map((p,i)=><p key={i}><LinkedText text={p} navigate={navigate}/></p>)}
          </div>
        </div>
      </section>

      {city.packages && city.packages.length > 0 && <AreaPackages city={city} navigate={navigate}/>}

      {city.includes && (
        <section className="fx-values">
          <div className="fx-wide">
            <div className="fx-heads" style={{marginBottom:40}}>
              <h2 className="fx-d3" style={{color:'#fff'}}>{city.includes_h2}</h2>
              <p className="fx-lede" style={{color:'rgba(255,255,255,.85)'}}>{city.includes_lede}</p>
            </div>
            <ul className="fx-checks fx-checks--grid fx-checks--four">{city.includes.map(d => <li key={d}>{d}</li>)}</ul>
          </div>
        </section>
      )}

      <section className="fx-areas">
        <div className="fx-field">
          <h2 className="fx-d3">{city.communities_h2 || 'Communities we serve east of I-75'}</h2>
          <p className="fx-lede">{(city.neighborhoods||[]).join(' · ')}.</p>
          <p className="fx-lede" style={{marginTop:16}}>
            {Object.keys(services).filter(sid=>services[sid].listed!==false).map((sid,i,arr)=>(
              <React.Fragment key={sid}>
                <NavLink page={servicePageForCity(cityId, sid)} navigate={navigate} className="fx-inline">{services[sid].name}</NavLink>{i < arr.length-1 ? ' · ' : ''}
              </React.Fragment>
            ))}
          </p>
        </div>
      </section>

      {city.faq && city.faq.length > 0 && (
        <section className="fx-band fx-py-lg">
          <div className="fx-wide">
            <div className="fx-heads" style={{marginBottom:32}}><h2 className="fx-d3">Frequently asked questions</h2></div>
            <div className="fx-faq fx-faq--two">
              {city.faq.map(q => (
                <details key={q.q} className="fx-faq-item">
                  <summary>{q.q}<i aria-hidden="true">+</i></summary>
                  <p><LinkedText text={q.a} navigate={navigate}/></p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      <LxStart service="general"/>
      <FxMap query={cityMapQuery(city)} title={'Map of ' + city.name}/>
      <FxCallout here navigate={navigate} kicker={city.callout_kicker || 'New homes east of I-75'} h2="Ready for a walkthrough?"
        body="Tell us about the house and what you want it to do. We come out, walk it with you, and send a line-item proposal."/>
    </div>
  );
}

function CityHubPage({cityId, navigate}){
  const g = geoData();
  const city = (g.cities && g.cities[cityId]) || null;
  const services = g.services || {};
  if (!city) return <ServiceAreasHub navigate={navigate}/>;
  if (city.region) return <RegionPage cityId={cityId} city={city} navigate={navigate}/>;
  const caseId = CITY_CASES[cityId];
  const kase = caseId && LUMA_CASES[caseId];
  const gallery = cityId === 'siesta-key' ? [PHOTOS.caseGfHero, PHOTOS.caseGfRoom, PHOTOS.caseGfScreen, PHOTOS.caseGfTee] : null;
  return (
    <div className="page">
      <FxInnerHero navigate={navigate} here lede={city.lede} h1={city.h1} image={cityPlacePhoto(cityId, city)} alt={city.name}/>
      <LxFacts service="general" navigate={navigate} area={city.region ? city.name + ', Sarasota and Manatee Counties' : city.name + ' and the rest of ' + city.county}/>
      <section className="fx-py-md">
        <div className="fx-wide">
          <div className="fx-row">
            <div className="fx-row-copy">
              <div className="fx-lede">
                {(city.paragraphs||[]).map((p,i)=><p key={i}><LinkedText text={p} navigate={navigate}/></p>)}
              </div>
            </div>
            <div className="fx-row-media">
              <img src={cityHomePhoto(cityId, city)} alt={city.home_alt || ('A typical ' + city.name + ' house')} loading="lazy" decoding="async"/>
            </div>
          </div>
        </div>
      </section>

      <LxStart service="general" city={city.region ? '' : city.name}/>

      {kase && (
        <section className="fx-band fx-py-lg">
          <div className="fx-wide">
            <div className="fx-heads" style={{marginBottom:40}}>
              <h2 className="fx-d3">Finished in {city.name}: {kase.title}</h2>
              <p className="fx-lede">{kase.lede}</p>
            </div>
            <div className="fx-gallery">
              {gallery.map((src,i)=><img key={i} src={src} alt={kase.title} loading="lazy" decoding="async"/>)}
            </div>
            <p style={{textAlign:'center',marginTop:32}}>
              <NavLink page={caseId} navigate={navigate} className="fx-more">Read the case study <i aria-hidden="true">→</i></NavLink>
            </p>
          </div>
        </section>
      )}

      {city.packages && city.packages.length > 0 && <AreaPackages city={city} navigate={navigate}/>}

      {city.sections && city.sections.length > 0 && (
        <section className="fx-py-md">
          <div className="fx-field">
            {city.sections.map(sec=>(
              <div key={sec.h2} className="fx-lede" style={{marginTop:32}}>
                <h2 className="fx-d3">{sec.h2}</h2>
                {(sec.text||[]).map((p,i)=><p key={i}><LinkedText text={p} navigate={navigate}/></p>)}
                {sec.bullets && <ul className="fx-checks">{sec.bullets.map(b=><li key={b}><LinkedText text={b} navigate={navigate}/></li>)}</ul>}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="fx-areas">
        <div className="fx-field">
          <h2 className="fx-d3">What we install in {cityWhere(city)}</h2>
          <p className="fx-lede">
            {Object.keys(services).filter(sid=>services[sid].listed!==false).map((sid,i,arr)=>(
              <React.Fragment key={sid}>
                <NavLink page={servicePageForCity(cityId, sid)} navigate={navigate} className="fx-inline">{services[sid].name}</NavLink>{i < arr.length-1 ? ', ' : '.'}
              </React.Fragment>
            ))}
          </p>
        </div>
      </section>

      {city.neighborhoods && city.neighborhoods.length > 0 && (
        <section className="fx-areas fx-areas--tight">
          <div className="fx-field">
            <h2 className="fx-d3">Areas we serve</h2>
            <p className="fx-lede">{city.neighborhoods.join(', ')}, and the rest of {city.county}.</p>
          </div>
        </section>
      )}

      {city.faq && city.faq.length > 0 && (
        <section className="fx-py-md">
          <div className="fx-field">
            <h2 className="fx-d3">{city.region ? 'New homes ' + cityWhere(city).slice(10) : city.name}: common questions</h2>
            <div className="fx-faq">
              {city.faq.map((q,i)=>(
                <details key={q.q} className="fx-faq-item" open={i===0}>
                  <summary>{q.q}</summary>
                  <p><LinkedText text={q.a} navigate={navigate}/></p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      <FxMap query={cityMapQuery(city)} title={'Map of ' + city.name}/>
      <FxCallout here navigate={navigate} kicker={'Serving ' + city.name} h2="Ready for a walkthrough?"
        body={'Tell us about the house' + (city.region ? '' : ' in ' + city.name) + '. We come out, walk it with you, and send a line-item proposal.'}/>
    </div>
  );
}

/* Service page inside a region (east-of-i-75/lighting): the area-page blocks,
   not long copy. Intro with the clip and the price, zone cards, the teal
   "includes" panel, two-column FAQ, map, callout. */
function RegionServicePage({cityId, serviceId, city, svc, row, navigate}){
  const nap = napInfo();
  return (
    <div className="page">
      <FxInnerHero navigate={navigate} here lede={row.lede} h1={row.h1} image={row.hero ? lu(row.hero) : lu(city.hero)} alt={row.hero_alt || row.h1}/>

      <LxFacts service={serviceId} navigate={navigate} area={city.region ? city.name + ', Sarasota and Manatee Counties' : city.name + ' and the rest of ' + city.county} price={row.price}/>
      <section className="fx-py-md">
        <div className="fx-wide">
          <div className="fx-row">
            <div className="fx-row-copy">
              <div className="fx-lede">
                {(row.paragraphs||[]).slice(0,1).map((p,i)=><p key={i}><LinkedText text={p} navigate={navigate}/></p>)}
              </div>
              {row.price && (
                <ul className="pk-opts" style={{marginTop:24}}><li><span className="pk-dot" aria-hidden="true"></span><span><strong>{row.price}</strong>{row.price_note ? ' · ' + row.price_note : ''}</span></li></ul>
              )}
              <div className="rs-actions">
                <NavLink page="contact" navigate={navigate} className="btn-solid">Book a walkthrough →</NavLink>
                <a className="pk-call rs-call" href={nap.telHref}>{nap.telephoneDisplay.replace(/^\+1\s*/, '')}<span className="pk-call-ic"><CxIcon name="call" size={16}/></span></a>
              </div>
            </div>
            <div className="fx-row-media" style={{alignSelf:'start'}}>{row.video ? <LazyVideo poster={lu(row.photo)} base={row.video} label={row.photo_alt || row.h1}/> : <img src={lu(row.photo)} alt={row.photo_alt || row.h1} loading="lazy" decoding="async"/>}</div>
          </div>
        </div>
      </section>

      {row.zones && (
        <section className="fx-band fx-py-lg">
          <div className="fx-wide">
            <div className="fx-heads" style={{marginBottom:40}}><h2 className="fx-d3">{row.zones_h2}</h2></div>
            <div className="fx-panels fx-panels--static fx-panels--three">
              {row.zones.map(z => (
                <div key={z.title} className="fx-panel-card">
                  <span className="fx-panel-img"><img src={lu(z.photo)} alt={z.alt} loading="lazy" decoding="async"/></span>
                  <span className="fx-panel-body">
                    <h3>{z.title}</h3>
                    <i className="fx-panel-rule" aria-hidden="true"/>
                    <p>{z.body}</p>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {row.includes && (
        <section className="fx-values">
          <div className="fx-wide">
            <div className="fx-heads" style={{marginBottom:40}}>
              <h2 className="fx-d3" style={{color:'#fff'}}>{row.includes_h2}</h2>
              <p className="fx-lede" style={{color:'rgba(255,255,255,.85)'}}>{row.includes_lede}</p>
            </div>
            <ul className="fx-checks fx-checks--grid fx-checks--four">{row.includes.map(d => <li key={d}>{d}</li>)}</ul>
          </div>
        </section>
      )}

      <LxStart service={serviceId}/>

      {row.faq && row.faq.length > 0 && (
        <section className="fx-band fx-py-lg">
          <div className="fx-wide">
            <div className="fx-heads" style={{marginBottom:32}}><h2 className="fx-d3">Frequently asked questions</h2></div>
            <div className="fx-faq fx-faq--two">
              {row.faq.map(q => (
                <details key={q.q} className="fx-faq-item">
                  <summary>{q.q}<i aria-hidden="true">+</i></summary>
                  <p><LinkedText text={q.a} navigate={navigate}/></p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      <FxCallout here navigate={navigate} kicker={city.name + ' · ' + svc.nav} h2="Ready for a walkthrough?"
        body="Tell us which zone to start with. We come out, walk it with you, and send a line-item proposal."/>
    </div>
  );
}

/* ─── SHARED PAGE PIECES (one system for every page) ───
   Facts strip, photo/plan form, tools, FAQ and end band. Styles: .sx and .lx
   at the end of css/spa.css. Every price here is one the site already
   publishes: DetailedBudgetWizard, CAMERA_PACKAGES, CARE_PLANS. */
const LX = {
  lighting: {price:'$1,400 to $3,200 for a few rooms. $12,000 to $38,000 for a whole house with landscape.', gear:'Lutron RadioRA 3, HomeWorks and Ketra',
    h:'Send your plan or photos, get a lighting price range', p:['A floor plan, a fixture schedule, or photos of the rooms and the switches you have now. Any one of them is enough to start.','We reply with the system we would use, which circuits it controls, and a price range.'],
    add:'Add plans or room photos', ask:'What should be controlled', opts:['A few rooms','Main rooms and outside','The whole house','New construction'], note:'Great room, kitchen and lanai, about 30 lights',
    faq:[
      ['How much does Lutron lighting control cost?','Our budget calculator uses $1,400 to $3,200 for a few rooms, $3,800 to $9,500 for the main areas plus outside, and $12,000 to $38,000 for a whole house with landscape. Your own price depends on the number of circuits, the keypads and the fixtures.'],
      ['Can you add it to a finished house?','Often, yes. RadioRA 3 dimmers and keypads talk by radio, so many houses do not need new control wiring. We look at the switch boxes and the loads before we promise anything.'],
      ['Will my own fixtures work with it?','Most will, but the dimmer has to suit the lamp. We check the fixture schedule first, so the lights you chose dim smoothly.'],
      ['Does it work when the internet is down?','Yes. Keypads, dimmers and scenes run inside the house. The internet is only needed to reach the house from outside or for voice assistants.'],
      ['Who should we call first, you or the electrician?','Call us while the plans are still open. We mark up the drawings so your electrician knows what to run before drywall.'],
    ]},
  shading: {price:'$900 to $1,900 per motorized shade.', gear:'Lutron and Somfy drives',
    h:'Send photos of your windows, get a price range', p:['Stand back far enough to show the whole window, the wall around it and the ceiling. If you know the width, write it down.','We reply with the shade type and fabric we would use, how it would be powered, and a price range. The final price comes after we measure.'],
    add:'Add window photos', ask:'How many windows', opts:['1 to 3','4 to 8','9 to 15','More than 15'], note:'Slider about 12 ft wide, faces west',
    faq:[
      ['How much do motorized shades cost?','We budget $900 to $1,900 per shade. Width, fabric, the drive and how it gets power move the number. Send photos for a range on your own windows.'],
      ['Do they need wiring?','Not always. In a finished house battery shades avoid opening walls. In new construction we wire each pocket, so there is nothing to recharge.'],
      ['Which shade stops west sun?','A low-openness solar screen, 1% to 3%, or an exterior screen on the lanai. The drawing above shows how far the sun reaches at each hour.'],
      ['Can shades run on their own?','Yes. They follow the sun on a schedule, and a keypad or your phone overrides it.'],
      ['Do you serve Bradenton and Lakewood Ranch?','Yes. We work across Sarasota and Manatee Counties, including the islands.'],
    ]},
  theaters: {price:'$11,000 to $26,000 for 4 to 6 seats. $27,000 to $56,000 for 6 to 8 seats.', gear:'Sony and JVC projection, Dolby Atmos sound',
    h:'Send your room, get a theater price range', p:['A photo from the back of the room, a sketch with the width, length and ceiling height, or the floor plan.','We reply with the screen size, the speaker layout and the seating that fit, plus a price range.'],
    add:'Add room photos or a plan', ask:'What kind of room', opts:['Living room','Media room','Dedicated theater','Outdoor or lanai'], note:'14 by 20 ft, 9 ft ceiling, two rows',
    faq:[
      ['How much does a home theater cost?','Our budget calculator uses $11,000 to $26,000 for a room with 4 to 6 seats, $27,000 to $56,000 for 6 to 8 seats, and $58,000 to $130,000 for 8 to 12 seats.'],
      ['What size screen do I need?','Start from the seat, not the wall. Use the drawing above: set the distance and it gives the diagonal for the viewing angle you want.'],
      ['Projector or TV?','In a dark room a projector gives a bigger picture. In a bright living room with sliders, a large TV usually holds up better in daylight.'],
      ['Can a living room be a real theater?','Yes, with limits. In-ceiling surrounds, a hidden screen and shades on the glass go a long way. A dedicated room still wins on sound and darkness.'],
      ['Do you calibrate it?','Yes. Picture and sound are set up in the finished room, with the furniture in place.'],
    ]},
  audio: {price:'$3,500 to $9,500 for 1 to 3 rooms. $9,500 to $26,000 for 4 to 7 rooms.', gear:'Sonos, Sonance, KEF and Bowers & Wilkins',
    h:'Send your plan, get an audio price range', p:['A floor plan with the rooms marked, or photos of the ceilings where speakers would go.','We reply with a speaker plan, the number of zones and a price range.'],
    add:'Add a plan or photos', ask:'How many rooms', opts:['1 to 3 rooms','4 to 7 rooms','8 or more','Lanai and pool only'], note:'Kitchen, great room and lanai',
    faq:[
      ['How much does whole-home audio cost?','Our budget calculator uses $3,500 to $9,500 for 1 to 3 rooms, $9,500 to $26,000 for 4 to 7 rooms, and $21,000 to $58,000 for 8 to 14 rooms.'],
      ['Can you hide the speakers?','Yes. They sit flush in the ceiling and are painted to match, or go behind the finish where the room allows it.'],
      ['Do outdoor speakers survive here?','We use speakers rated for outdoor use and place them away from direct spray. Salt air is still hard on equipment, so we plan for service access.'],
      ['Can we keep our Sonos?','Usually. Sonos can feed in-ceiling and outdoor speakers through its amplifier, and it stays in the app you know.'],
    ]},
  networking: {price:'$2,600 to $5,400 for a typical UniFi setup. $6,500 to $24,000 for a large house with several access points.', gear:'Ubiquiti UniFi, Cat6A cabling',
    h:'Send your floor plan, get a Wi-Fi price range', p:['A floor plan is best. A photo of the router, the panel and the rooms where Wi-Fi drops also works.','We reply with the access points, the cable runs and a price range.'],
    add:'Add a plan or photos', ask:'What is the problem', opts:['Dead spots','New construction wiring','Old rack or wiring','Office or cameras'], note:'3,400 sq ft, two floors, drops out on the lanai',
    faq:[
      ['How much does home Wi-Fi installation cost?','Our budget calculator uses $2,600 to $5,400 for a UniFi setup in a typical house, and $6,500 to $24,000 for a large house with several access points and new cabling.'],
      ['Why not just buy a mesh kit?','Mesh repeats the signal by radio, and block walls and long floor plans weaken it. A cable to each access point keeps the full speed.'],
      ['Can you wire a finished house?','Often, through the attic, closets and existing conduit. We check the routes before quoting.'],
      ['Is there a monthly fee?','No fee from us for the network itself. You still pay your internet provider. Care plans are optional.'],
    ]},
  automation: {price:'$6,500 to $16,500 for one app over the whole house, on top of the systems it controls.', gear:'Lutron RadioRA 3, voice through Josh.ai',
    h:'Tell us what the house should do, get a price range', p:['Send the floor plan, or photos of the keypads, panels and apps you have now.','We reply with what can be kept, what to replace, and a price range.'],
    add:'Add a plan or photos', ask:'Where are you now', opts:['Building new','Remodeling','Fixing an old system','Adding to what works'], note:'Old Control4, lights and shades do not talk to each other',
    faq:[
      ['How much does home automation cost?','Our budget calculator uses $6,500 to $16,500 for one app over the whole house. Lighting, shades, audio and cameras are priced separately.'],
      ['Can you take over a system another company installed?','Often. We look at the equipment and whether you have the passwords and program files, then tell you what can be kept.'],
      ['Do we have to do everything at once?','No. Start with lighting and the network, and add shades, audio or cameras later on the same wiring.'],
      ['What happens if the internet goes down?','Lights, keypads and shades keep working. Phone control from outside and voice assistants wait until it is back.'],
    ]},
  security: {h:'Send your plan or photos, get a camera price range', add:'Add a plan or photos', ask:'How many cameras', opts:['2 to 4','5 to 8','9 to 12','More than 12'], note:'Driveway, front door, pool and side gate', price:'From $2,500 for four cameras and a recorder, installed.', gear:'UniFi Protect, footage stored on site'},
  'permanent-lighting': {price:'Priced from photos of your roofline.', gear:'Color-matched channel, app and keypad control',
    h:'Send a photo of the house, get a price range', p:['One photo from the street and one of each side you want lit. If you know the roofline length, write it down.','We reply with a run plan, the channel color and a price range.'],
    add:'Add photos of the house', ask:'Which sides', opts:['Front only','Front and back','All around','Not sure yet'], note:'One story, about 110 ft across the front'},
  'landscape-lighting': {price:'Build a ballpark price below.', gear:'Solid brass AMP fixtures, 2700K',
    h:'Send photos of the yard, get a lighting plan', p:['One photo of the front and one of the back, in daylight.','We reply with a layout, a fixture list and a price range.'],
    add:'Add photos of the yard', ask:'What to light', opts:['Front of the house','Palms and trees','Pool and lanai','The whole property'], note:'Six palms, a walkway and the pool deck'},
};
LX.general = {price:'Lighting from $1,400, shades from $900 each, four cameras from $2,500 installed.', gear:'Lutron, Sonos, Ubiquiti UniFi',
  h:'Send photos or a plan, get a price range', p:['Photos of the rooms, a floor plan, or a few words about what is not working.','We reply with what we would do first and a price range. Nobody comes to the house until you ask.'],
  add:'Add photos or a plan', ask:'What do you need', opts:['Lighting','Shades','Cameras','Home theater','Audio','Wi-Fi','Whole house','Outdoor lighting'], note:'What you want the house to do',
  faq:[
    ['How much does a smart home cost in Sarasota?','It depends on the systems. From our budget calculator: lighting control starts around $1,400 for a few rooms, motorized shades run $900 to $1,900 each, and four cameras with a recorder start at $2,500 installed. Whole-house projects usually start around $45,000.'],
    ['Where do you work?','Sarasota and Manatee Counties: Sarasota, Bradenton, Lakewood Ranch, Venice, Siesta Key, Longboat Key, Anna Maria Island and Palmetto.'],
    ['Do you work on finished houses or only new ones?','Both. In a new house we mark up the drawings before drywall. In a finished house we choose equipment that needs little or no new wiring.'],
    ['Can we start with one system?','Yes. Many people start with shades, cameras or Wi-Fi. We plan the wiring so the next system can join later.'],
    ['How fast will I hear back?','Send photos or a plan and we reply with a price range in 1 to 2 business days. For anything urgent, call.'],
  ]};
const lxOf = (id) => Object.assign({}, LX.general, LX[id]);
const LX_FORM_NAME = 'project-photos';

function LxFacts({service, area, navigate, price}){
  const c = lxOf(service);
  const rows = [
    ['Typical price', <>{price || c.price}{['security','permanent-lighting','landscape-lighting'].includes(service) ? null : <> <NavLink page="budget-calculator" navigate={navigate} className="inline-link">Budget calculator</NavLink></>}</>],
    ['Where', area || 'Sarasota and Manatee Counties'],
    ['We install', c.gear],
    ['Reply time', 'A price range in 1 to 2 business days from photos or a plan'],
  ];
  return (
    <section className="lx-facts" aria-label="At a glance"><dl className="lx-wrap">
      {rows.map(([k,v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
    </dl></section>
  );
}

/* Photos or a plan plus five fields. Netlify keeps one file per field, so the
   files go up as photo1..photo4; the hidden twin is in generate-seo-pages.py. */
function LxForm({service, city}){
  const nap = napInfo(), c = lxOf(service);
  const [files, setFiles] = useState([]);
  const [status, setStatus] = useState('idle');
  const [warn, setWarn] = useState('');
  async function add(e){
    const picked = [...e.target.files]; e.target.value = '';
    const room = SX_MAX - files.length;
    setWarn(picked.length > room ? `We can take ${SX_MAX} files here. The first ${SX_MAX} are attached.` : '');
    const next = await Promise.all(picked.slice(0, room).map(async f => {
      const img = f.type.startsWith('image/');
      const file = img ? await sxShrink(f) : f;
      return {file, img, url:URL.createObjectURL(file), name:f.name};
    }));
    setFiles(p => [...p, ...next].slice(0, SX_MAX));
  }
  const drop = (i) => setFiles(p => p.filter((x,j) => { if (j === i) URL.revokeObjectURL(x.url); return j !== i; }));
  async function submit(e){
    e.preventDefault();
    if (files.reduce((n,p) => n + p.file.size, 0) > 7.5e6) { setWarn('These files are too large to send together. Remove one, or email it to us.'); return; }
    const data = new FormData(e.currentTarget);
    files.forEach((p,i) => data.set('photo' + (i+1), p.file, p.file.name));
    data.set('source_page', window.location.pathname);
    setWarn(''); setStatus('sending');
    try {
      leadSubject(data);
      const res = await fetch('/', {method:'POST', body:data});
      if (!res.ok) throw new Error('HTTP ' + res.status);
      setStatus('sent'); leadSave({sent: Date.now()});
    } catch(err) { setStatus('error'); }
  }
  if (status === 'sent') return (
    <div className="sx-form sx-done" role="status"><h3>We have your request.</h3>
      <p>We will reply with a price range in 1 to 2 business days. If it cannot wait, call <a href={nap.telHref}>{nap.telephoneDisplay}</a>.</p></div>
  );
  return (
    <form className="sx-form" name={LX_FORM_NAME} method="POST" encType="multipart/form-data" onSubmit={submit}>
      <input type="hidden" name="form-name" value={LX_FORM_NAME}/>
      <input type="hidden" name="service" value={LX[service] ? service : 'general'}/>
      <p hidden><label>Leave this empty <input name="bot-field" tabIndex={-1} autoComplete="off"/></label></p>
      <div className="sx-photos">
        {files.map((p,i) => <div className="sx-photo" key={p.url}>{p.img ? <img src={p.url} alt={'Attached photo ' + (i+1)}/> : <span className="lx-file">{p.name}</span>}<button type="button" onClick={() => drop(i)} aria-label={'Remove file ' + (i+1)}>×</button></div>)}
        {files.length < SX_MAX && <label className="sx-add"><input type="file" accept="image/*,application/pdf" multiple onChange={add}/><b>{files.length ? 'Add another' : c.add}</b><span>{files.length ? `${SX_MAX - files.length} more` : `Up to ${SX_MAX}, or skip this`}</span></label>}
      </div>
      {warn && <p className="sx-warn" role="alert">{warn}</p>}
      <div className="sx-row">
        <label><span>{c.ask}</span><select name="scope" defaultValue={c.opts[0]}>{c.opts.map(o => <option key={o}>{o}</option>)}</select></label>
        <label><span>City</span><input name="city" defaultValue={city || ''} autoComplete="address-level2"/></label>
      </div>
      <label><span>Name</span><input name="name" required autoComplete="name"/></label>
      <div className="sx-row">
        <label><span>Phone</span><input name="phone" type="tel" required autoComplete="tel"/></label>
        <label><span>Email</span><input name="email" type="email" required autoComplete="email"/></label>
      </div>
      <label><span>Anything we should know (optional)</span><textarea name="message" rows={2} placeholder={c.note}/></label>
      <button type="submit" className="sx-btn" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Get my price range'}</button>
      {status === 'error' && <p className="sx-warn" role="alert">That did not go through. Try again, or write to <a href={nap.mailHref}>{nap.email}</a>.</p>}
    </form>
  );
}

function LxStart({service, city}){
  const nap = napInfo(), c = lxOf(service);
  return (
    <section className="sx sx-quote" id="start">
      <div className="sx-wrap sx-split">
        <div>
          <h2>{c.h}</h2>
          {c.p.map(t => <p key={t}>{t}</p>)}
          <p>It is free, and you hear back in 1 to 2 business days.</p>
          <p className="sx-call">Prefer to talk? <a href={nap.telHref}>{nap.telephoneDisplay}</a></p>
        </div>
        <LxForm service={service} city={city}/>
      </div>
    </section>
  );
}

function LxFaq({items, h2, navigate}){
  if (!items || !items.length) return null;
  return (
    <section className="sx lx-faq"><div className="sx-wrap sx-split">
      <h2>{h2 || 'Common questions'}</h2>
      <div>{items.map(q => { const [t,a] = Array.isArray(q) ? q : [q.q, q.a]; return (
        <details key={t} className="fx-faq-item"><summary>{t}</summary><p><LinkedText text={a} navigate={navigate}/></p></details>
      ); })}</div>
    </div></section>
  );
}

function LxEnd({title, body, navigate, here, label, page='contact', onNavigate}){
  const nap = napInfo();
  const plain = String(title || 'Tell us what the house should do').replace(/<\/?em>/g, '');
  return (
    <section className="sx sx-end lx-end"><div className="sx-wrap">
      <div><h2>{plain}</h2>{body && <p>{body}</p>}</div>
      {here ? <a className="sx-btn" href="#start">{label || 'Get a price range'}</a>
            : <NavLink page={page} navigate={navigate} onNavigate={onNavigate} className="sx-btn">{label || 'Book a consultation'}</NavLink>}
      <a className="sx-tel" href={nap.telHref}>{nap.telephoneDisplay}</a>
    </div></section>
  );
}

function LxSun(){
  const [dir, setDir] = useState('W');
  return (
    <section className="sx sx-hero lx-tool"><div className="sx-wrap">
      <div className="sx-top"><h2>See how far the sun reaches into your room</h2><p>Pick the side your glass faces and the hour. The drawing uses the real position of the sun over Sarasota.</p></div>
      <SunTool dir={dir} setDir={setDir}/>
    </div></section>
  );
}

/* The shade system, drawn: a section through the pocket and the window from
   inside, both driven by the same four moments. Fractions are how far each
   fabric is down (0 up, 1 down). */
const SS_MOMENTS = [
  {t:'7:10 am',  n:'East glass opens', solar:0, black:0, drape:0, sky:['#F6D9B0','#CBE8EE'], sun:[150,300],
    d:'Morning-facing shades rise. West glass stays covered to hold the cool until the sun comes around.'},
  {t:'2:30 pm',  n:'Solar shade down', solar:.8, black:0, drape:0, sky:['#A9DCE8','#DDF1F4'], sun:[400,120],
    d:'Screen fabric drops on the west side. Glare and heat go down, and you still see the water through it.'},
  {t:'7:40 pm',  n:'Everything up', solar:0, black:0, drape:0, sky:['#E9875A','#F8CE86'], sun:[320,316],
    d:'Ten minutes before sunset every shade lifts, so the room gets the best light of the day.'},
  {t:'10:45 pm', n:'Blackout and drapery', solar:0, black:1, drape:1, sky:['#0B1F33','#17364A'], sun:null,
    d:'Blackout closes in the bedrooms and drapery across the living areas. One press by the bed does it.'},
];
const SS_PARTS = [
  ['Pocket', 'A recess in the ceiling that hides both rolls. We draw it before drywall, so nothing hangs below the ceiling line.'],
  ['Two rolls, two fabrics', 'Solar screen nearest the glass for the day. Blackout behind it for sleep and privacy.'],
  ['Quiet motor', 'Lutron Sivoia QS or Somfy, inside the tube. It stops all shades on one line.'],
  ['Drapery track', 'Motorized track for the linen or sheers your designer picks.'],
  ['Power', 'Low-voltage cable from a panel in new construction. Battery drives where walls are already closed.'],
  ['Control', 'A keypad on the wall, your phone, or the sun schedule. All three move the same shades.'],
];
function LxShadeSystem(){
  const [k, setK] = useState(1);
  const m = SS_MOMENTS[k], night = !m.sun;
  const T = {fill:'#fff', fontSize:19, fontWeight:500}, move = {transition:'transform .9s ease'};
  const drop = (f) => ({...move, transform:`scaleY(${Math.max(f, .02)})`, transformBox:'fill-box', transformOrigin:'50% 0'});
  const side = (f, right) => ({...move, transform:`scaleX(${f ? 1 : .22})`, transformBox:'fill-box', transformOrigin:right ? '100% 0' : '0 0'});
  return (
    <section className="sx sx-hero lx-tool ss"><div className="sx-wrap">
      <div className="sx-top"><h2>The shade system, from pocket to keypad</h2><p>Pick a time of day. The left drawing cuts through the ceiling and shows the parts. The right one is what you see from the sofa.</p></div>
      <div className="ss-times" role="group" aria-label="Time of day">{SS_MOMENTS.map((x,i) => <button key={x.t} type="button" aria-pressed={i === k} onClick={() => setK(i)}><b>{x.t}</b><span>{x.n}</span></button>)}</div>
      <div className="ss-views">
        <svg viewBox="0 0 480 500" role="img" aria-label="Section through the ceiling pocket: two shade rolls, motor, drapery track and glass">
          <rect width="96" height="500" fill={m.sky[0]} style={{transition:'fill .9s'}}/>
          <path d="M96 60H480V92H374V146H352V92H336V146H112V60Z" fill="#5E8791"/>
          <path d="M112 60V146M336 92V146" stroke="#CFE0E3" strokeWidth="3"/>
          <rect x="96" y="146" width="9" height="304" fill="#CBE8EE" fillOpacity=".75"/>
          <rect x="0" y="450" width="480" height="50" fill="#5E8791"/>
          <rect x="141" y="108" width="6" height="330" fill="#9DB9B8" style={drop(m.solar)}/>
          <rect x="221" y="108" width="7" height="330" fill="#F1F5F4" style={drop(m.black)}/>
          <circle cx="164" cy="108" r="23" fill="#9DB9B8"/><circle cx="164" cy="108" r="11" fill="#F5B81C"/>
          <circle cx="248" cy="108" r="26" fill="#F1F5F4"/><circle cx="248" cy="108" r="11" fill="#F5B81C"/>
          <rect x="353" y="136" width="20" height="8" fill="#F5B81C"/>
          <path d="M356 146q7 38 0 76t0 76 0 76 0 72M364 146q7 38 0 76t0 76 0 76 0 72M372 146q7 38 0 76t0 76 0 76 0 72" fill="none" stroke="#D9C7A6" strokeWidth="3" opacity={m.drape ? 1 : .35} style={{transition:'opacity .9s'}}/>
          <path d="M248 108H310V24H450" fill="none" stroke="#F5B81C" strokeWidth="2.5"/>
          <g {...T}><text x="112" y="44">Pocket</text><text x="384" y="52" fontSize="17" fill="#F5B81C">Power</text>
            <text x="156" y="210">Solar</text><text x="238" y="262">Blackout</text><text x="386" y="200">Drapery</text>
            <text x="156" y="380" fill="#A9C3C8" fontSize="17">Inside</text><text x="12" y="438" fill={night ? '#fff' : '#10262D'} fontSize="17">Outside</text></g>
        </svg>
        <svg viewBox="0 0 720 500" role="img" aria-label={`Window from inside at ${m.t}: ${m.n}`}>
          <defs>
            <linearGradient id="ss-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={m.sky[0]} style={{transition:'stop-color .9s'}}/><stop offset="1" stopColor={m.sky[1]} style={{transition:'stop-color .9s'}}/></linearGradient>
            <pattern id="ss-mesh" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 0H5M0 0V5" stroke="#26474F" strokeWidth="2.6"/></pattern>
            <clipPath id="ss-win"><rect x="60" y="70" width="520" height="380"/></clipPath>
          </defs>
          <rect width="720" height="500" fill={night ? '#1B4753' : '#DCE7E6'} style={{transition:'fill .9s'}}/>
          <rect width="720" height="46" fill={night ? '#24535F' : '#F4F8F7'} style={{transition:'fill .9s'}}/>
          <rect x="60" y="42" width="520" height="8" fill="#10262D"/>
          <g clipPath="url(#ss-win)">
            <rect x="60" y="50" width="520" height="280" fill="url(#ss-sky)"/>
            {m.sun && <circle cx={m.sun[0]} cy={m.sun[1]} r="30" fill="#F5B81C"/>}
            {night && <circle cx="440" cy="130" r="20" fill="#E9F0EF"/>}
            <rect x="60" y="320" width="520" height="70" fill={night ? '#0E3140' : '#3F96A4'}/>
            <path d="M60 390H580V450H60Z" fill={night ? '#26474F' : '#D9C7A6'}/>
            <path d="M150 392q10-90 0-150M150 242q-50-24-74 10M150 242q-30-50-70-42M150 242q14-50 58-48M150 242q50-20 70 18" fill="none" stroke={night ? '#0A2027' : '#2F6B4F'} strokeWidth="9" strokeLinecap="round"/>
          </g>
          <path d="M60 50H580V450H60ZM233 50V450M407 50V450" fill="none" stroke="#10262D" strokeWidth="7"/>
          <rect x="60" y="50" width="520" height="392" fill="url(#ss-mesh)" fillOpacity=".62" style={drop(m.solar)}/>
          <rect x="60" y="50" width="520" height="392" fill="#C9D6D5" style={drop(m.black)}/>
          <rect x="40" y="50" width="280" height="414" fill="#D9C7A6" style={side(m.drape)}/>
          <rect x="320" y="50" width="280" height="414" fill="#CDB990" style={side(m.drape, true)}/>
          <rect y="464" width="720" height="36" fill={night ? '#5B4A36' : '#B99B72'}/>
          <rect x="634" y="210" width="44" height="74" rx="4" fill="#10262D"/>
          {[0,1,2,3].map(i => <rect key={i} x="641" y={218+i*16} width="30" height="11" rx="2" fill={i === k ? '#F5B81C' : '#47646C'}/>)}
          <text x="656" y="312" textAnchor="middle" fontSize="18" fontWeight="500" fill={night ? '#fff' : '#10262D'}>Keypad</text>
        </svg>
      </div>
      <p className="ss-now" aria-live="polite"><b>{m.t}. {m.n}.</b> {m.d}</p>
      <dl className="ss-parts">{SS_PARTS.map(([a,b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
    </div></section>
  );
}

/* Screen size from the seat: width = 2 · distance · tan(angle / 2), 16:9. */
const LX_ANGLES = [[30,'TV and sports'],[36,'A bit of both'],[40,'Movies first']];
function LxScreen(){
  const [d, setD] = useState(12);
  const [ang, setAng] = useState(36);
  const w = 2 * d * Math.tan(ang * Math.PI / 360);
  const diag = Math.round(w * 12 / 0.8716 / 5) * 5, wide = Math.round(w * 12), tall = Math.round(w * 12 * 9 / 16);
  const X = 40, S = 34, Y = 215, r = (n) => Math.round(n * 10) / 10;
  const sx = r(X + d * S), top = r(Y - w * S / 2), bot = r(Y + w * S / 2);
  return (
    <section className="sx sx-hero lx-tool"><div className="sx-wrap">
      <div className="sx-top"><h2>What size screen fits your room?</h2><p>Measure from the screen wall to your eyes in the main seat. The size follows from the distance.</p></div>
      <div className="sx-tool">
        <div className="sx-draw">
          <svg className="sx-svg" viewBox="0 0 800 430" role="img" aria-label={`Room from above: seat ${d} feet from a ${diag} inch screen`}>
            <rect x={X-14} y="14" width="760" height="402" fill="none" stroke="#5E8791" strokeWidth="3"/>
            {[4,8,12,16,20].map(f => <g key={f}><path d={`M${X+f*S} 14V416`} stroke="#fff" strokeOpacity=".09"/><text x={X+f*S} y="405" fill="#A9C3C8" fontSize="15" textAnchor="middle">{f} ft</text></g>)}
            <path d={`M${X} ${top}L${sx} ${Y}L${X} ${bot}Z`} fill="#F5B81C" fillOpacity=".2" stroke="#F5B81C" strokeWidth="1.5"/>
            <rect x={X-6} y={top} width="8" height={r(bot-top)} fill="#fff"/>
            {[-1,0,1].map(k => <rect key={k} x={sx-4} y={Y-27+k*62} width="50" height="54" rx="7" fill={k ? '#2B5966' : '#F5B81C'}/>)}
            <text x={X+14} y={Math.max(38, top-12)} fill="#fff" fontSize="19" fontWeight="600">{diag} inch</text>
          </svg>
        </div>
        <div className="sx-read" aria-live="polite">
          <p className="sx-read-h">At {d} ft, a {diag}-inch screen</p>
          <p>The picture is about {wide} inches wide and {tall} inches tall, and fills {ang} degrees of your view.</p>
        </div>
        <div className="sx-controls lx-controls">
          <label className="sx-hour"><span>Seat to screen: <b>{d} ft</b></span><input type="range" min="7" max="20" step="0.5" value={d} onChange={e => setD(+e.target.value)}/></label>
          <fieldset className="sx-pick"><legend>What you watch most</legend><div>{LX_ANGLES.map(([a,t]) => <button key={a} type="button" aria-pressed={a === ang} onClick={() => setAng(a)}>{t}</button>)}</div></fieldset>
        </div>
      </div>
    </div></section>
  );
}

/* One hero for every inner page: water panel with the search phrase and the
   next step on the left, the photo on the right. */
function LxHero({h1, line, lede, image, alt, here, navigate, label, page='contact', action=true, media}){
  const nap = napInfo();
  return (
    <section className="lx-hero">
      <div className="lx-hero-text">
        <h1>{h1}</h1>
        {line && <p className="lx-hero-line">{line}</p>}
        {lede && <p><LinkedText text={lede} navigate={navigate}/></p>}
        {action && <div className="lx-hero-act">
          {here ? <a className="sx-btn" href="#start">{label || 'Get a price range'}</a> : <NavLink page={page} navigate={navigate} className="sx-btn">{label || 'Book a consultation'}</NavLink>}
          <a className="lx-tel" href={nap.telHref}>{nap.telephoneDisplay}</a>
        </div>}
      </div>
      <div className="lx-hero-photo"><img loading="eager" fetchpriority="high" decoding="async" src={image} alt={alt || ''}/>{media}</div>
    </section>
  );
}

/* ─── SARASOTA SHADES (rows with layout:'sun') ───
   The page is built around one drawing: a section through a room with an 8 ft
   slider, and the sun where it really is over Sarasota at the chosen hour.
   Everything the drawing and the table say comes out of sunAt()/sunReach();
   nothing is typed in by hand. Styles: .sx in css/spa.css. */
const SX_LAT = 27.336, SX_LON = -82.531, SX_GLASS = 8, SX_LANAI = 10, SX_CEIL = 9, SX_ROOM = 22;
const SX_DIRS = ['N','NE','E','SE','S','SW','W','NW'];
const SX_NAMES = {N:'North',NE:'Northeast',E:'East',SE:'Southeast',S:'South',SW:'Southwest',W:'West',NW:'Northwest'};
const SX_SEASONS = [
  {id:'jun', label:'June', day:172, tz:-4},
  {id:'mar', label:'March', day:79, tz:-4},
  {id:'dec', label:'December', day:355, tz:-5},
];
const sxR1 = (n) => Math.round(n * 10) / 10;
function sunAt(season, hour){
  const rad = Math.PI / 180, B = 2 * Math.PI * (season.day - 81) / 364;
  const eot = 9.87 * Math.sin(2*B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const dec = 23.45 * Math.sin(2 * Math.PI * (284 + season.day) / 365) * rad;
  const solar = hour + (4 * (SX_LON - 15 * season.tz) + eot) / 60;
  const H = 15 * (solar - 12) * rad, lat = SX_LAT * rad;
  const alt = Math.asin(Math.sin(lat)*Math.sin(dec) + Math.cos(lat)*Math.cos(dec)*Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H)*Math.sin(lat) - Math.tan(dec)*Math.cos(lat)) + Math.PI;
  return {alt, az};
}
/* How far direct sun gets past the glass, in feet, measured straight in. */
function sunReach(dir, season, hour, lanai){
  const {alt, az} = sunAt(season, hour);
  const face = Math.cos(az - SX_DIRS.indexOf(dir) * Math.PI / 4);
  if (alt < 0.02) return {up:false, hit:false, reach:0, top:0, slope:0};
  if (face < 0.05) return {up:true, hit:false, reach:0, top:0, slope:0, alt};
  const slope = Math.tan(alt) / face;
  const top = Math.max(0, lanai ? Math.min(SX_GLASS, SX_CEIL - SX_LANAI * slope) : SX_GLASS);
  return {up:true, hit:top > 0, blocked:lanai && top <= 0, reach:top / slope, top, slope, alt};
}
function sxTime(h){
  const m = Math.round((h % 1) * 60), H = Math.floor(h);
  return ((H + 11) % 12 + 1) + (m ? ':' + String(m).padStart(2,'0') : '') + (H < 12 ? ' am' : ' pm');
}
function sunHours(dir, season){
  const spans = []; let from = null, last = null;
  for (let h = 5; h <= 21; h += 0.5) {
    const s = sunReach(dir, season, h, false);
    if (s.hit) { if (from === null) from = h; last = h; }
    else if (from !== null) { spans.push([from, last]); from = null; }
  }
  if (from !== null) spans.push([from, last]);
  return spans.filter(([a,b]) => b > a).map(([a,b]) => sxTime(a) + ' to ' + sxTime(b)).join(', ') || 'None';
}

function SunSection({dir, season, hour, lanai, shade}){
  const s = sunReach(dir, season, hour, lanai);
  const F = 26, X0 = 14 * F, Y0 = 18.6 * F, W = 36 * F, HT = 20.2 * F; // px per foot, glass line, floor line
  const px = (ft) => sxR1(X0 + ft * F), py = (ft) => sxR1(Y0 - ft * F);
  const low = s.up ? Math.max(0, 1 - (s.alt || 0) / 0.6) : 0;
  const sky = !s.up ? '#1C4654' : low > 0.6 ? '#F4CF9B' : low > 0.25 ? '#DCE3CF' : '#BFE0E6';
  const reach = Math.min(s.reach, SX_ROOM), cut = s.reach > SX_ROOM ? s.top - SX_ROOM * s.slope : 0;
  const beam = s.hit ? [[0,0],[0,s.top],[reach,cut],[reach,0]].map(([x,y]) => px(x)+','+py(y)).join(' ') : '';
  const ang = Math.atan(s.slope), sunX = -11.5 * Math.cos(ang), sunY = (s.top || 4) / 2 + 11.5 * Math.sin(ang);
  const showSun = s.up && s.slope > 0 && sunY < 17.4;
  // sun rays are parallel: the band outside has the same slope as the beam inside
  const ray = s.hit ? [[0,0],[0,s.top],[-14,s.top + 14*s.slope],[-14,14*s.slope]].map(([x,y]) => px(x)+','+py(y)).join(' ') : '';
  return (
    <svg className="sx-svg" viewBox={`0 0 ${W} ${HT}`} role="img" aria-label={`Section through a room with ${SX_NAMES[dir].toLowerCase()}-facing glass at ${sxTime(hour)} in ${season.label}`}>
      <defs>
        <pattern id="sx-weave" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#5E7478"/><rect x="2" y="2" width="1.6" height="1.6" fill="#E8EFEE"/></pattern>
        <clipPath id="sx-out"><rect x="0" y="0" width={X0} height={HT}/></clipPath>
      </defs>
      <rect width={W} height={HT} fill={sky}/>
      <g clipPath="url(#sx-out)">
        <rect x="0" y={py(2.6)} width={X0} height={2.6*F} fill={s.up ? '#4C98A3' : '#123945'}/>
        <path d={`M0 ${py(1.1)}H${X0}V${py(0)}H0Z`} fill={s.up ? '#D9CDA6' : '#33504F'}/>
        {ray && <polygon points={ray} fill="#FFDF80" opacity="0.6"/>}
        {showSun && <circle cx={px(sunX)} cy={py(sunY)} r="25" fill="#F5B81C"/>}
      </g>
      <rect x="0" y={Y0} width={W} height={HT - Y0} fill="#0B2A33"/>
      {/* the room */}
      <rect x={X0} y={py(SX_CEIL)} width={SX_ROOM*F} height={SX_CEIL*F} fill={s.up ? '#F2F5F4' : '#D8CDB4'}/>
      {beam && shade !== 'blackout' && <polygon points={beam} fill="#F5B81C" opacity={shade === 'screen' ? 0.12 : 0.72}/>}
      {beam && shade !== 'blackout' && <rect x={px(0)} y={Y0-5} width={sxR1(reach*F)} height="5" fill="#E08A00" opacity={shade === 'screen' ? 0.2 : 1}/>}
      {/* sofa in section, floor lamp, TV on the back wall */}
      <g fill="none" stroke="#10262D" strokeWidth="2.5" strokeLinejoin="round">
        <path d={`M${px(6)} ${py(0.35)}V${py(1.5)}H${px(8.4)}L${px(8.9)} ${py(2.9)}H${px(9.7)}V${py(0.35)}Z`}/>
        <path d={`M${px(6.2)} ${py(0.35)}V${py(0)}M${px(9.4)} ${py(0.35)}V${py(0)}`}/>
        <path d={`M${px(11)} ${py(0)}H${px(12)}M${px(11.5)} ${py(0)}V${py(4.6)}M${px(10.9)} ${py(4.6)}H${px(12.1)}L${px(11.8)} ${py(5.6)}H${px(11.2)}Z`}/>
        <path d={`M${px(21.6)} ${py(3)}V${py(6)}`} strokeWidth="7"/>
        <path d={`M${px(19.6)} ${py(0)}V${py(1.6)}H${px(22)}`}/>
      </g>
      {/* roof, floor, back wall */}
      <path d={`M${px(lanai ? -SX_LANAI : -1.6)} ${py(SX_CEIL)}H${px(SX_ROOM)}V${py(SX_CEIL+1.1)}H${px(lanai ? -SX_LANAI : -1.6)}Z`} fill="#10262D"/>
      <rect x={px(SX_ROOM)} y="0" width={HT} height={HT} fill="#0E3A46"/>
      <path d={`M${px(SX_ROOM)} ${py(SX_CEIL+1.1)}V${Y0}`} stroke="#10262D" strokeWidth="8"/>
      {lanai && <path d={`M${px(-SX_LANAI+0.2)} ${py(SX_CEIL)}V${py(0)}`} stroke="#10262D" strokeWidth="5"/>}
      {lanai && <rect x={px(-SX_LANAI)} y={Y0-6} width={SX_LANAI*F} height="6" fill="#10262D"/>}
      <rect x={X0-3} y={py(SX_CEIL)} width="6" height={(SX_CEIL-SX_GLASS)*F} fill="#10262D"/>
      <line x1={X0} x2={X0} y1={py(SX_GLASS)} y2={Y0} stroke="#10262D" strokeWidth="2"/>
      {/* the shade: a roll at the head, and the cloth when it is down */}
      <circle cx={px(0.55)} cy={py(SX_GLASS+0.35)} r="9" fill="#10262D"/>
      {shade !== 'up' && <rect x={px(0.28)} y={py(SX_GLASS+0.2)} width="9" height={sxR1((SX_GLASS+0.1)*F)} fill={shade === 'screen' ? 'url(#sx-weave)' : '#10262D'}/>}
    </svg>
  );
}

function SunTool({dir, setDir}){
  const [seasonId, setSeason] = useState('jun');
  const [hour, setHour] = useState(18);
  const [lanai, setLanai] = useState(false);
  const [shade, setShade] = useState('up');
  const season = SX_SEASONS.find(x => x.id === seasonId);
  const s = sunReach(dir, season, hour, lanai);
  const ft = Math.round(s.reach);
  let head, note;
  if (!s.up) { head = 'The sun is down'; note = 'A solar screen does not hide a lit room after dark. For privacy you need a second shade.'; }
  else if (s.blocked) { head = 'The lanai roof blocks it'; note = 'A 10 ft roof keeps direct sun off the glass at this hour. Move the time later and watch it get underneath.'; }
  else if (!s.hit) { head = 'No direct sun on this glass'; note = `The sun is on another side of the house at ${sxTime(hour)}.`; }
  else if (shade === 'blackout') { head = 'Blocked'; note = 'Blackout cloth stops the beam. Light at the edges depends on side channels.'; }
  else if (shade === 'screen') { head = 'About 3% gets through'; note = 'A 3% screen stops most of the direct sun and still leaves you the view.'; }
  else { head = ft > SX_ROOM ? `Sun reaches more than ${SX_ROOM} ft into the room` : ft < 1 ? 'Sun reaches less than 1 ft into the room' : `Sun reaches ${ft} ft into the room`; note = ft >= 9 ? 'That is past the sofa. Lower the screen and compare.' : ft >= 5 ? 'It is at the front of the sofa and still moving.' : 'High sun stays near the glass. It heats the floor there more than it bothers your eyes.'; }
  const pick = (label, value, set, opts) => (
    <fieldset className="sx-pick"><legend>{label}</legend><div>
      {opts.map(([v,t]) => <button type="button" key={String(v)} aria-pressed={value === v} onClick={() => set(v)}>{t}</button>)}
    </div></fieldset>
  );
  return (
    <div className="sx-tool">
      <div className="sx-draw"><SunSection dir={dir} season={season} hour={hour} lanai={lanai} shade={shade}/></div>
      <div className="sx-read" aria-live="polite"><p className="sx-read-h">{head}</p><p>{note}</p></div>
      <div className="sx-controls">
        <fieldset className="sx-compass"><legend>Glass faces</legend><div>
          {['NW','N','NE','W','','E','SW','S','SE'].map(d => d
            ? <button type="button" key={d} aria-pressed={dir === d} aria-label={SX_NAMES[d]} onClick={() => setDir(d)}>{d}</button>
            : <span key="c" aria-hidden="true"/>)}
        </div></fieldset>
        <div className="sx-side">
          <label className="sx-hour"><span>Time of day <b>{sxTime(hour)}</b></span>
            <input type="range" min="7" max="20.5" step="0.5" value={hour} aria-valuetext={sxTime(hour)} onChange={e => setHour(+e.target.value)}/></label>
          {pick('Month', seasonId, setSeason, SX_SEASONS.map(x => [x.id, x.label]))}
        </div>
        <div className="sx-side">
          {pick('Shade', shade, setShade, [['up','Up'],['screen','Solar screen'],['blackout','Blackout']])}
          {pick('Outside', lanai, setLanai, [[false,'Open'],[true,'10 ft lanai roof']])}
        </div>
      </div>
    </div>
  );
}

/* Phone photos are 3–12 MB; Netlify takes 8 MB per submission. Redraw each one
   at 1600 px. A file the browser cannot decode goes as it is. */
const SX_MAX = 4;
async function sxShrink(file){
  try {
    const bmp = await createImageBitmap(file, {imageOrientation:'from-image'});
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.8));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', {type:'image/jpeg'}) : file;
  } catch(e) { return file; }
}
function ShadePhotoForm({dir, setDir, city}){
  const nap = napInfo();
  const [photos, setPhotos] = useState([]);
  const [status, setStatus] = useState('idle');
  const [warn, setWarn] = useState('');
  async function add(e){
    const picked = [...e.target.files]; e.target.value = '';
    const room = SX_MAX - photos.length;
    setWarn(picked.length > room ? `We can take ${SX_MAX} photos here. The first ${SX_MAX} are attached.` : '');
    const next = await Promise.all(picked.slice(0, room).map(async f => { const file = await sxShrink(f); return {file, url:URL.createObjectURL(file), name:f.name}; }));
    setPhotos(p => [...p, ...next].slice(0, SX_MAX));
  }
  const drop = (i) => setPhotos(p => p.filter((x,j) => { if (j === i) URL.revokeObjectURL(x.url); return j !== i; }));
  async function submit(e){
    e.preventDefault();
    if (!photos.length) { setWarn('Add at least one photo of a window.'); return; }
    if (photos.reduce((n,p) => n + p.file.size, 0) > 7.5e6) { setWarn('These photos are too large to send together. Remove one and try again.'); return; }
    const data = new FormData(e.currentTarget);
    photos.forEach((p,i) => data.set('photo' + (i+1), p.file, p.file.name));
    data.set('source_page', window.location.pathname);
    setWarn(''); setStatus('sending');
    try {
      leadSubject(data);
      const res = await fetch('/', {method:'POST', body:data});
      if (!res.ok) throw new Error('HTTP ' + res.status);
      setStatus('sent'); leadSave({sent: Date.now()});
    } catch(err) { setStatus('error'); }
  }
  if (status === 'sent') return (
    <div className="sx-form sx-done" role="status"><h3>We have your photos.</h3>
      <p>We will reply with a price range in 1 to 2 business days. If it cannot wait, call <a href={nap.telHref}>{nap.telephoneDisplay}</a>.</p></div>
  );
  return (
    <form className="sx-form" name="shade-photo-quote" method="POST" encType="multipart/form-data" onSubmit={submit}>
      <input type="hidden" name="form-name" value="shade-photo-quote"/>
      <p hidden><label>Leave this empty <input name="bot-field" tabIndex={-1} autoComplete="off"/></label></p>
      <div className="sx-photos">
        {photos.map((p,i) => <div className="sx-photo" key={p.url}><img src={p.url} alt={'Window photo ' + (i+1)}/><button type="button" onClick={() => drop(i)} aria-label={'Remove photo ' + (i+1)}>×</button></div>)}
        {photos.length < SX_MAX && <label className="sx-add"><input type="file" accept="image/*" multiple onChange={add}/><b>{photos.length ? 'Add another' : 'Add window photos'}</b><span>{photos.length ? `${SX_MAX - photos.length} more` : `Up to ${SX_MAX}`}</span></label>}
      </div>
      {warn && <p className="sx-warn" role="alert">{warn}</p>}
      <div className="sx-row">
        <label><span>How many windows</span><select name="windows" defaultValue="1 to 3">{['1 to 3','4 to 8','9 to 15','More than 15'].map(o => <option key={o}>{o}</option>)}</select></label>
        <label><span>The worst glass faces</span><select name="facing" value={SX_NAMES[dir]} onChange={e => setDir(SX_DIRS.find(d => SX_NAMES[d] === e.target.value))}>{SX_DIRS.map(d => <option key={d}>{SX_NAMES[d]}</option>)}</select></label>
      </div>
      <div className="sx-row">
        <label><span>Name</span><input name="name" required autoComplete="name"/></label>
        <label><span>Phone</span><input name="phone" type="tel" required autoComplete="tel"/></label>
      </div>
      <div className="sx-row">
        <label><span>Email</span><input name="email" type="email" required autoComplete="email"/></label>
        <label><span>City</span><input name="city" defaultValue={city} autoComplete="address-level2"/></label>
      </div>
      <label><span>Rough sizes or anything else (optional)</span><textarea name="message" rows={2} placeholder="Slider about 12 ft wide, two bedroom windows"/></label>
      <button type="submit" className="sx-btn" disabled={status === 'sending'}>{status === 'sending' ? 'Sending photos…' : 'Send photos for a price range'}</button>
      {status === 'error' && <p className="sx-warn" role="alert">The photos did not go through. Try again, or email them to <a href={nap.mailHref}>{nap.email}</a>.</p>}
    </form>
  );
}

const SX_WEAVES = [
  {o:1,  t:'Strongest glare control. You see shapes outside, not detail. For a TV wall or a desk facing west.'},
  {o:3,  t:'The middle ground for west and southwest glass. You keep the view and lose most of the glare.'},
  {o:5,  t:'More view, more light. For south and east glass, or rooms under a deep lanai.'},
  {o:10, t:'Mostly view. Takes the edge off a bright sky but does little against a low sun.'},
];
const SX_HANG = {
  N:'Often nothing for sun. A light-filtering shade for privacy.',
  NE:'5% screen, with blackout behind it in a bedroom.',
  E:'5% screen, with blackout behind it in a bedroom.',
  SE:'5% screen. 3% if you work facing the glass.',
  S:'3% to 5% screen. A roof overhang does much of the work in summer, less in winter.',
  SW:'3% screen. Consider an exterior screen on a lanai.',
  W:'1% to 3% screen, or an exterior screen on the lanai. The hardest side of the house.',
  NW:'3% screen. In summer the last sun of the day comes from this side.',
};
const SX_FONT = 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..125,400..700&display=swap';

function SunShadesPage({city, row, navigate}){
  const nap = napInfo();
  const [dir, setDir] = useState('W');
  useEffect(() => { // the head already has it on a direct visit; add it after in-site navigation
    if (document.querySelector('link[href*="family=Archivo"]')) return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = SX_FONT; document.head.appendChild(l);
  }, []);
  return (
    <div className="page sx">
      <section className="sx-hero">
        <div className="sx-wrap">
          <div className="sx-top">
            <h1>{row.h1}</h1>
            <div><p><LinkedText text={row.lede} navigate={navigate}/></p><a className="sx-btn" href="#photo-price">Get a price from photos</a></div>
          </div>
          <SunTool dir={dir} setDir={setDir}/>
        </div>
      </section>
      <section className="sx-quote" id="photo-price">
        <div className="sx-wrap sx-split">
          <div>
            <h2>Send photos of your windows, get a price range</h2>
            <p>Stand back far enough to show the whole window, the wall around it and the ceiling. If you know the width, write it down. A guess is fine.</p>
            <p>We reply in 1 to 2 business days with the shade type and fabric we would use, how it would be powered, and a price range. It is free, and nobody comes to the house until you ask.</p>
            <p>The final price comes after we measure.</p>
            <p className="sx-call">Prefer to talk? <a href={nap.telHref}>{nap.telephoneDisplay}</a></p>
          </div>
          <ShadePhotoForm dir={dir} setDir={setDir} city={city.name}/>
        </div>
      </section>
      <section className="sx-sec">
        <div className="sx-wrap">
          <h2>When the sun is on your glass in {city.name}</h2>
          <p className="sx-intro">Clock times for an open window with no roof or trees in front of it. Find the side of the house that bothers you.</p>
          <table className="sx-table">
            <thead><tr><th scope="col">Glass faces</th><th scope="col">Late June</th><th scope="col">Late December</th><th scope="col">What usually works</th></tr></thead>
            <tbody>{SX_DIRS.map(d => (
              <tr key={d} className={d === dir ? 'on' : undefined}><th scope="row">{SX_NAMES[d]}</th><td data-label="Late June">{sunHours(d, SX_SEASONS[0])}</td><td data-label="Late December">{sunHours(d, SX_SEASONS[2])}</td><td data-label="What usually works">{SX_HANG[d]}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </section>
      <section className="sx-sec sx-fabric">
        <div className="sx-wrap">
          <h2>How open should the fabric be?</h2>
          <p className="sx-intro">Solar screen fabric is sold by openness: the share of the cloth that is holes. The four samples below are drawn to that share.</p>
          <div className="sx-weaves">{SX_WEAVES.map(w => { const a = sxR1(20 * Math.sqrt(w.o / 100)); return (
            <figure key={w.o}>
              <svg viewBox="0 0 280 180" aria-hidden="true"><defs><pattern id={'sx-o'+w.o} width="20" height="20" patternUnits="userSpaceOnUse"><path fillRule="evenodd" fill="#34474C" d={`M0 0H20V20H0ZM${sxR1((20-a)/2)} ${sxR1((20-a)/2)}h${a}v${a}h-${a}Z`}/><path d="M0 0H20M0 10H4M16 10H20" stroke="#4A6066" strokeWidth="1"/></pattern></defs>
                <rect width="280" height="110" fill="#CBE8EE"/><rect y="110" width="280" height="70" fill="#3F96A4"/><circle cx="214" cy="48" r="26" fill="#F5B81C"/><rect width="280" height="180" fill={`url(#sx-o${w.o})`}/></svg>
              <figcaption><b>{w.o}%</b> {w.t}</figcaption>
            </figure>); })}</div>
          <p className="sx-note">Dark cloth gives a clearer view out. Light cloth reflects more heat, but very light cloth can glow in direct sun and cause glare of its own. No solar screen gives privacy at night with the lights on, so bedrooms and street-side rooms need a second shade behind it.</p>
        </div>
      </section>
      <section className="sx-sec">
        <div className="sx-wrap sx-notes">{(row.sections||[]).map(sec => (
          <div key={sec.h2}><h2>{sec.h2}</h2><div>{(sec.text||[]).map((p,i) => <p key={i}><LinkedText text={p} navigate={navigate}/></p>)}</div></div>
        ))}</div>
      </section>
      <section className="sx-sec sx-faq">
        <div className="sx-wrap sx-split">
          <h2>Questions about motorized shades</h2>
          <div>{row.faq.map(q => <details key={q.q} className="fx-faq-item"><summary>{q.q}</summary><p><LinkedText text={q.a} navigate={navigate}/></p></details>)}</div>
        </div>
      </section>
      <section className="sx-end"><div className="sx-wrap"><p>Four photos are enough to start.</p><a className="sx-btn" href="#photo-price">Get a price from photos</a><a className="sx-tel" href={nap.telHref}>{nap.telephoneDisplay}</a></div></section>
    </div>
  );
}

function CityServicePage({cityId, serviceId, navigate}){
  const g = geoData();
  const city = (g.cities && g.cities[cityId]) || {};
  const svc = (g.services && g.services[serviceId]) || {};
  const row = (g.cityServices && g.cityServices[cityId+'/'+serviceId]) || null;
  if (!row) return <CityHubPage cityId={cityId} navigate={navigate}/>;
  if (row.layout === 'sun') return <SunShadesPage city={city} row={row} navigate={navigate}/>;
  if (row.cam) return <CameraSectionPage cityId={cityId} serviceId={serviceId} row={row} navigate={navigate}/>;
  if (city.region && row.zones) return <RegionServicePage cityId={cityId} serviceId={serviceId} city={city} svc={svc} row={row} navigate={navigate}/>;
  const photo = lu(row.photo || svc.og || '/assets/photos/lighting-scene.jpg');
  const sections = (row.sections||[]).map(sec=>(
    <div key={sec.h2} className="fx-lede" style={{marginTop:32}}>
      <h2 className="fx-d3">{sec.h2}</h2>
      {(sec.text||[]).map((p,i)=><p key={i}><LinkedText text={p} navigate={navigate}/></p>)}
      {sec.table && (
        <div className="fx-spec-wrap">
          <table className="fx-spec">
            <thead><tr>{sec.table.head.map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>{sec.table.rows.map((r,i)=>(
              <tr key={i}>{r.map((c,j)=>j===0 ? <th key={j} scope="row">{c}</th> : <td key={j} data-label={sec.table.head[j]}><LinkedText text={c} navigate={navigate}/></td>)}</tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {sec.bullets && <ul className="fx-checks">{sec.bullets.map(b=><li key={b}><LinkedText text={b} navigate={navigate}/></li>)}</ul>}
      {(sec.after||[]).map((p,i)=><p key={'a'+i}><LinkedText text={p} navigate={navigate}/></p>)}
    </div>
  ));
  const moreLinks = (
    <p style={{marginTop:24}}>
      <NavLink page={svc.page || serviceId} navigate={navigate} className="fx-more">{svc.nav} overview <i aria-hidden="true">→</i></NavLink>
      <span style={{margin:'0 14px',color:'var(--cream3)'}}>·</span>
      <NavLink page={cityPageId(cityId)} navigate={navigate} className="fx-more">Everything in {city.name} <i aria-hidden="true">→</i></NavLink>
    </p>
  );
  return (
    <div className="page">
      <FxInnerHero navigate={navigate} here lede={row.lede} h1={row.h1} image={row.hero ? lu(row.hero) : (city.hero ? lu(city.hero) : cityPlacePhoto(cityId, city))} alt={row.hero_alt || city.hero_alt || city.name}/>
      <LxFacts service={serviceId} navigate={navigate} area={city.region ? city.name + ', Sarasota and Manatee Counties' : city.name + ' and the rest of ' + city.county}/>
      {serviceId === 'shading' && <LxSun/>}
      {serviceId === 'theaters' && <LxScreen/>}
      <LxStart service={serviceId} city={city.region ? '' : city.name}/>
      <section className="fx-py-md">
        <div className="fx-wide">
          <div className="fx-row">
            <div className="fx-row-copy">
              <div className="fx-lede">
                {(row.paragraphs||[]).map((p,i)=><p key={i}><LinkedText text={p} navigate={navigate}/></p>)}
              </div>
              {row.bullets && <ul className="fx-points fx-points--list">{row.bullets.map(b=><li key={b}>{b}</li>)}</ul>}
              {sections}{moreLinks}
            </div>
            <div className="fx-row-media" style={row.video ? {alignSelf:'start'} : undefined}>{row.video ? <LazyVideo poster={photo} base={row.video} label={row.photo_alt || svc.name}/> : <img src={photo} alt={row.photo_alt || svc.name} loading="lazy" decoding="async"/>}</div>
          </div>
        </div>
      </section>
      {row.faq && row.faq.length > 0 && (
        <section className="fx-py-md">
          <div className="fx-field">
            <h2 className="fx-d3">{row.faq_h2 || (svc.nav + ' in ' + city.name + ': common questions')}</h2>
            <div className="fx-faq">
              {row.faq.map((q,i)=>(
                <details key={q.q} className="fx-faq-item" open={i===0}>
                  <summary>{q.q}</summary>
                  <p><LinkedText text={q.a} navigate={navigate}/></p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}
      <FxMap query={cityMapQuery(city)} title={'Map of ' + city.name}/>
      <FxCallout here navigate={navigate} kicker={city.name + ' · ' + svc.nav} h2="Ready for a walkthrough?"
        body={'Tell us about the house and what the ' + (svc.nav || 'system').toLowerCase() + ' should do. We come out, walk it with you, and send a line-item proposal.'}/>
    </div>
  );
}

/* ── Journal, on the reference's /blog pattern: a plain title block, then a
   three-column grid of cards (photo, category, title, dek, "Read more").
   The article page: category and date line, headline, dek, lead photo,
   prose at 20px. Newest first. ── */
const fmtDate = (iso) => { try { return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', {month:'long', day:'numeric', year:'numeric'}); } catch(e) { return iso; } };

function JournalIndex({navigate}){
  const g = geoData();
  const order = g.articleOrder || [];
  const articles = g.articles || {};
  const hub = g.journalHub || {};
  return (
    <div className="page">
      <section className="fx-blog-head">
        <div className="fx-field">
          <h1 className="fx-d2">{hub.h1 || 'Notes from the studio'}</h1>
          <p className="fx-lede">{hub.lede}</p>
        </div>
      </section>
      <section className="fx-blog-list">
        <div className="fx-field">
          <div className="fx-blog-grid">
            {order.map(id => { const a = articles[id]; if (!a) return null; return (
              <article key={id} className="fx-blog-card">
                <NavLink page={id} navigate={navigate} className="fx-blog-img" tabIndex={-1} aria-hidden="true">
                  <img src={lu(a.og || '/assets/photos/gulf-sunset.jpg')} alt={a.h1} loading="lazy" decoding="async"/>
                </NavLink>
                <div className="fx-blog-body">
                  <div className="fx-blog-meta"><span>{a.category}</span><time dateTime={a.date}>{fmtDate(a.date)}</time></div>
                  <h2><NavLink page={id} navigate={navigate}>{a.h1}</NavLink></h2>
                  <p>{a.dek}</p>
                  <NavLink page={id} navigate={navigate} className="fx-panel-more">Read more <i aria-hidden="true">→</i></NavLink>
                </div>
              </article>
            );})}
          </div>
        </div>
      </section>
      <FxCta navigate={navigate}/>
    </div>
  );
}

function JournalArticle({articleId, navigate}){
  const g = geoData();
  const a = (g.articles && g.articles[articleId]) || null;
  if (!a) return <JournalIndex navigate={navigate}/>;
  const order = (g.articleOrder || []).filter(id => id !== articleId).slice(0, 3);
  return (
    <div className="page">
      <article className="fx-post">
        <div className="fx-post-inner">
          <NavLink page="journal" navigate={navigate} className="fx-more fx-post-back"><i aria-hidden="true" style={{transform:'none'}}>←</i> All notes</NavLink>
          <div className="fx-blog-meta"><span>{a.category}</span><time dateTime={a.date}>{fmtDate(a.date)}</time></div>
          <h1 className="fx-d2">{a.h1}</h1>
          <p className="fx-post-dek">{a.dek}</p>
        </div>
        <div className="fx-post-photo"><img src={lu(a.og || '/assets/photos/gulf-sunset.jpg')} alt={a.h1} loading="eager" decoding="async"/></div>
        <div className="fx-post-inner fx-post-prose">
          {(a.blocks||[]).map((b,i)=>{
            if (b.type==='h2') return <h2 key={i}>{b.text}</h2>;
            if (b.type==='ul') return <ul key={i}>{b.items.map(it=><li key={it}><LinkedText text={it} navigate={navigate}/></li>)}</ul>;
            if (b.type==='faq') return <div key={i} className="fx-faq">{b.items.map((it,j)=>(
              <details key={it.q} className="fx-faq-item" open={j===0}>
                <summary>{it.q}<i aria-hidden="true">+</i></summary>
                <p><LinkedText text={it.a} navigate={navigate}/></p>
              </details>))}</div>;
            return <p key={i}><LinkedText text={b.text} navigate={navigate}/></p>;
          })}
        </div>
      </article>
      {order.length > 0 && (
        <section className="fx-band fx-py-lg">
          <div className="fx-field">
            <div className="fx-heads" style={{marginBottom:40}}><h2 className="fx-d3">More from the journal</h2></div>
            <div className="fx-blog-grid">
              {order.map(id => { const b = (g.articles||{})[id]; if (!b) return null; return (
                <article key={id} className="fx-blog-card">
                  <NavLink page={id} navigate={navigate} className="fx-blog-img" tabIndex={-1} aria-hidden="true"><img src={lu(b.og)} alt={b.h1} loading="lazy" decoding="async"/></NavLink>
                  <div className="fx-blog-body">
                    <div className="fx-blog-meta"><span>{b.category}</span><time dateTime={b.date}>{fmtDate(b.date)}</time></div>
                    <h2><NavLink page={id} navigate={navigate}>{b.h1}</NavLink></h2>
                    <NavLink page={id} navigate={navigate} className="fx-panel-more">Read more <i aria-hidden="true">→</i></NavLink>
                  </div>
                </article>
              );})}
            </div>
          </div>
        </section>
      )}
      <FxCta navigate={navigate}/>
    </div>
  );
}

function BrandPage({navigate}){
  const nap = napInfo();
  const faqs = [
    {q:'Is LUMA Smart Home the same as luma.com?', a:'No. luma.com is an events and invitation platform. We do not run event software. We design lighting, shades, audio, security, and Wi-Fi for Gulf Coast homes.'},
    {q:'Is this Luma AI or Luma Labs?', a:'No. Luma AI (lumalabs.ai) builds generative video and 3D tools. If you wanted Dream Machine, that is a different company.'},
    {q:'Do you make Snap One Luma cameras?', a:'No. Snap One sells a camera line named Luma through security dealers. When this studio specs cameras, we use on-premise UniFi Protect — your footage on your property.'},
  ];
  return (
    <div className="page">
      <GeoHero
        eyebrow="Entity · Sarasota, Florida"
        h1="LUMA Smart Home — the Sarasota studio."
        lede="Residential technology. Not the events app, not the video model, not the camera SKU that shares a word."
        image={PHOTOS.heroAbout}
        alt="Sarasota marina"
        navigate={navigate}
        primary={{page:'contact', label:'Start a project →'}}
        secondary={{page:'journal-not-luma-com', label:'Read the explainer'}}
      />
      <section className="th-section">
        <Crumbs items={[{page:'home', label:'Home'},{label:'LUMA Smart Home Sarasota'}]} navigate={navigate}/>
        <div className="geo-prose">
          <p>LUMA Smart Home (lumasmarthome.com) is a residential technology studio based in Sarasota, Florida. We specify and install Lutron lighting, motorized shades, whole-home audio, UniFi cameras and Wi-Fi, and automation for houses in Sarasota and Manatee Counties. See <NavLink page="service-areas" navigate={navigate} className="inline-link">where we work</NavLink> and <NavLink page="about" navigate={navigate} className="inline-link">about the studio</NavLink>.</p>
          <p>Legal name: Tegra-Media LLC (LUMA Smart Home is its DBA). The public name on this site and on Google should stay LUMA Smart Home — Sarasota, with the trades in the description so a search for lighting or smart home does not land you on an events platform.</p>
        </div>
        <address className="geo-nap">
          <strong>LUMA Smart Home</strong>
          <span>Sarasota, Florida</span>
          <a href={nap.telHref}>{nap.telephoneDisplay}</a>
          <a href={nap.mailHref}>{nap.email}</a>
          <span>{nap.hours}</span>
          <a href={nap.mapsUrl} target="_blank" rel="noopener noreferrer">{nap.mapsLabel}</a>
        </address>
        <h2 className="geo-subhead">If a search sent you to the wrong LUMA</h2>
        <div className="geo-faq">
          {faqs.map(f=>(
            <div key={f.q} className="geo-faq-item">
              <h3>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}
        </div>
        <div className="geo-next">
          <NavLink page="service-areas" navigate={navigate} className="btn-solid">Where we work</NavLink>
          <NavLink page="about" navigate={navigate} className="btn-ghost">About the studio</NavLink>
        </div>
      </section>
    </div>
  );
}

/* ─── APP ─── */
function readPageFromUrl(){
  const seo = window.LUMA_SEO || {routes:{}};
  const aliases = window.LUMA_SEO_ALIASES || {};
  const path = normalizePath(window.location.pathname);
  const routes = seo.routes || {};
  for (const id of Object.keys(routes)) {
    if (normalizePath(routes[id].path) === path) return id;
  }
  const slug = path.replace(/^\//, '');
  if (isKnownPage(slug)) return slug;
  if (aliases[slug] && isKnownPage(aliases[slug])) return aliases[slug];
  try {
    const q = new URLSearchParams(window.location.search||'').get('p');
    if (q && isKnownPage(q)) return q;
    if (q && aliases[q] && isKnownPage(aliases[q])) return aliases[q];
  } catch(e) {}
  const h = (window.location.hash||'').replace(/^#\/?/,'').split(/[?#]/)[0];
  if (h && isKnownPage(h)) return h;
  if (h && aliases[h] && isKnownPage(aliases[h])) return aliases[h];
  if (window.__LUMA_PAGE && isKnownPage(window.__LUMA_PAGE)) return window.__LUMA_PAGE;
  return 'home';
}

/* ─── CAMERA PAGES: packages, inline quote form, mobile call bar ───
   On /security, /service-areas/sarasota/security and the business camera
   pages (rows with `camera` in scripts/seo_content.py). Prices are the
   owner-approved "from" prices, shown plus tax. The form posts to the Netlify
   form "camera-quote", registered by scripts/generate-seo-pages.py. */
const CAMERA_PACKAGES = {
  home4: {name:'Home 4', price:'$2,500', tag:'For a house', note:'Less than a typical 5-year camera contract, and you own it.', kit:'/assets/photos/cameras/cam-kit-home4.jpg', kitAlt:'Home camera kit: four outdoor cameras, a recorder, a PoE switch and a phone showing four camera views', line:'4 cameras + recorder',
    fit:'The drive, the front door, the back yard and a side gate.',
    items:['4 UniFi G6 cameras, turret or bullet','UniFi UNVR recorder with an 8 TB drive','PoE switch: one cable per camera for power and video','Installation and app setup'],
    quote:{property:'Home', cameras:'1–4'}},
  office8: {name:'Office 8', price:'$4,200', tag:'For an office or a shop', kit:'/assets/photos/cameras/cam-kit-office8.jpg', kitAlt:'Business camera kit: eight cameras, a rack recorder, a PoE switch and a tablet showing eight camera views', line:'8 cameras + recorder',
    fit:'Doors, the register or front desk, the back door and the lot.',
    items:['6 UniFi G6 cameras, turret or bullet','2 G6 Dome cameras for the entrance and the register','UNVR Pro recorder with 2 drives','Cameras on their own network segment','Installation and app setup'],
    quote:{property:'Business', cameras:'5–8'}},
  pro12: {name:'Business Pro 12+', price:'$10,900', tag:'For larger sites and gates', kit:'/assets/photos/cameras/cam-kit-pro12.jpg', kitAlt:'Commercial camera kit: vandal-resistant domes, bullet cameras, a plate camera, a panoramic camera, a large recorder and a switch', line:'12+ cameras + recorder',
    fit:'Warehouses, yards, associations and multi-entrance buildings.',
    items:['G6 Pro vandal-resistant cameras','AI LPR plate camera with an overview camera','G6 180 wide-angle camera','UNVR G2 Pro recorder with 4 drives','Installation and app setup'],
    quote:{property:'Business', cameras:'9–16'}},
};
const CAMERA_ORDER = {home:['home4','office8','pro12'], business:['office8','pro12','home4'], pro:['pro12','office8','home4']};
const CAMERA_COMMON = ['No monthly subscription','Footage stays on site, on a recorder you own','NDAA-compliant UniFi hardware','Work carried out with our Florida-licensed low-voltage partner','Final fixed price after the free walk'];
const CAMERA_INCLUDES = [['tool','Professional installation'],['cloudoff','No monthly fees or contract'],['app','Live view and alerts on your phone'],['shield','NDAA-compliant UniFi hardware'],['clipboard','Fixed price after a free walk'],['users','Florida-licensed low-voltage partner']];
const CAMERA_OPTIONS = ['Video doorbell','Extra cameras','Plate camera for gates','Alarm'];
const CAMERA_COUNTS = ['1–4','5–8','9–16','17+','Not sure yet'];

function cameraLeadFor(page){
  if (page === 'security') return 'home';
  const r = ((window.LUMA_SEO && window.LUMA_SEO.routes) || {})[page];
  if (!r || r.kind !== 'city-service') return null;
  const row = (geoData().cityServices || {})[r.city + '/' + r.service];
  return (row && row.camera) || null;
}
// Height of what is pinned to the top: the fixed nav, plus the in-page tab
// bar on the camera section pages.
function camStickyOffset(){
  const nav = document.querySelector('.nav-shell') || document.querySelector('.nav');
  const tabs = document.querySelector('.cx-tabs');
  return (nav ? nav.offsetHeight : 80) + (tabs ? tabs.offsetHeight : 0);
}
function scrollToCameraForm(){
  const el = document.getElementById('camera-plan');
  if (!el) return;
  const head = el.querySelector('h2') || el;
  const top = head.getBoundingClientRect().top + window.scrollY - (camStickyOffset() + 24);
  window.scrollTo({top: Math.max(0, top), behavior:'smooth'});
  setTimeout(() => { const f = el.querySelector('input[name="name"]'); if (f) try { f.focus({preventScroll:true}); } catch(e) {} }, 600);
}

function CameraPackages({lead, h2, links, navigate}){
  const order = CAMERA_ORDER[lead] || CAMERA_ORDER.home;
  const pick = (id) => {
    try { window.dispatchEvent(new CustomEvent('luma:camera-pick', {detail:id})); } catch(e) {}
    scrollToCameraForm();
  };
  return (
    <section className="fx-band fx-py-lg" id="camera-packages">
      <div className="fx-wide">
        <div className="fx-heads" style={{marginBottom:40}}>
          <h2 className="fx-d3">{h2 || 'Camera packages and prices'}</h2>
          <p className="fx-lede">Three starting points with real prices. Each system is fitted to the property on a free walk, and you get a fixed price before any work starts.</p>
        </div>
        <div className="pk-grid">
          {order.map((id,i) => { const p = CAMERA_PACKAGES[id]; return (
            <article key={id} className={'pk-card' + (i === 0 ? ' is-lead' : '')}>
              <div className="pk-media"><img src={lu(p.kit)} alt={p.kitAlt} loading="lazy" decoding="async" width="1200" height="900"/></div>
              <div className="pk-body">
                <p className="pk-tag">{p.tag}</p>
                <h3 className="pk-name">{p.name}</h3>
                <p className="pk-fit">{p.fit}</p>
                <a className="pk-call" href={napInfo().telHref}>{napInfo().telephoneDisplay.replace(/^\+1\s*/, '')}<span className="pk-call-ic"><CxIcon name="call" size={16}/></span></a>
                <p className="pk-sub">Package option:</p>
                <ul className="pk-opts"><li><span className="pk-dot" aria-hidden="true"></span><span><strong>{p.line} – from {p.price}</strong> equipment &amp; installation, + tax. No monthly fee.</span></li></ul>
                {p.note && <p className="pk-note">{p.note}</p>}
                <p className="pk-sub">What is in the kit:</p>
                <ul className="pk-list">{p.items.map(x => <li key={x}>{x}</li>)}</ul>
                <button type="button" className="pk-plan" onClick={() => pick(id)}>Get a free plan <span aria-hidden="true">→</span></button>
              </div>
            </article>
          );})}
        </div>
        <div className="pk-includes">
          <h3>All LUMA camera packages include</h3>
          <ul>{CAMERA_INCLUDES.map(([ic,label]) => <li key={label}><span className="pk-inc-ic"><CxIcon name={ic} size={26}/></span>{label}</li>)}</ul>
          <p className="pk-optline"><strong>Add-ons:</strong> {CAMERA_OPTIONS.join(' · ')}</p>
        </div>
        {links && links.length > 0 && (
          <p className="fx-cam-links">{links.map(([pg,label],i,arr) => (
            <React.Fragment key={pg}><NavLink page={pg} navigate={navigate} className="fx-inline">{label}</NavLink>{i < arr.length-1 ? ' · ' : ''}</React.Fragment>
          ))}</p>
        )}
      </div>
    </section>
  );
}

// Posts a camera-quote form (same fields everywhere, see CAMERA_QUOTE_FIELDS
// in scripts/generate-seo-pages.py). Throws when Netlify does not accept it.
async function postCameraQuote(form, pkg){
  const data = new FormData(form);
  data.set('page', window.location.pathname);
  data.set('package', pkg);
  data.set('offer', '10-labor');
  leadSubject(data);
  const res = await fetch('/', {method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:new URLSearchParams(data).toString()});
  if (!res.ok) throw new Error('HTTP ' + res.status);
  leadSave({sent: Date.now()});
}
function useCameraPick(lead){
  const first = CAMERA_PACKAGES[(CAMERA_ORDER[lead] || CAMERA_ORDER.home)[0]].quote;
  const [property, setProperty] = useState(first.property);
  const [cameras, setCameras] = useState(first.cameras);
  const [pkg, setPkg] = useState('');
  useEffect(() => {
    const on = (e) => { const p = CAMERA_PACKAGES[e.detail]; if (!p) return; setPkg(p.name); setProperty(p.quote.property); setCameras(p.quote.cameras); };
    window.addEventListener('luma:camera-pick', on);
    return () => window.removeEventListener('luma:camera-pick', on);
  }, []);
  return {property, setProperty, cameras, setCameras, pkg, setPkg};
}
function camSelect(name, label, value, set, opts){
  return (
    <label className="fx-input">
      <span>{label}</span>
      <select name={name} value={value} onChange={e => set(e.target.value)}>{opts.map(o => <option key={o} value={o}>{o}</option>)}</select>
    </label>
  );
}

/* The full camera-quote form. On /security it is the "Free camera plan"
   block (id camera-plan); on the camera section pages it is the final
   estimate card (variant "cx", id camera-estimate). */
function CameraQuoteForm({lead, variant, id, h2, lede}){
  const nap = napInfo();
  const tel = nap.telephoneDisplay.replace(/^\+1\s*/, '');
  const {property, setProperty, cameras, setCameras, pkg, setPkg} = useCameraPick(lead);
  const [status, setStatus] = useState('idle');
  async function submit(e){
    e.preventDefault();
    setStatus('sending');
    try { await postCameraQuote(e.currentTarget, pkg); setStatus('sent'); }
    catch(err) { setStatus('error'); }
  }
  const done = (
    <div className="fx-form-done" role="status">
      <h3 className="fx-d3">Thank you, we have your request.</h3>
      <p className="fx-lede">We will call you to set up the free walk. If it cannot wait, call <a href={nap.telHref}>{tel}</a>.</p>
    </div>
  );
  const form = (
    <form className="fx-form fx-cam-form" name="camera-quote" method="POST" onSubmit={submit}>
      <input type="hidden" name="form-name" value="camera-quote"/>
      <input type="hidden" name="page" value=""/>
      <input type="hidden" name="package" value={pkg}/>
      <p hidden><label>Leave this empty <input name="bot-field" tabIndex={-1} autoComplete="off"/></label></p>
      {pkg && <p className="fx-cam-picked">Package: <strong>{pkg}</strong> <button type="button" onClick={() => setPkg('')}>clear</button></p>}
      <div className="fx-cam-row">
        <label className="fx-input"><span>Name<b aria-hidden="true"> *</b></span><input name="name" required autoComplete="name"/></label>
        <label className="fx-input"><span>Phone<b aria-hidden="true"> *</b></span><input name="phone" type="tel" required autoComplete="tel"/></label>
      </div>
      <div className="fx-cam-row">
        <label className="fx-input"><span>Email <small>Optional</small></span><input name="email" type="email" autoComplete="email"/></label>
        <label className="fx-input"><span>City</span><input name="city" autoComplete="address-level2" placeholder="Sarasota"/></label>
      </div>
      <div className="fx-cam-row">
        {camSelect('property_type', 'Home or business', property, setProperty, ['Home','Business'])}
        {camSelect('cameras', 'About how many cameras', cameras, setCameras, CAMERA_COUNTS)}
      </div>
      <label className="fx-input"><span>Message <small>Optional</small></span><textarea name="message" rows={3} placeholder="What should the cameras see? Gates, a dock, the register, the lot…"/></label>
      <button type="submit" className="fx-btn" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Get my free camera plan'}</button>
      {status === 'error' && <p className="fx-form-err" role="alert">That did not go through. Please call <a href={nap.telHref}>{nap.telephoneDisplay}</a> or write to <a href={nap.mailHref}>{nap.email}</a>.</p>}
      <p className="fx-cam-fine">LUMA Smart Home is a DBA of Tegra-Media LLC. {tel} · {nap.email} · Mon–Sat 9am–6pm · {nap.area}.</p>
    </form>
  );
  if (variant === 'cx') return (
    <section className="cx-sec cx-gray" id={id || 'camera-estimate'}>
      <div className="cx-wrap">
        <div className="cx-final">
          <div className="cx-final-copy">
            <span className="cx-final-ic" aria-hidden="true"><CxIcon name="clipboard"/></span>
            <h2 className="cx-h2">{h2}</h2>
            <p>{lede}</p>
            <ul className="cx-final-nap">
              <li><a href={nap.telHref}>Call {tel}</a></li>
              <li><a href={nap.mailHref}>{nap.email}</a></li>
              <li>Mon–Sat 9am–6pm · {nap.area}</li>
            </ul>
          </div>
          <div className="cx-final-form">{status === 'sent' ? done : form}</div>
        </div>
      </div>
    </section>
  );
  return (
    <section className="fx-band--plain fx-py-lg fx-cam-quote" id={id || 'camera-plan'}>
      <div className="fx-field">
        <div className="fx-heads" style={{marginBottom:32}}>
          <h2 className="fx-d3">{h2 || 'Free camera plan in 48 hours'}</h2>
          <p className="fx-lede">{lede || 'A free on-site walk, a camera-by-camera plan and a fixed price. No obligation.'}</p>
        </div>
        {status === 'sent' ? done : form}
      </div>
    </section>
  );
}

function CameraCallBar(){
  const nap = napInfo();
  return (
    <>
      <div className="fx-cambar-space" aria-hidden="true"/>
      <div className="fx-cambar" role="region" aria-label="Call or get a free camera plan">
        <a href={nap.telHref} className="fx-cambar-call">Call {nap.telephoneDisplay.replace(/^\+1\s*/, '')}</a>
        <button type="button" className="fx-cambar-plan" onClick={scrollToCameraForm}>Get a free plan</button>
      </div>
    </>
  );
}

/* ─── CAMERA SECTION (v2) ───
   The owner picked a reference page (SafeTouch, "Security Camera Installation
   in Tampa, FL") and asked for its structure one-to-one: centered hero on a
   light background with a row of tall photos, a sticky in-page tab bar, a
   short two-step form, a colour block with a skyline, an accordion of camera
   types with one photo that switches, a wide photo over icon cards, scenario
   cards with photos, choosing/watch splits, FAQ, a call bar and the final
   form. LUMA copy and photos live in scripts/camera_content.py (row.cam).
   Left out on purpose: client logos, awards, a monitoring centre and
   response-time claims, the integrations wall. */
const CX_ICONS = {
  shield: <><path d="M12 3l7 3v5c0 4.5-3 8.2-7 9.5-4-1.3-7-5-7-9.5V6z"/><path d="M9 12l2 2 4-4"/></>,
  tag: <><path d="M3 12V4h8l9 9-8 8z"/><circle cx="7.5" cy="8" r="1.5"/></>,
  file: <><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/></>,
  phone: <><rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/></>,
  cloudoff: <><path d="M7 18h10a4 4 0 0 0 .6-8A6 6 0 0 0 6.2 9 4.5 4.5 0 0 0 7 18z"/><path d="M3 3l18 18"/></>,
  home: <><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10M10 20v-6h4v6"/></>,
  building: <><rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2M10 21v-3h4v3"/></>,
  users: <><circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14c2.8 0 5 2.2 5 5"/></>,
  map: <><path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/></>,
  clipboard: <><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/></>,
  tool: <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>,
  app: <><rect x="7" y="2.5" width="10" height="19" rx="2"/><rect x="9.5" y="6" width="5" height="4" rx=".5"/><path d="M9.5 13h5M9.5 16h3"/></>,
  call: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>,
  arrow: <path d="M5 12h14M13 6l6 6-6 6"/>,
  chevron: <path d="M7 10l5 5 5-5"/>,
  plus: <path d="M12 6v12M6 12h12"/>,
};
function CxIcon({name, size}){
  return <svg width={size || 28} height={size || 28} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{CX_ICONS[name]}</svg>;
}
function CxHead({h2, lede, navigate}){
  return (
    <div className="cx-head">
      <h2 className="cx-h2">{h2}</h2>
      {lede && <p className="cx-lede"><LinkedText text={lede} navigate={navigate}/></p>}
    </div>
  );
}
function CxImg({photo, eager, className, w, h}){
  return <img className={className} src={lu(photo[0])} alt={photo[1]} loading={eager ? 'eager' : 'lazy'} decoding="async" width={w} height={h}/>;
}

/* Sticky in-page tabs under the nav; the tab of the section in view is marked. */
function CxTabs({tabs}){
  const [active, setActive] = useState('');
  const barRef = useRef(null);
  useEffect(() => {
    const bar = barRef.current;
    const on = () => {
      const nav = document.querySelector('.nav-shell');
      if (bar && nav) bar.style.top = nav.offsetHeight + 'px';
      const line = camStickyOffset() + 32;
      let cur = '';
      tabs.forEach(([id]) => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top <= line) cur = id; });
      setActive(cur);
    };
    on();
    window.addEventListener('scroll', on, {passive:true});
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
  }, []);
  useEffect(() => {
    const bar = barRef.current;
    const a = bar && bar.querySelector('a.is-active');
    if (a && bar.firstChild.scrollWidth > bar.firstChild.clientWidth) {
      try { bar.firstChild.scrollTo({left: a.offsetLeft - 16, behavior:'smooth'}); } catch(e) {}
    }
  }, [active]);
  const go = (e, id) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    window.scrollTo({top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - camStickyOffset() + 1), behavior:'smooth'});
  };
  return (
    <nav className="cx-tabs" aria-label="On this page" ref={barRef}>
      <div className="cx-tabs-in">
        {tabs.map(([id, label]) => (
          <a key={id} href={'#' + id} className={active === id ? 'is-active' : undefined} aria-current={active === id ? 'true' : undefined} onClick={(e) => go(e, id)}>{label}</a>
        ))}
      </div>
    </nav>
  );
}

/* Accordion beside one photo. With per-item photos the photo switches to the
   open item; with `photo` it stays put (the "Why LUMA" block). */
function CxAccordion({id, items, photo}){
  const [open, setOpen] = useState(0);
  const [shown, setShown] = useState(0);
  const toggle = (i) => { if (open === i) setOpen(-1); else { setOpen(i); setShown(i); } };
  return (
    <div className="cx-acc">
      <div className="cx-acc-media">
        {photo ? <CxImg photo={photo} className="is-on"/> :
          items.map((it, i) => <CxImg key={it.key} photo={it.photo} className={i === shown ? 'is-on' : undefined}/>)}
      </div>
      <div className="cx-acc-list">
        {items.map((it, i) => {
          const on = open === i;
          const pid = id + '-' + it.key;
          return (
            <div key={it.key} className={'cx-acc-item' + (on ? ' is-open' : '')}>
              <h3>
                <button type="button" aria-expanded={on} aria-controls={pid} onClick={() => toggle(i)}>
                  <span>{it.title}</span>
                  <i className="cx-round" aria-hidden="true"><CxIcon name="chevron" size={18}/></i>
                </button>
              </h3>
              <div id={pid} className="cx-acc-body" hidden={!on}>{it.body}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* The top form: the reference's one-line "Start customizing" form, as two
   short steps. Same Netlify form and field names as CameraQuoteForm. */
function CxPlanForm({lead, plan}){
  const nap = napInfo();
  const {property, setProperty, cameras, setCameras, pkg, setPkg} = useCameraPick(lead);
  const [step, setStep] = useState(1);
  const [status, setStatus] = useState('idle');
  const formRef = useRef(null);
  const next = () => {
    const f = formRef.current;
    if (!f) return;
    for (const n of ['name', 'phone', 'email']) {
      const el = f.elements[n];
      if (el && !el.checkValidity()) { el.reportValidity(); return; }
    }
    setStep(2);
    setTimeout(() => { const s = f.elements['property_type']; if (s) try { s.focus(); } catch(e) {} }, 30);
  };
  async function submit(e){
    e.preventDefault();
    if (step === 1) { next(); return; }
    setStatus('sending');
    try { await postCameraQuote(e.currentTarget, pkg); setStatus('sent'); }
    catch(err) { setStatus('error'); }
  }
  return (
    <section className="cx-sec cx-white cx-plan" id="camera-plan">
      <div className="cx-wrap">
        <div className="cx-plan-box">
          <div className="cx-plan-head">
            <h2 className="cx-h3">{plan.h2}</h2>
            <p>{plan.lede}</p>
            {status !== 'sent' && <p className="cx-plan-step">Step {step} of 2</p>}
          </div>
          {status === 'sent' ? (
            <div className="cx-plan-done" role="status">
              <p><strong>Thank you, we have your request.</strong> We will call you to set up the free walk. If it cannot wait, call <a href={nap.telHref}>{nap.telephoneDisplay.replace(/^\+1\s*/, '')}</a>.</p>
            </div>
          ) : (
            <form ref={formRef} className="cx-plan-form" name="camera-quote" method="POST" onSubmit={submit} noValidate={step === 2 ? undefined : true}>
              <input type="hidden" name="form-name" value="camera-quote"/>
              <input type="hidden" name="page" value=""/>
              <input type="hidden" name="package" value={pkg}/>
              <p hidden><label>Leave this empty <input name="bot-field" tabIndex={-1} autoComplete="off"/></label></p>
              <div className="cx-plan-fields" hidden={step !== 1}>
                <label className="fx-input"><span>Name<b aria-hidden="true"> *</b></span><input name="name" required autoComplete="name"/></label>
                <label className="fx-input"><span>Phone<b aria-hidden="true"> *</b></span><input name="phone" type="tel" required autoComplete="tel"/></label>
                <label className="fx-input"><span>Email <small>Optional</small></span><input name="email" type="email" autoComplete="email"/></label>
                <button type="button" className="cx-pill cx-pill--dark cx-plan-btn" onClick={next}>Next<span className="cx-pill-ic"><CxIcon name="arrow" size={18}/></span></button>
              </div>
              <div className="cx-plan-fields" hidden={step !== 2}>
                {camSelect('property_type', 'Home or business', property, setProperty, ['Home','Business'])}
                {camSelect('cameras', 'Number of cameras', cameras, setCameras, CAMERA_COUNTS)}
                <label className="fx-input"><span>City</span><input name="city" autoComplete="address-level2" placeholder="Sarasota"/></label>
                <button type="submit" className="cx-pill cx-pill--dark cx-plan-btn" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Send'}<span className="cx-pill-ic"><CxIcon name="arrow" size={18}/></span></button>
              </div>
              <div className="cx-plan-foot">
                {pkg && <p className="fx-cam-picked">Package: <strong>{pkg}</strong> <button type="button" onClick={() => setPkg('')}>clear</button></p>}
                {step === 2 && <button type="button" className="cx-back" onClick={() => setStep(1)}>← Back</button>}
                {status === 'error' && <p className="fx-form-err" role="alert">That did not go through. Please call <a href={nap.telHref}>{nap.telephoneDisplay}</a> or write to <a href={nap.mailHref}>{nap.email}</a>.</p>}
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

/* "How it works": copy on the left, a deck of step cards on the right with
   arrows, like the reference's "Security that never sleeps" slider. */
function CxSteps({s, navigate}){
  const [i, setI] = useState(0);
  const n = s.items.length;
  return (
    <section className="cx-sec cx-gray">
      <div className="cx-wrap cx-steps">
        <div className="cx-steps-copy">
          <p className="cx-eyebrow">{s.eyebrow}</p>
          <h2 className="cx-h2">{s.h2}</h2>
          <p className="cx-lede"><LinkedText text={s.lede} navigate={navigate}/></p>
        </div>
        <div className="cx-steps-deck">
          <ol className="cx-steps-stack">
            {s.items.map(([ic, t, d], k) => (
              <li key={t} className={'cx-step' + (k === i ? ' is-on' : '')} aria-hidden={k === i ? undefined : 'true'}>
                <div className="cx-step-title">
                  <span className="cx-step-ic"><CxIcon name={ic} size={34}/></span>
                  <h3><small>Step {k + 1}</small>{t}</h3>
                </div>
                <p>{d}</p>
              </li>
            ))}
          </ol>
          <div className="cx-steps-nav">
            <button type="button" aria-label="Previous step" onClick={() => setI((i - 1 + n) % n)}><span style={{display:'inline-flex',transform:'scaleX(-1)'}}><CxIcon name="arrow" size={18}/></span></button>
            <span>{i + 1} / {n}</span>
            <button type="button" aria-label="Next step" onClick={() => setI((i + 1) % n)}><CxIcon name="arrow" size={18}/></button>
          </div>
        </div>
      </div>
    </section>
  );
}

function CxSplit({id, h2, text, photo, navigate, children, cta}){
  return (
    <section className="cx-sec cx-white" id={id}>
      <div className="cx-wrap">
        <div className={'cx-split' + (cta ? ' cx-split--cta' : '')}>
          <div className="cx-split-copy">
            <h2 className="cx-h2">{h2}</h2>
            {(text || []).map((p, k) => <p key={k}><LinkedText text={p} navigate={navigate}/></p>)}
            {cta && <button type="button" className="cx-pill cx-pill--dark" onClick={scrollToCameraForm}>Get a free camera plan<span className="cx-pill-ic"><CxIcon name="arrow" size={18}/></span></button>}
          </div>
          <div className="cx-split-media"><CxImg photo={photo}/></div>
        </div>
        {children}
      </div>
    </section>
  );
}

function CameraSectionPage({cityId, serviceId, row, navigate}){
  const c = row.cam;
  const nap = napInfo();
  const tel = nap.telephoneDisplay.replace(/^\+1\s*/, '');
  const types = geoData().cameraTypes || {};
  const camLinks = row.pkg_links ? row.pkg_links : row.camera === 'home'
    ? [['sa-sarasota-business-security','Office and business security camera systems in Sarasota']]
    : [['sa-sarasota-security','Home and house security cameras in Sarasota']].concat(
        cityId + '/' + serviceId === 'sarasota/business-security' ? [] : [['sa-sarasota-business-security','Business security camera systems in Sarasota']]);
  const typeItems = c.types.items.map((it) => {
    const [key, text, best] = Array.isArray(it) ? it : [it];
    const t = types[key] || {};
    const v = t[c.types.variant || 'business'] || [];
    return {key, title: t.name, photo: t.photo, body: (
      <>
        <p>{text || v[0]}</p>
        <p className="cx-best"><strong>Best for:</strong> {best || v[1]}.</p>
      </>
    )};
  });
  const tableOf = (tb) => (
    <div className="fx-spec-wrap cx-table">
      <table className="fx-spec">
        <thead><tr>{tb.head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{tb.rows.map((r, i) => (
          <tr key={i}>{r.map((cell, j) => j === 0 ? <th key={j} scope="row">{cell}</th> : <td key={j} data-label={tb.head[j]}>{cell}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
  return (
    <div className="page cx">
      {/* 1. Hero: centered copy, two pills, a row of three tall photos */}
      <section className={'cx-hero' + (c.hero_bg ? ' cx-hero--bg' : '')}>
        <div className="cx-hero-top">
        {c.hero_bg && <div className="cx-hero-bg" aria-hidden="true"><CxImg photo={c.hero_bg} eager w={2400} h={1029}/></div>}
        <div className="cx-hero-copy">
          <p className="cx-eyebrow">{c.eyebrow}</p>
          <h1 className="cx-h1">{row.h1}</h1>
          <p><LinkedText text={row.lede} navigate={navigate}/></p>
          {(row.paragraphs || []).map((p, i) => <p key={i}><LinkedText text={p} navigate={navigate}/></p>)}
          <div className="cx-hero-btns">
            <a href={nap.telHref} className="cx-pill cx-pill--dark">Call {tel}<span className="cx-pill-ic"><CxIcon name="call" size={18}/></span></a>
            <button type="button" className="cx-pill cx-pill--light" onClick={scrollToCameraForm}>Get a free camera plan<span className="cx-pill-ic"><CxIcon name="arrow" size={18}/></span></button>
          </div>
        </div>
        </div>
        <div className="cx-hero-row">
          {c.hero_photos.map((p, i) => <CxImg key={p[0]} photo={p} eager={i === 0} w={600} h={800}/>)}
        </div>
      </section>

      {/* 1b. Hub only: which detail page to go to */}
      {row.chooser && (
        <section className="cx-sec cx-white cx-sec--chooser" aria-labelledby="cx-chooser-h">
          <div className="cx-wrap">
            <h2 className="cx-h2 cx-center" id="cx-chooser-h">{row.chooser.h2}</h2>
            <div className="cx-choose">
              {row.chooser.cards.map(cd => (
                <NavLink key={cd.page} page={cd.page} navigate={navigate} className="cx-choose-card">
                  <span className="cx-choose-ic" aria-hidden="true"><CxIcon name={cd.icon} size={30}/></span>
                  <span className="cx-choose-copy">
                    <strong>{cd.title}</strong>
                    <span>{cd.text}</span>
                  </span>
                  <span className="cx-choose-go">{cd.cta}<i className="cx-pill-ic"><CxIcon name="arrow" size={18}/></i></span>
                </NavLink>
              ))}
            </div>
            {row.chooser.more && (
              <p className="cx-choose-more"><span>{row.chooser.more_label}</span> {row.chooser.more.map(([pg, label], i, arr) => (
                <React.Fragment key={pg}><NavLink page={pg} navigate={navigate} className="fx-inline">{label}</NavLink>{i < arr.length - 1 ? ' · ' : ''}</React.Fragment>
              ))}</p>
            )}
          </div>
        </section>
      )}

      {/* 2. Sticky in-page tabs */}
      <CxTabs tabs={c.tabs}/>

      {/* 3. Short form */}
      <CxPlanForm lead={row.camera} plan={c.plan}/>

      {/* 4. Process: colour block + Sarasota skyline */}
      {c.process && (
        <section className="cx-sec cx-white cx-sec--tight">
          <div className="cx-wrap">
            <div className="cx-process">
              <div className="cx-process-copy">
                <h2 className="cx-h2">{c.process.h2}</h2>
                {c.process.text.map((p, i) => <p key={i}><LinkedText text={p} navigate={navigate}/></p>)}
              </div>
              <div className="cx-process-media"><CxImg photo={c.process.photo}/></div>
            </div>
          </div>
        </section>
      )}

      {/* 5. Packages band */}
      <CameraPackages lead={row.camera} h2={row.packages_h2} links={camLinks} navigate={navigate}/>

      {/* 6. Camera types: accordion with a photo that switches */}
      <section className="cx-sec cx-white" id="cameras">
        <div className="cx-wrap">
          <CxHead h2={c.types.h2} lede={c.types.lede} navigate={navigate}/>
          <CxAccordion id="cam-type" items={typeItems}/>
        </div>
      </section>

      {/* 6b. Mid-page CTA band: opens the camera pop-up */}
      <CameraCtaBand/>

      {/* 7. Benefits: wide photo + icon cards */}
      {c.benefits && (
        <section className="cx-sec cx-gray" id="benefits">
          <div className="cx-wrap">
            <div className="cx-wide">
              <CxImg photo={c.benefits.photo}/>
              <div className="cx-wide-copy">
                <h2 className="cx-h2">{c.benefits.h2}</h2>
                <p className="cx-lede">{c.benefits.lede}</p>
              </div>
            </div>
            <div className="cx-cards">
              {c.benefits.cards.map(([ic, t, d]) => (
                <article key={t} className="cx-card">
                  <span className="cx-card-ic"><CxIcon name={ic} size={40}/></span>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. Why LUMA: accordion beside one photo */}
      {c.why && (
        <section className="cx-sec cx-white" id="why">
          <div className="cx-wrap">
            <CxHead h2={c.why.h2} lede={c.why.lede} navigate={navigate}/>
            <CxAccordion id="cam-why" photo={c.why.photo} items={c.why.items.map(([t, d], i) => ({key: String(i), title: t, body: <p><LinkedText text={d} navigate={navigate}/></p>}))}/>
          </div>
        </section>
      )}

      {/* 8b. Trusted by: one row of real clients (names and links only) */}
      {c.trusted && (
        <section className="cx-trusted" aria-label={c.trusted.label}>
          <div className="cx-wrap">
            <p className="cx-trusted-label">{c.trusted.label}</p>
            <ul className="cx-trusted-row">
              {c.trusted.clients.map(cl => (
                <li key={cl.name}>
                  <a href={cl.url} target="_blank" rel="noopener" aria-label={cl.name}>
                    {cl.logo ? <img src={cl.logo} alt={cl.name} loading="lazy" decoding="async"/> : <span className="cx-trusted-word">{cl.name}</span>}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 9. How it works */}
      {c.steps && <CxSteps s={c.steps} navigate={navigate}/>}

      {/* 10. Scenarios: banner + cards with photos */}
      {c.scenarios && (
        <section className="cx-sec cx-white" id="where">
          <div className="cx-wrap">
            <div className="cx-banner">
              <CxImg photo={c.scenarios.banner}/>
              <div className="cx-banner-copy">
                <h2 className="cx-h2">{c.scenarios.h2}</h2>
                <p>{c.scenarios.lede}</p>
              </div>
            </div>
            <div className="cx-scen">
              {c.scenarios.cards.map((cd, k) => (
                <article key={cd.title} className={'cx-scen-card ' + (k < 2 ? 'cx-scen-card--v' : 'cx-scen-card--h') + (k % 2 ? ' is-flip' : '')}>
                  <div className="cx-scen-media"><CxImg photo={cd.photo}/></div>
                  <div className="cx-scen-copy">
                    <h3>{cd.title}</h3>
                    <p>{cd.text}</p>
                    {cd.links && cd.links.map(([pg, label]) => (
                      <p key={pg} className="cx-scen-link"><NavLink page={pg} navigate={navigate} className="fx-more">{label} <i aria-hidden="true">→</i></NavLink></p>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Segment pages: one scenario-specific section */}
      {c.focus && (
        <CxSplit id={c.focus.id} h2={c.focus.h2} text={c.focus.text} photo={c.focus.photo} navigate={navigate}>
          {c.focus.table && tableOf(c.focus.table)}
          {(c.focus.after || []).map((p, i) => <p key={i} className="cx-after"><LinkedText text={p} navigate={navigate}/></p>)}
        </CxSplit>
      )}

      {/* 11. Choosing the right camera */}
      {c.choosing && <CxSplit h2={c.choosing.h2} text={c.choosing.text} photo={c.choosing.photo} navigate={navigate}/>}

      {/* 12. Watch from anywhere */}
      {c.watch && <CxSplit h2={c.watch.h2} text={c.watch.text} photo={c.watch.photo} navigate={navigate} cta/>}

      {/* 13. FAQ */}
      {row.faq && row.faq.length > 0 && (
        <section className="cx-sec cx-gray" id="faq">
          <div className="cx-wrap cx-faqwrap">
            <h2 className="cx-h2 cx-center">{row.faq_h2 || 'Frequently Asked Questions'}</h2>
            <div className="cx-faq">
              {row.faq.map((q) => (
                <details key={q.q} className="fx-faq-item"><summary>{q.q}<i aria-hidden="true"><CxIcon name="plus" size={18}/></i></summary><p><LinkedText text={q.a} navigate={navigate}/></p></details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Call bar */}
      <section className="cx-sec cx-gray cx-sec--call">
        <div className="cx-wrap">
          <p className="cx-callbar">Call <a href={nap.telHref}>{tel}</a> {c.call}</p>
        </div>
      </section>

      {/* 14. Final form */}
      <CameraQuoteForm lead={row.camera} variant="cx" id="camera-estimate" h2={c.final.h2} lede={c.final.text}/>
    </div>
  );
}

/* ─── CAMERA POP-UP ───
   On every camera page (the /security hub, the Sarasota camera pages and the
   segment pages) this replaces the site-wide lead card. Opens after 25 s, past
   ~55% of the page, or on desktop exit intent, whichever is first. Quiet for
   7 days after a close (luma_lead_v1), never after a request was sent, never
   while or right after the visitor uses an inline camera form, and on phones
   never before the first scroll. The mid-page band and other buttons open it
   with the luma:camera-popup event. Posts to the camera-quote form with
   package="popup" and offer="10-labor". */
const CAMERA_OFFER_FINE = 'Applies to the labor portion of a new camera installation booked within 30 days of the plan. One per property. Not combinable with other offers.';
function openCameraPopup(){ try { window.dispatchEvent(new CustomEvent('luma:camera-popup')); } catch(e) {} }

function CameraCtaBand(){
  return (
    <section className="cx-sec cx-white cx-sec--tight cx-ctaband-wrap">
      <div className="cx-wrap">
        <div className="cx-ctaband">
          <div>
            <h2 className="cx-h2">Not sure how many cameras you need? Get a free camera plan</h2>
            <p>We count them with you on a free walk of the property. Book your plan online and get 10% off installation labor.</p>
          </div>
          <button type="button" className="cx-pill cx-pill--light" onClick={openCameraPopup}>Get my free plan<span className="cx-pill-ic"><CxIcon name="arrow" size={18}/></span></button>
        </div>
      </div>
    </section>
  );
}

function CameraPopup({lead}){
  const nap = napInfo();
  const tel = nap.telephoneDisplay.replace(/^\+1\s*/, '');
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('idle');
  const [property, setProperty] = useState(lead === 'home' ? 'Home' : 'Business');
  const [cameras, setCameras] = useState('Not sure yet');
  const boxRef = useRef(null);
  const lastFocus = useRef(null);
  const usedInline = useRef(false);

  // manual open (CTA band)
  useEffect(() => {
    const on = () => { lastFocus.current = document.activeElement; setOpen(true); };
    window.addEventListener('luma:camera-popup', on);
    return () => window.removeEventListener('luma:camera-popup', on);
  }, []);

  // automatic open
  useEffect(() => {
    const st = leadState();
    // Own close flag: closing the site-wide card elsewhere must not hide the
    // camera offer. ?offer in the URL always opens it (owner testing).
    const force = /[?&]offer\b/.test(window.location.search);
    if (!force && (st.sent || (st.camClosed && Date.now() - st.camClosed < 7*864e5))) return;
    const mobile = window.matchMedia && window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
    let done = false, scrolled = false, due = false;
    const inlineBusy = () => {
      if (usedInline.current) return true;
      const a = document.activeElement;
      return !!(a && a.closest && a.closest('form[name="camera-quote"]') && !(boxRef.current && boxRef.current.contains(a)));
    };
    const fire = () => {
      if (done || inlineBusy()) return;
      done = true; lastFocus.current = document.activeElement; setOpen(true); cleanup();
    };
    // Owner decision 2026-10-24: the offer opens for every visitor on every
    // camera page about 3 s after load (desktop and phone alike).
    const t = setTimeout(fire, 3000);
    const onScroll = () => {
      if (window.scrollY > 40) scrolled = true;
      const h = document.documentElement;
      if (due || h.scrollTop / Math.max(1, h.scrollHeight - innerHeight) > 0.55) fire();
    };
    const onOut = (e) => { if (!mobile && !e.relatedTarget && e.clientY < 8) fire(); };
    const onInline = (e) => {
      const f = e.target && e.target.closest && e.target.closest('form[name="camera-quote"]');
      if (f && !(boxRef.current && boxRef.current.contains(f))) usedInline.current = true;
    };
    const onPick = () => { usedInline.current = true; };
    window.addEventListener('scroll', onScroll, {passive:true});
    document.addEventListener('mouseout', onOut);
    document.addEventListener('focusin', onInline);
    document.addEventListener('input', onInline);
    window.addEventListener('luma:camera-pick', onPick);
    function cleanup(){
      clearTimeout(t);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('mouseout', onOut);
      document.removeEventListener('focusin', onInline);
      document.removeEventListener('input', onInline);
      window.removeEventListener('luma:camera-pick', onPick);
    }
    return cleanup;
  }, []);

  // while open: Esc, focus trap, no page scroll behind the sheet
  useEffect(() => {
    if (!open) return;
    const box = boxRef.current;
    const focusables = () => box ? Array.from(box.querySelectorAll('a[href],button:not([disabled]),input:not([type="hidden"]):not([tabindex="-1"]),select,textarea')).filter(el => el.offsetParent !== null) : [];
    setTimeout(() => { const f = box && (box.querySelector('input[name="name"]') || focusables()[0]); if (f) try { f.focus(); } catch(e) {} }, 30);
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      const els = focusables();
      if (!els.length) return;
      const first = els[0], last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open]);

  function close(){
    setOpen(false);
    if (status !== 'sent') leadSave({camClosed: Date.now()});
    const f = lastFocus.current;
    if (f && f.focus) setTimeout(() => { try { f.focus({preventScroll:true}); } catch(e) {} }, 0);
  }
  async function submit(e){
    e.preventDefault();
    setStatus('sending');
    try { await postCameraQuote(e.currentTarget, 'popup'); setStatus('sent'); }
    catch(err) { setStatus('error'); }
  }
  if (!open) return null;
  return (
    <div className="cx-pop-veil" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="cx-pop" role="dialog" aria-modal="true" aria-labelledby="cx-pop-h" ref={boxRef}>
        <button type="button" className="cx-pop-x" aria-label="Close" onClick={close}>×</button>
        {status === 'sent' ? (
          <div className="cx-pop-body" role="status">
            <h2 className="cx-pop-h" id="cx-pop-h">Thank you, we have your request.</h2>
            <p className="cx-pop-p">We will call you to set up the free walk. If it cannot wait, call <a href={nap.telHref}>{tel}</a>.</p>
            <button type="button" className="cx-pop-btn" onClick={close}>Close</button>
          </div>
        ) : (
          <form className="cx-pop-body" name="camera-quote" method="POST" onSubmit={submit}>
            <input type="hidden" name="form-name" value="camera-quote"/>
            <input type="hidden" name="page" value=""/>
            <input type="hidden" name="package" value="popup"/>
            <input type="hidden" name="offer" value="10-labor"/>
            <p hidden><label>Leave this empty <input name="bot-field" tabIndex={-1} autoComplete="off"/></label></p>
            <h2 className="cx-pop-h" id="cx-pop-h">Get a free camera plan in 48 hours</h2>
            <p className="cx-pop-p">Free on-site walk, a camera-by-camera plan and a fixed price. No monthly fees.</p>
            <p className="cx-pop-offer">Book your free camera plan online and get 10% off installation labor.</p>
            <div className="cx-pop-row">
              <label className="fx-input"><span>Name<b aria-hidden="true"> *</b></span><input name="name" required autoComplete="name"/></label>
              <label className="fx-input"><span>Phone<b aria-hidden="true"> *</b></span><input name="phone" type="tel" required autoComplete="tel"/></label>
            </div>
            <div className="cx-pop-row">
              {camSelect('property_type', 'Home or business', property, setProperty, ['Home','Business'])}
              {camSelect('cameras', 'Number of cameras', cameras, setCameras, CAMERA_COUNTS)}
            </div>
            <button type="submit" className="cx-pop-btn" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Get my free plan'}</button>
            <p className="cx-pop-fine">{CAMERA_OFFER_FINE}</p>
            {status === 'error' && <p className="fx-form-err" role="alert">That did not go through. Please call <a href={nap.telHref}>{nap.telephoneDisplay}</a> or write to <a href={nap.mailHref}>{nap.email}</a>.</p>}
            <a className="cx-pop-call" href={nap.telHref}>Or call {tel}</a>
          </form>
        )}
      </div>
    </div>
  );
}

/* ─── LEAD CARD ───
   The reference collects leads with a card that opens on its own in the
   corner (theirs is a pre-chat form). LUMA has no live chat, so the card is
   the form itself, in two short steps, offering the free walk-through the
   site already promises. It opens after 20s, at half the page, or on exit
   intent; stays quiet for 7 days once closed and for good once sent; never
   on /contact. Posts to the same Netlify form as the contact page. */
const LEAD_KINDS = ['New build','Renovation','Upgrade my home','Service for my system'];
const LEAD_KEY = 'luma_lead_v1';
function leadState(){ try { return JSON.parse(localStorage.getItem(LEAD_KEY) || '{}'); } catch(e) { return {}; } }
function leadSave(v){ try { localStorage.setItem(LEAD_KEY, JSON.stringify(Object.assign(leadState(), v))); } catch(e) {} }

function FxLeadCard({page, quiet, raised}){
  const nap = napInfo();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [kind, setKind] = useState('');
  const [status, setStatus] = useState('idle');
  const blocked = page === 'contact';
  useEffect(() => {
    if (blocked || quiet) return; // pages with the inline camera form: launcher only, no auto-open
    const st = leadState();
    if (st.sent || (st.closed && Date.now() - st.closed < 7*864e5)) return;
    let done = false;
    const fire = () => { if (!done) { done = true; setOpen(true); cleanup(); } };
    const t = setTimeout(fire, 20000);
    const onScroll = () => { const h = document.documentElement; if (h.scrollTop / Math.max(1, h.scrollHeight - innerHeight) > 0.5) fire(); };
    const onOut = (e) => { if (!e.relatedTarget && e.clientY < 8) fire(); };
    window.addEventListener('scroll', onScroll, {passive:true});
    document.addEventListener('mouseout', onOut);
    function cleanup(){ clearTimeout(t); window.removeEventListener('scroll', onScroll); document.removeEventListener('mouseout', onOut); }
    return cleanup;
  }, [blocked, quiet]);
  useEffect(() => {
    if (!open) return;
    const k = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [open]);
  function close(){ setOpen(false); if (status !== 'sent') leadSave({closed: Date.now()}); }
  async function submit(e){
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    data.set('inquiry', kind === 'Service for my system' ? 'Service request' : 'New project');
    data.set('message', ('[' + kind + '] ' + (data.get('message') || '')).trim());
    data.set('source_page', 'lead card · ' + window.location.pathname);
    setStatus('sending');
    try {
      leadSubject(data);
      const res = await fetch('/', {method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:new URLSearchParams(data).toString()});
      if (!res.ok) throw new Error('HTTP ' + res.status);
      setStatus('sent'); leadSave({sent: Date.now()});
    } catch(err) { setStatus('error'); }
  }
  if (blocked) return null;
  return (
    <>
      {!open && status !== 'sent' && (
        <button type="button" className={'fx-lead-launch' + (raised ? ' fx-lead-launch--raised' : '')} onClick={() => { setOpen(true); setStep(1); }}>
          <span className="fx-lead-dot" aria-hidden="true"/>Talk to LUMA
        </button>
      )}
      {open && (
        <div className="fx-lead" role="dialog" aria-label="Book a free walk-through">
          <button type="button" className="fx-lead-x" aria-label="Close" onClick={close}>×</button>
          {status === 'sent' ? (
            <div className="fx-lead-body">
              <p className="fx-lead-kicker">Thank you</p>
              <h2 className="fx-lead-h">We have your request.</h2>
              <p className="fx-lead-p">We will call you to set up the walk-through. If it cannot wait, call <a href={nap.telHref}>{nap.telephoneDisplay}</a>.</p>
            </div>
          ) : step === 1 ? (
            <div className="fx-lead-body">
              <p className="fx-lead-kicker">Free walk-through</p>
              <h2 className="fx-lead-h">Have a project in mind?</h2>
              <p className="fx-lead-p">Tell us about the house and we will come out, walk it with you, and sketch what it needs. No obligation.</p>
              <div className="fx-lead-kinds">
                {LEAD_KINDS.map(k => (
                  <button key={k} type="button" className={'fx-chip' + (kind === k ? ' on' : '')} onClick={() => { setKind(k); setStep(2); }}>{k}</button>
                ))}
              </div>
              <p className="fx-lead-step">Step 1 of 2</p>
            </div>
          ) : (
            <form className="fx-lead-body" name="contact" method="POST" onSubmit={submit}>
              <input type="hidden" name="form-name" value="contact"/>
              <p hidden><label>Leave this empty <input name="bot-field" tabIndex={-1} autoComplete="off"/></label></p>
              <p className="fx-lead-kicker"><button type="button" className="fx-lead-back" onClick={() => setStep(1)}>←</button> {kind}</p>
              <h2 className="fx-lead-h">Where should we reach you?</h2>
              <div className="fx-lead-row">
                <label className="fx-input"><span>First name</span><input name="first_name" required autoComplete="given-name"/></label>
                <label className="fx-input"><span>Last name</span><input name="last_name" autoComplete="family-name"/></label>
              </div>
              <label className="fx-input"><span>Phone</span><input name="phone" type="tel" required autoComplete="tel"/></label>
              <label className="fx-input"><span>Email</span><input name="email" type="email" required autoComplete="email"/></label>
              <label className="fx-input"><span>ZIP code</span><input name="zip" inputMode="numeric" autoComplete="postal-code"/></label>
              <label className="fx-input"><span>Anything we should know? <small>Optional</small></span><textarea name="message" rows={2}/></label>
              <button type="submit" className="fx-btn" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Book my walk-through'}</button>
              {status === 'error' && <p className="fx-form-err" role="alert">That did not go through. Please call <a href={nap.telHref}>{nap.telephoneDisplay}</a>.</p>}
              <p className="fx-lead-step">Step 2 of 2 · Sarasota &amp; Manatee Counties</p>
            </form>
          )}
        </div>
      )}
    </>
  );
}

function App() {
  const [page, setPage] = useState(readPageFromUrl);

  useEffect(()=>{
    const sync = ()=> setPage(readPageFromUrl());
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return ()=>{
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  useEffect(()=>{ applySeo(page); }, [page]);

  function navigate(p){
    setPage(p);
    try {
      const next = pathFor(p);
      const current = normalizePath(window.location.pathname);
      if (current !== normalizePath(next) || window.location.search || window.location.hash) {
        window.history.pushState({page:p}, '', next);
      }
    } catch(e) {
      window.location.hash = p==='home' ? '' : '/' + p;
    }
    applySeo(p); // after pushState: applySeo only rewrites the canonical for the current address
    window.scrollTo({top:0,behavior:'smooth'});
  }

  const pages = {
    home:      <HomePage navigate={navigate}/>,
    shading:   <ShadingPage navigate={navigate}/>,
    theaters:  <TheatersPage navigate={navigate}/>,
    automation:<AutomationPage navigate={navigate}/>,
    audio:     <AudioPage navigate={navigate}/>,
    security:  <CameraSectionPage row={geoData().cameraHub} navigate={navigate}/>,
    networking:<NetworkingPage navigate={navigate}/>,
    'permanent-lighting':<PermanentLightingPage navigate={navigate}/>,
    'landscape-lighting':<LandscapeLightingPage navigate={navigate}/>,
    lighting:  <LightingPage navigate={navigate}/>,
    designers: <DesignersPage navigate={navigate}/>,
    contact:   <ContactPage navigate={navigate}/>,
    'budget-calculator': <BudgetCalculatorPage navigate={navigate}/>,
    work:      <CasesPage navigate={navigate}/>,
    'case-spacious': <FxCasePage id="case-spacious" navigate={navigate}/>,
    'case-urban':    <FxCasePage id="case-urban" navigate={navigate}/>,
    'case-family':   <FxCasePage id="case-family" navigate={navigate}/>,
    'case-waterfront': <FxCasePage id="case-waterfront" navigate={navigate}/>,
    'case-golf':     <FxCasePage id="case-golf" navigate={navigate}/>,
    'case-permanent': <FxCasePage id="case-permanent" navigate={navigate}/>,
    'case-modern':   <FxCasePage id="case-modern" navigate={navigate}/>,
    'case-bighouse': <FxCasePage id="case-bighouse" navigate={navigate}/>,
    about:     <AboutPage navigate={navigate}/>,
    support:   <ServiceSupportPage navigate={navigate}/>,
  };
  const route = (window.LUMA_SEO && window.LUMA_SEO.routes && window.LUMA_SEO.routes[page]) || {};
  const kind = route.kind;
  let view = pages[page];
  if (!view) {
    if (kind === 'areas-hub') view = <ServiceAreasHub navigate={navigate}/>;
    else if (kind === 'city') view = <CityHubPage cityId={route.city} navigate={navigate}/>;
    else if (kind === 'city-service') view = <CityServicePage cityId={route.city} serviceId={route.service} navigate={navigate}/>;
    else if (kind === 'journal-hub') view = <JournalIndex navigate={navigate}/>;
    else if (kind === 'article') view = <JournalArticle articleId={page} navigate={navigate}/>;
    else if (kind === 'brand') view = <BrandPage navigate={navigate}/>;
    else view = <HomePage navigate={navigate}/>;
  }
  const serviceIds = ['lighting','shading','theaters','audio','security','networking','automation'];
  const cam = cameraLeadFor(page);
  // the photo form is the offer on these pages: launcher only, no pop-up over it
  const sun = kind === 'city-service' && ((geoData().cityServices || {})[route.city + '/' + route.service] || {}).layout === 'sun';
  return (
    <div>
      <Nav navigate={navigate}/>
      {view}
      {serviceIds.includes(page) && <GeoStrip serviceId={page} navigate={navigate}/>}
      {page !== 'home' && <RelatedLinks page={page} navigate={navigate}/>}
      <Footer navigate={navigate}/>
      {cam && <CameraCallBar/>}
      {cam ? <CameraPopup key={page} lead={cam}/> : <FxLeadCard key={page === 'contact' ? 'c' : 'x'} page={page} quiet={sun || page === 'home' || !!LX[page] || kind === 'city' || kind === 'city-service'}/>}
    </div>
  );
}

/* The build (scripts/prerender.mjs) renders every page into #root, so the
   browser hydrates that markup instead of painting from scratch. In Node the
   prerender picks App up from globalThis and nothing is mounted. */
globalThis.__LUMA_APP = App;
if (typeof document !== 'undefined' && document.getElementById('root')) {
  const rootEl = document.getElementById('root');
  if (rootEl.firstElementChild) ReactDOM.hydrateRoot(rootEl, <App/>);
  else ReactDOM.createRoot(rootEl).render(<App/>);
}
