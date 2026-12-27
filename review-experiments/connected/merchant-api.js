export class MerchantApiError extends Error {}
let snapshot=[];
let reload=()=>{};
export function bindMenu(rows,refresh){snapshot=rows;reload=refresh}
export const MerchantApi={
  async writeMenuItem(shop,id,action,changes,expected){
    if(shop!=="local-shop")throw Error("Wrong local shop.");
    const previous=snapshot.find(row=>row.id===id);
    if(action==="update" && (!previous||Object.entries(expected).some(([k,v])=>(previous[k]??null)!==v)))
      throw Error("The menu changed. Reopen this item.");
    const value={...previous,...changes};
    const body={expected_revision:action==="create"?0:previous.revision,name:value.name,
      category:value.category||"Main Course",description:value.description||"",price:value.price,
      stock_quantity:value.stock_quantity??null,is_available:value.is_available,dietary_tags:value.dietary_tags||[]};
    if(body.is_available&&body.stock_quantity===0)throw Error("This item is out of stock.");
    try{
      const reply=await fetch("/api/local/menu/"+id,{method:"PUT",signal:AbortSignal.timeout(7000),
        headers:{"Content-Type":"application/json","X-Local-Menu":"1"},body:JSON.stringify(body)});
      const result=await reply.json();
      if(!reply.ok||result.item?.id!==id||result.item.revision!==body.expected_revision+1)
        throw Error(result.error||"Save unconfirmed. Review the menu.");
      return {...result.item,shop_id:shop};
    }finally{await reload()}
  }
};
