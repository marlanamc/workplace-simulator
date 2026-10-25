import { expect, test } from '@playwright/test';
import { build } from 'esbuild';
let bundle:string;
test.beforeAll(async()=>{
  const result=await build({
    stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`import {createRoot} from 'react-dom/client'; import Login from './src/app/login/LoginForm'; createRoot(document.getElementById('root')).render(<Login next="/" />);`},
    jsx:'automatic',bundle:true,write:false,platform:'browser',format:'iife',define:{'process.env.NODE_ENV':'"test"'},
    plugins:[{name:'login-fixture',setup(builder){
      builder.onResolve({filter:/^next\/link$/},()=>({path:'link',namespace:'link-fixture'}));
      builder.onLoad({filter:/.*/,namespace:'link-fixture'},()=>({contents:"import {createElement} from 'react'; export default function Link(props){return createElement('a',props)}", resolveDir:process.cwd()}));
      builder.onResolve({filter:/LiveClock$/},()=>({path:'clock',namespace:'clock-fixture'}));
      builder.onLoad({filter:/.*/,namespace:'clock-fixture'},()=>({contents:'export function DesktopClock(){return null}'}));
      builder.onResolve({filter:/^\.\/actions$/},args=>args.importer.endsWith('/LoginForm.tsx')?{path:'action',namespace:'fixture'}:undefined);
      builder.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:'export async function loginOrSignup(){return {error:"wrongPin"}}'}));
    }}],
  });bundle=result.outputFiles[0].text;
});
for(const lang of ['en','es']) test(`login rejection provides cooldown recovery (${lang})`,async({page})=>{
  page.on('pageerror',error=>{throw error;});
  await page.addInitScript(lang=>localStorage.setItem('ws-lang',lang),lang);
  await page.route('http://login.test/**',route=>route.fulfill(new URL(route.request().url()).pathname==='/fixture.js'
    ?{contentType:'application/javascript; charset=utf-8',body:bundle}
    :{contentType:'text/html; charset=utf-8',body:'<meta charset="utf-8"><div id="root"></div><script src="/fixture.js"></script>'}));
  await page.goto('http://login.test/');
  await page.getByRole('button',{name:lang==='en'?'Add user':'Agregar usuario',exact:true}).click();
  await page.locator('input[name="displayName"]').fill('Ana');
  await page.locator('input[name="classCode"]').fill('TEST');
  await page.getByLabel('PIN',{exact:true}).fill('1234');
  await page.getByRole('button',{name:lang==='en'?'Add':'Agregar',exact:true}).click();
  await expect(page.getByText(lang==='en'?/Unable to sign in.*wait 15 minutes/:/No se pudo iniciar sesión.*espera 15 minutos/)).toBeVisible();
  await expect(page.locator('input[name="displayName"]')).toHaveValue('Ana');
});
