import { companyRegistry } from '../../data/companyRegistry'

export type CompanyCollection = { id: string; name: string; questionIds: string[]; questionCount?: number; href?: string }

export const companyCollections: CompanyCollection[] = companyRegistry.map(company => ({
 ...company, questionIds: [],
}))
