const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const json=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
test('Claude marketplace resolves root plugin and versions match',()=>{
 const market=json('.claude-plugin/marketplace.json'),plugin=json('.claude-plugin/plugin.json'),pkg=json('package.json');
 assert.equal(market.plugins[0].source,'./');
 assert.equal(market.plugins[0].name,plugin.name);
 assert.equal(plugin.version,pkg.version);
 assert.equal(plugin.hooks,undefined);
});
test('native hooks resolve bundled Node files and skills exist',()=>{
 const config=json('hooks/hooks.json');
 for(const groups of Object.values(config.hooks))for(const group of groups)for(const hook of group.hooks){
  assert.equal(hook.command,'node');
  assert.equal(hook.args.length,1);
  assert.ok(hook.args[0].startsWith('${CLAUDE_PLUGIN_ROOT}/'));
  assert.ok(fs.existsSync(path.join(root,hook.args[0].replace('${CLAUDE_PLUGIN_ROOT}/',''))));
 }
 for(const name of ['doctor','recall','stats','verify','astra-workflow','mode','review','audit','debt','gain','help','egm'])assert.ok(fs.existsSync(path.join(root,'skills',name,'SKILL.md')));
});
