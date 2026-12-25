/* Sample data for the Goa Live Alerts prototype.
   Everything here is invented for demonstration. Replace it with real feeds in a production build.
   Coordinates are [latitude, longitude]. */

// Each alert category is owned by one department. Citizen reports are routed by category.
const CATS = {
  traffic: { name: 'Traffic & roads',     dept: 'Traffic Police' },
  beach:   { name: 'Beach safety',        dept: 'Lifeguard Service' },
  weather: { name: 'Weather & tides',     dept: 'Disaster Management' },
  utility: { name: 'Power & water',       dept: 'Electricity & Water Supply' },
  ferry:   { name: 'Ferries & transport', dept: 'River Navigation & Transport' },
  event:   { name: 'Events & crowds',     dept: 'District Administration' },
  safety:  { name: 'Public safety',       dept: 'Fire & Emergency Services' }
};

const SEV = { crit: 'Critical', warn: 'Warning', info: 'Info' };

const AREAS = [
  { id: 'all',    name: 'All of Goa',               c: [15.36, 73.98], z: 10 },
  { id: 'panaji', name: 'Panaji & Tiswadi',         c: [15.49, 73.85], z: 13 },
  { id: 'bardez', name: 'Calangute, Baga & Anjuna', c: [15.556, 73.76], z: 13 },
  { id: 'mapusa', name: 'Mapusa & Porvorim',        c: [15.57, 73.81], z: 13 },
  { id: 'pernem', name: 'Pernem & north beaches',   c: [15.69, 73.77], z: 12 },
  { id: 'margao', name: 'Margao & Salcete',         c: [15.26, 73.95], z: 12 },
  { id: 'vasco',  name: 'Vasco & Mormugao',         c: [15.39, 73.83], z: 13 },
  { id: 'ponda',  name: 'Ponda',                    c: [15.40, 74.00], z: 13 },
  { id: 'east',   name: 'Bicholim & Sattari',       c: [15.56, 74.05], z: 12 },
  { id: 'south',  name: 'Canacona & the south',     c: [15.03, 74.03], z: 12 }
];

