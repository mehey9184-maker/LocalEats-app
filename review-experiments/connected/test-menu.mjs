import {menuServer} from "../dashboard/localeats-api/local-menu.mjs";
import {once} from "node:events";
import {mkdtempSync,unlinkSync,rmdirSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
export async function testMenu(){
  const dir=mkdtempSync(join(tmpdir(),"local-menu-"));
  const file=join(dir,"test.sqlite");
  const editor=menuServer(file).listen(0,"127.0.0.1");
  await once(editor,"listening");
  const origin="http://127.0.0.1:"+editor.address().port;
  const read=async()=> (await (await fetch(origin+"/api/local/menu")).json()).menu_items;
  async function close(){
    await new Promise(resolve=>editor.close(resolve));
    unlinkSync(file);rmdirSync(dir);
  }
  return {file,origin,read,close};
}
