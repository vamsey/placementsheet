import { ArrowUpRight, ArrowRight, Check, Sparkles, Code2 } from 'lucide-react'

export default function Hero() {
 return <>
  <section className="hero wrap" aria-labelledby="hero-title">
   <div className="hero-copy">
    <p className="hero-kicker"><span/> A smarter workspace for interview prep</p>
    <h1 id="hero-title">Your DSA prep.<br/><em>Finally, in sync.</em></h1>
    <p className="hero-lead">A curated DSA sheet, focused company paths, and a plan that keeps you moving. Everything you need to turn practice into progress.</p>
    <div className="hero-actions"><a className="button primary" href="/sheet">Start learning <ArrowUpRight size={18}/></a><a className="text-link" href="#companies">Explore company paths <ArrowRight size={16}/></a></div>
    <p className="hero-note"><Check size={15}/> Free DSA sheet <span>·</span> No account needed <span>·</span> Your pace</p>
   </div>
   <div className="hero-garden" aria-label="A preview of the curated DSA learning path">
    <div className="garden-caption"><Code2 size={18}/> YOUR LEARNING WORKSPACE <span>01 / 23</span></div>
    <div className="garden-title">Less figuring out.<br/><span>More figuring it out.</span></div>
    <div className="learning-route">
     <div className="learning-stop finished"><span className="learning-icon"><Check size={18}/></span><div><small>START WITH THE ESSENTIALS</small><strong>Build strong foundations</strong></div><span className="route-pill">Step 01</span></div>
     <div className="learning-stop selected"><span className="learning-icon"><Code2 size={20}/></span><div><small>CONNECT THE DOTS</small><strong>Get comfortable with patterns</strong><p>Arrays · Two pointers · Sliding window</p></div></div>
     <div className="learning-stop"><span className="learning-icon"><Sparkles size={18}/></span><div><small>KEEP GOING</small><strong>Make the hard stuff click</strong></div><ArrowUpRight size={18}/></div>
    </div>
    <a className="garden-bottom" href="/sheet"><span><strong>491</strong> opportunities to get better</span><span className="garden-arrow"><ArrowUpRight size={23}/></span></a>
    
   </div>
  </section>
  <div className="discovery-strip wrap"><span>LESS GUESSWORK.<br/><strong>MORE MOMENTUM.</strong></span><p><strong>491</strong> curated questions</p><p><strong>23</strong> topics to explore</p><p><strong>One</strong> place to find your rhythm</p></div>
  <section className="collection-spotlight wrap" aria-labelledby="collection-title">
   <div><p className="eyebrow">BUILT FOR FOCUSED PRACTICE</p><h2 id="collection-title">Stop collecting links.<br/>Start connecting patterns.</h2><p>A learning collection that connects the basics to the bigger ideas. Work through topics, tick off questions, and see your progress take shape.</p><a className="text-link" href="/sheet">Explore the A–Z DSA sheet <ArrowUpRight size={18}/></a></div>
   <div className="collection-preview"><div className="collection-preview-top"><span>THE A–Z COLLECTION</span><span>Available now ↗</span></div>{[['01','Foundations','Start with the building blocks'],['02','Arrays & hashing','Find order in the everyday'],['03','Trees, graphs & beyond','Make connections that count']].map(([n,title,description])=><a href="/sheet" key={n}><span>{n}</span><div><h3>{title}</h3><p>{description}</p></div><ArrowUpRight size={18}/></a>)}<p className="collection-preview-note"><Check size={14}/> Your checklist is saved on this device.</p></div>
  </section>
 </>
}
