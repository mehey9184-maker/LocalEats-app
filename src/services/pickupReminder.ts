const minute = 60_000;
const automaticDelay = 10 * minute;
const automaticLifetime = 60 * minute;
const snoozeDelay = 10 * minute;
const snoozeGrace = 15 * minute;

export type PickupReminderState = {
  automaticShown?: boolean;
  acknowledged?: boolean;
  snoozedUntil?: number;
};

export function pickupReminderDue(state: PickupReminderState, readyAt: number | undefined, now: number) {
  if (state.acknowledged) return false;
  if (state.snoozedUntil !== undefined) {
    return now >= state.snoozedUntil && now < state.snoozedUntil + snoozeGrace;
  }
  if (state.automaticShown || readyAt === undefined || !Number.isFinite(readyAt)) return false;
  const age = now - readyAt;
  return age >= automaticDelay && age < automaticLifetime;
}

export function schedulePickupReminder(now: number): PickupReminderState {
  return {automaticShown: true, snoozedUntil: now + snoozeDelay};
}

// Dismissing a local reminder does not assert current payment, order completion
// or server mutation. A refresh in flight must not silently swallow the tap.
export function canAcknowledgeReadyPickup(uid:string|null|undefined,history:{userId:string;orders:Array<{id:string;user_id:string;status:string;delivery_type:string}>|null}|null,orderId:string):boolean{
 return !!uid&&history?.userId===uid&&!!history.orders?.some(order=>order.id===orderId&&order.user_id===uid&&order.status==="ready_for_pickup"&&order.delivery_type==="collection");
}

/** Next due instant only; never run a missed or acknowledged reminder forever. */
export function pickupReminderNextCheck(state:PickupReminderState,readyAt:number|undefined,now:number):number|undefined{
 if(state.acknowledged)return undefined;
 if(state.snoozedUntil!==undefined)return Number.isFinite(state.snoozedUntil)&&state.snoozedUntil>now?state.snoozedUntil:undefined;
 if(state.automaticShown||readyAt===undefined||!Number.isFinite(readyAt))return undefined;
 const due=readyAt+automaticDelay;return due>now?due:undefined;
}
