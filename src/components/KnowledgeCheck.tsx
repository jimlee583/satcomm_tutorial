import { useState } from 'react';
import type { QuizQuestion } from '../lessons/content/quizzes';

function Question({ q, index }: { q: QuizQuestion; index: number }) {
  const [choice, setChoice] = useState<number | null>(null);
  const answered = choice !== null;
  const correct = choice === q.answer;
  return (
    <li className="quiz-q">
      <p className="quiz-prompt">
        <span className="quiz-num">Q{index + 1}.</span> {q.prompt}
      </p>
      <div className="quiz-options" role="radiogroup">
        {q.options.map((opt, i) => {
          const state = !answered ? '' : i === q.answer ? 'right' : i === choice ? 'wrong' : 'dim';
          return (
            <button
              key={i}
              role="radio"
              aria-checked={choice === i}
              className={`quiz-opt ${state}`}
              onClick={() => setChoice(i)}
            >
              <span className="quiz-letter">{String.fromCharCode(65 + i)}</span> {opt}
            </button>
          );
        })}
      </div>
      {answered && (
        <p className={`quiz-feedback ${correct ? 'right' : 'wrong'}`}>
          <strong>{correct ? 'Correct.' : 'Not quite.'}</strong> {q.explanation}
        </p>
      )}
    </li>
  );
}

export function KnowledgeCheck({ questions }: { questions: QuizQuestion[] }) {
  const [round, setRound] = useState(0);
  return (
    <section className="panel quiz">
      <header className="panel-header">
        <h3>Knowledge check</h3>
        <button className="ghost" onClick={() => setRound((r) => r + 1)}>
          Reset answers
        </button>
      </header>
      <ol key={round}>
        {questions.map((q, i) => (
          <Question key={i} q={q} index={i} />
        ))}
      </ol>
    </section>
  );
}
