import AccountMenu from './AccountMenu'
import { ArrowRight, Building2 } from 'lucide-react'
import { Link } from 'react-router'
import Brand from '../../components/Brand'
import CompanyMark from '../../components/CompanyMark'
import type { CompanyCatalogEntry } from '../../domain/types'
import { companyCatalog } from './companyCatalog'
import './companies.css'

export default function CompaniesPage({ catalog = companyCatalog }: { catalog?: CompanyCatalogEntry[] }) {
 return <div className="company-pages-app">
  <header className="company-pages-header">
   <Link to="/" aria-label="PlacementSheet home"><Brand /></Link>
   <nav aria-label="Company preparation navigation"><Link to="/sheet">Free DSA sheet</Link><Link to="/companies" aria-current="page">Companies</Link></nav>
  <AccountMenu login="/signin?from=companies"/></header>
  <main className="company-pages-main">
   <section className="company-pages-hero" aria-labelledby="companies-title">
    <p className="company-pages-eyebrow"><Building2 size={16} aria-hidden="true"/> PLACEMENT PREPARATION</p>
    <h1 id="companies-title">Company-wise DSA preparation</h1>
    <p>Try five questions per company for free. Premium includes all ten catalogs. ₹49 monthly or ₹99 for lifetime access.</p>
   </section>
   <section className="company-card-grid" aria-label="Company preparation pages">
    {catalog.map(company => <article className="company-card" key={company.id}>
     <CompanyMark className="company-card-mark" id={company.id} />
     <div><h2>{company.name}</h2><p>{company.description}</p></div>
     <p className="company-card-count">{`${(company.questionCount ?? company.questions.length).toLocaleString('en-IN')} practice questions`}</p>
     <Link to={`/companies/${company.slug}`} aria-label={`Explore ${company.name} DSA preparation`}>Explore {company.name}<ArrowRight size={16} aria-hidden="true"/></Link>
    </article>)}
   </section>
   <aside className="company-data-note" aria-label="Company data policy"><strong>How the data is labelled</strong><p>Company associations are based on third-party question lists. They are a study guide and do not guarantee a question will appear in an interview.</p></aside>
  </main>
 </div>
}
