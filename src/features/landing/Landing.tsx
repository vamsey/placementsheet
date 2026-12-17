import AccountMenu from '../companies/AccountMenu'
import { useState } from 'react'
import { ArrowRight, ArrowUpRight, Building2, Check, ChevronDown, Filter, Layers3, RotateCcw, Target } from 'lucide-react'
import { Link } from 'react-router'
import Brand from '../../components/Brand'
import { companyRegistry } from '../../data/companyRegistry'
import { buildCurriculum,publicQuestions } from '../admin/questions'
import { isAzSheetTopic } from '../sheet/curriculum'
import './landing.css'

const sheetTopics = buildCurriculum(publicQuestions()).filter(isAzSheetTopic)
const problemCount = sheetTopics.reduce(
 (total, topic) => total + topic.groups.reduce((count, group) => count + group.items.length, 0), 0,
)
const roadmap = [
 ['Build your base', 'Arrays · Hashing · Binary Search', 'Get comfortable storing, looking up, and searching through data.'],
 ['Learn the patterns', 'Sliding Window · Trees · Backtracking', 'Practice spotting when to move a window, traverse a tree, or explore multiple choices.'],
 ['Take on the harder topics', 'Graphs · Dynamic Programming', 'Find connected groups and tackle problems that reuse earlier results.'],
]

const companySteps = [
 { icon: Target, title: 'Pick your target', body: 'Open the company’s list to see the questions and topics candidates have reported.' },
 { icon: Filter, title: 'Choose what to solve first', body: 'Follow the recommended order, or filter by topic and difficulty to focus your practice.' },
 { icon: RotateCcw, title: 'Use your misses to revise', body: 'Filter for unfinished questions. If a problem exposes a weak pattern, revisit that topic in the free sheet, then retry it.' },
]

const islandGrid = [
 [1, 1, 0, 0, 2, 0],
 [1, 0, 0, 0, 2, 2],
 [0, 0, 0, 0, 0, 0],
 [0, 0, 3, 3, 0, 0],
 [0, 0, 0, 3, 0, 0],
]

function PatternExample() {
 return <section className="ps-pattern" aria-labelledby="ps-pattern-title">
  <figure className="ps-pattern-figure">
   <div className="ps-pattern-grid" aria-hidden="true">
    {islandGrid.flat().map((cell, index) => <span className={`ps-cell ps-cell-${cell}`} key={index}>{cell || ''}</span>)}
   </div>
   <figcaption>Three islands. Each group of matching numbers is a separate island.</figcaption>
  </figure>
  <div>
   <p className="ps-kicker"><Layers3 size={17} /> Inside the sheet</p>
   <h2 id="ps-pattern-title">See a grid.<br />Think in graphs.</h2>
   <p>Take <strong>Number of Islands</strong>. Start a BFS or DFS at an unvisited land cell and visit every land cell connected to it horizontally or vertically. Each new traversal counts one island.</p>
   <p>That same idea helps when a problem asks you to count disconnected groups in a network. Once you recognize connected components, you know where to start.</p>
   <Link className="ps-text-link" to="/sheet">Explore the free sheet <ArrowRight size={18} /></Link>
  </div>
 </section>
}

function HeroArt() {
 return <div className="ps-art" aria-hidden="true">
  <div className="ps-orbit ps-orbit-outer" />
  <div className="ps-orbit ps-orbit-inner" />
  <span className="ps-spark ps-spark-top">✦</span>
  <span className="ps-spark ps-spark-bottom">✧</span>
  <div className="ps-stack">
   <div className="ps-back-page" />
   <div className="ps-front-page">
    <div className="ps-page-title"><span><Building2 size={20} /></span>Company DSA questions</div>
    {['Pick a company', 'Review recurring questions', 'Practice your weak topics'].map((topic, index) =>
     <div className="ps-paper-row" key={topic}>
      <span className={index === 0 ? 'ps-paper-check checked' : 'ps-paper-check'}>{index === 0 && <Check size={12} />}</span>{topic}
     </div>,
    )}
   </div>
   <div className="ps-art-tag"><Target size={19} /> Premium</div>
  </div>
 </div>
}

function CompanyPreview() {
 const [companyId, setCompanyId] = useState<string>('tcs')
 const company = companyRegistry.find(entry => entry.id === companyId) ?? companyRegistry[0]

 return <div className="ps-company-preview">
  <div className="ps-preview-head">
   <span className="ps-preview-icon"><Building2 size={18} aria-hidden="true" /></span>
   <span>Company preview</span>
   <span className="ps-preview-tier">₹9</span>
  </div>
  <fieldset className="ps-company-picker">
   <legend>Choose a target company</legend>
   <div className="ps-company-options">
    {companyRegistry.map(entry => <label className="ps-company-option" key={entry.id}>
     <input type="radio" name="placement-target-company" value={entry.id}
      checked={companyId === entry.id} onChange={() => setCompanyId(entry.id)} />
     <span className="ps-company-tile">
      <span className="ps-company-monogram" aria-hidden="true">{entry.name.slice(0, 2).toUpperCase()}</span>
      <span className="ps-company-name">{entry.name}</span>
      <Check className="ps-company-check" size={13} aria-hidden="true" />
     </span>
    </label>)}
   </div>
  </fieldset>
  <Link className="ps-button ps-button-dark" to={`/companies/${company.id}`}>
   Open {company.name} pack <ArrowUpRight size={17} />
  </Link>
  <p>Sign in to preview five questions per company.</p>
 </div>
}

