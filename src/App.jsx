import { useEffect, useMemo, useState } from "react";
import { ShoppingCart, LogOut, Utensils, MessageSquare, ArrowLeft, Plus, Minus, Trash2, Star, CheckCircle2, ClipboardList } from "lucide-react";
import api from "./api";

const money = n => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const demoFoods = [
  {id:1,name:"Chicken Biriyani",description:"Delicious chicken biriyani",price:180,emoji:"🍗"},
  {id:2,name:"Veg Fried Rice",description:"Fresh vegetable fried rice",price:120,emoji:"🍚"},
  {id:3,name:"Chicken Fried Rice",description:"Tasty chicken fried rice",price:160,emoji:"🍗"},
  {id:4,name:"Masala Dosa",description:"Crispy South Indian dosa",price:80,emoji:"🥞"},
  {id:5,name:"Paneer Pizza",description:"Cheesy paneer pizza",price:220,emoji:"🍕"},
  {id:6,name:"Burger",description:"Classic delicious burger",price:150,emoji:"🍔"},
  {id:7,name:"French Fries",description:"Crispy golden fries",price:100,emoji:"🍟"},
  {id:8,name:"Fresh Lime Juice",description:"Refreshing lime juice",price:60,emoji:"🍋"}
];

export default function App() {
  const [user,setUser] = useState(() => JSON.parse(localStorage.getItem("foodexpress_user") || "null"));
  const [page,setPage] = useState("menu");
  const [foods,setFoods] = useState(demoFoods);
  const [cart,setCart] = useState([]);
  const [reviews,setReviews] = useState([]);
  const [rating,setRating] = useState(0);
  const [review,setReview] = useState("");
  const [order,setOrder] = useState(null);
  const [payment,setPayment] = useState("UPI");
  const [upi,setUpi] = useState("");
  const [card,setCard] = useState("");
  const [login,setLogin] = useState({name:"",mobile:"9876543210",password:"1234"});
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const subtotal = useMemo(() => cart.reduce((s,i)=>s+i.price*i.quantity,0),[cart]);
  const total = subtotal + (subtotal ? 40 : 0);
  const count = cart.reduce((s,i)=>s+i.quantity,0);

  useEffect(()=>{ api.get("/foods").then(r=>setFoods(r.data)).catch(()=>setFoods(demoFoods)); },[]);
  useEffect(()=>{ if(user) loadReviews(); },[user]);
  async function loadReviews(){ try { const r=await api.get("/feedback"); setReviews(r.data); } catch { setReviews([]); } }
  async function doLogin(e){
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const {data}=await api.post("/auth/login",login);
      localStorage.setItem("foodexpress_token",data.token);
      localStorage.setItem("foodexpress_user",JSON.stringify(data.user));
      setUser(data.user); setPage("menu");
    } catch(err){setError(err.response?.data?.message || "Unable to connect to server");}
    finally{setBusy(false);}
  }
  function logout(){
    localStorage.removeItem("foodexpress_token"); localStorage.removeItem("foodexpress_user");
    setUser(null); setCart([]); setOrder(null); setPage("menu"); setError("");
  }
  function add(food){setCart(old=>{const found=old.find(i=>i.id===food.id); return found?old.map(i=>i.id===food.id?{...i,quantity:i.quantity+1}:i):[...old,{...food,quantity:1}];});}
  function change(id,delta){setCart(old=>old.map(i=>i.id===id?{...i,quantity:i.quantity+delta}:i).filter(i=>i.quantity>0));}
  function remove(id){setCart(old=>old.filter(i=>i.id!==id));}
  async function submitReview(e){
    e.preventDefault(); setError("");
    try{await api.post("/feedback",{rating,review});setRating(0);setReview("");await loadReviews();setError("Review submitted successfully.");}
    catch(err){setError(err.response?.data?.message || "Could not submit review");}
  }
  async function pay(e){
    e.preventDefault(); setError("");
    if(!cart.length){setError("Your cart is empty");return;}
    if(payment==="UPI"&&!upi.trim()){setError("Enter a demo UPI ID");return;}
    if(payment==="Card"&&card.trim().length<4){setError("Enter at least 4 demo card digits");return;}
    setBusy(true);
    try{
      const {data}=await api.post("/orders",{items:cart.map(i=>({foodId:i.id,name:i.name,price:i.price,quantity:i.quantity})),paymentMethod:payment});
      setOrder(data);setCart([]);setPage("success");
    }catch(err){setError(err.response?.data?.message || "Could not place order");}
    finally{setBusy(false);}
  }

  if(!user) return <main className="login-wrap"><section className="login-card">
    <div className="brand-mark">🍽️</div><p className="eyebrow">WELCOME TO</p><h1>Food<span>Express</span></h1>
    <p className="muted center">Delicious food, delivered to your door.</p>
    <form onSubmit={doLogin} className="form">
      <label>Your name<input value={login.name} onChange={e=>setLogin({...login,name:e.target.value})} placeholder="Enter your name" required /></label>
      <label>Mobile number<input value={login.mobile} onChange={e=>setLogin({...login,mobile:e.target.value})} inputMode="numeric" required /></label>
      <label>Password<input type="password" value={login.password} onChange={e=>setLogin({...login,password:e.target.value})} required /></label>
      {error&&<p className="error">{error}</p>}
      <button className="primary full" disabled={busy}>{busy?"Please wait...":"Login"}</button>
    </form>
    <div className="demo-note"><b>Demo account</b><br/>Mobile: 9876543210<br/>Password: 1234</div>
  </section></main>;

  return <div className="app-shell">
    <header className="topbar"><div className="brand"><span className="brand-icon">🍽️</span><div><b>Food<span>Express</span></b><small>Freshness at your fingertips</small></div></div>
      <div className="top-actions"><span className="welcome">Hi, {user.name}</span><button className="icon-btn" onClick={()=>setPage("cart")} aria-label="Cart"><ShoppingCart/><span className="count">{count}</span></button><button className="logout" onClick={logout}><LogOut size={17}/> Logout</button></div>
    </header>
    <main className="content">
      {page==="menu"&&<><section className="hero"><div><p className="eyebrow">GOOD FOOD. GOOD MOOD.</p><h1>What are you<br/>craving today?</h1><p>Choose your favourites and we'll bring them to you.</p><button className="primary" onClick={()=>document.getElementById("menu")?.scrollIntoView({behavior:"smooth"})}>Explore menu</button></div><div className="hero-emoji">🍕</div></section>
        <div className="section-heading" id="menu"><div><p className="eyebrow">OUR MENU</p><h2>Popular dishes</h2></div><span className="muted">{foods.length} delicious choices</span></div>
        <div className="food-grid">{foods.map(food=><article className="food-card" key={food.id}><div className="food-emoji">{food.emoji}</div><div className="food-info"><h3>{food.name}</h3><p>{food.description}</p><div className="food-bottom"><b>{money(food.price)}</b><button className="add-btn" onClick={()=>add(food)}><Plus size={16}/> Add</button></div></div></article>)}</div>
        <section className="reviews-section"><div className="section-heading"><div><p className="eyebrow">CUSTOMER VOICES</p><h2>Feedback & Reviews</h2></div><button className="secondary" onClick={()=>setPage("feedback")}><MessageSquare size={17}/> Write a review</button></div>
          {reviews.length? <div className="review-grid">{reviews.slice(0,3).map(r=><div className="review-card" key={r._id}><div className="stars">{ "★".repeat(r.rating)}{"☆".repeat(5-r.rating)}</div><p>“{r.review}”</p><b>{r.customerName}</b></div>)}</div>:<p className="muted">Be the first to share your experience.</p>}
        </section>
      </>}
      {page==="cart"&&<><button className="back-link" onClick={()=>setPage("menu")}><ArrowLeft size={17}/> Continue shopping</button><div className="section-heading"><div><p className="eyebrow">YOUR ORDER</p><h2>Shopping cart</h2></div></div>
        {!cart.length?<div className="empty"><span>🛒</span><h3>Your cart is empty</h3><p>Add something delicious from our menu.</p><button className="primary" onClick={()=>setPage("menu")}>Browse food</button></div>:<div className="cart-layout"><section className="cart-items">{cart.map(i=><div className="cart-row" key={i.id}><div className="mini-food">{i.emoji}</div><div className="cart-name"><b>{i.name}</b><small>{money(i.price)} each</small></div><div className="qty"><button onClick={()=>change(i.id,-1)}><Minus size={14}/></button><b>{i.quantity}</b><button onClick={()=>change(i.id,1)}><Plus size={14}/></button></div><b className="line-total">{money(i.price*i.quantity)}</b><button className="delete-btn" onClick={()=>remove(i.id)} aria-label="Remove"><Trash2 size={17}/></button></div>)}</section>
          <aside className="summary"><h3>Order summary</h3><div><span>Subtotal</span><b>{money(subtotal)}</b></div><div><span>Delivery charge</span><b>{money(40)}</b></div><hr/><div className="grand"><span>Total</span><b>{money(total)}</b></div><button className="primary full" onClick={()=>setPage("payment")}>Proceed to payment</button></aside></div>}
      </>}
      {page==="payment"&&<><button className="back-link" onClick={()=>setPage("cart")}><ArrowLeft size={17}/> Back to cart</button><div className="narrow"><p className="eyebrow">SECURE CHECKOUT</p><h2>Demo payment</h2><div className="summary payment-summary"><div><span>Order total</span><b className="grand">{money(total)}</b></div></div><form className="panel form" onSubmit={pay}><label>Choose payment method<select value={payment} onChange={e=>setPayment(e.target.value)}><option>UPI</option><option>Card</option><option>Cash</option></select></label>
        {payment==="UPI"&&<label>Demo UPI ID<input value={upi} onChange={e=>setUpi(e.target.value)} placeholder="example@upi"/></label>}
        {payment==="Card"&&<label>Demo card number<input value={card} onChange={e=>setCard(e.target.value)} placeholder="Enter any 4+ digits"/></label>}
        <p className="notice">This is a simulation for academic demonstration. No real payment will be collected.</p>{error&&<p className="error">{error}</p>}<button className="primary full" disabled={busy}>{busy?"Processing...":`Pay ${money(total)}`}</button></form></div></>}
      {page==="success"&&<div className="success-card"><div className="success-icon"><CheckCircle2 size={48}/></div><p className="eyebrow">ORDER CONFIRMED</p><h2>Thank you, {user.name}!</h2><p>Your delicious food is on its way.</p><div className="order-detail"><span>Order ID</span><b>{order?.orderId}</b></div><div className="order-detail"><span>Amount paid (demo)</span><b>{money(order?.total)}</b></div><div className="order-detail"><span>Payment method</span><b>{order?.paymentMethod}</b></div><button className="primary full" onClick={()=>setPage("menu")}>Back to home</button></div>}
      {page==="feedback"&&<><button className="back-link" onClick={()=>setPage("menu")}><ArrowLeft size={17}/> Back to menu</button><div className="narrow"><p className="eyebrow">YOUR EXPERIENCE MATTERS</p><h2>Feedback & Reviews</h2><form className="panel form" onSubmit={submitReview}><label>Rate your experience</label><div className="rating-select">{[1,2,3,4,5].map(n=><button type="button" key={n} className={n<=rating?"star active":"star"} onClick={()=>setRating(n)} aria-label={`${n} stars`}><Star fill={n<=rating?"currentColor":"none"}/></button>)}</div><label>Your review<textarea rows="4" value={review} onChange={e=>setReview(e.target.value)} placeholder="Tell us about your experience..." required maxLength={1000}/></label>{error&&<p className={error.includes("successfully")?"success-text":"error"}>{error}</p>}<button className="primary full">Submit review</button></form>
        <h3 className="list-title">Customer reviews</h3>{reviews.map(r=><div className="review-card review-full" key={r._id}><div className="stars">{"★".repeat(r.rating)}{"☆".repeat(5-r.rating)}</div><p>{r.review}</p><b>{r.customerName}</b></div>)}</div></>}
    </main>
    <footer><span>© {new Date().getFullYear()} FoodExpress</span><span><Utensils size={14}/> Made for a delicious day</span></footer>
  </div>;
}
