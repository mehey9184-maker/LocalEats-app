import type { PickupOrder } from "../pickup/client";
import type { Shop, MenuItem } from "../types";

export function explicitBoolean(value: string | null): boolean | null {
  return value === "true" ? true : value === "false" ? false : null;
}
/** Session choice is independent of browser persistence. Report only an
 * actual unconfirmed write/removal, never a failed initial preference read. */
export function persistCustomerPreference(key:string,value:boolean|null,readStorage:()=>Pick<Storage,"getItem"|"setItem"|"removeItem">=()=>window.localStorage):boolean {
 try {
  const storage=readStorage();
  if(value===null)storage.removeItem(key);else storage.setItem(key,String(value));
  return storage.getItem(key)===(value===null?null:String(value));
 } catch {return false;}
}
export function resolveCustomerPreference(saved: string | null, fallback: boolean): boolean {
  return explicitBoolean(saved) ?? fallback;
}

/** Never infer a meal from pending orders, historical prices or another account.
 * The already-loaded public menu is the only source for suggestions.
 */
export function buildOrderAgainSuggestions(uid: string | undefined, orders: PickupOrder[], shops: Shop[]) {
  const counts = new Map<string, {menuItem: MenuItem; shopId: string; shopName: string; count: number}>();
  if (!uid) return [];
  for (const order of orders) {
    if (order.user_id !== uid || order.delivery_type !== "collection" || order.status !== "collected" || order.payment_status !== "paid") continue;
    const shop = shops.find(s => s.id === order.shop_id);
    if (!shop) continue;
    for (const line of order.items ?? []) {
      const item = shop.menu?.find(m => m.id === line.menu_item_id && m.is_available === true && Number.isFinite(m.price) && m.price >= 0);
      if (!item || !Number.isSafeInteger(line.quantity) || line.quantity <= 0) continue;
      const key = JSON.stringify([shop.id, item.id]);
      const prior = counts.get(key);
      if (prior) prior.count += line.quantity;
      else counts.set(key, {menuItem: item, shopId: shop.id, shopName: shop.name, count: line.quantity});
    }
  }
  return [...counts.values()].sort((a,b) => b.count-a.count).slice(0,10);
}
