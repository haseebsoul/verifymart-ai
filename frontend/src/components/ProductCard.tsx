import { useState } from 'react';
import { BadgeCheck, Plus, ShieldAlert } from 'lucide-react';
import type { Product } from '@verifymart/shared';
import { money } from '../lib/format';
import { useCart } from '../context/cart';
import { getProductFallbackImage } from '../lib/productImage';
export function ProductCard({product}:{product:Product}){
  const [imageFailed,setImageFailed]=useState(false);const add=useCart(s=>s.add);
  return <article className="product-card">
    <div className="product-image-wrap"><img src={imageFailed?getProductFallbackImage(product.category):product.imageUrl} alt={import.meta.env.VITE_DEMO_MODE==='true'?`${product.category} illustrative product image`:product.name} loading="lazy" onError={()=>setImageFailed(true)}/>
      <span className={`status-badge ${import.meta.env.VITE_DEMO_MODE==='true'?'review':product.status==='verified'?'verified':product.status==='low_stock'?'review':'critical'}`}>
        {import.meta.env.VITE_DEMO_MODE==='true'?<ShieldAlert size={14}/>:product.status==='verified'?<BadgeCheck size={14}/>:<ShieldAlert size={14}/>} {import.meta.env.VITE_DEMO_MODE==='true'?'Sample record':product.status==='verified'?'Verified':product.status==='low_stock'?'Low stock':'Review'}
      </span>
    </div>
    <div className="product-card-body"><div className="product-meta"><span>{product.category}</span><span>{product.originHubId.replace('HUB-','')}</span></div>
      <h3>{product.name}</h3><p className="product-brand">{product.brand}</p>
      <div className="product-score"><span><b>{product.authenticityScore}</b> / 100 {import.meta.env.VITE_DEMO_MODE==='true'?'sample score':'authenticity'}</span><span className="score-bar"><i style={{width:`${product.authenticityScore}%`}}/></span></div>
      <div className="product-card-bottom"><strong className="price">{money(product.priceUsd)}</strong><button className="button button-add" onClick={()=>add(product)} aria-label={`Add ${product.name} to cart`}><Plus size={16}/> Add</button></div>
    </div>
  </article>;
}
export function ProductGrid({products}:{products:Product[]}){return <div className="product-grid">{products.map(product=><ProductCard key={product.id} product={product}/>)}</div>;}
