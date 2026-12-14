const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const htmls=dir=>fs.readdirSync(path.join(ROOT,dir),{withFileTypes:true}).flatMap(e=>e.isDirectory()?htmls(path.posix.join(dir,e.name)):e.name.endsWith('.html')?[path.posix.join(dir,e.name)]:[]);
const pages=['index.html','login/index.html',...htmls('rpg')];
for(const prefix of ['', '/RPG_Abismo_Oficial']) {
 test(`favicon links resolve from all ${pages.length} Abismo/entry pages under '${prefix||'/'}'`,()=>{
  for(const file of pages){
   const text=fs.readFileSync(path.join(ROOT,file),'utf8');
   const links=[...text.matchAll(/<link\b[^>]*rel="(?:icon|apple-touch-icon)"[^>]*>/g)].map(m=>m[0]);
   assert.equal(links.length,3,file);
   for(const link of links){
    const href=link.match(/href="([^"]+)"/)[1],url=new URL(href,`https://example.invalid${prefix}/${file}`);
    assert.ok(url.pathname.startsWith(`${prefix}/assets/icons/`),file+': '+url.pathname);
    assert.ok(fs.statSync(path.join(ROOT,url.pathname.slice(prefix.length+1))).size>0);
   }
  }
 });
}
test('favicon PNGs have correct dimensions and ICO includes four standard sizes',()=>{
 for(const [file,size]of [['abismo-favicon-32-v91.png',32],['abismo-touch-180-v91.png',180]]){
  const buf=fs.readFileSync(path.join(ROOT,'assets/icons',file));assert.equal(buf.subarray(1,4).toString(),'PNG');assert.equal(buf.readUInt32BE(16),size);assert.equal(buf.readUInt32BE(20),size);
 }
 const ico=fs.readFileSync(path.join(ROOT,'assets/icons/abismo-favicon-v91.ico'));assert.equal(ico.readUInt16LE(0),0);assert.equal(ico.readUInt16LE(2),1);assert.equal(ico.readUInt16LE(4),4);
 assert.deepEqual(Array.from({length:4},(_,i)=>ico[6+16*i]).sort((a,b)=>a-b),[16,32,48,64]);
});
test('both sheets cache-bust the updated miniatures and resource loader',()=>{
 for(const [file,entry]of [['rpg/jogadores/ficha/index.html','personagem.js'],['rpg/mestre/ficha/index.html','mestre-ficha-completa.js']]){
  const text=fs.readFileSync(path.join(ROOT,file),'utf8');assert.ok(text.includes('ficha-interacoes-v90.css?v=91'));assert.ok(text.includes(`${entry}?v=${entry==='personagem.js'?102:101}`));assert.ok(fs.readFileSync(path.join(ROOT,entry),'utf8').includes('ficha-recursos.js?v=101'));
 }
});
