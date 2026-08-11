
function money(n){const s=getSettings();return `${s.currency||"PKR"} ${Number(n||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}
function esc(v){return String(v??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]))}
function dateStr(v){const d=new Date(v);return isNaN(d)?v:d.toLocaleDateString("en-GB")}
function toast(msg){let t=document.querySelector(".toast");if(!t){t=document.createElement("div");t.className="toast";document.body.appendChild(t)}t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2200)}
function statusBadge(s){return `<span class="badge ${s.toLowerCase()}">${esc(s)}</span>`}
function nav(active){
 return `<aside class="sidebar"><div class="logo">🍯 Honey Manager<small>Sales & Billing System</small></div>
 <nav class="nav">
 <a class="${active==="dashboard"?"active":""}" href="dashboard.html">🏠 Dashboard</a>
 <a class="${active==="products"?"active":""}" href="products.html">📦 Products</a>
 <a class="${active==="sales"?"active":""}" href="sales.html">🛒 New Sale / Sales</a>
 <a class="${active==="customers"?"active":""}" href="customers.html">👥 Customers</a>
 <a class="${active==="invoices"?"active":""}" href="invoices.html">🧾 Invoices</a>
 <a class="${active==="reports"?"active":""}" href="reports.html">📊 Reports</a>
 <a class="${active==="settings"?"active":""}" href="settings.html">⚙ Settings</a>
 <button onclick="logout()">🚪 Logout</button></nav></aside>`;
}
function shell(title,active,body){document.getElementById("app").innerHTML=`<div class="shell">${nav(active)}<main class="main"><div class="topbar"><div><h1>${title}</h1><div class="muted">${getSettings().companyName||"Honey Company"}</div></div><button class="theme-toggle header-theme-toggle" onclick="toggleTheme()" aria-label="Toggle dark mode"></button></div>${body}</main></div>`;themeInit()}
function recomputeCustomers(){
 const sales=getSales(); const map={};
 sales.forEach(s=>{const key=s.customer.phone||s.customer.name.toLowerCase(); if(!map[key])map[key]={name:s.customer.name,phone:s.customer.phone,email:s.customer.email||"",address:s.customer.address||"",totalPurchases:0,totalAmount:0,paid:0,remaining:0,lastPurchase:s.date}; map[key].totalPurchases+=s.items.reduce((a,i)=>a+i.quantity,0);map[key].totalAmount+=s.grandTotal;map[key].paid+=s.paidAmount;map[key].remaining+=s.remainingAmount;if(new Date(s.date)>new Date(map[key].lastPurchase))map[key].lastPurchase=s.date});
 const arr=Object.values(map);saveCustomers(arr);return arr;
}
function rebuildInventory(){
 const products=getProducts(); const sales=getSales();
 products.forEach(p=>p._sold=0);
 sales.forEach(s=>s.items.forEach(i=>{const p=products.find(x=>x.id===i.productId);if(p)p._sold+=Number(i.quantity)}));
 saveProducts(products); return products;
}
function invoiceHTML(s){
 const set=getSettings();
 return `<div class="invoice"><div class="invoice-head"><div><div class="invoice-title">INVOICE</div><strong>${esc(set.companyName)}</strong><div class="muted">${esc(set.companyAddress)}</div><div class="muted">${esc(set.companyPhone)} ${set.companyEmail?"• "+esc(set.companyEmail):""}</div></div><div><strong>${esc(s.invoiceNo)}</strong><div class="muted">Date: ${dateStr(s.date)}</div><div style="margin-top:8px">${statusBadge(s.paymentStatus)}</div></div></div>
 <div style="margin-top:22px"><strong>Bill To</strong><div>${esc(s.customer.name)}</div><div>${esc(s.customer.phone)}</div><div>${esc(s.customer.email||"")}</div><div>${esc(s.customer.address||"")}</div></div>
 <table><thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead><tbody>${s.items.map(i=>`<tr><td>Honey ${esc(i.variant)}</td><td>${i.quantity}</td><td>${money(i.unitPrice)}</td><td>${money(i.total)}</td></tr>`).join("")}</tbody></table>
 <div class="totals"><div><span>Subtotal</span><strong>${money(s.subtotal)}</strong></div><div><span>Discount${s.discountType==="percent"?` (${Number(s.discountValue||0).toFixed(2)}%)`:""}</span><strong>${money(s.discount)}</strong></div><div class="grand"><span>Grand Total</span><strong>${money(s.grandTotal)}</strong></div><div><span>Paid</span><strong>${money(s.paidAmount)}</strong></div><div><span>Remaining</span><strong>${money(s.remainingAmount)}</strong></div></div>
 <div style="margin-top:30px;text-align:center;color:#766f64;font-size:12px">Thank you for your business.</div></div>`;
}
function updateInvoicePayment(id){
 const s=getSales().find(x=>x.id===id); if(!s)return;
 const input=document.getElementById("invoicePaidInput");
 const amount=Math.max(0,Math.min(Number(s.grandTotal||0),Number(input?.value||0)));
 s.paidAmount=amount; s.remainingAmount=Math.max(0,Number(s.grandTotal||0)-amount);
 s.paymentStatus=amount>=Number(s.grandTotal||0)&&Number(s.grandTotal||0)>0?"Paid":amount>0?"Partial":"Remaining";
 saveSales(getSales().map(x=>x.id===id?s:x)); recomputeCustomers(); toast("Payment updated.");
 openInvoice(id);
}
function markInvoicePaid(id){
 const s=getSales().find(x=>x.id===id); if(!s)return;
 s.paidAmount=Number(s.grandTotal||0); s.remainingAmount=0; s.paymentStatus="Paid";
 saveSales(getSales().map(x=>x.id===id?s:x)); recomputeCustomers(); toast("Invoice marked as paid."); openInvoice(id);
}
function printInvoice(id){
 const s=getSales().find(x=>x.id===id); if(!s)return;
 const w=window.open("","_blank","width=900,height=900");
 if(!w){alert("Please allow pop-ups to print or save the invoice as PDF.");return}
 w.document.write(`<!doctype html><html><head><title>${esc(s.invoiceNo)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>
 body{font-family:Arial,sans-serif;color:#211c14;margin:0;padding:28px} .invoice{max-width:820px;margin:auto} .invoice-head{display:flex;justify-content:space-between;gap:20px;border-bottom:2px solid #211c14;padding-bottom:18px}.invoice-title{font-size:30px;font-weight:900}.muted{color:#766f64}.invoice table{width:100%;border-collapse:collapse;margin:25px 0}.invoice th,.invoice td{padding:10px;border-bottom:1px solid #ddd;text-align:left}.totals{margin-left:auto;width:350px}.totals div{display:flex;justify-content:space-between;padding:7px 0}.grand{font-size:19px;font-weight:900;border-top:2px solid #211c14;padding-top:10px}@media(max-width:600px){body{padding:15px}.invoice-head{flex-direction:column}.totals{width:100%}}
 </style></head><body>${invoiceHTML(s)}<script>window.onload=()=>window.print()<\/script></body></html>`);
 w.document.close();
}
function openInvoice(id){
 document.querySelectorAll(".modal-backdrop").forEach(x=>x.remove());
 const s=getSales().find(x=>x.id===id);if(!s)return;
 const back=document.createElement("div");back.className="modal-backdrop";back.innerHTML=`<div class="modal invoice-modal"><div class="modal-head"><h2>${esc(s.invoiceNo)}</h2><button class="close">✕</button></div>${invoiceHTML(s)}
 <div class="payment-editor"><strong>Update Payment</strong><div class="payment-row"><input id="invoicePaidInput" type="number" min="0" max="${Number(s.grandTotal||0)}" step="0.01" value="${Number(s.paidAmount||0)}" aria-label="Paid amount"><button class="btn secondary" onclick="updateInvoicePayment('${s.id}')">Update Payment</button><button class="btn primary" onclick="markInvoicePaid('${s.id}')">✓ Mark Paid</button></div><small class="muted">Paid amount cannot exceed the invoice total.</small></div>
 <div class="invoice-actions"><button class="btn primary" onclick="printInvoice('${s.id}')">🖨 Print / Save PDF</button></div></div>`;
 back.querySelector(".close").onclick=()=>back.remove();document.body.appendChild(back);
}
function downloadJSON(filename,data){const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=filename;a.click();URL.revokeObjectURL(a.href)}

function daysToExpiry(date){if(!date)return null;const d=new Date(date+"T23:59:59");return Math.ceil((d-new Date())/86400000)}
function expiryState(date){const d=daysToExpiry(date);if(d===null)return "none";if(d<0)return "expired";if(d<=3)return "critical";return "ok"}
function expiryLabel(date){const d=daysToExpiry(date);if(d===null)return "No expiry date";if(d<0)return `Expired ${Math.abs(d)} day(s) ago`;if(d===0)return "Expires today";return `Expires in ${d} day(s)`}
function themeInit(){const dark=localStorage.getItem("honey_theme")==="dark";document.body.classList.toggle("dark",dark);document.querySelectorAll(".theme-toggle").forEach(b=>b.textContent=dark?"☀️ Light":"🌙 Dark")}
function toggleTheme(){const dark=!document.body.classList.contains("dark");document.body.classList.toggle("dark",dark);localStorage.setItem("honey_theme",dark?"dark":"light");themeInit()}
document.addEventListener("DOMContentLoaded",()=>{themeInit()})
function expiryAlerts(){
 const ps=getProducts(), critical=ps.filter(p=>{const d=daysToExpiry(p.expiryDate);return d!==null&&d>=0&&d<=3}), expired=ps.filter(p=>daysToExpiry(p.expiryDate)!==null&&daysToExpiry(p.expiryDate)<0);
 if(!critical.length&&!expired.length)return "";
 return `<div class="alert ${expired.length?"danger-alert":""}"><strong>⚠️ Expiry Alert</strong>${critical.length?critical.map(p=>`Honey ${esc(p.variant)}: ${esc(expiryLabel(p.expiryDate))}`).join(" • "):""}${expired.length?`${critical.length?"<br>":""}${expired.map(p=>`Honey ${esc(p.variant)}: ${esc(expiryLabel(p.expiryDate))}`).join(" • ")}`:""}</div>`;
}
