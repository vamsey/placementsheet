import { useState } from 'react'
import { Building2, ChevronDown, ChevronRight, Search } from 'lucide-react'
import CompanyMark from '../../components/CompanyMark'
import type { CompanyCollection } from './companies'

type Props = { collections: CompanyCollection[]; onSelect?: (name: string) => void }

export default function CompanyPanel({ collections, onSelect }: Props) {
 const [selectedId, setSelectedId] = useState<string | null>(null)
 const [query, setQuery] = useState('')
 const matching = collections.filter(company => company.name.toLowerCase().includes(query.trim().toLowerCase()))
 const selected = collections.find(company => company.id === selectedId)
 const hasPreviews = collections.some(company => company.href)
 return <aside className="company-collections" id="company-collections" aria-label="Company collections">
  <details className="company-directory" open>
   <summary><Building2 size={17} aria-hidden="true"/><h2>Company prep</h2><ChevronDown size={15} aria-hidden="true"/></summary>
   <div className="company-directory-body">
    <label className="sheet-search-field company-search"><Search size={15} aria-hidden="true" />
     <input type="search" aria-label="Search companies" placeholder="Search companies" value={query} onChange={event => setQuery(event.target.value)} />
    </label>
    {!matching.length && <p className="company-no-results">No matching companies.</p>}
    <div className="company-list">{matching.map(company => {
     const className = `company-entry company-${company.id}`
     const content = <>
      <CompanyMark className="company-avatar" id={company.id} />
      <span className="company-entry-name">{company.name}</span>
      <span className="company-question-count">{(company.questionCount ?? company.questionIds.length).toLocaleString('en-IN')}<span className="sr-only"> questions</span></span>
      <ChevronRight size={12} aria-hidden="true" />
     </>
     if (company.href) return <a key={company.id} className={className} href={company.href}>{content}</a>
     return <button type="button" key={company.id} className={className} aria-pressed={selectedId === company.id}
      onClick={() => { setSelectedId(company.id); if (company.questionIds.length) onSelect?.(company.name) }}>{content}</button>
    })}</div>
    <a className="company-browse" href="/companies">Browse Premium packs <ChevronRight size={14} aria-hidden="true" /></a>
    <p className="company-availability" role="status">{selected ? selected.questionIds.length ? `${selected.name} · ${selected.questionIds.length} questions available.` : `${selected.name} questions are coming soon.` : hasPreviews ? 'Limited offer: Premium at ₹9 for one month.' : 'Company collections are coming soon.'}</p>
   </div>
  </details>
 </aside>
}
