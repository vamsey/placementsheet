import { Building2 } from 'lucide-react'

const companyLogos = new Map([
 ['tcs', 'tcs.png'],
 ['infosys', 'infosys.png'],
 ['wipro', 'wipro.png'],
 ['accenture', 'accenture.png'],
 ['cognizant', 'cognizant.png'],
 ['amazon', 'amazon.png'],
 ['microsoft', 'microsoft.png'],
 ['flipkart', 'flipkart.webp'],
])

export default function CompanyMark({ id, className }: { id: string; className: string }) {
 const logo = companyLogos.get(id)
 return <span className={className} aria-hidden="true">
  {logo ? <img src={`/company-logos/${logo}`} width="28" height="22" alt="" /> : id==='razorpay' || id==='zomato' ? <b style={{color:id==='razorpay'?'#145be0':'#da193b',fontSize:22,fontStyle:'italic',fontWeight:900}}>{id==='razorpay'?'R':'z'}</b> : <Building2 size={16} />}
 </span>
}
