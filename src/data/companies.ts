import type { Company, PrivateCompanyMapping } from '../domain/types'
import { companyRegistry } from './companyRegistry'

type PrivateModule = { companyMappings: PrivateCompanyMapping[] }

export function companiesFromModules(modules: Record<string, PrivateModule>): Company[] {
 const mappings = modules['./companies.private.generated.ts']?.companyMappings ?? []
 return companyRegistry.map(company => ({
  ...company,
  slug: company.id,
  description: `Build a focused DSA practice list for ${company.name} placement preparation.`,
  questionRefs: mappings.filter(row => row.companyId === company.id).map(({ companyId: _companyId, ...reference }) => reference),
 }))
}

// Full mappings are available to the local development preview. Production uses public counts.
export const companies = companiesFromModules(import.meta.env.DEV ? import.meta.glob<PrivateModule>('./companies.private.generated.ts', { eager: true }) : {})
