export type Difficulty = 'Easy' | 'Medium' | 'Hard'
export type CompanyFrequency = 'high' | 'medium' | 'low'
export type Platform = 'leetcode' | 'gfg'

export type PlatformLink = { platform: Platform; url: string }

export type CompanyQuestionTag = {
 companyId: string
 frequencyScore?: number
 frequency: CompanyFrequency
 sourceNote: string
}

export type Question = {
 id: string
 title: string
 topicId: string
 topic: string
 difficulty: Difficulty
 pattern: string
 platformLinks: PlatformLink[]
 companies: CompanyQuestionTag[]
}

export type CompanyQuestionReference = {
 questionId: string
 frequencyScore?: number
 frequency: CompanyFrequency
 sourceNote: string
}

export type Company = {
 id: string
 slug: string
 name: string
 description: string
 questionRefs: CompanyQuestionReference[]
}

export type CompanyCatalogEntry = Company & { questions: Question[]; prepFocus?: string; questionCount?: number }

export type PrivateCompanyMapping = CompanyQuestionReference & {
 companyId: string
 frequencyScore: number
 matchMethod: string
 title: string
 alsoInSheetAs: string
}