export default function Landing() {
 return <div className="ps">
  <a className="skip-link" href="#placement-main">Skip to content</a>
  <header className="ps-header ps-wrap">
   <Link className="ps-brand" to="/" aria-label="PlacementSheet home"><Brand /></Link>
   <nav aria-label="Main navigation">
    <a href="#sheet-overview">DSA sheet</a>
    <a href="#premium">Company questions</a>
    <Link to="/dashboard">Dashboard</Link>
   </nav>
   <Link className="ps-button ps-button-outline" to="/sheet">Open free sheet <ArrowUpRight size={16} /></Link>
   <AccountMenu/>
  </header>

  <main id="placement-main" className="ps-wrap" tabIndex={-1}>
   <section className="ps-hero" aria-labelledby="ps-title">
    <div className="ps-hero-copy">
     <p className="ps-kicker"><span /> Placement prep by company</p>
     <h1 id="ps-title">DSA practice for <em>placement prep.</em></h1>
     <p className="ps-intro">Work through the A-Z DSA sheet, track your progress, and revise the problems you miss. The entire sheet is free.</p>
     <div className="ps-actions">
      <Link className="ps-button ps-button-dark" to="/sheet">Open free sheet <ArrowUpRight size={16} /></Link>
      <a className="ps-text-link" href="#premium">Explore Premium <ArrowRight size={16} /></a>
     </div>
    </div>
    <HeroArt />
   </section>

   <section className="ps-premium" id="premium" aria-labelledby="ps-company-title">
    <div>
     <p className="ps-kicker">PlacementSheet Premium</p>
     <h2 id="ps-company-title">Choose your plan</h2>
     <p>Limited offer: <b>₹9 for one month</b> <s>₹49</s> · Lifetime <b>₹99</b><br/>All company catalogs. No auto-renewal. Mark questions complete in the pack or the free sheet to track your progress in both.</p>
     <Link className="ps-text-link" to="/checkout">Compare Premium plans <ArrowRight size={18} /></Link>
    </div>
    <CompanyPreview />
    <div className="ps-company-workflow">
     <h3>What to do before your coding round</h3>
     <ol>
      {companySteps.map(({ icon: Icon, title, body }) => <li key={title}>
       <Icon size={20} aria-hidden="true" />
       <h4>{title}</h4>
       <p>{body}</p>
      </li>)}
     </ol>
     <div className="ps-company-example">
      <h4>Only a weekend before your coding round?</h4>
      <p>Open your target company’s list and filter for recurring questions you haven’t completed. If you get stuck on the same pattern twice, spend your next session practicing that topic in the free sheet. Then retry a company question and explain your approach and time complexity out loud.</p>
     </div>
    </div>
   </section>

   <div className="ps-stats" aria-label="Free sheet at a glance">
    <div><strong>{problemCount}</strong><span>practice entries</span></div>
    <div><strong>{sheetTopics.length}</strong><span>DSA topics</span></div>
    <div><strong>Free</strong><span>A–Z practice sheet</span></div>
   </div>

   <section className="ps-roadmap ps-section" id="sheet-overview" aria-labelledby="ps-sheet-title">
    <div>
     <p className="ps-kicker"><Layers3 size={17} /> The free sheet</p>
     <h2 id="ps-sheet-title">Know what to<br />practice next.</h2>
     <p>Begin with fundamentals, then practice patterns that show up in coding rounds. Search for a question, filter by topic or difficulty, and check off what you’ve solved so you know where to resume.</p>
     <Link to="/sheet" className="ps-text-link">See the full DSA roadmap <ArrowRight size={18} /></Link>
    </div>
    <ol className="ps-steps">
     {roadmap.map(([title, topics, description], index) => <li key={title}><span>0{index + 1}</span><div><h3>{title}</h3><p className="ps-step-topics">{topics}</p><p>{description}</p></div></li>)}
    </ol>
   </section>

   <PatternExample />

   <section className="ps-section ps-faq" aria-labelledby="ps-faq-title">
    <h2 id="ps-faq-title">Good to know.</h2>
    <div>
     <details><summary>What can I use for free?<ChevronDown size={18} /></summary><p>The full A–Z DSA practice sheet, topic and difficulty filters, and a checklist that saves your progress in this browser.</p></details>
     <details><summary>Can I start if I’m new to DSA?<ChevronDown size={18} /></summary><p>Yes. Start with the beginner problems and work through the basics before moving on to graphs or dynamic programming. You can revisit a topic whenever a harder question exposes a gap.</p></details>
     <details><summary>How are prep packs put together?<ChevronDown size={18} /></summary><p>We match third-party company question lists to practice exercises on our sheet.</p></details>
     <details><summary>How much does Premium cost?<ChevronDown size={18} /></summary><p>Limited offer: ₹9 for one month or ₹99 for lifetime access.</p></details>
    </div>
   </section>
   <section className="ps-close" aria-labelledby="ps-close-title">
    <h2 id="ps-close-title">Who are you preparing for?</h2>
    <Link className="ps-button ps-button-dark" to="/companies">Browse company packs <ArrowRight size={18} /></Link>
   </section>
  </main>

  <footer className="ps-footer ps-wrap">
   <Link className="ps-brand" to="/" aria-label="PlacementSheet home"><Brand /></Link>
   <nav aria-label="Footer navigation"><Link to="/dashboard">Dashboard</Link><Link to="/sheet">Free DSA sheet</Link><Link to="/companies">Prep packs</Link><Link to="/privacy">Privacy</Link></nav>
  </footer>
 </div>
}

