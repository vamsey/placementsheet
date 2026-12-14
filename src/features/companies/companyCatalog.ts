import { companyRegistry } from '../../data/companyRegistry'
import type { Company, CompanyCatalogEntry, CompanyQuestionTag, PlatformLink, Question } from '../../domain/types'
import { buildCurriculum,publicQuestions,publicCounts } from '../admin/questions'
import counts from '../../data/companyCounts.json'
import { difficultyOf } from '../sheet/difficulty'

const sections = buildCurriculum(publicQuestions())

export const generalQuestionCatalog: Question[] = sections.flatMap(section => section.groups.flatMap(group => group.items.map(item => {
 const platformLinks: PlatformLink[] = [
  ...(item.link ? [{ platform: item.provider === 'lc' ? 'leetcode' as const : 'gfg' as const, url: item.link.url }] : []),
  ...item.additionalLinks.map(link => ({ platform: link.provider === 'lc' ? 'leetcode' as const : 'gfg' as const, url: link.url })),
 ]
 return {
  id: item.id,
  title: item.title,
  topicId: section.id,
  topic: section.title,
  difficulty: difficultyOf(item),
  pattern: item.tags[0] || group.label,
  platformLinks,
  companies: [],
 }
})))

export function buildCompanyCatalog(questions: Question[], companyRows: Company[]): CompanyCatalogEntry[] {
 const questionById = new Map(questions.map(question => [question.id, question]))
 const tagsByQuestion = new Map<string, CompanyQuestionTag[]>()

 for (const company of companyRows) {
  const seen = new Set<string>()
  for (const reference of company.questionRefs) {
   if (seen.has(reference.questionId)) throw new Error(`Duplicate question reference ${reference.questionId} for ${company.name}.`)
   seen.add(reference.questionId)
   if (!questionById.has(reference.questionId)) throw new Error(`Unknown question ${reference.questionId} for ${company.name}.`)
   if (!reference.sourceNote.trim()) throw new Error(`Missing source note for ${reference.questionId} and ${company.name}.`)
   const tag: CompanyQuestionTag = { companyId: company.id, frequency: reference.frequency, frequencyScore: reference.frequencyScore, sourceNote: reference.sourceNote.trim() }
   tagsByQuestion.set(reference.questionId, [...(tagsByQuestion.get(reference.questionId) || []), tag])
  }
 }

 const enriched = new Map(questions.map(question => [question.id, { ...question, companies: tagsByQuestion.get(question.id) || [] }]))
 return companyRows.map(company => ({ ...company, questions: company.questionRefs.map(reference => enriched.get(reference.questionId)!) }))
}

export function packCount(id:keyof typeof counts){
 const {total,base}=counts[id]
 return total-base+(publicCounts[id]??base)
}

export const companyCatalog = companyRegistry.map(company => ({
 ...company, slug: company.id, description: 'Practice the full ' + company.name + ' question catalog.',
 questionCount: packCount(company.id), questionRefs: [], questions: [],
}))
export function getCompanyBySlug(catalog: CompanyCatalogEntry[], slug: string | undefined): CompanyCatalogEntry | undefined {
 return catalog.find(company => company.slug === slug)
}
