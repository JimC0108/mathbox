import { runSaveTests } from './save.test.js';
import { runQuestionTests } from './questions.test.js';

const failures = [];
function check(name, fn) {
  try {
    fn();
    console.log(`ok  ${name}`);
  } catch (e) {
    failures.push(name);
    console.error(`FAIL ${name}`);
    console.error(e && e.stack || e);
  }
}

runSaveTests(check);
runQuestionTests(check);

if (failures.length) {
  console.error(`\n${failures.length} failed`);
  process.exit(1);
}
console.log('\nall tests passed');
