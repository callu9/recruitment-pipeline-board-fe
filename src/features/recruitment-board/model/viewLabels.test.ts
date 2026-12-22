import { expect, test } from 'vitest'
import { stageWithDirection } from './viewLabels'

test('stageWithDirection picks 으로/로 by the final consonant of each stage name', () => {
  expect(stageWithDirection('DOCUMENT_REVIEW')).toBe('서류검토로')
  expect(stageWithDirection('INTERVIEW')).toBe('면접으로')
  expect(stageWithDirection('OFFER')).toBe('처우협의로')
  expect(stageWithDirection('HIRED')).toBe('최종합격으로')
  expect(stageWithDirection('REJECTED')).toBe('불합격으로')
})
