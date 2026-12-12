import assert from 'node:assert/strict'
import test from 'node:test'
import { parseCsv, validateMappings } from './import-company-mappings.mjs'

const header = 'questionId,companyId,frequency,frequencyScore,sourceNote,matchMethod,title,alsoInSheetAs\n'
const row = 'q-1,tcs,high,99,"Report, says ""example""",slug,Example,'
const validate = text => validateMappings(header + text, new Set(['q-1']), new Set(['tcs']))

test('preserves metadata and quoted CSV including line breaks', () => {
 assert.equal(validate(row).mappings[0].sourceNote, 'Report, says "example"')
 assert.equal(validate(row).mappings[0].frequencyScore, 99)
 assert.deepEqual(parseCsv('a,b\r\n"x\ny","z""q"\r\n'), [['a', 'b'], ['x\ny', 'z"q']])
 assert.throws(() => parseCsv('"unfinished'), /Unterminated/)
})
test('rejects unknown IDs, duplicate pairs and blank source notes', () => {
 assert.match(validate(row.replace('q-1', 'unknown')).rejected[0].errors.join(), /unknown questionId/)
 assert.match(validate(row + '\n' + row).rejected[0].errors.join(), /duplicate/)
 assert.match(validate('q-1,tcs,high,99, ,slug,Example,').rejected[0].errors.join(), /blank sourceNote/)
})
test('rejects unknown companies, invalid frequencies, scores and malformed columns', () => {
 for (const invalid of [row.replace(',tcs,', ',unknown,'), row.replace(',high,', ',often,'), row.replace(',99,', ',NaN,'), row + ',extra']) {
  assert.equal(validate(invalid).rejected.length, 1)
 }
})