// "mins" = how many minutes ago the alert was issued when the demo starts.
const SEED_ALERTS = [
  { cat: 'beach', sev: 'crit', title: 'Red flag at Baga: strong rip currents', place: 'Baga beach', area: 'bardez', at: [15.556, 73.751], mins: 6,
    body: 'Lifeguards have closed the swim zone north of the Baga creek mouth after two rescues this afternoon.', advice: 'Stay out of the water. Swim only between red-and-yellow flags.', until: 'Until further notice' },
  { cat: 'traffic', sev: 'crit', title: 'Accident on NH 66 at Verna, two lanes blocked', place: 'Verna, NH 66 southbound', area: 'margao', at: [15.352, 73.935], mins: 14,
    body: 'A truck and a car have collided near the industrial estate junction. Recovery vehicles are on site.', advice: 'Southbound traffic should use the old Cortalim to Margao road via Nuvem.', until: 'About 1 hour' },
  { cat: 'traffic', sev: 'warn', title: 'Slow traffic on Calangute to Baga road', place: 'Calangute circle to Baga', area: 'bardez', at: [15.544, 73.762], mins: 9,
    body: 'Holiday traffic is moving at walking pace. Roadside parking is full.', advice: 'Park at the Calangute market ground and walk.', until: 'Until 11 pm' },
  { cat: 'event', sev: 'warn', title: 'Saturday night market: parking full', place: 'Arpora', area: 'bardez', at: [15.566, 73.765], mins: 22,
    body: 'Both parking fields are full. The entry road is one-way from the Baga side.', advice: 'Arrive by taxi or two-wheeler.', until: 'Until midnight' },
  { cat: 'traffic', sev: 'info', title: 'One lane closed on Atal Setu for maintenance', place: 'Atal Setu, Panaji', area: 'panaji', at: [15.503, 73.842], mins: 48,
    body: 'The left lane towards Porvorim is closed for joint repair.', advice: 'Allow 10 extra minutes.', until: 'Until 5 pm' },
  { cat: 'ferry', sev: 'warn', title: 'Ribandar to Chorao ferry running one boat', place: 'Ribandar ferry point', area: 'panaji', at: [15.502, 73.878], mins: 31,
    body: 'One of the two ferries is out for repair. Cars wait about 40 minutes.', advice: 'Foot passengers and two-wheelers board first.', until: 'Until evening' },
  { cat: 'weather', sev: 'warn', title: 'High tide this evening at Miramar', place: 'Miramar beach', area: 'panaji', at: [15.478, 73.807], mins: 40,
    body: 'A higher than usual tide is expected around 7 pm. Water may reach the upper beach.', advice: 'Move parked two-wheelers and shack furniture above the tide line.', until: 'Until 9 pm' },
  { cat: 'event', sev: 'info', title: 'Pilgrim crowds at Old Goa churches', place: 'Old Goa', area: 'panaji', at: [15.502, 73.911], mins: 65,
    body: 'Christmas-week visitors are heavier than usual. Park-and-ride buses are running.', advice: 'Private cars are stopped at the outer barricade.', until: 'All day' },
  { cat: 'utility', sev: 'info', title: 'Planned power cut in Mapusa market area', place: 'Mapusa', area: 'mapusa', at: [15.592, 73.810], mins: 120,
    body: 'Feeder maintenance covers the market, Angod and Ansabhat.', advice: 'Supply returns by 2 pm.', until: '10 am to 2 pm' },
  { cat: 'beach', sev: 'warn', title: 'Jellyfish seen near the shore at Morjim', place: 'Morjim beach', area: 'pernem', at: [15.630, 73.735], mins: 27,
    body: 'Several jellyfish have washed in on the morning tide.', advice: 'Avoid wading barefoot. First aid is at the lifeguard tower.', until: 'Today' },
  { cat: 'utility', sev: 'warn', title: 'Low water pressure in Fatorda and Borda', place: 'Fatorda, Margao', area: 'margao', at: [15.288, 73.966], mins: 52,
    body: 'A main pipeline is under repair near the stadium.', advice: 'Tankers are available on request from the ward office.', until: 'Until tomorrow morning' },
  { cat: 'safety', sev: 'warn', title: 'Fallen tree on the Cuncolim bypass', place: 'Cuncolim', area: 'margao', at: [15.178, 73.993], mins: 18,
    body: 'A tree is blocking one lane. A crew is cutting it clear.', advice: 'Traffic is alternating one lane at a time.', until: 'About 45 minutes' },
  { cat: 'traffic', sev: 'warn', title: 'Port truck queue on the Vasco approach road', place: 'Vasco da Gama', area: 'vasco', at: [15.398, 73.815], mins: 35,
    body: 'Cargo trucks are queued from the port gate back to the Baina flyover.', advice: 'Airport traffic should stay on the four-lane road via Chicalim.', until: 'Until 6 pm' },
  { cat: 'event', sev: 'info', title: 'Temple procession in Ponda market this evening', place: 'Ponda', area: 'ponda', at: [15.403, 74.008], mins: 85,
    body: 'The main market road closes to vehicles for the procession.', advice: 'Through traffic is diverted along the bypass from 5 pm.', until: '5 pm to 9 pm' },
  { cat: 'safety', sev: 'warn', title: 'Gaur herd near the road at Valpoi', place: 'Valpoi to Thane road', area: 'east', at: [15.545, 74.150], mins: 44,
    body: 'A herd of gaur is grazing beside the road close to the sanctuary boundary.', advice: 'Drive slowly and do not stop for photos.', until: 'Tonight' },
  { cat: 'event', sev: 'warn', title: 'Palolem beach road closed to cars after 6 pm', place: 'Palolem', area: 'south', at: [15.010, 74.023], mins: 58,
    body: 'Evening crowds have filled the beach road. Cars are stopped at the Canacona junction.', advice: 'Use the shuttle from the Chaudi parking ground.', until: '6 pm to midnight' }
];

// Alerts that "arrive" while the demo is open, to show live updates.
const INCOMING_ALERTS = [
  { cat: 'traffic', sev: 'warn', title: 'Bus breakdown on the Mandovi bridge', place: 'Mandovi bridge, Panaji side', area: 'panaji', at: [15.500, 73.838],
    body: 'A bus has broken down in the right lane.', advice: 'Use the Atal Setu if heading to Porvorim.', until: 'About 30 minutes' },
  { cat: 'utility', sev: 'warn', title: 'Unplanned power failure in Benaulim', place: 'Benaulim', area: 'margao', at: [15.252, 73.925],
    body: 'A transformer fault has cut supply to the beach-side wards.', advice: 'A crew is on site. Supply is expected back within 2 hours.', until: 'About 2 hours' },
  { cat: 'event', sev: 'warn', title: 'Crowd building at Arambol sunset point', place: 'Arambol', area: 'pernem', at: [15.687, 73.703],
    body: 'The beach approach lane is blocked by parked two-wheelers.', advice: 'Park at the panchayat ground and walk in.', until: 'Until 9 pm' }
];

/* Citizen reports. Status values:
   submitted -> verifying -> confirmed -> (approval) -> published -> resolved
   or rejected / duplicate.
   "mine" marks reports sent by the demo resident; "trusted" marks a trusted reporter. */
