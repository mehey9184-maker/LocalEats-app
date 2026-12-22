import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {CartDrawer} from '../src/components/CartDrawer';
import type {CartItem} from '../src/types';
import '../src/index.css';
const items=Array.from({length:5},(_,i)=>({id:'item-'+i,shopId:'test-shop',name:'Demo Kota '+(i+1),price:25,quantity:1,selectedCustomizations:[],specialInstructions:'Synthetic order fixture only'})) as CartItem[];
function Fixture(){
 const [open,setOpen]=useState(true),[checked,setChecked]=useState(0);
 return <><p data-testid="checkout-count">{checked}</p><CartDrawer isOpen={open} cart={items} shops={[]} onClose={()=>setOpen(false)} onUpdateQuantity={()=>{}} onRemoveItem={()=>{}} onClearCart={()=>{}} onProceedToCheckout={()=>setChecked(n=>n+1)}/></>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
