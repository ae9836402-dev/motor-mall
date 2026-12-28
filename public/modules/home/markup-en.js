// تصميم صفحة الاستقبال (نص ثابت فقط، مفيش أي بيانات مستخدم بتدخل هنا).
export const top = `<section class="hero dark">
 <div>
  <h1 class="in">The right part for your car</h1>
  <p class="in">Search by part name and compare offers from multiple sellers.</p>
  <a class="btn in" href="#/parts" data-find>Start searching</a>
 <svg class="gauge" viewBox="0 0 400 220" aria-hidden="true">
  <path d="M30 200a170 170 0 0 1 340 0" fill="none" stroke="#ffffff" stroke-width="30"/>
  <path d="M320 80a170 170 0 0 1 50 120" fill="none" stroke="#d5152f" stroke-width="30"/>
  <path d="M30 200a170 170 0 0 1 340 0" fill="none" stroke="#efe8da" stroke-width="12" stroke-dasharray="3 41"/>
  <g id="needle"><path d="M200 192L55 200l145 8z" fill="#d5152f"/></g><circle cx="200" cy="200" r="18" fill="#14120f"/>
 </svg>
 </div>
 <svg id="car" viewBox="0 0 500 250" role="img" aria-label="Car illustration">
  <path d="M20 180V140q5-25 60-32l70-55q15-10 40-10h110q30 0 55 22l55 45q65 8 70 40v30z" fill="#c8102e"/>
  <path d="M110 108l52-42q9-6 22-6h55v48zM254 60h42q22 0 42 15l40 33H254z" fill="#1b1d22"/>
  <rect x="450" y="132" width="30" height="16" rx="6" fill="#ffd66b"/>
  <g class="wheel"><circle cx="120" cy="185" r="42" fill="#111" stroke="#666" stroke-width="6"/><path d="M120 155v60M90 185h60M99 164l42 42M141 164l-42 42" stroke="#ddd" stroke-width="5"/></g>
  <g class="wheel"><circle cx="380" cy="185" r="42" fill="#111" stroke="#666" stroke-width="6"/><path d="M380 155v60M350 185h60M359 164l42 42M401 164l-42 42" stroke="#ddd" stroke-width="5"/></g>
  <path d="M0 232h500" stroke="#444" stroke-width="4" stroke-dasharray="30 18" id="road"/>
 </svg>
</section>
<form class="search" id="find"><input name="q" type="search" placeholder="Part name" aria-label="Part name"><a href="#/categories">All categories</a><button class="btn">Search</button></form>

<div class="mq"><div id="mq">Search by your model ✦ Compare prices ✦ Message the seller ✦ Search by your model ✦ Compare prices ✦ Message the seller ✦</div></div>

<section><p id="say">Instead of going shop to shop, Motor Mall brings parts from different sellers into one place. Find your part and see the price and store before you order.</p></section>

`;
export const rest = `<section class="pin">
 <h2>Pick the condition that fits your budget</h2>
 <div class="track">
  <article class="card"><svg viewBox="0 0 200 200"><g class="spin"><circle cx="100" cy="100" r="80" fill="#c9ccd1"/><circle cx="100" cy="100" r="35" fill="#555"/><g fill="#0a0a0b"><circle cx="100" cy="42" r="8"/><circle cx="158" cy="100" r="8"/><circle cx="100" cy="158" r="8"/><circle cx="42" cy="100" r="8"/></g></g><path d="M145 35a80 80 0 0 1 35 70h-30a50 50 0 0 0-22-45z" fill="#c8102e"/></svg><h3><a href="#/parts?cond=new">Genuine new</a></h3></article>
  <article class="card"><svg viewBox="0 0 200 200"><rect x="30" y="65" width="140" height="100" rx="10" fill="#222"/><path d="M50 65V45h25v20M125 65V45h25v20" fill="#999"/><rect x="30" y="95" width="140" height="35" fill="#c8102e"/><path d="M55 112h20M65 102v20M125 112h20" stroke="#fff" stroke-width="5"/></svg><h3><a href="#/parts?cond=aftermarket">Aftermarket new</a></h3></article>
  <article class="card"><svg viewBox="0 0 200 200"><g class="spin"><circle cx="100" cy="100" r="55" fill="none" stroke="#555" stroke-width="28"/><circle cx="100" cy="100" r="76" fill="none" stroke="#555" stroke-width="18" stroke-dasharray="24 35.7"/><circle cx="100" cy="100" r="18" fill="#c8102e"/></g></svg><h3><a href="#/parts?cond=used">Imported used</a></h3></article>
  <article class="card"><svg viewBox="0 0 200 200"><rect x="55" y="30" width="90" height="75" rx="10" fill="#b9bdc4"/><path d="M55 50h90M55 66h90" stroke="#555" stroke-width="6"/><path d="M90 105h20v55H90z" fill="#777"/><circle cx="100" cy="170" r="22" fill="none" stroke="#c8102e" stroke-width="12"/></svg><h3><a href="#/parts?cond=refurbished">Refurbished</a></h3></article>
 </div>
</section>

<section>
 <h2>Every part has its place</h2>
 <div class="parts">
  <figure class="pt" aria-label="Gear"><svg viewBox="0 0 100 100"><g class="spin2"><circle cx="50" cy="50" r="30" fill="none" stroke="#efe8da" stroke-width="14"/><circle cx="50" cy="50" r="42" fill="none" stroke="#efe8da" stroke-width="10" stroke-dasharray="14 19"/></g></svg></figure>
  <figure class="pt" aria-label="Brake drum"><svg viewBox="0 0 100 100"><g class="spin2"><circle cx="50" cy="50" r="46" fill="#bbb"/><circle cx="50" cy="50" r="20" fill="#14120f"/><path d="M50 14v8M86 50h-8M50 86v-8M14 50h8" stroke="#14120f" stroke-width="9"/></g></svg></figure>
  <figure class="pt" aria-label="Battery"><svg viewBox="0 0 100 100"><path d="M18 24h18v12H18zM64 24h18v12H64z" fill="#bbb"/><rect x="6" y="34" width="88" height="52" rx="6" fill="#d5152f"/><path d="M20 60h20M30 50v20M60 60h20" stroke="#fff" stroke-width="6"/></svg></figure>
  <figure class="pt" aria-label="Piston"><svg viewBox="0 0 100 100"><rect x="24" y="6" width="52" height="42" rx="6" fill="#bbb"/><path d="M24 18h52M24 28h52" stroke="#14120f" stroke-width="4"/><path d="M44 40h12v42H44z" fill="#f4b400"/><circle cx="50" cy="84" r="12" fill="none" stroke="#f4b400" stroke-width="8"/></svg></figure>
 </div>
</section>

<section id="go">
 <h2>The road to your part</h2>
 <div class="road">
  <svg id="drv" viewBox="0 0 40 70" aria-hidden="true"><rect x="3" y="2" width="34" height="66" rx="12" fill="#d5152f"/><path d="M9 24h22l-3-9H12zM10 46h20v9H10z" fill="#14120f"/></svg>
  <div class="stop"><h3>Choose your car</h3><p>Part name or category.</p></div>
  <div class="stop"><h3>Check the details</h3><p>Price, store, stock and customer reviews.</p></div>
  <div class="stop"><h3>Add to cart</h3><p>Cash on delivery.</p></div>
  <div class="stop"><h3>Track and chat</h3><p>Order status and seller chat on the orders page.</p></div>
  <div class="stop"><h3>Receive and rate</h3><p>If something is wrong, request a return.</p></div>
 </div>
</section>

<section class="dark">
 <h2>Can't find the part? Post a request and sellers send offers</h2>
 <p><a class="btn" href="#/requests">Request a part</a></p>
 <div class="grid">
  <div class="tile"><h3>For buyers</h3><p>Enter the part, car and year, then receive prices.</p></div>
  <div class="tile"><h3>For sellers</h3><p>Open your store, list parts and answer customer requests.</p></div>
  <div class="tile"><h3>On your phone</h3><p>Install the site as an app and follow notifications.</p></div>
 </div>
</section>

<section class="dark">
 <h2>Your return rights</h2>
 <div class="row"><span>Item not received</span><span>File a complaint, no photo</span></div>
 <div class="row"><span>Arrived damaged or broken</span><span>With photo</span></div>
 <div class="row"><span>Wrong item</span><span>With photo</span></div>
 <div class="row"><span>Not as described</span><span>With photo</span></div>
 <div class="row"><span>Does not fit my car</span><span>With photo</span></div>
 <div class="row"><span>Changed my mind</span><span>With photo</span></div>
</section>

<section>
 <h2>Quick questions</h2>
 <details><summary>How do I pay?</summary>Cash on delivery.</details>
 <details><summary>What if I can't find the part?</summary>On the "Request a part" page, enter the part, car and year, and sellers send offers.</details>
 <details><summary>Do I need to log in?</summary>To post a part request, yes.</details>
</section>

<section class="end"><h2>Does your car need a part?</h2><a class="btn" href="#/parts" data-find>Search now</a></section>

`;
