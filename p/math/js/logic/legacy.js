// The old quiz app saved the name of its last quiz under quizApp.lastQuizName. Each name leads to a skill here,
// or to the app that now has that topic.
import { byId } from './skills.js';
export const OLD_KEY = 'quizApp.lastQuizName';
export const OLD = {
  getPreKAlgebraAdditionXTwoEquationQuiz: 'balance1', getAlgebraAdditionXTwoEquationQuiz: 'solvex', getTwoEquationsSameAdditionQuiz: 'same1', getTwoEquationsSameSubtractionQuiz: 'same2',
  getMissingNumberPlusNQuiz: 'pattern3', getMissingNumberPlus1Quiz: 'count1', getMissingNumberPlus5Quiz: 'skip2', getMissingNumberPlus10Quiz: 'count1', getFOfXQuiz: 'machine', getFOfXGivenNQuiz: 'machine',
  getADivBQuiz: 'div', getPlaceValueQuiz: 'place2', getAXNTimeQuiz: 'mul', getAXBTimeQuiz: 'mul', getXTimesWhatEqualsProductQuiz: 'factor', getMatrixEqualsProductQuiz: 'rows2', getABMatrixEqualsProductQuiz: 'rows2',
  getBiggestNumberQuiz: 'most2', getSmallestNumberQuiz: 'most2', getGreaterThanQuiz: 'compare1', get0PlusQuiz: 'plus012', get1PlusQuiz: 'plus012', get2PlusQuiz: 'plus012', get1Plus1PlusQuiz: 'plus012',
  getWriteXQuiz: 'words1', getWriteXThatHas0Quiz: 'words2', getXAddYQuiz: 'add2', getXAddYAddZQuiz: 'three2', getPosXMinusYQuiz: 'sub2', getXMinusYQuiz: 'sub2', getXMinusYMinusZQuiz: 'twice2', getNPlusXQuiz: 'add20',
};
const CLOCK = ['getDigitalClockQuiz', 'getTimePickerQuiz', 'getDatePartQuiz', 'getDatePickerQuiz', 'getXClockQuiz'];
const SPELL = /Vowel|LetterCasing|Vocab|PickWord/;
export function fromOld(name) {
  if (typeof name !== 'string' || !name) return null;
  if (Object.hasOwn(OLD, name)) return { start: OLD[name], grade: byId[OLD[name]].grade };
  return CLOCK.includes(name) ? { moved: 'clock' } : SPELL.test(name) ? { moved: 'spell' } : null;
}
