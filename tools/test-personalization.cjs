const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
function load(file) {
  const output = ts.transpileModule(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, experimentalDecorators: true }
  }).outputText;
  const exports = {};
  new Function('exports', 'require', output)(exports, name => {
    if (name === '@angular/core') return { Component: () => target => target, HostBinding: () => () => {} };
    if (name === './footer-presentation') return load('src/app/components/events-public-footer/footer-presentation.ts');
    if (name.endsWith('/environment')) return { environment: { website_domain: 'example' } };
    return {};
  });
  return exports;
}
const { MainLayoutComponent } = load('src/app/components/main-layout/main-layout.component.ts');
const { EventsPublicFooterComponent } = load('src/app/components/events-public-footer/events-public-footer.component.ts');
const router = { url:'/campaign', parseUrl: () => ({queryParams:{}}) }, common = {};
const shell = new MainLayoutComponent(router, common), footer = new EventsPublicFooterComponent(common);
assert.equal(shell.contentLayout, 'Default');
assert.equal(footer.layout, 'Default');
common.campaignData = {personalization_settings:{selected_content_layout:'Left-Split',selected_footer_layout:'Mega',selected_theme:{header_background_color:'#123456',footer_text_color:42,active_button_text_color:'red;display:none'}}};
assert.equal(shell.contentLayout, 'Left-Split');
assert.deepEqual(shell.personalizationStyle, {'--personal-header-background-color':'#123456','--ga-banner-brand':'#123456','--ga-banner-ink':'#123456','--ga-banner-on-brand':'#ffffff'});
assert.equal(footer.layout,'Mega');
common.campaignData.personalization_settings.footer_columns={empty:null, malformed:{header:'No items',items:{}},valid:{header:'Links',items:[null,{label:'Support',link:'example.org'}]}};
assert.equal(footer.customColumns.length,2);assert.equal(footer.customColumns[0].items.length,0);assert.equal(footer.customColumns[1].items.length,1);
for(const url of ['javascript:alert(1)','data:text/html,hi','vbscript:bad','java\tscript:alert(1)']) assert.equal(footer.footerLink(url),null);
assert.equal(footer.footerLink(' example.org/path '),'https://example.org/path');
assert.equal(footer.footerLink('mailto:test@example.org'),'mailto:test@example.org');
router.parseUrl=()=>({queryParams:{embedded:'1'}});assert.equal(shell.contentLayout,'Default');
common.campaignData={};assert.deepEqual(shell.personalizationStyle,{});assert.equal(shell.contentLayout,'Default');assert.equal(footer.customColumns.length,0);
console.log('PASS personalization: missing/unknown data, embedded isolation, tenant reset, malformed colors/columns and safe links');

const {footerColors,isPlaceholderColumn}=load('src/app/components/events-public-footer/footer-presentation.ts');
for(const background of ['#fff','#ffffff','#f1f1f1','#ffff','#ffffffff'])assert.equal(footerColors({footer_background_color:background,footer_text_color:'#fff'}).text,'#17102c');
assert.equal(footerColors({footer_background_color:'#17102c',footer_text_color:'#17102c'}).text,'#ffffff');
assert.deepEqual(footerColors(null),{background:'#17102c',text:'#c0bdc6'});
assert.equal(footerColors({footer_background_color:'#fff',footer_text_color:'#333'}).text,'#333333');
assert.equal(isPlaceholderColumn({header:'COLUMN 1',items:[{label:'Static Text'},{label:'LinkText'}]}),true);
assert.equal(isPlaceholderColumn({header:'Column 1',items:[{label:'Donate'}]}),false);
common.campaignData={personalization_settings:{selected_footer_layout:'Call To Action',footer_columns:{first:{header:'Column 1',items:[{label:'Static Text'},{label:'LinkText'}]}}}};
assert.equal(footer.hasConfiguredColumns,true);assert.equal(footer.customColumns.length,0);
console.log('PASS footer contrast, safe brand colors, placeholder removal and no replacement columns.');
