import colors from 'colors/safe';
import { HELP, PackageBuilder, Prompt, parseArgs, validateAnswers } from './prompt';
import { questions } from './questions';

async function main(): Promise<void> {
  const presetAnswers = parseArgs(
    process.argv.slice(2),
    questions.map((q) => q.key),
  );
  if (presetAnswers.help) {
    console.log(HELP);
    return;
  }

  // NOTE: 모든 값이 인자로 들어오면 프롬프트 없이 바로 생성한다. (CI / 비대화형 환경)
  if (questions.every((q) => presetAnswers[q.key] !== undefined || q.default !== undefined)) {
    const answers = validateAnswers(questions, presetAnswers);
    await new PackageBuilder().build(answers);
    return;
  }

  await new Prompt().setQuestions(questions).start(presetAnswers);
}

main().catch((error: Error) => {
  console.error(colors.red(`\n🚨 ${error.message}`));
  process.exit(1);
});