const SEED_REPORTS = [
  { cat: 'safety', title: 'Fallen tree blocking one lane near Siolim bridge', place: 'Siolim', area: 'mapusa', at: [15.622, 73.772], mins: 55, status: 'submitted', trusted: true },
  { cat: 'traffic', title: 'Deep pothole causing two-wheeler skids', place: 'Patto bridge, Panaji', area: 'panaji', at: [15.497, 73.836], mins: 12, status: 'submitted' },
  { cat: 'traffic', title: 'Stray cattle sitting on the highway', place: 'NH 66, Porvorim', area: 'mapusa', at: [15.531, 73.823], mins: 8, status: 'submitted' },
  { cat: 'traffic', title: 'Cows on the road, vehicles swerving', place: 'Porvorim highway near the mall', area: 'mapusa', at: [15.534, 73.825], mins: 5, status: 'submitted' },
  { cat: 'utility', title: 'Street lights out along the beach road', place: 'Colva beach road', area: 'margao', at: [15.279, 73.918], mins: 70, status: 'verifying', mine: true },
  { cat: 'safety', title: 'Diesel spill on the downhill curve', place: 'Farmagudi, Ponda', area: 'ponda', at: [15.413, 73.990], mins: 25, status: 'confirmed' },
  { cat: 'traffic', title: 'Zuari bridge has collapsed', place: 'Zuari bridge, Cortalim', area: 'vasco', at: [15.408, 73.905], mins: 95, status: 'rejected',
    note: 'Checked by Traffic Police: the bridge is open and traffic is normal.' }
];

// Official answers to rumours, shown to the public.
const FACT_CHECKS = [
  { claim: 'Forwarded message: "Zuari bridge has collapsed"', verdict: 'False', by: 'Traffic Police', note: 'The bridge is open and traffic is normal.' },
  { claim: '"All beaches are closed on 31 December"', verdict: 'False', by: 'District Administration', note: 'Beaches are open. Swimming after dark is not allowed.' },
  { claim: '"Power cut in Mapusa market today from 10 am to 2 pm"', verdict: 'True', by: 'Electricity & Water Supply', note: 'Planned feeder maintenance. See the alert on the map.' }
];

// Ready wording for routine alerts, used in the desk console.
const TEMPLATES = {
  traffic: ['Road closed for repair work', 'Use the signed diversion.'],
  beach:   ['Red flag: swimming not allowed', 'Stay out of the water until the flag changes.'],
  weather: ['Heavy rain warning', 'Avoid low-lying roads and river banks.'],
  utility: ['Planned power cut', 'Supply returns after maintenance.'],
  ferry:   ['Ferry service suspended', 'Use the nearest bridge route.'],
  event:   ['Road closed for a public event', 'Park at the marked ground and walk.'],
  safety:  ['Hazard on the road', 'Slow down and follow instructions from staff on site.']
};

/* Simplified geography, drawn only when map tiles cannot load.
   Hand-drawn and not survey accurate. */
const GOA_OUTLINE = [[15.72,73.68],[15.69,73.70],[15.63,73.73],[15.60,73.74],[15.58,73.735],[15.54,73.75],[15.50,73.765],[15.49,73.775],[15.505,73.82],[15.475,73.80],[15.45,73.80],[15.425,73.86],[15.41,73.785],[15.39,73.80],[15.365,73.84],[15.30,73.90],[15.25,73.92],[15.17,73.94],[15.14,73.95],[15.09,73.92],[15.06,73.97],[15.035,73.99],[15.005,74.02],[14.96,74.04],[14.90,74.08],[14.93,74.20],[15.05,74.28],[15.20,74.30],[15.35,74.34],[15.50,74.29],[15.62,74.25],[15.65,74.12],[15.62,74.02],[15.74,73.95],[15.80,73.88],[15.77,73.78]];
const GOA_RIVERS = [
  [[15.49,73.80],[15.505,73.84],[15.51,73.89],[15.525,73.95],[15.50,74.02],[15.47,74.10]],
  [[15.425,73.82],[15.41,73.88],[15.385,73.95],[15.33,74.02],[15.27,74.08]],
  [[15.605,73.74],[15.635,73.80],[15.66,73.88]]
];
const GOA_NH66 = [[15.76,73.80],[15.72,73.80],[15.60,73.81],[15.50,73.84],[15.41,73.90],[15.35,73.935],[15.28,73.96],[15.18,73.99],[15.02,74.05],[14.91,74.09]];
const GOA_TOWNS = [['Panaji',15.492,73.828],['Mapusa',15.598,73.810],['Margao',15.273,73.958],['Vasco',15.392,73.812],['Ponda',15.398,74.010],['Pernem',15.722,73.797],['Bicholim',15.595,73.950],['Valpoi',15.530,74.137],['Canacona',15.010,74.050],['Quepem',15.213,74.070]];
