/** Presentation-only highlights supported by the campaign's own published text. */
export function campaignImpactLabels(campaign: {campaign?: string; description?: string} | null): string[] {
  const description = typeof campaign?.description === 'string' ? campaign.description : '';
  const lines = description.split(/\r?\n/);
  const heading = lines.findIndex(line => /^(?:your support makes an impact|impact|programs supported|services provided|beneficiaries|intended outcomes):?$/i.test(line.trim()));
  if (heading >= 0) {
    const labels: string[] = [];
    for (const line of lines.slice(heading + 1)) {
      if (!line.trim() && !labels.length) continue;
      if (!/^\s*[-*•]\s+/.test(line)) break;
      const label = line.replace(/^\s*[-*•]\s+/, '').trim();
      if (label && label.length <= 80 && !labels.includes(label)) labels.push(label);
    }
    if (labels.length) return labels.slice(0, 4);
  }
  const rules: [string, RegExp][] = [
    ['Adaptive Equipment', /\badaptive (?:equipment|gear)|\baccessible equipment\b/i],
    ['Coach Training', /\bcoach training|\btrained coaches\b/i],
    ['Program Fees', /\bprogram fees|\bparticipation costs\b/i],
    ['Travel Assistance', /\btravel assistance|\btransportation support\b/i],
    ['Toys & Play Materials', /\btoys\b|\bplay materials\b/i],
    ['Learning & Sensory Play', /\blearning and sensory\b/i],
    ['Group Play', /\bgroup play\b/i],
    ['Toy Distribution', /\bstoring and distributing items\b/i],
    ['Wildlife Feeding', /\bspecies-appropriate nourishment|\bfeeding efforts\b/i],
    ['Feeding Stations', /\bfeeding stations\b/i],
    ['Supply Transport', /\btransporting and distributing supplies\b/i],
    ['Safer Fishing Gear', /\bless-harmful gear|\bsafer equipment approaches\b/i],
    ['Monitoring & Response', /\bmonitoring and (?:rapid )?response\b/i],
    ['Community Workshops', /\bhands-on workshops\b/i],
    ['Pilot Studies', /\bpilot (?:studies|tests)|\bpreliminary studies|\bearly-stage studies\b/i],
    ['Laboratory Supplies', /\b(?:lab|laboratory) (?:supplies|materials)\b/i],
    ['Researcher Support', /\bresearcher (?:time|support|collaboration)\b/i],
    ['Safe Transportation', /\bsafe transportation\b/i],
    ['Legal Referrals', /\blegal referrals\b/i],
    ['Safety Planning', /\bsafety planning\b/i],
    ['Travel & Transport', /\bairfare|\bground transport\b/i],
    ['Permits & Licensing', /\bpermit and licensing costs|\bofficial permits\b/i],
    ['Local Guides', /\blicensed guide compensation|\bcompensation for local guides\b/i],
    ['Cleanup Supplies', /\bcleanup\b[\s\S]*\b(?:supplies|tools)\b/i],
    ['Protective Gear', /\bprotective gear\b/i],
    ['Trash Removal', /\b(?:trash removal|safe disposal)\b/i],
    ['Volunteer Support', /\bvolunteer (?:support|coordination)|\bvolunteers\b/i],
    ['Construction Materials', /\b(?:construction|building) materials\b/i],
    ['Skilled Labor', /\bskilled labor\b/i],
    ['Site Preparation', /\b(?:site preparation|preparing sites)\b/i],
    ['Home Repairs', /\b(?:repairs|roofing|flooring|weatherproofing)\b/i],
    ['Leadership Training', /\bleadership training\b/i],
    ['Mentorship', /\bmentorship\b/i],
    ['Community Projects', /\bcommunity (?:impact )?projects\b/i],
    ['Learning Resources', /\b(?:learning|educational) (?:materials|resources|support)\b/i],
    ['Enrichment Activities', /\b(?:after-school|enrichment)\b/i],
    ['Field Research', /\b(?:fieldwork|field collection|field surveys|excavations|observation work)\b/i],
    ['Equipment & Supplies', /\b(?:field equipment|imaging equipment|cameras and sensors|equipment rentals)\b/i],
    ['Laboratory Analysis', /\b(?:laboratory|lab) (?:analys[ei]s|analyses|work|consumables|support)\b/i],
    ['Data Analysis', /\b(?:data (?:analysis|review|management)|analyze observational data|analytical work)\b/i],
    ['Sharing Findings', /\b(?:share (?:results|findings)|shared findings|data sharing)\b/i],
    ['Primary Care', /\bprimary (?:medical )?care\b/i],
    ['Dental Services', /\bdental\b/i],
    ['Mental Health Counseling', /\b(?:mental|behavioral) health|\bcounseling\b/i],
    ['Emergency Supplies', /\bemergency (?:supplies|relief items)|\burgent essentials\b/i],
    ['Shelter Support', /\b(?:shelter|temporary housing|temporary accommodations)\b/i],
    ['Clean Water', /\b(?:clean|safe) water\b/i],
    ['Meals & Nutrition', /\b(?:meals?|nutrition|food assistance|food supplies)\b/i],
    ['Hygiene & Sanitation', /\b(?:hygiene|sanitation)\b/i],
    ['Warm Clothing', /\bwarm clothing\b/i],
    ['Outreach & Coordination', /\b(?:outreach|case coordination)\b/i]
  ];
  const labels = rules.filter(([, pattern]) => pattern.test(description)).map(([label]) => label).slice(0, 4);
  if (labels.length) return labels;
  const name = typeof campaign?.campaign === 'string' ? campaign.campaign.trim() : '';
  return [name ? 'Support ' + name : 'Support This Campaign'];
}

/** Shared across organizations; the selected channel record supplies all content. */
export function channelImpactHighlights(record: {name?: string; description?: string} | null, channel: 'raffle' | 'auction' | 'event' | 'store' | 'class'): {label: string; icon: string}[] {
  const icons = {raffle: 'bi-ticket-perforated', auction: 'bi-hammer', event: 'bi-calendar-heart', store: 'bi-bag-heart', class: 'bi-mortarboard'};
  const name = typeof record?.name === 'string' && record.name.trim() ? record.name.trim() : 'This ' + channel.charAt(0).toUpperCase() + channel.slice(1);
  return campaignImpactLabels({campaign: name, description: record?.description}).map(label => ({label, icon: icons[channel]}));
}
