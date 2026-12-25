const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
process.chdir(path.resolve(__dirname,'..'));
const context=vm.createContext({URLSearchParams});
vm.runInContext(fs.readFileSync('content.js','utf8')+fs.readFileSync('engagement.js','utf8'),context);
const answer=query=>vm.runInContext(`assistantAnswer(${JSON.stringify(query)})`,context);
const expected=[['I need SEO and leads','/services/marketing'],['Help with my brand positioning','/services/brand'],['We need an operations platform','/services/technology'],['Improve operating processes and SOPs','/services/operations'],['Can you prepare a pitch deck?','/services/finance'],['I need working capital','/wealth'],['Funds for business expansion','/wealth'],['Business financing options','/wealth'],['Funding for operations','/wealth'],['GST support','/services/compliance'],['Business contracts','/services/legal'],['Help with our business plan','/services/strategy'],['Can we sign an NDA for the software project?','/contact'],['How much does marketing cost?','/contact'],['Can I book a meeting?','/contact'],['Tell me about quantum gravity','/contact']];
for(const [query,href] of expected)assert.equal(answer(query).href,href,query);
assert.match(answer('book a slot').text,/cannot reserve/);
assert.match(answer('NDA').text,/arranged separately/);
assert.match(answer('loan').text,/confirmed separately/);
const body='Name: A & B\nA pitch & a plan? #1 + 50%';
const draft=vm.runInContext(`emailDraft(${JSON.stringify(body)},'NDA & meeting')`,context);
assert.equal(new URL(draft).protocol,'mailto:');assert.equal(new URL(draft).pathname,'umesh@tcg.ind.in');assert.equal(new URL(draft).searchParams.get('body'),body);assert.equal(new URL(draft).searchParams.get('subject'),'NDA & meeting');
const wa=vm.runInContext(`whatsappDraft(${JSON.stringify(body)})`,context);
assert.equal(new URL(wa).pathname,'/918217716904');assert.equal(new URL(wa).searchParams.get('text'),body);
const html=fs.readFileSync('contact.html','utf8');assert(html.includes('name="name"'));assert(html.includes('name="company"'));assert(html.includes('name="email"'));assert(html.includes('It does not sign an agreement or confirm a meeting.'));assert(html.includes('form#conversation-form{display:none}'));
assert(!fs.readFileSync('experience.js','utf8').includes("getElementById('brief')"),'Old contact handler must not break deep links');
console.log('Verified service guidance, NDA/booking boundaries, email draft encoding and static contact fallback.');

// Section navigation must advance, handle a clamped footer, and return to the top.
const next=(stops,current,max)=>JSON.parse(JSON.stringify(vm.runInContext(`nextSectionStop(${JSON.stringify(stops)},${current},${max})`,context)));
const stops=[{top:0,label:'Hero'},{top:600,label:'Expertise'},{top:1100,label:'Work'},{top:1600,label:'Footer'}];
assert.equal(next(stops,0,1600).top,600);assert.equal(next(stops,600,1600).top,1100);
assert.equal(next(stops,1120,1600).top,1600);assert.equal(next(stops,1600,1600).isTop,true);assert.equal(next(stops,1600,1600).top,0);
assert.equal(next([{top:0}],300,500).top,500);
console.log('Verified section advancement, footer destination and return to top.');

// Overlay home navigation must not reserve sticky-header space between sections.
const measuredHeader={height:101,position:'sticky'};
context.document={getElementById:()=>({getBoundingClientRect:()=>({height:measuredHeader.height})})};
context.getComputedStyle=()=>({position:measuredHeader.position});
assert.equal(vm.runInContext('sectionHeaderOffset()',context),101);
measuredHeader.position='absolute';
assert.equal(vm.runInContext('sectionHeaderOffset()',context),0);
measuredHeader.position='fixed';measuredHeader.height=86.5;
assert.equal(vm.runInContext('sectionHeaderOffset()',context),87);
console.log('Verified sticky, overlay and responsive header offsets for section alignment.');

// Where a visitor came from: the tag on the link first, then the site before this one.
context.URL=URL;
const from=(search,referrer)=>vm.runInContext(`arrivalSource(${JSON.stringify(search)},${JSON.stringify(referrer)},'www.tcg.ind.in')`,context);
assert.equal(from('?utm_source=Instagram','https://www.google.com/'),'instagram');
assert.equal(from('?utm_source=%3Cscript%3E',''),'other');assert.equal(from('?utm_source=',''),'direct');
assert.equal(from('',''),'direct');assert.equal(from('','https://www.tcg.ind.in/work'),null);
for(const [site,source] of [['https://www.google.co.in/','google'],['https://lnkd.in/x','linkedin'],['android-app://com.linkedin.android/','linkedin'],['https://l.instagram.com/','instagram'],['https://m.youtube.com/','youtube'],['https://t.co/a','x'],['https://news.example.com/a','news.example.com'],['https://notgoogle.example/','notgoogle.example'],['not a link','other']])assert.equal(from('',site),source,site);
assert(html.includes('name="extra"')&&html.includes('tabindex="-1"'),'Hidden field for form robots');
assert(html.includes('Send your request')&&html.includes('id="privacy-note"')&&!html.includes('We’ll prepare a message'),'Contact page says what the form does');
console.log('Verified visit sources and the contact page words.');
