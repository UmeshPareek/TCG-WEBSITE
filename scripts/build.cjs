// Generate complete HTML from the same templates used by the browser.
// Work and Clients are written by hand: their <main data-static> is kept, and only the shared parts around it are refreshed.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');process.chdir(root);
const elements={};const element=id=>elements[id]||(elements[id]={innerHTML:'',classList:{toggle(){},remove(){}},setAttribute(){}});
const context=vm.createContext({URLSearchParams,location:{search:''},document:{getElementById:element,querySelector:element,body:element('body')}});
for(const file of ['content.js','experience.js','engagement.js','seo.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context);
vm.runInContext(fs.readFileSync('app.js','utf8').split("history.scrollRestoration='manual';")[0],context);
const api=vm.runInContext('({services,sectors,cases,getPage,header,footer,SITE_URL,esc})',context);
const routes=['','services',...api.services.map(s=>'services/'+s.id),'industries',...api.sectors.map(s=>'industries/'+s.id),'work','clients',...api.cases.map(c=>'work/'+c.id),'about','wealth','contact'];
const VERSION='27lights';
const fileFor=route=>route?route+'.html':'index.html';
const isHandWritten=html=>/<main\b[^>]*\bdata-static\b/.test(html);
// A space before the end of a link tag makes no difference to the page, so it is not a change.
const tidy=html=>html.replace(/(<a [^>]*") >/g,'$1>');
const jsonLd=(route,p)=>`<script type="application/ld+json">${JSON.stringify(require('./schema.cjs')(api,route,p)).replaceAll('<','\\u003c')}</script>`;
function refreshPage(route,html){
 const p=api.getPage(route);api.header(route);api.footer();
 const swap=(pattern,text)=>{if(!pattern.test(html))throw new Error(`${fileFor(route)} is missing ${pattern}`);html=html.replace(pattern,()=>text);};
 swap(/<title>.*?<\/title>/,`<title>${api.esc(p.title)}</title>`);
 swap(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${api.esc(p.description)}">`);
 swap(/<meta property="og:title" content="[^"]*">/,`<meta property="og:title" content="${api.esc(p.title)}">`);
 swap(/<meta property="og:description" content="[^"]*">/,`<meta property="og:description" content="${api.esc(p.description)}">`);
 html=html.replace(/<script type="application\/ld\+json">.*?<\/script>/s,'');
 swap(/<link rel="stylesheet" href="\/viewport\.css[^>]*>/,`<link rel="stylesheet" href="/viewport.css?v=${VERSION}">${jsonLd(route,p)}`);
 swap(/<header id="header">.*?<\/header>/s,`<header id="header">${element('header').innerHTML}</header>`);
 swap(/<footer id="footer">.*?<\/footer>/s,`<footer id="footer">${element('footer').innerHTML}</footer>`);
 return html.replace(/(\.(?:css|js)\?v=)\w+/g,`$1${VERSION}`);
}
function makePage(route){
 const file=fileFor(route),current=fs.existsSync(file)?fs.readFileSync(file,'utf8'):'';
 if(isHandWritten(current))return refreshPage(route,current);
 if(['work','clients'].includes(route))throw new Error(`${file} is written by hand and must keep <main data-static>`);
 const p=api.getPage(route);api.header(route);api.footer();const canonical=api.SITE_URL+'/'+route;const noindex=route==='404';
 return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#a32a20"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><title>${api.esc(p.title)}</title><meta name="description" content="${api.esc(p.description)}">${noindex?'<meta name="robots" content="noindex">':`<link rel="canonical" href="${canonical}">`}<meta property="og:type" content="website"><meta property="og:site_name" content="The Consulting Group"><meta property="og:title" content="${api.esc(p.title)}"><meta property="og:description" content="${api.esc(p.description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${api.SITE_URL}/assets/city-momentum.png"><meta name="twitter:card" content="summary_large_image">${route===''?'<link rel="preload" as="image" href="/assets/city-momentum.webp" imagesrcset="/assets/city-momentum-960.webp 960w, /assets/city-momentum.webp 1672w" imagesizes="100vw" fetchpriority="high">':''}<link rel="stylesheet" href="/styles.css?v=${VERSION}"><link rel="stylesheet" href="/interaction.css?v=${VERSION}"><link rel="stylesheet" href="/viewport.css?v=${VERSION}">${noindex?'<script type="application/ld+json">null</script>':jsonLd(route,p)}</head>
<body class="${route===''?'home-route':''}"><a class="skip" href="#main">Skip to content</a><header id="header">${element('header').innerHTML}</header><main id="main" tabindex="-1">${p.html}</main><footer id="footer">${element('footer').innerHTML}</footer><noscript><style>.mobile-toggle{display:none}@media(max-width:700px){.nav{height:auto;min-height:86px;flex-wrap:wrap;padding-bottom:16px}.nav-links{display:flex!important;position:static!important;inset:auto!important;height:auto!important;width:100%;padding:15px 0!important;flex-direction:row;flex-wrap:wrap;gap:15px;background:var(--paper);color:var(--ink)}.nav-links a{font-size:13px!important}}.cinema-hero .hero-bottom{display:none}#problem-finder,form#conversation-form{display:none}</style><p class="wrap">For enquiries, email <a href="mailto:umesh@tcg.ind.in">umesh@tcg.ind.in</a>.</p></noscript><script src="/content.js?v=${VERSION}"></script><script src="/experience.js?v=${VERSION}"></script><script src="/engagement.js?v=${VERSION}"></script><script src="/seo.js?v=${VERSION}"></script><script src="/app.js?v=${VERSION}"></script></body></html>\n`;
}
const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+routes.map(r=>`  <url><loc>${api.SITE_URL}/${r}</loc></url>`).join('\n')+'\n</urlset>\n';
module.exports={routes,fileFor,makePage,tidy,sitemap};
if(require.main===module){
 let changed=0;
 for(const route of [...routes,'404']){
  const file=fileFor(route),html=makePage(route);
  if(fs.existsSync(file)&&tidy(fs.readFileSync(file,'utf8'))===tidy(html))continue;
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,html);changed++;console.log('Updated '+file);
 }
 fs.writeFileSync('sitemap.xml',sitemap);
 fs.writeFileSync('robots.txt',`User-agent: *\nAllow: /\n\nSitemap: ${api.SITE_URL}/sitemap.xml\n`);
 fs.writeFileSync('sectors.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/industries"><link rel="canonical" href="'+api.SITE_URL+'/industries"><title>Industries | TCG</title></head><body><a href="/industries">Explore our industries</a></body></html>\n');
 console.log(`Checked ${routes.length} public pages and a 404 page: ${changed} updated.`);
}
